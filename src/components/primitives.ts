import { el } from "../utils/dom";
import { statusLabel } from "../utils/status";
import type { EndpointState } from "../types/endpoint";

export function MethodBadge(method: string): HTMLSpanElement {
  return el("span", { class: `method ${method}`, "aria-label": `HTTP method ${method}` }, method);
}

export function StatusBadge(state: EndpointState): HTMLSpanElement {
  const label = statusLabel(state);
  const tone = state === "unknown" ? "unknown" : state;
  const dotTone = state === "operational" ? "ok" : state === "failed" ? "bad" : state === "degraded" ? "warn" : "";
  return el(
    "span",
    { class: `status ${tone}`, "aria-label": `Status ${label}` },
    el("span", { class: `dot ${dotTone}`, "aria-hidden": "true" }),
    label,
  );
}

export function StatCard(label: string, value: string, hint?: string): HTMLElement {
  return el(
    "article",
    { class: "stat-card" },
    el("span", {}, label),
    el("strong", {}, value),
    hint ? el("span", {}, hint) : null,
  );
}

export function EmptyState(title: string, detail: string): HTMLElement {
  return el("div", { class: "empty", role: "status" }, el("strong", {}, title), el("p", {}, detail));
}

export function LoadingState(message: string): HTMLElement {
  return el(
    "div",
    { class: "loading-state", role: "status", "aria-live": "polite" },
    el("p", {}, message),
    el("div", { class: "skeleton", style: "margin:12px auto;max-width:240px;" }),
  );
}

export function ErrorState(title: string, detail: string, onRetry?: () => void): HTMLElement {
  const wrap = el("div", { class: "error-state", role: "alert" }, el("strong", {}, title), el("p", {}, detail));
  if (onRetry) {
    const button = el("button", { class: "btn", type: "button" }, "Retry");
    button.addEventListener("click", onRetry);
    wrap.append(button);
  }
  return wrap;
}

export function SearchInput(value: string, onInput: (value: string) => void): HTMLInputElement {
  const input = el("input", {
    id: "endpoint-search",
    class: "input",
    type: "search",
    placeholder: "Search endpoints",
    "aria-label": "Search endpoints",
    value,
  });
  input.addEventListener("input", () => onInput(input.value));
  return input;
}
