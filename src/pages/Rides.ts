import { el } from "../utils/dom";
import { EmptyState, ErrorState, LoadingState } from "../components/primitives";
import { displayScalar, geoFields, recordFields, recordModal, recordSections, sortByCreatedNewest, statusChip } from "../components/RecordDetail";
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
  detailOpen: boolean;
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
  detailOpen: false,
  selectedLoading: false,
  selectedError: null,
  loaded: false,
};

function address(ride: Ride | null, key: "pickupLocation" | "dropoffLocation"): string {
  return ride?.[key]?.address ?? "—";
}

function fareAmount(ride: Ride): string {
  return displayScalar("finalFare", ride.finalFare ?? ride.pricingSnapshot?.totalFare ?? null);
}

function rideRow(ride: Ride, onChange: () => void): HTMLTableRowElement {
  const row = el("tr", {
    tabindex: "0",
    role: "button",
    "aria-label": `${address(ride, "pickupLocation")} to ${address(ride, "dropoffLocation")}`,
  },
    el("td", {}, displayScalar("createdAt", ride.createdAt)),
    el("td", {}, statusChip(ride.status)),
    el("td", {}, address(ride, "pickupLocation")),
    el("td", {}, address(ride, "dropoffLocation")),
    el("td", {}, ride.riderId ?? "—"),
    el("td", {}, ride.driverId ?? "—"),
    el("td", {}, fareAmount(ride)),
  ) as HTMLTableRowElement;
  const open = (): void => openRide(ride, onChange);
  row.addEventListener("click", open);
  row.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open();
    }
  });
  return row;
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
      rideView.rides = sortByCreatedNewest(envelope.data?.rides ?? []);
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

const RIDE_HIDDEN = new Set([
  "__v",
  "password",
  "authorizationToken",
  "pickupLocation",
  "dropoffLocation",
  "pricingSnapshot",
]);

const RIDE_LEAD = [
  "_id",
  "status",
  "riderId",
  "driverId",
  "vehicleId",
  "finalFare",
  "actualDistance",
  "actualDuration",
  "paymentId",
  "promoId",
  "cancellationReason",
  "cancellationNote",
  "requestedAt",
  "acceptedAt",
  "arrivedAt",
  "startedAt",
  "completedAt",
  "cancelledAt",
  "createdAt",
  "updatedAt",
];

export function rideRecordBody(ride: Ride): HTMLElement {
  return el("div", { class: "detail-body" },
    el("div", { class: "detail-grid" },
      ...recordFields(ride as Record<string, unknown>, RIDE_LEAD, RIDE_HIDDEN),
      ...geoFields("Pickup", ride.pickupLocation),
      ...geoFields("Dropoff", ride.dropoffLocation),
    ),
    ride.pricingSnapshot
      ? recordSections("Fares", [ride.pricingSnapshot], "No fare breakdown on this ride.")
      : recordSections("Fares", [], "No fare breakdown on this ride."),
  );
}

export function openRide(ride: Ride, onDone: () => void): void {
  rideView.selected = ride;
  rideView.detailOpen = true;
  rideView.selectedError = null;
  const id = ride._id ?? ride.id ?? "";
  if (!id) {
    onDone();
    return;
  }
  loadRideById(id, onDone);
}

export function loadRideById(rideId: string, onDone: () => void): void {
  rideView.detailOpen = true;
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

  const active = rideView.active
    ? el("button", { class: "text-btn", type: "button" },
        el("strong", {}, "Active ride"),
        el("span", { class: "muted" }, ` ${address(rideView.active, "pickupLocation")} → ${address(rideView.active, "dropoffLocation")}`),
      )
    : el("p", { class: "muted" }, rideView.activeNote ?? "No active ride.");
  if (rideView.active) {
    active.addEventListener("click", () => openRide(rideView.active as Ride, onChange));
  }

  const table = el("div", { class: "table-wrap" },
    el("table", { class: "data-table" },
      el("thead", {},
        el("tr", {},
          el("th", {}, "Created"),
          el("th", {}, "Status"),
          el("th", {}, "Pickup"),
          el("th", {}, "Dropoff"),
          el("th", {}, "Rider"),
          el("th", {}, "Driver"),
          el("th", {}, "Fare"),
        ),
      ),
      el("tbody", {}, ...rideView.rides.map((ride) => rideRow(ride, onChange))),
    ),
  );

  const body = rideView.loading
    ? LoadingState("Loading rides...")
    : rideView.error
      ? ErrorState("Unable to load rides.", rideView.error, () => loadRides(onChange))
      : rideView.rides.length === 0
        ? EmptyState("No rides found.", "GET /ride/list returned no trips.")
        : table;

  const page = el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "All Rides"),
          el("p", { class: "muted" }, `${rideView.total} records · newest created first`),
        ),
        el("div", { class: "row-actions" }, userType, refresh),
      ),
      active,
      body,
    ),
  );

  if (rideView.detailOpen && rideView.selected) {
    const ride = rideView.selected;
    page.append(recordModal({
      title: address(ride, "pickupLocation"),
      titleId: "ride-detail-title",
      chips: [ride.status],
      loading: rideView.selectedLoading,
      loadingLabel: "Loading ride...",
      onClose: () => {
        rideView.detailOpen = false;
        onChange();
      },
      body: rideView.selectedError
        ? ErrorState("Unable to load ride.", rideView.selectedError)
        : rideRecordBody(ride),
    }));
  }
  return page;
}
