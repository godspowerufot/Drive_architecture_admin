import { el } from "../utils/dom";
import { LoadingState } from "./primitives";

const FIELD_LABELS: Record<string, string> = {
  _id: "ID",
  id: "ID",
  userId: "User ID",
  riderId: "Rider ID",
  driverId: "Driver ID",
  vehicleId: "Vehicle ID",
  status: "Status",
  availability: "Availability",
  rating: "Rating",
  totalRides: "Total rides",
  acceptanceRate: "Acceptance rate",
  cancellationRate: "Cancellation rate",
  earningsToDate: "Earnings to date",
  licenseNumber: "License number",
  licenseExpiryDate: "License expiry",
  backgroundCheckStatus: "Background check",
  backgroundCheckCompletedAt: "Background check completed",
  verifiedAt: "Verified at",
  deletedAt: "Deleted at",
  locationUpdatedAt: "Location updated",
  createdAt: "Created",
  updatedAt: "Updated",
  requestedAt: "Requested",
  acceptedAt: "Accepted",
  arrivedAt: "Arrived",
  startedAt: "Started",
  completedAt: "Completed",
  cancelledAt: "Cancelled",
  cancellationReason: "Cancellation reason",
  cancellationNote: "Cancellation note",
  paymentId: "Payment ID",
  promoId: "Promo ID",
  actualDistance: "Actual distance",
  actualDuration: "Actual duration",
  finalFare: "Final fare",
  email: "Email",
  name: "Name",
  phoneNumber: "Phone",
  type: "Type",
  url: "Document URL",
  uploadedAt: "Uploaded",
  rejectedAt: "Rejected at",
  rejectionReason: "Rejection reason",
  make: "Make",
  model: "Model",
  year: "Year",
  color: "Color",
  plateNumber: "Plate number",
  registrationNumber: "Registration number",
  insuranceNumber: "Insurance number",
  insuranceExpiryDate: "Insurance expiry",
  seatingCapacity: "Seating capacity",
  vehicleType: "Vehicle type",
  baseFare: "Base fare",
  distanceFare: "Distance fare",
  timeFare: "Time fare",
  surgeFare: "Surge fare",
  totalFare: "Total fare",
  estimatedDistance: "Estimated distance",
  estimatedDuration: "Estimated duration",
  currency: "Currency",
  address: "Address",
};

const DEFAULT_HIDDEN = new Set(["__v", "password", "authorizationToken"]);

export function createdTime(record: object): number {
  const value = "createdAt" in record ? record.createdAt : undefined;
  const time = Date.parse(String(value ?? ""));
  return Number.isNaN(time) ? 0 : time;
}

export function sortByCreatedNewest<T extends object>(items: T[]): T[] {
  return [...items].sort((left, right) => createdTime(right) - createdTime(left));
}

export function fieldLabel(key: string): string {
  if (FIELD_LABELS[key]) {
    return FIELD_LABELS[key];
  }
  const spaced = key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function displayScalar(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (typeof value === "number") {
    if (key.toLowerCase().includes("rate")) {
      return `${value}%`;
    }
    if (key.toLowerCase().includes("earning") || key.toLowerCase().includes("fare")) {
      return value.toFixed(2);
    }
    return String(value);
  }
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        return new Intl.DateTimeFormat("en-GB", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(date);
      }
    }
    return value;
  }
  return "—";
}

function detailField(label: string, value: string): HTMLElement {
  return el("div", { class: "detail-field" },
    el("span", {}, label),
    el("strong", {}, value),
  );
}

export function recordFields(
  record: Record<string, unknown>,
  preferred: string[],
  hidden: ReadonlySet<string> = DEFAULT_HIDDEN,
): HTMLElement[] {
  const used = new Set<string>();
  const nodes: HTMLElement[] = [];
  const push = (key: string): void => {
    if (used.has(key) || hidden.has(key) || !(key in record)) {
      return;
    }
    const value = record[key];
    if (value !== null && typeof value === "object") {
      return;
    }
    used.add(key);
    nodes.push(detailField(fieldLabel(key), displayScalar(key, value)));
  };
  for (const key of preferred) {
    push(key);
  }
  for (const key of Object.keys(record)) {
    push(key);
  }
  return nodes;
}

export function geoFields(label: string, point: { address?: string; coordinates?: [number, number] } | null | undefined): HTMLElement[] {
  if (!point) {
    return [detailField(label, "—")];
  }
  const [longitude, latitude] = point.coordinates ?? [];
  return [
    detailField(`${label} address`, point.address?.trim() || "—"),
    detailField(`${label} latitude`, latitude === undefined ? "—" : String(latitude)),
    detailField(`${label} longitude`, longitude === undefined ? "—" : String(longitude)),
  ];
}

export function recordSections(title: string, items: unknown[], empty: string): HTMLElement {
  const records = items.filter((item): item is Record<string, unknown> => {
    return Boolean(item) && typeof item === "object" && !Array.isArray(item);
  });
  const singular = title.endsWith("s") ? title.slice(0, -1) : title;
  return el("section", { class: "detail-section" },
    el("h3", {}, title),
    records.length === 0
      ? el("p", { class: "muted" }, empty)
      : el("div", { class: "detail-stack" },
          ...records.map((record, index) => el("div", { class: "detail-block" },
            el("p", { class: "detail-block-title" }, records.length === 1 ? singular : `${singular} ${index + 1}`),
            el("div", { class: "detail-grid" }, ...recordFields(record, Object.keys(FIELD_LABELS))),
          )),
        ),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function recordView(value: unknown): HTMLElement {
  if (Array.isArray(value)) {
    if (value.every((item) => isRecord(item))) {
      return recordSections("Records", sortByCreatedNewest(value), "No records in this response.");
    }
    return el("div", { class: "detail-grid" },
      ...value.map((item, index) => el("div", { class: "detail-field" },
        el("span", {}, `Item ${index + 1}`),
        el("strong", {}, displayScalar("value", item)),
      )),
    );
  }
  if (!isRecord(value)) {
    return el("p", {}, displayScalar("value", value));
  }
  const nested = Object.entries(value).filter(([, child]) => child !== null && typeof child === "object");
  const scalars = recordFields(value, Object.keys(value));
  return el("div", { class: "detail-body" },
    scalars.length
      ? el("div", { class: "detail-grid" }, ...scalars)
      : nested.length
        ? null
        : el("p", { class: "muted" }, "No fields in this response."),
    ...nested.map(([key, child]) => {
      if (Array.isArray(child) && child.every((item) => isRecord(item))) {
        return recordSections(fieldLabel(key), sortByCreatedNewest(child), `No ${fieldLabel(key).toLowerCase()}.`);
      }
      if (isRecord(child)) {
        return el("section", { class: "detail-section" },
          el("h3", {}, fieldLabel(key)),
          el("div", { class: "detail-grid" }, ...recordFields(child, Object.keys(child))),
        );
      }
      return el("section", { class: "detail-section" },
        el("h3", {}, fieldLabel(key)),
        recordView(child),
      );
    }),
  );
}

export function statusChip(status: string | undefined): HTMLElement {
  const raw = status ?? "—";
  const key = raw.toUpperCase();
  const tone = key === "VERIFIED" || key === "ONLINE" || key === "COMPLETED"
    ? "ok"
    : key.includes("PENDING") || key === "REQUESTED" || key === "ACCEPTED" || key === "ARRIVED" || key === "IN_PROGRESS"
      ? "wait"
      : key === "REJECTED" || key.includes("CANCEL") || key === "SUSPENDED"
        ? "bad"
        : "";
  return el("span", { class: `chip ${tone}` }, raw.split("_").join(" "));
}

export function recordModal(options: {
  title: string;
  titleId: string;
  chips: Array<string | undefined>;
  loading: boolean;
  loadingLabel: string;
  body: HTMLElement;
  onClose: () => void;
}): HTMLElement {
  const closeButton = el("button", { class: "btn", type: "button" }, "Close");
  closeButton.addEventListener("click", options.onClose);
  const backdrop = el("div", {
    class: "dialog-backdrop",
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": options.titleId,
  },
    el("div", { class: "dialog driver-modal" },
      el("div", { class: "driver-modal-head" },
        el("div", {},
          el("h2", { id: options.titleId }, options.title),
          el("div", { class: "detail-chips" }, ...options.chips.map((chip) => statusChip(chip))),
        ),
        closeButton,
      ),
      options.loading ? LoadingState(options.loadingLabel) : options.body,
    ),
  );
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      options.onClose();
    }
  });
  backdrop.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      options.onClose();
    }
  });
  queueMicrotask(() => closeButton.focus());
  return backdrop;
}
