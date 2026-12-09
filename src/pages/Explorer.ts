import { el } from "../utils/dom";
import { FilterBar } from "../components/FilterBar";
import { EndpointTable } from "../components/EndpointTable";
import { EmptyState, StatCard } from "../components/primitives";
import { ENDPOINTS } from "../api/endpoints";
import { store, currentBaseUrl } from "../store/app.store";
import { displayHost } from "../config/environment";
import { relativeTime } from "../utils/time";
import { debounce } from "../utils/formatters";

let searchDraft: string | null = null;
const applySearch = debounce((search: string) => {
  store.patch({ filters: { ...store.get().filters, search } });
}, 250);
import type { EndpointDefinition, EndpointStatus } from "../types/endpoint";

function matches(endpoint: EndpointDefinition, search: string, domain: string, method: string, status: string, statuses: Record<string, EndpointStatus>): boolean {
  const q = search.trim().toLowerCase();
  const hay = `${endpoint.name} ${endpoint.path} ${endpoint.domain} ${endpoint.method}`.toLowerCase();
  if (q && !hay.includes(q)) {
    return false;
  }
  if (domain !== "all" && endpoint.domain !== domain) {
    return false;
  }
  if (method !== "all" && endpoint.method !== method) {
    return false;
  }
  const state = statuses[endpoint.id]?.state ?? "unknown";
  if (status !== "all" && state !== status) {
    return false;
  }
  return true;
}

export function Explorer(options: {
  title: string;
  showStats?: boolean;
  onOpen: (id: string) => void;
  onTest: (id: string) => void;
  onRefreshHealth: () => void;
  onCheckGets: () => void;
}): HTMLElement {
  const state = store.get();
  if (searchDraft === null) {
    searchDraft = state.filters.search;
  }
  const filtered = ENDPOINTS.filter((item) =>
    matches(item, state.filters.search, state.filters.domain, state.filters.method, state.filters.status, state.statuses),
  );
  const operational = Object.values(state.statuses).filter((item) => item.state === "operational").length;
  const failed = Object.values(state.statuses).filter((item) => item.state === "failed").length;
  const apiStatus = state.health?.state === "healthy" ? "Healthy" : state.health?.state === "unhealthy" ? "Unhealthy" : "Unknown";

  const root = el("div", { class: "page" });

  if (options.showStats) {
    const refresh = el("button", { class: "btn", type: "button" }, state.healthLoading ? "Checking API..." : "Refresh");
    refresh.addEventListener("click", options.onRefreshHealth);
    root.append(
      el("section", { class: "panel" },
        el("div", { class: "panel-head" },
          el("div", {},
            el("h2", {}, "API Health"),
            el("p", { class: "muted" },
              el("span", { class: `dot ${state.health?.state === "healthy" ? "ok" : state.health?.state === "unhealthy" ? "bad" : ""}`, "aria-hidden": "true" }),
              " ",
              state.health?.message ?? "Not checked yet",
            ),
          ),
          refresh,
        ),
        el("div", { class: "health-row" },
          el("div", {}, el("div", { class: "muted" }, "Status"), el("strong", {}, apiStatus)),
          el("div", {}, el("div", { class: "muted" }, "Base URL"), el("strong", {}, displayHost(currentBaseUrl()))),
          el("div", {}, el("div", { class: "muted" }, "Last checked"), el("strong", {}, relativeTime(state.health?.checkedAt))),
        ),
      ),
      el("section", { class: "stats" },
        StatCard("API Status", apiStatus),
        StatCard("Total Endpoints", String(ENDPOINTS.length)),
        StatCard("Operational", String(operational)),
        StatCard("Failed", String(failed)),
      ),
    );
  }

  root.append(
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, options.title),
          el("p", { class: "muted" }, `${filtered.length} endpoints`),
        ),
      ),
      FilterBar({
        ...state.filters,
        search: searchDraft ?? state.filters.search,
        onSearch: (search) => {
          searchDraft = search;
          applySearch(search);
        },
        onDomain: (domain) => store.patch({ filters: { ...store.get().filters, domain } }),
        onMethod: (method) => store.patch({ filters: { ...store.get().filters, method } }),
        onStatus: (status) => store.patch({ filters: { ...store.get().filters, status } }),
        onRefresh: options.onRefreshHealth,
        onCheckGets: options.onCheckGets,
      }),
      filtered.length
        ? EndpointTable(filtered, state.statuses, options.onOpen, options.onTest)
        : EmptyState("No endpoints found.", "Try changing your filters."),
    ),
  );
  return root;
}
