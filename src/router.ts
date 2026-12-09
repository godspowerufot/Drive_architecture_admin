import { navigate, pathToRoute, store } from "./store/app.store";
import { authService } from "./services/auth.service";

export function initRouter(): void {
  const sync = (): void => {
    const route = pathToRoute(window.location.pathname);
    const authenticated = authService.isAuthenticated();
    if (!authenticated && route !== "login") {
      window.history.replaceState({}, "", "/login");
      store.patch({ route: "login", authenticated: false });
      return;
    }
    if (authenticated && route === "login") {
      window.history.replaceState({}, "", "/");
      store.patch({ route: "overview", authenticated: true });
      return;
    }
    store.patch({ route, authenticated });
  };

  window.addEventListener("popstate", sync);
  document.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement | null)?.closest("a[data-link]");
    if (!target) {
      return;
    }
    const href = target.getAttribute("href");
    if (!href || href.startsWith("http")) {
      return;
    }
    event.preventDefault();
    const route = pathToRoute(href);
    navigate(route);
  });
  sync();
}
