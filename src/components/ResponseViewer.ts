import { el } from "../utils/dom";
import { prettyJson } from "../utils/formatters";
import { httpStatusLabel } from "../utils/status";
import { formatMs } from "../utils/time";
import type { ApiError, ApiResponse } from "../types/api";

export function ResponseViewer(response?: ApiResponse<unknown>, error?: ApiError): HTMLElement {
  if (!response && !error) {
    return el("p", { class: "muted" }, "No response yet. Send a request to inspect the result.");
  }
  if (error && !response) {
    const code = error.status ? `${error.status} ${httpStatusLabel(error.status)}`.trim() : "Network error";
    return el(
      "div",
      { class: "section" },
      el("h3", {}, "Error"),
      el("div", { class: "banner error" }, code, " — ", error.message),
      error.requestId ? el("p", { class: "note" }, "Request ID: ", error.requestId) : null,
      error.durationMs !== undefined ? el("p", { class: "note" }, "Time: ", formatMs(error.durationMs)) : null,
      el("pre", { class: "json" }, prettyJson(error.details ?? { message: error.message })),
    );
  }
  if (!response) {
    return el("p", { class: "muted" }, "Empty response.");
  }
  const ok = response.status < 400;
  return el(
    "div",
    { class: "section" },
    el("h3", {}, "Response"),
    el(
      "p",
      {},
      ok ? "✓ " : "× ",
      `${response.status} ${response.statusText || httpStatusLabel(response.status)} · ${formatMs(response.durationMs)}`,
    ),
    response.requestId ? el("p", { class: "note" }, "Request ID: ", response.requestId) : null,
    el("pre", { class: "json" }, prettyJson(response.data)),
  );
}
