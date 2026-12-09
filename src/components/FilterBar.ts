import { el } from "../utils/dom";
import { DOMAIN_LABELS } from "../types/endpoint";
import { SearchInput } from "./primitives";

export function FilterBar(options: {
  search: string;
  domain: string;
  method: string;
  status: string;
  onSearch: (value: string) => void;
  onDomain: (value: string) => void;
  onMethod: (value: string) => void;
  onStatus: (value: string) => void;
  onRefresh: () => void;
  onCheckGets: () => void;
}): HTMLElement {
  const domain = el("select", { class: "select", "aria-label": "Filter by domain" }, 
    el("option", { value: "all" }, "All Domains"),
    ...Object.entries(DOMAIN_LABELS).map(([value, label]) =>
      el("option", { value }, label),
    ),
  );
  domain.value = options.domain;

  const method = el("select", { class: "select", "aria-label": "Filter by HTTP method" },
    el("option", { value: "all" }, "All Methods"),
    ...["GET", "POST", "PUT", "PATCH", "DELETE"].map((item) => el("option", { value: item }, item)),
  );
  method.value = options.method;

  const status = el("select", { class: "select", "aria-label": "Filter by status" },
    el("option", { value: "all" }, "All Status"),
    el("option", { value: "operational" }, "Operational"),
    el("option", { value: "degraded" }, "Degraded"),
    el("option", { value: "failed" }, "Failed"),
    el("option", { value: "unknown" }, "Not Checked"),
  );
  status.value = options.status;

  domain.addEventListener("change", () => options.onDomain(domain.value));
  method.addEventListener("change", () => options.onMethod(method.value));
  status.addEventListener("change", () => options.onStatus(status.value));

  const refresh = el("button", { class: "btn", type: "button" }, "Refresh");
  refresh.addEventListener("click", options.onRefresh);

  const checkGets = el("button", { class: "btn", type: "button" }, "Check GET APIs");
  checkGets.addEventListener("click", options.onCheckGets);

  return el(
    "div",
    { class: "filters" },
    SearchInput(options.search, options.onSearch),
    domain,
    method,
    status,
    refresh,
    checkGets,
  );
}
