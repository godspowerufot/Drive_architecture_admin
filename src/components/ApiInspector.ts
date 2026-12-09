import { el } from "../utils/dom";
import { MethodBadge, StatusBadge } from "./primitives";
import { ResponseViewer } from "./ResponseViewer";
import type { EndpointDefinition, EndpointStatus } from "../types/endpoint";
import type { ApiError, ApiResponse } from "../types/api";
import type { ExecuteInput } from "../services/endpoint.service";

function collect(form: HTMLElement, kind: "path" | "query" | "header"): Record<string, string> {
  const values: Record<string, string> = {};
  form.querySelectorAll<HTMLInputElement>(`input[data-in="${kind}"]`).forEach((input) => {
    values[input.name] = input.value;
  });
  return values;
}

export function ApiInspector(options: {
  endpoint: EndpointDefinition;
  status?: EndpointStatus;
  lastResponse?: ApiResponse<unknown>;
  lastError?: ApiError;
  sending: boolean;
  onClose: () => void;
  onSend: (input: ExecuteInput) => void;
}): HTMLElement {
  const { endpoint } = options;
  const pathParams = endpoint.params.filter((item) => item.in === "path");
  const queryParams = endpoint.params.filter((item) => item.in === "query");
  const bodyParam = endpoint.params.find((item) => item.in === "body");

  const body = el("textarea", {
    class: "textarea",
    "aria-label": "Request body JSON",
  }, JSON.stringify(endpoint.bodyExample ?? {}, null, 2)) as HTMLTextAreaElement;

  const send = el(
    "button",
    { class: "btn btn-primary", type: "button", disabled: options.sending ? true : undefined },
    options.sending ? "Testing..." : "Send Request",
  );

  const close = el("button", { class: "icon-btn", type: "button", "aria-label": "Close inspector" }, "✕");
  close.addEventListener("click", options.onClose);

  const fields = el("div");

  const addGroup = (title: string, params: typeof pathParams, kind: "path" | "query"): void => {
    if (!params.length) {
      fields.append(el("p", { class: "note" }, `${title}: none`));
      return;
    }
    fields.append(el("h3", {}, title));
    for (const param of params) {
      const input = el("input", {
        class: "input",
        name: param.name,
        "data-in": kind,
        value: param.example ?? "",
        required: param.required ? true : undefined,
        "aria-label": param.name,
      });
      fields.append(
        el("div", { class: "field" },
          el("label", {}, `${param.name}${param.required ? " *" : ""}`),
          input,
          el("span", { class: "note" }, param.description),
        ),
      );
    }
  };

  addGroup("Path parameters", pathParams, "path");
  addGroup("Query parameters", queryParams, "query");

  send.addEventListener("click", () => {
    let parsed: unknown = undefined;
    if (bodyParam || endpoint.bodyExample) {
      const raw = body.value.trim();
      if (raw) {
        try {
          parsed = JSON.parse(raw) as unknown;
        } catch {
          parsed = raw;
        }
      }
    }
    options.onSend({
      pathParams: collect(fields, "path"),
      query: collect(fields, "query"),
      headers: {},
      body: parsed,
    });
  });

  const backdrop = el("div", { class: "drawer-backdrop" });
  backdrop.addEventListener("click", options.onClose);

  const drawer = el(
    "aside",
    { class: "drawer", role: "dialog", "aria-modal": "true", "aria-labelledby": "inspector-title" },
    el("div", { class: "drawer-head" },
      el("div", {},
        el("h2", { id: "inspector-title" }, endpoint.name),
        el("p", { class: "muted" }, MethodBadge(endpoint.method), " ", el("span", { class: "path" }, endpoint.path)),
      ),
      close,
    ),
    el("div", { class: "drawer-body" },
      el("div", { class: "section" },
        el("h3", {}, "Endpoint"),
        StatusBadge(options.status?.state ?? "unknown"),
      ),
      el("div", { class: "section" },
        el("h3", {}, "Description"),
        el("p", {}, endpoint.description),
      ),
      el("div", { class: "section" },
        el("h3", {}, "Authentication"),
        el("p", {}, endpoint.requiresAuth ? "Required" : "Not required"),
        endpoint.requiresAdmin ? el("p", { class: "note" }, "Admin role required.") : null,
      ),
      endpoint.contractStatus === "todo"
        ? el("div", { class: "banner warn" }, endpoint.contractNote ?? "TODO — Confirm API Contract")
        : null,
      el("div", { class: "section" },
        el("h3", {}, "Request"),
        el("p", { class: "note" }, "Headers: Authorization is attached automatically when a session exists. Secrets are never shown."),
        fields,
        bodyParam || (endpoint.method !== "GET" && endpoint.method !== "DELETE")
          ? el("div", { class: "field" }, el("label", {}, "Body"), body)
          : null,
        send,
      ),
      ResponseViewer(options.lastResponse, options.lastError),
    ),
  );

  const root = el("div", {}, backdrop, drawer);
  document.addEventListener("keydown", function onKey(event: KeyboardEvent) {
    if (event.key === "Escape") {
      options.onClose();
      document.removeEventListener("keydown", onKey);
    }
  });
  return root;
}

export function ConfirmDialog(options: {
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}): HTMLElement {
  const cancel = el("button", { class: "btn", type: "button" }, "Cancel");
  const confirm = el("button", { class: "btn btn-danger", type: "button" }, options.confirmLabel);
  cancel.addEventListener("click", options.onCancel);
  confirm.addEventListener("click", options.onConfirm);
  const backdrop = el("div", { class: "dialog-backdrop", role: "alertdialog", "aria-modal": "true" },
    el("div", { class: "dialog" },
      el("h2", {}, options.title),
      el("p", { class: "muted", style: "margin-top:8px;" }, options.message),
      el("p", { class: "note" }, "This action cannot be undone."),
      el("div", { class: "dialog-actions" }, cancel, confirm),
    ),
  );
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      options.onCancel();
    }
  });
  return backdrop;
}
