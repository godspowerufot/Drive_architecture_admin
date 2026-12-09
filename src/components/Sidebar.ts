import { el } from "../utils/dom";
import { navigate, store, type RouteName } from "../store/app.store";
import { authService } from "../services/auth.service";

const NAV: Array<{ href: string; route: RouteName; label: string; group: "main" | "system" }> = [
  { href: "/", route: "overview", label: "Home", group: "main" },
  { href: "/drivers", route: "drivers", label: "Riders", group: "main" },
  { href: "/vehicles", route: "vehicles", label: "Vehicles", group: "main" },
  { href: "/rides", route: "rides", label: "Rides", group: "main" },
  { href: "/pricing", route: "pricing", label: "Pricing", group: "main" },
  { href: "/endpoints", route: "endpoints", label: "API", group: "system" },
  { href: "/health", route: "health", label: "Health", group: "system" },
  { href: "/settings", route: "settings", label: "Settings", group: "system" },
];

export function Sidebar(current: RouteName, open: boolean): HTMLElement {
  const aside = el("aside", { class: `sidebar${open ? " open" : ""}`, "aria-label": "Primary" });
  aside.append(
    el("div", { class: "brand" }, el("strong", {}, "Ryde"), el("span", {}, "Admin")),
  );

  const renderGroup = (group: "main" | "system", label: string): void => {
    aside.append(el("div", { class: "nav-label" }, label));
    const nav = el("nav", { class: "nav-group" });
    for (const item of NAV.filter((entry) => entry.group === group)) {
      nav.append(
        el("a", {
          href: item.href,
          class: `nav-link${current === item.route ? " active" : ""}`,
          "data-link": "true",
          "aria-current": current === item.route ? "page" : undefined,
        }, item.label),
      );
    }
    aside.append(nav);
  };

  renderGroup("main", "Workspace");
  aside.append(el("div", { class: "nav-divider" }));
  renderGroup("system", "System");

  const logout = el("button", { class: "btn", type: "button", style: "margin-top:auto;" }, "Logout");
  logout.addEventListener("click", () => {
    authService.logout();
    store.patch({ authenticated: false, user: null });
    navigate("login");
  });
  aside.append(logout);
  return aside;
}
