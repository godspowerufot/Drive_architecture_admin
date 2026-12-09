import { el } from "../utils/dom";
import type { EndpointDefinition, EndpointStatus } from "../types/endpoint";
import { DOMAIN_LABELS } from "../types/endpoint";
import { MethodBadge, StatusBadge } from "./primitives";
import { formatMs, formatTime } from "../utils/time";

function actionLabel(status?: EndpointStatus): string {
  if (status?.state === "loading") {
    return "Testing...";
  }
  if (status?.statusCode && status.state !== "unknown") {
    const mark = status.state === "failed" ? "×" : "✓";
    return `${mark} ${status.statusCode}`;
  }
  return "Test";
}

export function EndpointRow(
  endpoint: EndpointDefinition,
  status: EndpointStatus | undefined,
  onOpen: () => void,
  onTest: () => void,
): HTMLTableRowElement {
  const test = el("button", { class: "btn", type: "button" }, actionLabel(status));
  test.addEventListener("click", (event) => {
    event.stopPropagation();
    onTest();
  });
  const row = el(
    "tr",
    {},
    el("td", {}, MethodBadge(endpoint.method)),
    el("td", {},
      el("div", {}, endpoint.name),
      el("div", { class: "path" }, endpoint.path),
    ),
    el("td", {}, DOMAIN_LABELS[endpoint.domain]),
    el("td", {}, StatusBadge(status?.state ?? "unknown")),
    el("td", {}, formatMs(status?.responseTime)),
    el("td", {}, formatTime(status?.checkedAt)),
    el("td", {}, test),
  );
  row.addEventListener("click", onOpen);
  row.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen();
    }
  });
  row.tabIndex = 0;
  return row;
}

export function EndpointCard(
  endpoint: EndpointDefinition,
  status: EndpointStatus | undefined,
  onOpen: () => void,
  onTest: () => void,
): HTMLElement {
  const test = el("button", { class: "btn btn-primary", type: "button" }, actionLabel(status));
  test.addEventListener("click", (event) => {
    event.stopPropagation();
    onTest();
  });
  const card = el(
    "article",
    { class: "endpoint-card" },
    el("div", { class: "endpoint-card-top" }, MethodBadge(endpoint.method), StatusBadge(status?.state ?? "unknown")),
    el("strong", {}, endpoint.name),
    el("div", { class: "path" }, endpoint.path),
    el("div", { class: "muted" }, DOMAIN_LABELS[endpoint.domain], " · ", formatMs(status?.responseTime)),
    test,
  );
  card.addEventListener("click", onOpen);
  return card;
}

export function EndpointTable(
  endpoints: EndpointDefinition[],
  statuses: Record<string, EndpointStatus>,
  onOpen: (id: string) => void,
  onTest: (id: string) => void,
): HTMLElement {
  const table = el(
    "table",
    { class: "endpoints" },
    el("thead", {},
      el("tr", {},
        el("th", {}, "Method"),
        el("th", {}, "Endpoint"),
        el("th", {}, "Domain"),
        el("th", {}, "Status"),
        el("th", {}, "Response"),
        el("th", {}, "Last Checked"),
        el("th", {}, "Action"),
      ),
    ),
    el("tbody", {},
      ...endpoints.map((item) =>
        EndpointRow(item, statuses[item.id], () => onOpen(item.id), () => onTest(item.id)),
      ),
    ),
  );
  const cards = el(
    "div",
    { class: "endpoint-cards" },
    ...endpoints.map((item) =>
      EndpointCard(item, statuses[item.id], () => onOpen(item.id), () => onTest(item.id)),
    ),
  );
  return el("div", {}, el("div", { class: "table-wrap" }, table), cards);
}
