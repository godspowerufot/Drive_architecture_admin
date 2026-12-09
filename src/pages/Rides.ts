import { el } from "../utils/dom";
import { EmptyState, ErrorState, LoadingState } from "../components/primitives";
import { prettyJson } from "../utils/formatters";
import { ridesApi } from "../api/rides.api";
import { isApiError } from "../types/api";
import type { Ride, RideUserType } from "../types/ride";

interface RidePageState {
  userType: RideUserType;
  page: number;
  loading: boolean;
  error: string | null;
  rides: Ride[];
  total: number;
  active: Ride | null;
  activeNote: string | null;
  selected: Ride | null;
  selectedLoading: boolean;
  selectedError: string | null;
  loaded: boolean;
}

export const rideView: RidePageState = {
  userType: "rider",
  page: 1,
  loading: false,
  error: null,
  rides: [],
  total: 0,
  active: null,
  activeNote: null,
  selected: null,
  selectedLoading: false,
  selectedError: null,
  loaded: false,
};

function address(ride: Ride | null, key: "pickupLocation" | "dropoffLocation"): string {
  return ride?.[key]?.address ?? "—";
}

function unwrapRide(payload: unknown): Ride | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const envelope = payload as { data?: unknown };
  const inner = envelope.data && typeof envelope.data === "object" ? envelope.data : payload;
  const record = inner as Record<string, unknown>;
  if (typeof record._id === "string" || typeof record.id === "string") {
    return inner as Ride;
  }
  if (record.data && typeof record.data === "object") {
    return record.data as Ride;
  }
  return null;
}

export function loadRides(onDone: () => void): void {
  rideView.loading = true;
  rideView.error = null;
  onDone();
  const page = String(rideView.page);
  Promise.all([
    ridesApi.list({ page, limit: "100" }),
    ridesApi.active(rideView.userType),
  ])
    .then(([list, active]) => {
      const envelope = list.data;
      rideView.rides = envelope.data?.rides ?? [];
      rideView.total = envelope.data?.total ?? rideView.rides.length;
      if (active.status === 404) {
        rideView.active = null;
        rideView.activeNote = "No active ride found.";
        return;
      }
      rideView.active = unwrapRide(active.data);
      rideView.activeNote = rideView.active ? null : (active.data.message ?? "No active ride.");
    })
    .catch((error: unknown) => {
      rideView.rides = [];
      rideView.active = null;
      rideView.error = isApiError(error)
        ? `${error.message}${error.status ? ` (${error.status})` : ""}`
        : "Unable to load rides.";
    })
    .finally(() => {
      rideView.loading = false;
      rideView.loaded = true;
      onDone();
    });
}

export function loadRideById(rideId: string, onDone: () => void): void {
  rideView.selectedLoading = true;
  rideView.selectedError = null;
  onDone();
  ridesApi
    .getById(rideId)
    .then((response) => {
      rideView.selected = unwrapRide(response.data);
      if (!rideView.selected) {
        rideView.selectedError = "Ride payload did not match the documented contract.";
      }
    })
    .catch((error: unknown) => {
      rideView.selected = null;
      rideView.selectedError = isApiError(error) ? error.message : "Unable to load ride.";
    })
    .finally(() => {
      rideView.selectedLoading = false;
      onDone();
    });
}

export function RidesPage(onChange: () => void): HTMLElement {
  const userType = el("select", { class: "select", "aria-label": "userType" },
    el("option", { value: "rider" }, "userType=rider"),
    el("option", { value: "driver" }, "userType=driver"),
  ) as HTMLSelectElement;
  userType.value = rideView.userType;
  userType.addEventListener("change", () => {
    rideView.userType = userType.value as RideUserType;
    rideView.page = 1;
    loadRides(onChange);
  });

  const refresh = el("button", { class: "btn", type: "button" }, "Refresh");
  refresh.addEventListener("click", () => loadRides(onChange));

  const body = rideView.loading
    ? LoadingState("Loading rides...")
    : rideView.error
      ? ErrorState("Unable to load rides.", rideView.error, () => loadRides(onChange))
      : rideView.rides.length === 0
        ? EmptyState("No rides found.", "GET /ride/list returned no trips.")
        : el("div", { class: "resource-list" },
            ...rideView.rides.map((ride) => {
              const id = ride._id ?? "";
              const row = el("button", { class: "resource-row", type: "button", style: "width:100%;text-align:left;" },
                el("div", {},
                  el("strong", {}, address(ride, "pickupLocation"), " → ", address(ride, "dropoffLocation")),
                  el("div", { class: "muted" }, id, " · ", ride.status ?? ""),
                ),
              );
              row.addEventListener("click", () => loadRideById(id, onChange));
              return row;
            }),
          );

  const activePanel = el("section", { class: "panel" },
    el("div", { class: "panel-head" },
      el("div", {},
        el("h2", {}, "Get Active Ride"),
        el("p", { class: "muted" }, "GET /ride/active"),
      ),
    ),
    rideView.active
      ? el("div", {},
          el("p", {}, rideView.active.status ?? "", " · ", rideView.active._id ?? ""),
          el("p", { class: "muted" }, address(rideView.active, "pickupLocation"), " → ", address(rideView.active, "dropoffLocation")),
        )
      : el("p", { class: "muted" }, rideView.activeNote ?? "No active ride."),
  );

  const detail = el("section", { class: "panel" },
    el("div", { class: "panel-head" }, el("h2", {}, "Get Ride"), el("p", { class: "muted" }, "GET /ride/:rideId")),
    rideView.selectedLoading
      ? LoadingState("Loading ride...")
      : rideView.selectedError
        ? ErrorState("Unable to load ride.", rideView.selectedError)
        : rideView.selected
          ? el("pre", { class: "json" }, prettyJson(rideView.selected))
          : el("p", { class: "muted" }, "Select a ride from the list, or Test Get Ride in the explorer. Sample id: ride_20c4314b-7c3f-4a51-bf1d-c562c9c9d7ff"),
  );

  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "All Rides"),
          el("p", { class: "muted" }, `${rideView.total} records · GET /ride/list`),
        ),
        el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, userType, refresh),
      ),
      body,
    ),
    activePanel,
    detail,
  );
}
