import { el } from "../utils/dom";
import { environment, displayHost } from "../config/environment";
import { currentBaseUrl, navigate, store, type RouteName } from "../store/app.store";
import { authService } from "../services/auth.service";
import type { HealthState } from "../services/health.service";

function envLabel(): string {
  const map = {
    development: "Development",
    staging: "Staging",
    production: "Production",
  } as const;
  return map[environment.appEnv];
}

const TITLES: Record<RouteName, string> = {
  login: "Sign in",
  overview: "Home",
  endpoints: "API",
  drivers: "Riders",
  vehicles: "Vehicles",
  pricing: "Pricing",
  rides: "Rides",
  health: "Health",
  settings: "Settings",
};

export function Header(options: {
  title: RouteName;
  health?: HealthState;
  menuOpen: boolean;
}): HTMLElement {
  const menuBtn = el("button", { class: "icon-btn menu-btn", type: "button", "aria-label": "Open menu" }, "☰");
  menuBtn.addEventListener("click", () => store.patch({ sidebarOpen: true }));

  const avatar = el("button", { class: "avatar-btn", type: "button", "aria-haspopup": "menu", "aria-expanded": String(options.menuOpen) }, "A");
  avatar.addEventListener("click", () => store.patch({ menuOpen: !store.get().menuOpen }));

  const header = el(
    "header",
    { class: "header" },
    el("div", { style: "display:flex;align-items:center;gap:10px;" },
      menuBtn,
      el("div", { class: "header-copy" },
        el("h1", {}, TITLES[options.title]),
      ),
    ),
    el("div", { class: "header-actions" },
      el("span", { class: "env-pill" },
        el("span", { class: `dot ${environment.appEnv === "production" ? "ok" : "warn"}`, "aria-hidden": "true" }),
        envLabel(),
        el("span", { class: "host muted" }, displayHost(currentBaseUrl())),
      ),
      el("span", { class: "conn-pill" },
        el("span", {
          class: `dot ${options.health === "healthy" ? "ok" : options.health === "unhealthy" ? "bad" : ""}`,
          "aria-hidden": "true",
        }),
        options.health === "healthy" ? "Connected" : options.health === "checking" ? "Checking" : options.health === "unhealthy" ? "Offline" : "Unknown",
      ),
      avatar,
    ),
  );

  if (options.menuOpen) {
    const menu = el("div", { class: "menu", role: "menu" },
      el("button", { type: "button", role: "menuitem" }, "Settings"),
      el("button", { type: "button", role: "menuitem" }, "Logout"),
    );
    const [settingsBtn, logoutBtn] = Array.from(menu.querySelectorAll("button"));
    settingsBtn?.addEventListener("click", () => navigate("settings"));
    logoutBtn?.addEventListener("click", () => {
      authService.logout();
      store.patch({ authenticated: false, user: null, menuOpen: false });
      navigate("login");
    });
    header.append(menu);
  }
  return header;
}
