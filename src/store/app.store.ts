import type { User } from "../types/auth";
import type { EndpointStatus } from "../types/endpoint";
import type { HealthResult } from "../services/health.service";
import { environment } from "../config/environment";
import { storage } from "../utils/storage";
import { authService } from "../services/auth.service";

export type RouteName =
  | "login"
  | "overview"
  | "endpoints"
  | "drivers"
  | "vehicles"
  | "pricing"
  | "rides"
  | "health"
  | "settings";

export interface Toast {
  tone: "info" | "danger" | "success";
  message: string;
}

export interface Filters {
  search: string;
  domain: string;
  method: string;
  status: string;
}

export interface AppState {
  route: RouteName;
  sidebarOpen: boolean;
  user: User | null;
  authenticated: boolean;
  inspectorId: string | null;
  filters: Filters;
  statuses: Record<string, EndpointStatus>;
  health: HealthResult | null;
  healthLoading: boolean;
  toast: Toast | null;
  menuOpen: boolean;
  ridersEpoch: number;
}

type Listener = () => void;

const listeners = new Set<Listener>();

const state: AppState = {
  route: "overview",
  sidebarOpen: false,
  user: null,
  authenticated: authService.isAuthenticated(),
  inspectorId: null,
  filters: { search: "", domain: "all", method: "all", status: "all" },
  statuses: {},
  health: null,
  healthLoading: false,
  toast: null,
  menuOpen: false,
  ridersEpoch: 0,
};

export const store = {
  get(): AppState {
    return state;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  patch(partial: Partial<AppState>): void {
    Object.assign(state, partial);
    listeners.forEach((listener) => listener());
  },

  setStatus(id: string, status: EndpointStatus): void {
    state.statuses = { ...state.statuses, [id]: status };
    listeners.forEach((listener) => listener());
  },

  showToast(toast: Toast): void {
    state.toast = toast;
    listeners.forEach((listener) => listener());
    window.setTimeout(() => {
      if (state.toast === toast) {
        state.toast = null;
        listeners.forEach((listener) => listener());
      }
    }, 4200);
  },
};

export function currentBaseUrl(): string {
  return storage.getBaseUrlOverride() || environment.apiBaseUrl;
}

export const ROUTES: Record<RouteName, string> = {
  login: "/login",
  overview: "/",
  endpoints: "/endpoints",
  drivers: "/drivers",
  vehicles: "/vehicles",
  pricing: "/pricing",
  rides: "/rides",
  health: "/health",
  settings: "/settings",
};

export function pathToRoute(pathname: string): RouteName {
  const map: Record<string, RouteName> = {
    "/login": "login",
    "/": "overview",
    "/endpoints": "endpoints",
    "/drivers": "drivers",
    "/vehicles": "vehicles",
    "/pricing": "pricing",
    "/rides": "rides",
    "/health": "health",
    "/settings": "settings",
  };
  return map[pathname] ?? "overview";
}

export function navigate(route: RouteName): void {
  const path = ROUTES[route];
  if (window.location.pathname !== path) {
    window.history.pushState({}, "", path);
  }
  store.patch({ route, sidebarOpen: false, menuOpen: false });
}
