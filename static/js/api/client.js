// via54SocialROIPro v4.0.0 — Authenticated Fetch Layer (HttpOnly Cookie + Bearer Token)

import { state } from "../state/store.js";
import { el, setBusy, showToast } from "../utils/dom.js";

export function openAuthModal() {
  const modal = el("authTokenModal");
  if (modal) modal.classList.remove("is-hidden");
}

export function closeAuthModal() {
  const modal = el("authTokenModal");
  if (modal) modal.classList.add("is-hidden");
}

export async function apiFetch(url, options = {}) {
  const { silent = false, ...fetchOpts } = options;
  const resolvedUrl =
    typeof url === "string" && url.startsWith("/") && !url.startsWith("//")
      ? url.slice(1)
      : url;
  const headers = new Headers(fetchOpts.headers || {});
  if (fetchOpts.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (state.apiToken) {
    headers.set("Authorization", `Bearer ${state.apiToken}`);
  }

  setBusy(true);
  try {
    const resp = await fetch(resolvedUrl, {
      ...fetchOpts,
      headers,
      credentials: "same-origin",
    });

    const contentType = resp.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await resp.json()
      : await resp.text();

    if (resp.status === 401) {
      openAuthModal();
      const msg = (data && data.error) || "会话未认证 (401)，请输入 API Session Token";
      if (!silent) showToast(msg, "warn", 6500);
      const err = new Error(msg);
      err.status = 401;
      throw err;
    }

    if (!resp.ok) {
      const msg = (data && (data.error || data.message)) || `HTTP ${resp.status}`;
      if (!silent) showToast(`请求失败 (${resp.status}): ${msg}`, "error", 6500);
      const err = new Error(msg);
      err.status = resp.status;
      err.payload = data;
      throw err;
    }

    return data;
  } catch (err) {
    if (!err.status && !silent) {
      showToast(`网络连接异常: ${err.message}`, "error", 6000);
    }
    throw err;
  } finally {
    setBusy(false);
  }
}
