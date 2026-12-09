import { el } from "../utils/dom";
import { EmptyState, ErrorState, LoadingState } from "../components/primitives";
import { prettyJson, extractArray } from "../utils/formatters";
import { vehiclesApi } from "../api/vehicles.api";
import { isApiError } from "../types/api";
import type { Vehicle, VehicleCreatePayload } from "../types/vehicle";
import { VEHICLE_CREATE_EXAMPLE } from "../types/vehicle";

interface VehiclePageState {
  loading: boolean;
  creating: boolean;
  verifying: boolean;
  error: string | null;
  notice: string | null;
  vehicles: Vehicle[];
  selected: Vehicle | null;
  selectedId: string;
  loaded: boolean;
  form: VehicleCreatePayload;
}

export const vehicleView: VehiclePageState = {
  loading: false,
  creating: false,
  verifying: false,
  error: null,
  notice: null,
  vehicles: [],
  selected: null,
  selectedId: "",
  loaded: false,
  form: { ...VEHICLE_CREATE_EXAMPLE },
};

function unwrapVehicle(payload: unknown): Vehicle | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const record = payload as Record<string, unknown>;
  const inner =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : record;
  const vehicle =
    inner.data && typeof inner.data === "object" && !Array.isArray(inner.data)
      ? (inner.data as Record<string, unknown>)
      : inner;
  if (typeof vehicle._id === "string" || typeof vehicle.id === "string") {
    return vehicle as Vehicle;
  }
  return null;
}

function unwrapVehicles(payload: unknown): Vehicle[] {
  const fromList = extractArray<Vehicle>(payload);
  if (fromList.length) {
    return fromList;
  }
  const one = unwrapVehicle(payload);
  return one ? [one] : [];
}

function vehicleId(vehicle: Vehicle): string {
  return String(vehicle._id ?? vehicle.id ?? "");
}

function errorMessage(error: unknown, fallback: string): string {
  if (isApiError(error)) {
    return error.status
      ? `${error.message} The API returned: ${error.status}.`
      : error.message;
  }
  return fallback;
}

export function loadVehicles(onDone: () => void): void {
  vehicleView.loading = true;
  vehicleView.error = null;
  onDone();
  vehiclesApi
    .list()
    .then((response) => {
      vehicleView.vehicles = unwrapVehicles(response.data);
      vehicleView.loading = false;
      vehicleView.loaded = true;
      onDone();
    })
    .catch((error: unknown) => {
      vehicleView.vehicles = [];
      vehicleView.loading = false;
      vehicleView.loaded = true;
      vehicleView.error = errorMessage(error, "Unable to load vehicles.");
      onDone();
    });
}

function fetchVehicle(id: string, onDone: () => void): void {
  if (!id) {
    vehicleView.notice = "Enter a vehicle ID first.";
    onDone();
    return;
  }
  vehicleView.selectedId = id;
  vehiclesApi
    .getById(id)
    .then((response) => {
      const next = unwrapVehicle(response.data);
      vehicleView.selected = next;
      vehicleView.notice = next ? "Vehicle fetched successfully." : "GET /vehicle/:vehicleId returned no vehicle.";
      if (next) {
        const existing = vehicleView.vehicles.find((item) => vehicleId(item) === vehicleId(next));
        if (!existing) {
          vehicleView.vehicles = [next, ...vehicleView.vehicles];
        } else {
          vehicleView.vehicles = vehicleView.vehicles.map((item) =>
            vehicleId(item) === vehicleId(next) ? next : item,
          );
        }
      }
      onDone();
    })
    .catch((error: unknown) => {
      vehicleView.selected = null;
      vehicleView.notice = errorMessage(error, "Unable to fetch vehicle.");
      onDone();
    });
}

function createVehicle(onDone: () => void): void {
  vehicleView.creating = true;
  vehicleView.notice = null;
  onDone();
  vehiclesApi
    .create({
      ...vehicleView.form,
      year: Number(vehicleView.form.year),
      seatingCapacity: Number(vehicleView.form.seatingCapacity),
    })
    .then((response) => {
      const created = unwrapVehicle(response.data);
      vehicleView.creating = false;
      vehicleView.notice = created ? "Vehicle registered successfully." : "Vehicle created.";
      if (created) {
        vehicleView.selected = created;
        vehicleView.selectedId = vehicleId(created);
        vehicleView.vehicles = [created, ...vehicleView.vehicles.filter((item) => vehicleId(item) !== vehicleId(created))];
      }
      onDone();
    })
    .catch((error: unknown) => {
      vehicleView.creating = false;
      vehicleView.notice = errorMessage(error, "Unable to create vehicle.");
      onDone();
    });
}

function verifyVehicle(id: string, approved: boolean, onDone: () => void): void {
  if (!id) {
    vehicleView.notice = "Select or fetch a vehicle before verifying.";
    onDone();
    return;
  }
  vehicleView.verifying = true;
  vehicleView.notice = null;
  onDone();
  vehiclesApi
    .verify(id, { approved })
    .then(() => vehiclesApi.getById(id))
    .then((response) => {
      vehicleView.verifying = false;
      const next = unwrapVehicle(response.data);
      vehicleView.selected = next ?? vehicleView.selected;
      vehicleView.notice = approved
        ? "Vehicle approved. Showing GET /vehicle/:vehicleId."
        : "Vehicle rejected. Showing GET /vehicle/:vehicleId.";
      if (next) {
        vehicleView.vehicles = vehicleView.vehicles.map((item) =>
          vehicleId(item) === vehicleId(next) ? next : item,
        );
      }
      onDone();
    })
    .catch((error: unknown) => {
      vehicleView.verifying = false;
      vehicleView.notice = errorMessage(error, "Unable to verify vehicle.");
      onDone();
    });
}

function field(
  label: string,
  name: keyof VehicleCreatePayload,
  type: "text" | "number" = "text",
): HTMLElement {
  const input = el("input", {
    class: "input",
    type,
    name,
    value: String(vehicleView.form[name] ?? ""),
    "aria-label": label,
  }) as HTMLInputElement;
  input.addEventListener("input", () => {
    const raw = input.value;
    if (name === "year" || name === "seatingCapacity") {
      vehicleView.form[name] = Number(raw) as never;
    } else {
      vehicleView.form[name] = raw as never;
    }
  });
  return el("div", { class: "field" }, el("label", {}, label), input);
}

export function VehiclesPage(onDone: () => void): HTMLElement {
  const refresh = el("button", { class: "btn", type: "button" }, "Refresh");
  refresh.addEventListener("click", () => loadVehicles(onDone));

  const lookup = el("input", {
    class: "input",
    type: "text",
    value: vehicleView.selectedId,
    placeholder: "vehicle_4b143c2b-c3bc-4363-9c49-b14dcb57bd7d",
    "aria-label": "Vehicle ID",
  }) as HTMLInputElement;
  lookup.addEventListener("input", () => {
    vehicleView.selectedId = lookup.value.trim();
  });
  const getButton = el("button", { class: "btn btn-primary", type: "button" }, "Get vehicle");
  getButton.addEventListener("click", () => fetchVehicle(vehicleView.selectedId, onDone));
  const approveButton = el("button", { class: "btn btn-primary", type: "button", disabled: vehicleView.verifying ? true : undefined }, vehicleView.verifying ? "Updating..." : "Approve");
  const rejectButton = el("button", { class: "btn", type: "button", disabled: vehicleView.verifying ? true : undefined }, "Reject");
  approveButton.addEventListener("click", () => verifyVehicle(vehicleView.selectedId, true, onDone));
  rejectButton.addEventListener("click", () => verifyVehicle(vehicleView.selectedId, false, onDone));

  const create = el("button", { class: "btn btn-primary", type: "submit", disabled: vehicleView.creating ? true : undefined }, vehicleView.creating ? "Creating..." : "Create vehicle");
  const form = el("form", { class: "stack" },
    el("div", { class: "form-grid" },
      field("Driver ID", "driverId"),
      field("Vehicle type", "vehicleType"),
      field("Make", "make"),
      field("Model", "model"),
      field("Year", "year", "number"),
      field("Color", "color"),
      field("Plate number", "plateNumber"),
      field("Registration number", "registrationNumber"),
      field("Insurance number", "insuranceNumber"),
      field("Insurance expiry", "insuranceExpiryDate"),
      field("Seating capacity", "seatingCapacity", "number"),
    ),
    create,
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    createVehicle(onDone);
  });

  const list = vehicleView.loading
    ? LoadingState("Loading vehicles...")
    : vehicleView.error
      ? ErrorState("Unable to load vehicles.", vehicleView.error, () => loadVehicles(onDone))
      : vehicleView.vehicles.length === 0
        ? EmptyState("No vehicles found.", "GET /vehicle/list returned no records. Create one below or fetch by ID.")
        : el("div", { class: "resource-list" },
            ...vehicleView.vehicles.map((vehicle) => {
              const id = vehicleId(vehicle);
              const row = el("article", { class: "resource-row" },
                el("button", { class: "btn", type: "button", style: "border:0;background:transparent;flex:1;text-align:left;min-height:44px;" },
                  el("strong", {}, id || "Vehicle"),
                  el("div", { class: "muted" },
                    [vehicle.make, vehicle.model, vehicle.plateNumber, vehicle.status].filter(Boolean).join(" · ") || "—",
                  ),
                ),
              );
              row.querySelector("button")?.addEventListener("click", () => {
                vehicleView.selectedId = id;
                fetchVehicle(id, onDone);
              });
              return row;
            }),
          );

  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "Vehicles"),
          el("p", { class: "muted" }, `${vehicleView.vehicles.length} records · GET /vehicle/list`),
        ),
        refresh,
      ),
      vehicleView.notice ? el("p", { class: "note" }, vehicleView.notice) : null,
      list,
    ),
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "Get / Verify Vehicle"),
          el("p", { class: "muted" }, "GET /vehicle/:vehicleId · PUT /vehicle/:vehicleId/verify"),
        ),
      ),
      el("div", { class: "form-grid" },
        el("div", { class: "field" }, el("label", {}, "Vehicle ID"), lookup),
      ),
      el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;" }, getButton, approveButton, rejectButton),
      vehicleView.selected
        ? el("pre", { class: "json" }, prettyJson(vehicleView.selected))
        : el("p", { class: "muted" }, "Select a vehicle or fetch by ID."),
    ),
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "Create Vehicle"),
          el("p", { class: "muted" }, "POST /vehicle/create"),
        ),
      ),
      form,
    ),
  );
}
