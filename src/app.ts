import { el } from "./utils/dom";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { ApiInspector, ConfirmDialog } from "./components/ApiInspector";
import { Explorer } from "./pages/Explorer";
import { ResourcePage, loadResource } from "./pages/resources";
import { EmptyState, ErrorState, LoadingState } from "./components/primitives";
import { navigate, store, type RouteName } from "./store/app.store";
import { environment } from "./config/environment";
import { storage } from "./utils/storage";
import { authService } from "./services/auth.service";
import { checkApiHealth } from "./services/health.service";
import { checkSafeGetEndpoints, executeEndpoint, getEndpointById } from "./services/endpoint.service";
import { pricingApi } from "./api/pricing.api";
import { DriversPage, loadDrivers, driverView } from "./pages/Drivers";
import { OverviewPage, loadOverview, overviewView } from "./pages/Overview";
import { VehiclesPage, loadVehicles, vehicleView } from "./pages/Vehicles";
import { RidesPage, loadRides, rideView } from "./pages/Rides";
import { isApiError, type ApiError, type ApiResponse } from "./types/api";
import type { ExecuteInput } from "./services/endpoint.service";

interface ResourceView<T> {
  loading: boolean;
  error: string | null;
  items: T[];
}

const resources = {
  drivers: { loading: false, error: null, items: [] } as ResourceView<Record<string, unknown>>,
  pricing: { loading: false, error: null, items: [] } as ResourceView<Record<string, unknown>>,
  rides: { loading: false, error: null, items: [] } as ResourceView<Record<string, unknown>>,
};

const inspectorCache: {
  sending: boolean;
  response?: ApiResponse<unknown>;
  error?: ApiError;
  pendingDestructive?: { id: string; input: ExecuteInput };
} = { sending: false };

async function refreshHealth(): Promise<void> {
  store.patch({ healthLoading: true });
  const health = await checkApiHealth();
  store.patch({ health, healthLoading: false });
}

async function runEndpoint(id: string, input: ExecuteInput): Promise<void> {
  const endpoint = getEndpointById(id);
  if (!endpoint) {
    return;
  }
  if (endpoint.destructive && !inspectorCache.pendingDestructive) {
    inspectorCache.pendingDestructive = { id, input };
    render();
    return;
  }
  inspectorCache.sending = true;
  store.setStatus(id, { state: "loading" });
  render();
  const result = await executeEndpoint(endpoint, input);
  inspectorCache.sending = false;
  inspectorCache.response = result.response;
  inspectorCache.error = result.error;
  store.setStatus(id, result.status);
  if (endpoint.destructive) {
    store.showToast({
      tone: result.ok ? "success" : "danger",
      message: result.ok ? `${endpoint.name} completed.` : result.error?.message ?? "Action failed.",
    });
  }
}

function openInspector(id: string): void {
  inspectorCache.response = undefined;
  inspectorCache.error = undefined;
  store.patch({ inspectorId: id });
}

function testFromList(id: string): void {
  const endpoint = getEndpointById(id);
  if (!endpoint) {
    return;
  }
  openInspector(id);
  const needsInput = endpoint.params.some((param) => param.required);
  if (!needsInput && endpoint.method === "GET") {
    void runEndpoint(id, { pathParams: {}, query: {}, headers: {} });
  }
}

function loginPage(): HTMLElement {
  const base = el("input", {
    class: "input",
    type: "url",
    name: "baseUrl",
    placeholder: "https://api.example.com",
    value: storage.getBaseUrlOverride() || environment.apiBaseUrl,
    "aria-label": "API base URL",
  }) as HTMLInputElement;
  const identifier = el("input", {
    class: "input",
    type: "text",
    name: "emailOrPhone",
    autocomplete: "username",
    placeholder: "admin@email.com",
    "aria-label": "Email or phone",
  }) as HTMLInputElement;
  const password = el("input", {
    class: "input",
    type: "password",
    name: "password",
    autocomplete: "current-password",
    "aria-label": "Password",
  }) as HTMLInputElement;
  const errorBox = el("div");
  const submit = el("button", { class: "btn btn-primary", type: "submit" }, "Sign in");
  const guest = el("button", { class: "btn", type: "button" }, "Open explorer without session");
  guest.addEventListener("click", () => {
    if (base.value.trim()) {
      storage.setBaseUrlOverride(base.value.trim());
    }
    store.patch({ authenticated: true, user: { email: "observer", role: "observer" } });
    navigate("overview");
    void refreshHealth();
  });

  const form = el("form", { class: "stack" },
    el("div", { class: "field" }, el("label", { for: "baseUrl" }, "API base URL"), base),
    el("div", { class: "field" }, el("label", { for: "emailOrPhone" }, "Email or phone"), identifier),
    el("div", { class: "field" }, el("label", { for: "password" }, "Password"), password),
    errorBox,
    submit,
    guest,
  );
  base.id = "baseUrl";
  identifier.id = "emailOrPhone";
  password.id = "password";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.replaceChildren();
    submit.textContent = "Signing in...";
    submit.disabled = true;
    if (base.value.trim()) {
      storage.setBaseUrlOverride(base.value.trim());
    }
    try {
      const result = await authService.login({
        emailOrPhone: identifier.value.trim(),
        password: password.value,
      });
      store.patch({ authenticated: true, user: result.user });
      navigate("overview");
      void refreshHealth();
    } catch (error) {
      const message = isApiError(error)
        ? error.message
        : "Unable to sign in. Confirm the API base URL and credentials.";
      errorBox.append(ErrorState("Sign-in failed", message));
      store.showToast({ tone: "danger", message: "Authentication failure." });
    } finally {
      submit.textContent = "Sign in";
      submit.disabled = false;
    }
  });

  return el("div", { class: "login-wrap" },
    el("section", { class: "login-card" },
      el("p", { class: "kicker" }, "Ryde"),
      el("h1", {}, "Admin"),
      el("p", { class: "muted" }, "Sign in to run riders, vehicles, and rides."),
      form,
      el("p", { class: "note", style: "margin-top:16px;" }, "Tokens are stored in session memory for this browser tab. Do not paste secrets into the endpoint inspector."),
    ),
  );
}

function settingsPage(): HTMLElement {
  const input = el("input", {
    class: "input",
    value: storage.getBaseUrlOverride() || environment.apiBaseUrl,
    "aria-label": "API base URL",
  }) as HTMLInputElement;
  const save = el("button", { class: "btn btn-primary", type: "button" }, "Save configuration");
  save.addEventListener("click", () => {
    storage.setBaseUrlOverride(input.value.trim());
    store.showToast({ tone: "success", message: "API configuration updated." });
    void refreshHealth();
    render();
  });
  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("h2", {}, "Settings"),
      el("p", { class: "muted", style: "margin:8px 0 16px;" }, `Environment: ${environment.appEnv}. Timeout: ${environment.requestTimeout}ms.`),
      el("div", { class: "field" }, el("label", {}, "API base URL"), input),
      el("p", { class: "note" }, "Never put API keys or JWTs in this file. Prefix and health path come from environment variables."),
      save,
    ),
  );
}

function healthPage(): HTMLElement {
  const health = store.get().health;
  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "panel-head" },
        el("h2", {}, "API Health"),
        el("button", { class: "btn", type: "button" }, store.get().healthLoading ? "Checking API..." : "Refresh"),
      ),
      store.get().healthLoading ? LoadingState("Checking API...") : null,
      health
        ? el("div", {},
            el("p", {}, health.message),
            el("p", { class: "muted" }, `Status code: ${health.statusCode ?? "—"}`),
            el("p", { class: "muted" }, `Duration: ${health.durationMs ?? "—"}ms`),
            health.error ? ErrorState("Health check failed", health.error.message, () => void refreshHealth()) : null,
          )
        : EmptyState("No health data yet.", "Run a refresh to check the API."),
    ),
  );
}

function bindRefresh(page: HTMLElement): HTMLElement {
  page.querySelector(".panel-head .btn")?.addEventListener("click", () => void refreshHealth());
  return page;
}

function resourceItem(item: Record<string, unknown>, onDelete?: () => void): HTMLElement {
  const pickup =
    item.pickupLocation && typeof item.pickupLocation === "object"
      ? (item.pickupLocation as { address?: string }).address
      : undefined;
  const title = String(pickup ?? item.name ?? item.email ?? item.plate ?? item._id ?? item.id ?? "Record");
  const subtitle = String(item.status ?? item.email ?? item._id ?? item.id ?? "");
  const row = el("div", { class: "resource-row" },
    el("div", {}, el("strong", {}, title), el("div", { class: "muted" }, subtitle)),
  );
  if (onDelete) {
    const button = el("button", { class: "btn btn-danger", type: "button" }, "Delete");
    button.addEventListener("click", onDelete);
    row.append(button);
  }
  return row;
}

function loadIfNeeded(route: RouteName): void {
  if (route === "overview" && !overviewView.loaded && !overviewView.loading) {
    loadOverview(render);
  }
  if (route === "drivers" && driverView.epoch !== store.get().ridersEpoch) {
    driverView.epoch = store.get().ridersEpoch;
    driverView.loaded = false;
  }
  if (route === "drivers" && !driverView.loaded && !driverView.loading) {
    loadDrivers(render);
  }
  if (route === "vehicles" && !vehicleView.loaded && !vehicleView.loading) {
    loadVehicles(render);
  }
  if (route === "pricing" && !resources.pricing.loading && resources.pricing.items.length === 0 && !resources.pricing.error) {
    loadResource(pricingApi.list, (next) => {
      resources.pricing = next;
      render();
    });
  }
  if (route === "rides" && !rideView.loaded && !rideView.loading) {
    loadRides(render);
  }
}

function pageFor(route: RouteName): HTMLElement {
  const explorerProps = {
    onOpen: openInspector,
    onTest: testFromList,
    onRefreshHealth: () => void refreshHealth(),
    onCheckGets: () => {
      void checkSafeGetEndpoints((id, status) => store.setStatus(id, status));
    },
  };
  switch (route) {
    case "overview":
      return OverviewPage(render);
    case "endpoints":
      return Explorer({ title: "Endpoint Explorer", ...explorerProps });
    case "health":
      return bindRefresh(healthPage());
    case "settings":
      return settingsPage();
    case "drivers":
      return DriversPage(render);
    case "vehicles":
      return VehiclesPage(render);
    case "pricing":
      return ResourcePage({
        title: "Pricing",
        emptyTitle: "No pricing configs found.",
        loadingMessage: "Loading pricing configs...",
        errorTitle: "Unable to load pricing configs.",
        ...resources.pricing,
        onRetry: () => loadResource(pricingApi.list, (next) => {
          resources.pricing = next;
          render();
        }),
        renderItem: (item) => resourceItem(item, () => {
          inspectorCache.pendingDestructive = {
            id: "pricing.delete",
            input: { pathParams: { id: String(item._id ?? item.id ?? "") }, query: {}, headers: {} },
          };
          render();
        }),
      });
    case "rides":
      return RidesPage(render);
    default:
      return Explorer({ title: "Endpoint Explorer", showStats: true, ...explorerProps });
  }
}

export function render(): void {
  const root = document.getElementById("app");
  if (!root) {
    return;
  }
  const active = document.activeElement;
  const restore =
    active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement
      ? { id: active.id, start: active.selectionStart, end: active.selectionEnd }
      : null;
  const state = store.get();
  root.replaceChildren();

  if (!state.authenticated || state.route === "login") {
    root.append(loginPage());
    if (state.toast) {
      root.append(el("div", { class: `toast ${state.toast.tone}`, role: "status" }, state.toast.message));
    }
    return;
  }

  loadIfNeeded(state.route);
  const shell = el("div", { class: "shell" });
  shell.append(Sidebar(state.route, state.sidebarOpen));
  const main = el("div", { class: "content" });
  main.append(Header({ title: state.route, health: state.health?.state, menuOpen: state.menuOpen }));
  main.append(pageFor(state.route));
  shell.append(main);
  root.append(shell);

  if (state.sidebarOpen) {
    const overlay = el("div", { class: "drawer-backdrop" });
    overlay.addEventListener("click", () => store.patch({ sidebarOpen: false }));
    root.append(overlay);
  }

  if (state.inspectorId) {
    const endpoint = getEndpointById(state.inspectorId);
    if (endpoint) {
      root.append(
        ApiInspector({
          endpoint,
          status: state.statuses[endpoint.id],
          lastResponse: inspectorCache.response,
          lastError: inspectorCache.error,
          sending: inspectorCache.sending,
          onClose: () => store.patch({ inspectorId: null }),
          onSend: (input) => void runEndpoint(endpoint.id, input),
        }),
      );
    }
  }

  if (inspectorCache.pendingDestructive) {
    const pending = inspectorCache.pendingDestructive;
    const endpoint = getEndpointById(pending.id);
    root.append(
      ConfirmDialog({
        title: endpoint?.name ?? "Delete",
        message: `Are you sure you want to ${endpoint?.name.toLowerCase() ?? "delete this record"}?`,
        confirmLabel: endpoint?.name ?? "Delete",
        onCancel: () => {
          inspectorCache.pendingDestructive = undefined;
          render();
        },
        onConfirm: () => {
          const current = inspectorCache.pendingDestructive;
          inspectorCache.pendingDestructive = undefined;
          if (current) {
            void runEndpoint(current.id, current.input);
          }
        },
      }),
    );
  }

  if (state.toast) {
    root.append(el("div", { class: `toast ${state.toast.tone}`, role: "status" }, state.toast.message));
  }

  if (restore?.id) {
    const next = document.getElementById(restore.id);
    if (next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement) {
      next.focus();
      if (restore.start !== null && restore.end !== null) {
        next.setSelectionRange(restore.start, restore.end);
      }
    }
  }
}

export function createApp(): void {
  authService.init(() => {
    store.patch({ authenticated: false, user: null });
    store.showToast({ tone: "danger", message: "Your session expired. Sign in again." });
    navigate("login");
  });
  store.subscribe(render);
  render();
  if (store.get().authenticated) {
    void refreshHealth();
  }
}
