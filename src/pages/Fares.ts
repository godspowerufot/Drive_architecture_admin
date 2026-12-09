import { el } from "../utils/dom";
import { EmptyState, ErrorState, LoadingState } from "../components/primitives";
import { isApiError } from "../types/api";
import type { FareBreakdown, FareDraft, FareProfile } from "../types/fare";
import { EMPTY_FARE_DRAFT, FARE_NUMBER_FIELDS } from "../types/fare";
import { fareCacheStatus, loadFareProfiles, saveFareProfile } from "../services/fare.service";
import { money, normalizeFareDraft, quoteFare } from "../utils/fare";

interface FarePageState {
  loading: boolean;
  saving: boolean;
  loaded: boolean;
  error: string | null;
  notice: string | null;
  profiles: FareProfile[];
  draft: FareDraft;
  distance: string;
  minutes: string;
  quote: FareBreakdown | null;
}

export const fareView: FarePageState = {
  loading: false,
  saving: false,
  loaded: false,
  error: null,
  notice: null,
  profiles: [],
  draft: { ...EMPTY_FARE_DRAFT },
  distance: "5.50",
  minutes: "0.00",
  quote: null,
};

function fail(error: unknown, fallback: string): string {
  if (isApiError(error)) {
    return error.status ? `${error.message} (${error.status})` : error.message;
  }
  return fallback;
}

export function loadFares(onDone: () => void, force = false): void {
  fareView.loading = true;
  fareView.error = null;
  onDone();
  loadFareProfiles(force)
    .then((profiles) => {
      fareView.profiles = profiles;
      fareView.notice = force ? "Rates reloaded from the database." : fareView.notice;
    })
    .catch((error: unknown) => {
      fareView.profiles = [];
      fareView.error = fail(error, "Unable to load fare rates.");
    })
    .finally(() => {
      fareView.loading = false;
      fareView.loaded = true;
      onDone();
    });
}

function cacheLabel(): string {
  const status = fareCacheStatus();
  if (status.ageMs === null) {
    return "No rates cached yet.";
  }
  const minutes = Math.max(0, Math.round(status.ageMs / 60000));
  return status.fresh
    ? `Active rates are cached in memory for 5 minutes. Last loaded ${minutes} min ago.`
    : "The in-memory rate cache expired. The next estimate reloads from the database.";
}

function textField(
  label: string,
  value: string,
  onInput: (value: string) => void,
  options: { maxLength?: number; hint?: string } = {},
): HTMLElement {
  const input = el("input", {
    class: "input",
    type: "text",
    value,
    maxlength: options.maxLength ? String(options.maxLength) : undefined,
    "aria-label": label,
    autocomplete: "off",
    spellcheck: "false",
  }) as HTMLInputElement;
  input.addEventListener("input", () => onInput(input.value));
  return el("div", { class: "field" },
    el("label", {}, label),
    input,
    options.hint ? el("p", { class: "note" }, options.hint) : null,
  );
}

function save(onDone: () => void): void {
  const normalized = normalizeFareDraft(fareView.draft);
  if ("error" in normalized) {
    fareView.notice = normalized.error;
    fareView.quote = null;
    onDone();
    return;
  }
  fareView.draft = normalized.value;
  fareView.saving = true;
  fareView.notice = null;
  onDone();
  saveFareProfile(normalized.value)
    .then((profiles) => {
      fareView.profiles = profiles;
      fareView.notice = `${normalized.value.vehicle_type} rates saved.`;
    })
    .catch((error: unknown) => {
      fareView.notice = fail(error, "Unable to save fare rates.");
    })
    .finally(() => {
      fareView.saving = false;
      onDone();
    });
}

function estimate(onDone: () => void): void {
  const selected = fareView.profiles.find((profile) => profile.vehicle_type === fareView.draft.vehicle_type.trim().toUpperCase());
  if (!selected) {
    fareView.quote = null;
    fareView.notice = "Save this vehicle type before estimating. The quote uses the stored rate.";
    onDone();
    return;
  }
  const quoted = quoteFare(selected, fareView.distance, fareView.minutes);
  if ("error" in quoted) {
    fareView.quote = null;
    fareView.notice = quoted.error;
    onDone();
    return;
  }
  fareView.quote = quoted.value;
  fareView.notice = null;
  onDone();
}

function line(label: string, amount: number, signed = ""): HTMLElement {
  const shown = signed === "-" ? `−${money(amount)}` : money(amount);
  return el("div", {}, el("span", {}, label), el("strong", {}, shown));
}

export function FaresPage(onDone: () => void): HTMLElement {
  const refresh = el("button", { class: "btn", type: "button" }, "Reload rates");
  refresh.addEventListener("click", () => loadFares(onDone, true));

  const list = fareView.loading
    ? LoadingState("Loading fare rates...")
    : fareView.error
      ? ErrorState("Unable to load fare rates.", fareView.error, () => loadFares(onDone, true))
      : fareView.profiles.length === 0
        ? EmptyState("No fare rates stored.", "Create a vehicle type below. Each value is saved with POST /config/create.")
        : el("div", { class: "resource-list" },
            ...fareView.profiles.map((profile) => {
              const row = el("button", { class: "resource-row", type: "button", style: "width:100%;text-align:left;" },
                el("div", {},
                  el("strong", {}, profile.vehicle_type),
                  el("div", { class: "muted" },
                    `Base ${profile.base_fare} · per km ${profile.rate_per_km} · surge ${profile.surge_factor}`,
                  ),
                ),
              );
              row.addEventListener("click", () => {
                fareView.draft = {
                  vehicle_type: profile.vehicle_type,
                  base_fare: profile.base_fare,
                  rate_per_km: profile.rate_per_km,
                  surge_factor: profile.surge_factor,
                  waiting_cost: profile.waiting_cost,
                  fees_and_tolls: profile.fees_and_tolls,
                  promo_discount: profile.promo_discount,
                  remarks: profile.remarks,
                };
                fareView.quote = null;
                onDone();
              });
              return row;
            }),
          );

  const form = el("form", { class: "stack" },
    el("div", { class: "form-grid" },
      textField("Vehicle type", fareView.draft.vehicle_type, (value) => {
        fareView.draft.vehicle_type = value;
      }, { hint: "Letters and numbers only. Example: KEKE" }),
      ...FARE_NUMBER_FIELDS.map((field) => textField(field.replaceAll("_", " "), fareView.draft[field], (value) => {
        fareView.draft[field] = value;
      }, { hint: "Number, max 2 decimal places" })),
      textField("Remarks", fareView.draft.remarks, (value) => {
        fareView.draft.remarks = value;
      }, { maxLength: 20, hint: "20 characters maximum" }),
    ),
    el("button", {
      class: "btn btn-primary",
      type: "submit",
      disabled: fareView.saving ? true : undefined,
    }, fareView.saving ? "Saving..." : "Save rates"),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    save(onDone);
  });

  const distance = textField("Distance (km)", fareView.distance, (value) => {
    fareView.distance = value;
  });
  const minutes = textField("Minutes waited", fareView.minutes, (value) => {
    fareView.minutes = value;
  });
  const estimateButton = el("button", { class: "btn btn-primary", type: "button" }, "Estimate fare");
  estimateButton.addEventListener("click", () => estimate(onDone));

  const quote = fareView.quote
    ? el("div", {},
        el("p", { class: "fare-total" }, money(fareView.quote.total)),
        el("div", { class: "fare-lines" },
          line("Base fare", fareView.quote.base_fare),
          line("Rate per km × distance × surge", fareView.quote.distance_charge),
          line("Waiting cost × minutes", fareView.quote.waiting_charge),
          line("Fees and tolls", fareView.quote.fees_and_tolls),
          line("Promo discount", fareView.quote.promo_discount, "-"),
        ),
      )
    : el("p", { class: "muted" }, "Choose a saved vehicle type, enter distance and wait time, then estimate.");

  return el("div", { class: "page fare-layout" },
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "Fare rates"),
          el("p", { class: "muted" }, `${fareView.profiles.length} vehicle types · GET /config/all`),
        ),
        refresh,
      ),
      el("p", { class: "note" }, cacheLabel()),
      fareView.notice ? el("p", { class: "note" }, fareView.notice) : null,
      list,
    ),
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "Adjust rates"),
          el("p", { class: "muted" }, "POST /config/create and PATCH /config/:id/field/value"),
        ),
      ),
      form,
    ),
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, "Fare estimate"),
          el("p", { class: "muted" }, "base + (rate per km × distance × surge) + (waiting × minutes) + fees − promo"),
        ),
      ),
      el("div", { class: "form-grid" }, distance, minutes),
      el("div", { style: "margin-top:12px;" }, estimateButton),
      quote,
    ),
  );
}
