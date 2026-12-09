import { el } from "../utils/dom";
import { EmptyState, ErrorState, LoadingState } from "../components/primitives";
import { extractArray } from "../utils/formatters";
import { isApiError } from "../types/api";

export function ResourcePage<T extends Record<string, unknown>>(options: {
  title: string;
  emptyTitle: string;
  loadingMessage: string;
  errorTitle: string;
  items: T[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  renderItem: (item: T) => HTMLElement;
}): HTMLElement {
  const body = options.loading
    ? LoadingState(options.loadingMessage)
    : options.error
      ? ErrorState(options.errorTitle, options.error, options.onRetry)
      : options.items.length
        ? el("div", { class: "resource-list" }, ...options.items.map(options.renderItem))
        : EmptyState(options.emptyTitle, "Nothing to display for this request.");

  const retry = el("button", { class: "btn", type: "button" }, "Retry");
  retry.addEventListener("click", options.onRetry);

  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("div", {},
          el("h2", {}, options.title),
          el("p", { class: "muted" }, `${options.items.length} records`),
        ),
        retry,
      ),
      body,
    ),
  );
}

export function loadResource<T extends Record<string, unknown>>(
  request: () => Promise<unknown>,
  onChange: (next: { loading: boolean; error: string | null; items: T[] }) => void,
): void {
  onChange({ loading: true, error: null, items: [] });
  request()
    .then((payload) => {
      const data = payload && typeof payload === "object" && "data" in payload
        ? (payload as { data: unknown }).data
        : payload;
      onChange({ loading: false, error: null, items: extractArray<T>(data) });
    })
    .catch((error: unknown) => {
      const normalized = isApiError(error)
        ? error
        : { status: 0, message: "Unable to load data." };
      const detail =
        normalized.status === 0
          ? `${normalized.message} Check the API base URL or server status.`
          : `${normalized.message} The API returned: ${normalized.status}.`;
      onChange({ loading: false, error: detail, items: [] });
    });
}
