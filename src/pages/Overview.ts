import { el } from "../utils/dom";
import { EmptyState, ErrorState, LoadingState } from "../components/primitives";
import { driversApi } from "../api/drivers.api";
import { ridesApi } from "../api/rides.api";
import { vehiclesApi } from "../api/vehicles.api";
import { isApiError } from "../types/api";
import type { Driver } from "../types/driver";
import type { Ride } from "../types/ride";
import type { Vehicle } from "../types/vehicle";
import { extractArray } from "../utils/formatters";
import { displayScalar, recordModal, sortByCreatedNewest } from "../components/RecordDetail";
import { rideRecordBody } from "./Rides";
import { navigate, store } from "../store/app.store";

interface OverviewState {
  loading: boolean;
  approving: string | null;
  error: string | null;
  notice: string | null;
  drivers: Driver[];
  rides: Ride[];
  vehicles: Vehicle[];
  selectedRide: Ride | null;
  loaded: boolean;
  confirmApprove: boolean;
}

export const overviewView: OverviewState = {
  loading: false,
  approving: null,
  error: null,
  notice: null,
  drivers: [],
  rides: [],
  vehicles: [],
  selectedRide: null,
  loaded: false,
  confirmApprove: false,
};

function unwrapDrivers(payload: unknown): Driver[] {
  return extractArray<Driver>(payload);
}

function driverId(driver: Driver): string {
  return String(driver._id ?? driver.id ?? "");
}

export function driverLabel(driver: Driver): string {
  if (typeof driver.name === "string" && driver.name.trim()) {
    return driver.name.trim();
  }
  if (typeof driver.email === "string" && driver.email.trim()) {
    return driver.email.trim();
  }
  if (typeof driver.licenseNumber === "string" && driver.licenseNumber.trim()) {
    return driver.licenseNumber.trim();
  }
  return driverId(driver) || "Rider";
}

export function isVerified(driver: Driver): boolean {
  return String(driver.status ?? "").toUpperCase() === "VERIFIED";
}

export function isWaiting(driver: Driver): boolean {
  const status = String(driver.status ?? "").toUpperCase();
  return status === "PENDING_VERIFICATION" || status === "PENDING" || status === "UNVERIFIED";
}

export function documentTypes(driver: Driver): string[] {
  const types = (driver.documents ?? [])
    .map((document) => document.type?.trim())
    .filter((type): type is string => Boolean(type));
  return types.length > 0 ? [...new Set(types)] : ["VEHICLE_REGISTRATION"];
}

function errorText(error: unknown, fallback: string): string {
  return isApiError(error) ? error.message : fallback;
}

export function loadOverview(onDone: () => void): void {
  overviewView.loading = true;
  overviewView.error = null;
  onDone();
  Promise.all([
    driversApi.list({ page: "1", limit: "50" }),
    ridesApi.list({ page: "1", limit: "8" }),
    vehiclesApi.list({ page: "1", limit: "50" }),
  ])
    .then(([drivers, rides, vehicles]) => {
      overviewView.drivers = sortByCreatedNewest(unwrapDrivers(drivers.data));
      overviewView.rides = sortByCreatedNewest(rides.data.data?.rides ?? []);
      overviewView.vehicles = sortByCreatedNewest(extractArray<Vehicle>(vehicles.data));
      overviewView.notice = null;
    })
    .catch((error: unknown) => {
      overviewView.error = errorText(error, "Unable to load the dashboard.");
    })
    .finally(() => {
      overviewView.loading = false;
      overviewView.loaded = true;
      onDone();
    });
}

export async function reviewRider(id: string, approved: boolean, onDone: () => void): Promise<void> {
  overviewView.approving = id;
  overviewView.confirmApprove = false;
  onDone();
  try {
    const driver = overviewView.drivers.find((item) => driverId(item) === id);
    const types = driver ? documentTypes(driver) : ["VEHICLE_REGISTRATION"];
    for (const documentType of types) {
      await driversApi.reviewDocument(id, documentType, approved);
    }
    let fresh: Driver | undefined;
    try {
      const response = await driversApi.getById(id);
      fresh = unwrapDrivers(response.data)[0];
    } catch {
      fresh = undefined;
    }
    overviewView.drivers = overviewView.drivers.map((driver) => {
      if (driverId(driver) !== id) {
        return driver;
      }
      return fresh ?? {
        ...driver,
        status: approved ? "VERIFIED" : "REJECTED",
        verifiedAt: approved ? new Date().toISOString() : driver.verifiedAt,
      };
    });
    store.patch({ ridersEpoch: store.get().ridersEpoch + 1 });
    store.showToast({ tone: "success", message: approved ? "Rider approved." : "Rider rejected." });
  } catch (error: unknown) {
    const message = errorText(error, approved ? "Unable to approve this rider." : "Unable to reject this rider.");
    store.showToast({ tone: "danger", message });
  } finally {
    overviewView.approving = null;
    onDone();
  }
}

async function approveWaiting(onDone: () => void): Promise<void> {
  const waiting = overviewView.drivers.filter(isWaiting);
  for (const driver of waiting) {
    const id = driverId(driver);
    if (id) {
      await reviewRider(id, true, onDone);
    }
  }
}

function metric(label: string, value: string): HTMLElement {
  return el("article", { class: "metric" }, el("span", {}, label), el("strong", {}, value));
}

function statusChip(status: string | undefined): HTMLElement {
  const raw = status ?? "—";
  const key = raw.toUpperCase();
  const tone = key === "VERIFIED" || key === "ONLINE" || key === "COMPLETED"
    ? "ok"
    : key.includes("PENDING") || key === "REQUESTED"
      ? "wait"
      : key === "REJECTED" || key === "CANCELLED" || key === "SUSPENDED"
        ? "bad"
        : "";
  return el("span", { class: `chip ${tone}` }, raw.split("_").join(" "));
}

function confirmDialog(onDone: () => void): HTMLElement {
  const count = overviewView.drivers.filter(isWaiting).length;
  const cancel = el("button", { class: "btn", type: "button" }, "Cancel");
  const confirm = el("button", { class: "btn btn-primary", type: "button" }, `Approve ${count}`);
  cancel.addEventListener("click", () => {
    overviewView.confirmApprove = false;
    onDone();
  });
  confirm.addEventListener("click", () => {
    void approveWaiting(onDone);
  });
  const backdrop = el("div", { class: "dialog-backdrop", role: "alertdialog", "aria-modal": "true" },
    el("div", { class: "dialog" },
      el("h2", {}, "Approve waiting riders"),
      el("p", { class: "muted", style: "margin-top:8px;" }, `This verifies ${count} rider${count === 1 ? "" : "s"} so they can go online.`),
      el("div", { class: "dialog-actions" }, cancel, confirm),
    ),
  );
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      overviewView.confirmApprove = false;
      onDone();
    }
  });
  return backdrop;
}

export function OverviewPage(onDone: () => void): HTMLElement {
  const waiting = overviewView.drivers.filter(isWaiting);
  const online = overviewView.drivers.filter((driver) => driver.availability === "ONLINE").length;
  const ready = overviewView.loaded && !overviewView.loading && !overviewView.error;
  const count = (value: number): string => (ready ? String(value) : "—");
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const approveAll = el(
    "button",
    {
      class: "btn btn-primary",
      type: "button",
      disabled: waiting.length === 0 || overviewView.approving ? true : undefined,
    },
    waiting.length > 1 ? `Approve ${waiting.length}` : "Approve",
  );
  approveAll.addEventListener("click", () => {
    const only = waiting[0];
    if (waiting.length === 1 && only) {
      const id = driverId(only);
      if (id) {
        void reviewRider(id, true, onDone);
      }
      return;
    }
    overviewView.confirmApprove = true;
    onDone();
  });

  const refresh = el("button", { class: "btn", type: "button" }, "Refresh");
  refresh.addEventListener("click", () => {
    overviewView.loaded = false;
    loadOverview(onDone);
  });

  const queue = overviewView.loading
    ? LoadingState("Loading riders...")
    : overviewView.error
      ? ErrorState("Dashboard unavailable", overviewView.error, () => loadOverview(onDone))
      : waiting.length === 0
        ? EmptyState("No riders waiting.", "New driver accounts show up here until they are verified.")
        : el("div", { class: "queue" },
            ...waiting.map((driver) => {
              const id = driverId(driver);
              const busy = overviewView.approving === id;
              const button = el(
                "button",
                { class: "btn btn-primary", type: "button", disabled: busy ? true : undefined },
                busy ? "Approving..." : "Approve",
              );
              const reject = el(
                "button",
                { class: "btn btn-danger", type: "button", disabled: busy ? true : undefined },
                busy ? "Updating..." : "Reject",
              );
              button.addEventListener("click", () => {
                void reviewRider(id, true, onDone);
              });
              reject.addEventListener("click", () => {
                void reviewRider(id, false, onDone);
              });
              return el("article", { class: "queue-row" },
                el("div", {},
                  el("strong", {}, driverLabel(driver)),
                  el("p", { class: "muted" }, displayScalar("createdAt", driver.createdAt)),
                ),
                el("div", { class: "queue-actions" }, statusChip(driver.status), button, reject),
              );
            }),
          );

  const rides = overviewView.error
    ? el("p", { class: "muted" }, "Rides appear when the API responds.")
    : overviewView.rides.length === 0
    ? el("p", { class: "muted" }, "No rides in the latest page.")
    : el("div", { class: "queue" },
        ...overviewView.rides.slice(0, 6).map((ride) => {
          const pickup = ride.pickupLocation?.address ?? "Pickup";
          const dropoff = ride.dropoffLocation?.address ?? "Dropoff";
          const open = el("button", { class: "text-btn", type: "button" },
            el("strong", {}, pickup),
            el("p", { class: "muted" }, dropoff, " · ", displayScalar("createdAt", ride.createdAt)),
          );
          open.addEventListener("click", () => {
            overviewView.selectedRide = ride;
            onDone();
          });
          return el("article", { class: "queue-row" },
            open,
            statusChip(ride.status),
          );
        }),
      );

  const page = el("div", { class: "page" },
    el("div", { class: "page-intro" },
      el("p", { class: "kicker" }, today),
      el("h1", {}, "Operations"),
    ),
    el("section", { class: "metrics", "aria-label": "Summary" },
      metric("Riders", count(overviewView.drivers.length)),
      metric("Waiting", count(waiting.length)),
      metric("Online", count(online)),
      metric("Vehicles", count(overviewView.vehicles.length)),
    ),
    el("div", { class: "split" },
      el("section", { class: "panel" },
        el("div", { class: "panel-head" },
          el("div", {},
            el("h2", {}, "Waiting for approval"),
            el("p", { class: "muted" }, "New riders stay here until you verify them."),
          ),
          el("div", { class: "row-actions" }, waiting.length ? approveAll : null, refresh),
        ),
        queue,
      ),
      el("section", { class: "panel" },
        el("div", { class: "panel-head" },
          el("div", {},
            el("h2", {}, "Latest rides"),
            el("p", { class: "muted" }, `${overviewView.rides.length} on this page · newest created first`),
          ),
          el("button", { class: "btn", type: "button", id: "open-rides" }, "Open rides"),
        ),
        rides,
      ),
    ),
  );

  page.querySelector("#open-rides")?.addEventListener("click", () => navigate("rides"));

  if (overviewView.confirmApprove) {
    page.append(confirmDialog(onDone));
  }
  if (overviewView.selectedRide) {
    const ride = overviewView.selectedRide;
    page.append(recordModal({
      title: ride.pickupLocation?.address ?? "Ride",
      titleId: "home-ride-title",
      chips: [ride.status],
      loading: false,
      loadingLabel: "Loading ride...",
      onClose: () => {
        overviewView.selectedRide = null;
        onDone();
      },
      body: rideRecordBody(ride),
    }));
  }
  return page;
}
