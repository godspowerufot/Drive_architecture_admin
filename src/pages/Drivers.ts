import { el } from "../utils/dom";
import { EmptyState, ErrorState, LoadingState } from "../components/primitives";
import { ConfirmDialog } from "../components/ApiInspector";
import { prettyJson, extractArray } from "../utils/formatters";
import { driversApi } from "../api/drivers.api";
import { driverLabel, isWaiting, overviewView } from "./Overview";
import { vehiclesApi } from "../api/vehicles.api";
import { isApiError } from "../types/api";
import type { Driver, DriverAvailability } from "../types/driver";
import { store } from "../store/app.store";

interface DriverPageState {
  loading: boolean;
  updating: string | null;
  error: string | null;
  notice: string | null;
  drivers: Driver[];
  selected: Driver | null;
  vehicles: unknown[];
  loaded: boolean;
  confirmAllOnline: boolean;
  epoch: number;
}

export const driverView: DriverPageState = {
  loading: false,
  updating: null,
  error: null,
  notice: null,
  drivers: [],
  selected: null,
  vehicles: [],
  loaded: false,
  confirmAllOnline: false,
  epoch: 0,
};

function unwrapDriver(payload: unknown): Driver | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const record = payload as Record<string, unknown>;
  const inner =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : record;
  const driver =
    inner.data && typeof inner.data === "object" && !Array.isArray(inner.data)
      ? (inner.data as Record<string, unknown>)
      : inner;
  if (typeof driver._id === "string" || typeof driver.id === "string") {
    return driver as Driver;
  }
  return null;
}

function unwrapDrivers(payload: unknown): Driver[] {
  const fromList = extractArray<Driver>(payload);
  if (fromList.length) {
    return fromList;
  }
  const one = unwrapDriver(payload);
  return one ? [one] : [];
}

function driverId(driver: Driver): string {
  return String(driver._id ?? driver.id ?? "");
}

export function loadDrivers(onDone: () => void): void {
  driverView.loading = true;
  driverView.error = null;
  driverView.notice = null;
  onDone();
  driversApi
    .list()
    .then((response) => {
      driverView.drivers = unwrapDrivers(response.data);
      if (driverView.drivers.length === 0) {
        return driversApi.me().then((me) => {
          driverView.drivers = unwrapDrivers(me.data);
          driverView.notice = "Driver list requires admin. Showing GET /driver/me.";
        });
      }
      return undefined;
    })
    .catch((error: unknown) => {
      if (isApiError(error) && (error.status === 403 || error.status === 401)) {
        return driversApi.me().then((me) => {
          driverView.drivers = unwrapDrivers(me.data);
          driverView.notice =
            error.status === 403
              ? "List drivers is admin-only. Showing your profile from GET /driver/me."
              : error.message;
        });
      }
      driverView.drivers = [];
      driverView.error = isApiError(error) ? error.message : "Unable to load drivers.";
      return undefined;
    })
    .catch((error: unknown) => {
      driverView.error = isApiError(error) ? error.message : "Unable to load drivers.";
    })
    .finally(() => {
      driverView.loading = false;
      driverView.loaded = true;
      onDone();
    });
}

async function refreshDriver(id: string): Promise<void> {
  const response = await driversApi.getById(id);
  const fresh = unwrapDriver(response.data);
  if (!fresh) {
    return;
  }
  driverView.drivers = driverView.drivers.map((item) => (driverId(item) === id ? fresh : item));
  if (driverView.selected && driverId(driverView.selected) === id) {
    driverView.selected = fresh;
  }
}

async function approveListed(id: string, onDone: () => void): Promise<void> {
  driverView.updating = id;
  driverView.error = null;
  onDone();
  try {
    await driversApi.verify(id);
    await refreshDriver(id);
    overviewView.loaded = false;
    const next = store.get().ridersEpoch + 1;
    driverView.epoch = next;
    store.patch({ ridersEpoch: next });
    store.showToast({ tone: "success", message: "Rider approved." });
  } catch (error: unknown) {
    const message = isApiError(error) ? error.message : "Unable to approve this rider.";
    driverView.error = message;
    store.showToast({ tone: "danger", message });
  } finally {
    driverView.updating = null;
    onDone();
  }
}

export async function setAvailability(
  id: string,
  availability: DriverAvailability,
  onDone: () => void,
  silent = false,
): Promise<void> {
  driverView.updating = id;
  driverView.error = null;
  onDone();
  try {
    await driversApi.updateStatus(id, availability);
    await refreshDriver(id);
    if (!silent) {
      store.showToast({ tone: "success", message: `Driver set ${availability}.` });
    }
  } catch (error: unknown) {
    const message = isApiError(error) ? error.message : "Unable to update driver availability.";
    driverView.error = message;
    store.showToast({ tone: "danger", message });
  } finally {
    driverView.updating = null;
    onDone();
  }
}

export async function setAllOnline(onDone: () => void): Promise<void> {
  driverView.confirmAllOnline = false;
  const ids = driverView.drivers.map(driverId).filter(Boolean);
  for (const id of ids) {
    await setAvailability(id, "ONLINE", onDone, true);
  }
  store.showToast({ tone: "success", message: `Set ${ids.length} driver(s) ONLINE.` });
}

function selectDriver(driver: Driver, onDone: () => void): void {
  const id = driverId(driver);
  driverView.selected = driver;
  driverView.vehicles = [];
  onDone();
  Promise.all([
    driversApi.getById(id).then((response) => {
      driverView.selected = unwrapDriver(response.data) ?? driver;
    }),
    vehiclesApi.getDriverVehicles(id).then((response) => {
      driverView.vehicles = extractArray(response.data);
    }).catch(() => {
      driverView.vehicles = [];
    }),
  ]).finally(onDone);
}

export function DriversPage(onDone: () => void): HTMLElement {
  const allOnline = el("button", { class: "btn btn-primary", type: "button" }, "Set all online");
  allOnline.addEventListener("click", () => {
    driverView.confirmAllOnline = true;
    onDone();
  });
  const refresh = el("button", { class: "btn", type: "button" }, "Refresh");
  refresh.addEventListener("click", () => {
    driverView.loaded = false;
    loadDrivers(onDone);
  });

  const list = driverView.loading
    ? LoadingState("Loading drivers...")
    : driverView.error
      ? ErrorState("Unable to load drivers.", driverView.error, () => loadDrivers(onDone))
      : driverView.drivers.length === 0
        ? EmptyState("No drivers found.", "GET /driver/list and GET /driver/me returned no driver records.")
        : el("div", { class: "resource-list" },
            ...driverView.drivers.map((driver) => {
              const id = driverId(driver);
              const busy = driverView.updating === id;
              const approve = el("button", {
                class: "btn btn-primary",
                type: "button",
                disabled: busy ? true : undefined,
              }, busy ? "Approving..." : "Approve");
              approve.addEventListener("click", (event) => {
                event.stopPropagation();
                void approveListed(id, onDone);
              });
              const online = el("button", {
                class: "btn",
                type: "button",
                disabled: busy ? true : undefined,
              }, busy && driver.availability !== "ONLINE" ? "Updating..." : "Online");
              const offline = el("button", {
                class: "btn",
                type: "button",
                disabled: busy ? true : undefined,
              }, busy && driver.availability === "ONLINE" ? "Updating..." : "Offline");
              online.addEventListener("click", (event) => {
                event.stopPropagation();
                void setAvailability(id, "ONLINE", onDone);
              });
              offline.addEventListener("click", (event) => {
                event.stopPropagation();
                void setAvailability(id, "OFFLINE", onDone);
              });
              const row = el("article", { class: "queue-row" },
                el("button", { class: "text-btn", type: "button" },
                  el("strong", {}, driverLabel(driver)),
                  el("div", { class: "muted" },
                    driver.status ?? "—",
                    " · ",
                    driver.availability ?? "—",
                  ),
                ),
                el("div", { class: "queue-actions" }, isWaiting(driver) ? approve : null, online, offline),
              );
              row.querySelector("button")?.addEventListener("click", () => selectDriver(driver, onDone));
              return row;
            }),
          );

  const detail = el("section", { class: "panel" },
    el("div", { class: "panel-head" },
      el("div", {},
        el("h2", {}, "Get Single Driver"),
        el("p", { class: "muted" }, "GET /driver/:id"),
      ),
    ),
    driverView.selected
      ? el("pre", { class: "json" }, prettyJson(driverView.selected))
      : el("p", { class: "muted" }, "Select a driver to load GET /driver/:id."),
    driverView.vehicles.length
      ? el("div", {},
          el("h3", {}, "Driver vehicles"),
          el("pre", { class: "json" }, prettyJson(driverView.vehicles)),
        )
      : null,
  );

  const page = el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "Riders"),
          el("p", { class: "muted" }, `${driverView.drivers.length} accounts · verify or set availability`),
        ),
        el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, allOnline, refresh),
      ),
      driverView.notice ? el("p", { class: "note" }, driverView.notice) : null,
      list,
    ),
    detail,
  );

  if (driverView.confirmAllOnline) {
    page.append(
      ConfirmDialog({
        title: "Set all drivers online",
        message: "This will PUT availability ONLINE for every driver in the current list.",
        confirmLabel: "Set all online",
        onCancel: () => {
          driverView.confirmAllOnline = false;
          onDone();
        },
        onConfirm: () => {
          void setAllOnline(onDone);
        },
      }),
    );
  }
  return page;
}
