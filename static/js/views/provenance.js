// via54SocialROIPro v4.0.0 — Global Data Provenance Banner Controller

import { state } from "../state/store.js";
import { el, escapeHtml } from "../utils/dom.js";

const VALID_TIERS = new Set(["VERIFIED", "CACHED", "ESTIMATED", "SYNTHETIC"]);

export function updateGlobalProvenanceBanner(provRecord, fallbackHint = "") {
  const rec = provRecord && typeof provRecord === "object" ? provRecord : {};
  const tier = VALID_TIERS.has(String(rec.tier || "").toUpperCase())
    ? String(rec.tier).toUpperCase()
    : "SYNTHETIC";
  state.provenance = { ...rec, tier };

  const banner = el("globalProvenanceBanner");
  if (!banner) return;
  banner.className = `provenance-banner prov-${tier}`;

  const labelCn = rec.label_cn || (
    tier === "VERIFIED"
      ? "实时采集实证数据 (Live Verified)"
      : tier === "CACHED"
      ? "本地缓存实采快照 (Cached)"
      : tier === "ESTIMATED"
      ? "部分实采 + 模型推演区间 (Estimated)"
      : "模拟 / 沙盒预设数据 (Synthetic)"
  );
  const warningCn = rec.warning_cn || fallbackHint || "";
  const sourceUrl = rec.source_url ? `来源: ${rec.source_url}` : "";

  banner.innerHTML = `
    <div class="flex-row gap-8 flex-wrap">
      <span class="prov-badge">${escapeHtml(tier)}</span>
      <strong>${escapeHtml(labelCn)}</strong>
      <span class="text-sm">${escapeHtml(warningCn || sourceUrl)}</span>
    </div>
    <div class="text-xs text-muted">
      ${rec.captured_at ? `采集时间: ${escapeHtml(rec.captured_at)}` : ""}
      ${rec.allow_investment_recommendation === false ? " · 🚫 禁止直接作为打款决策依据" : ""}
    </div>
  `;
}
