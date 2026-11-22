// via54SocialROIPro v4.0.0 — DOM Safety, XSS Escaping & UI Formatting Utilities

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "`": "&#96;",
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

export function el(id) {
  return document.getElementById(id);
}

export function setText(id, text) {
  const node = el(id);
  if (node) node.textContent = text === null || text === undefined ? "" : String(text);
}

export function getVal(id, fallback = "") {
  const node = el(id);
  return node ? node.value : fallback;
}

export function setVal(id, value) {
  const node = el(id);
  if (node && value !== undefined && value !== null) {
    node.value = String(value);
  }
}

export function fmtNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-US");
}

export function flashElement(id) {
  const node = el(id);
  if (!node) return;
  node.classList.add("flash-highlight");
  setTimeout(() => node.classList.remove("flash-highlight"), 950);
}

export function showToast(message, kind = "error", ms = 5500) {
  let host = el("toastHost");
  if (!host) {
    host = document.createElement("div");
    host.id = "toastHost";
    document.body.appendChild(host);
  }
  const node = document.createElement("div");
  const cls = kind === "warn" ? "toast-warn" : kind === "ok" || kind === "success" ? "toast-ok" : "toast-error";
  node.className = `toast ${cls}`;
  node.textContent = String(message || "");
  host.appendChild(node);
  setTimeout(() => {
    node.remove();
  }, ms);
}

let BUSY_DEPTH = 0;

export function setBusy(on) {
  BUSY_DEPTH = Math.max(0, BUSY_DEPTH + (on ? 1 : -1));
  document.body.classList.toggle("is-busy", BUSY_DEPTH > 0);
}

export function downloadTextFile(filename, content, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 300);
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || "");
      const idx = s.indexOf(",");
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    reader.onerror = () => reject(new Error("读取本地文件失败"));
    reader.readAsDataURL(file);
  });
}

export function confidenceBadgeHtml(meta) {
  const c = (meta && meta.data_confidence) || "medium";
  if (c === "high") return '<span class="conf-badge conf-high">✓ 实爬指标</span>';
  if (c === "user_confirmed") return '<span class="conf-badge conf-user_confirmed">✓ 用户确认</span>';
  if (c === "medium") return '<span class="conf-badge conf-medium">◐ 部分实爬/均值推导</span>';
  return '<span class="conf-badge conf-low">△ 模板/预设估算</span>';
}

export function provenanceBadgeHtml(tier) {
  const t = String(tier || "SYNTHETIC").toUpperCase();
  const labelMap = {
    VERIFIED: "VERIFIED 实采",
    CACHED: "CACHED 缓存",
    ESTIMATED: "ESTIMATED 推演",
    SYNTHETIC: "SYNTHETIC 模拟/预设",
  };
  return `<span class="prov-badge">${escapeHtml(labelMap[t] || t)}</span>`;
}
