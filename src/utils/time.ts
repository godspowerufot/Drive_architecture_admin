export function formatMs(ms: number | undefined): string {
  if (ms === undefined || Number.isNaN(ms)) {
    return "—";
  }
  if (ms < 1000) {
    return `${Math.round(ms)}ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatTime(iso: string | undefined): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function relativeTime(iso: string | undefined, now = Date.now()): string {
  if (!iso) {
    return "Never";
  }
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) {
    return "Never";
  }
  const delta = Math.max(0, Math.round((now - then) / 1000));
  if (delta < 5) {
    return "just now";
  }
  if (delta < 60) {
    return `${delta} seconds ago`;
  }
  const minutes = Math.round(delta / 60);
  if (minutes < 60) {
    return `${minutes} min ago`;
  }
  return formatTime(iso);
}

export function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
