// via54SocialROIPro v4.0.0 — Module 2: Social Media Content Studio (Script + Compliance + Ingest)

import { apiFetch } from "../api/client.js";
import { state } from "../state/store.js";
import { el, escapeHtml, getVal, setVal, showToast } from "../utils/dom.js";
import { updateGlobalProvenanceBanner } from "./provenance.js";

export async function generateContentScript() {
  const platform = getVal("csPlatform", "xiaohongshu");
  const brand_name = String(getVal("csBrand", "科复佳") || "").trim();
  const product_name = String(getVal("csProduct", "科复佳医用透明质酸钠修复贴") || "").trim();
  const ptsRaw = String(getVal("csSellingPoints", "") || "").trim();
  const core_selling_points = ptsRaw
    ? ptsRaw.replace(/，/g, ",").split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const data = await apiFetch("/api/content/script/generate", {
    method: "POST",
    body: JSON.stringify({ platform, brand_name, product_name, core_selling_points }),
  });
  state.lastContentScript = data.stage2_generated || {};
  updateGlobalProvenanceBanner(data.data_provenance);

  const g = state.lastContentScript;
  const host = el("csScriptOutput");
  if (host) {
    const topicsHtml = (g.topics || []).map((t) => `<span class="hint-tag">${escapeHtml(t)}</span>`).join(" ");
    host.innerHTML = `
      <div class="agent-card">
        <div class="mb-6"><strong class="text-emerald-soft">推荐话题标签:</strong> ${topicsHtml}</div>
        <div class="mb-6 text-sm"><strong class="text-blue-soft">营销主题:</strong> ${escapeHtml(g.campaign_theme || "")}</div>
        <pre class="report-pre">${escapeHtml(g.script_content || "")}</pre>
      </div>
    `;
  }
  showToast("✅ 模块二：种草脚本与高 GEO 话题已生成", "ok", 3000);
}

export async function runContentComplianceAudit() {
  const script_text = String(getVal("csAuditText", "") || "").trim();
  const compliance_track = getVal("csAuditTrack", "official_compliant");
  const brand_name = String(getVal("csBrand", "科复佳") || "").trim();
  const product_name = String(getVal("csProduct", "科复佳医用修复贴") || "").trim();
  const platform = getVal("csPlatform", "xiaohongshu");

  const data = await apiFetch("/api/content/compliance/audit", {
    method: "POST",
    body: JSON.stringify({ script_text, compliance_track, brand_name, product_name, platform }),
  });
  state.lastComplianceAudit = data;
  updateGlobalProvenanceBanner(data.data_provenance);

  const comp = data.compliance || {};
  const feat = data.content_features || {};
  const violations = comp.detected_violations || [];
  const host = el("csComplianceResult");
  if (host) {
    const statusBadge = violations.length === 0
      ? '<span class="conf-badge conf-high">PASS 合规绿灯</span>'
      : `<span class="alert-badge alert-THROTTLING_WARNING">发现 ${violations.length} 类广告法红线</span>`;
    const rowsHtml = violations.length
      ? `<div class="table-responsive mt-8"><table><thead><tr><th>违规类型</th><th>命中词</th><th>合规改写建议</th></tr></thead><tbody>${violations
          .map(
            (v) =>
              `<tr><td><strong>${escapeHtml(v.rule)}</strong></td><td class="text-crimson">${escapeHtml((v.matched_terms || []).join(", "))}</td><td class="text-sm text-body">${escapeHtml(v.compliant_rewrite || v.suggestion || "")}</td></tr>`
          )
          .join("")}</tbody></table></div>`
      : '<div class="text-emerald-soft text-sm mt-6">✅ 未触发《广告法》与平台站外导流红线词。</div>';

    host.innerHTML = `
      <div class="agent-card">
        <div class="flex-between mb-6"><strong>三级红线审校与钩子质检</strong>${statusBadge}</div>
        <div class="text-xs text-sub">流量加权系数: <strong>${comp.traffic_moderation_factor ?? 1.0}x</strong> · 前3秒钩子分: <strong>${feat.hook_score ?? "-"}</strong> · 搜词锚点分: <strong>${feat.anchor_score ?? "-"}</strong></div>
        ${rowsHtml}
      </div>
    `;
  }
  showToast("✅ 模块二：广告法三级红线审计完成", "ok", 3000);
}

export async function runContentTextIngest() {
  const text = String(getVal("csRawText", "") || "").trim();
  if (!text) {
    showToast("请先输入要提取的产品文本", "warn");
    return;
  }
  const data = await apiFetch("/api/content/ingest", {
    method: "POST",
    body: JSON.stringify({ modality: "text", text }),
  });
  const sf = data.structured_fields || {};
  const prod = sf.product_overrides || {};
  // Write extracted fields back into the studio inputs so they drive the next generation/audit.
  if (prod.product_name) setVal("csProduct", prod.product_name);
  if (prod.brand_name) setVal("csBrand", prod.brand_name);
  if (Array.isArray(prod.core_selling_points) && prod.core_selling_points.length) {
    setVal("csSellingPoints", prod.core_selling_points.join(", "));
  }
  if (prod.selling_price_rmb) state.contentStudioPriceRmb = Number(prod.selling_price_rmb);
  const host = el("csIngestResult");
  if (host) {
    host.innerHTML = `
      <div class="agent-card">
        <div class="text-sm text-main">识别产品: <strong>${escapeHtml(prod.product_name || "未识别")}</strong> | 售价: <strong>¥${escapeHtml(String(prod.selling_price_rmb || "-"))}</strong></div>
        <div class="text-xs text-muted mt-4">核心卖点: ${escapeHtml((prod.core_selling_points || []).join(" · ") || "-")}</div>
        <div class="text-xs text-emerald-soft mt-4">✅ 已回填到上方「品牌 / 产品 / 核心卖点」，可直接生成脚本或「同步到 ROI 工作台」</div>
      </div>
    `;
  }
  showToast("✅ 模块二：卖点与定价参数提取完成", "ok", 2500);
}

export function sendScriptToCompliance() {
  const g = state.lastContentScript || {};
  const auditBox = el("csAuditText");
  if (!g.script_content) {
    showToast("请先生成脚本后再一键转入红线审核", "warn");
    return;
  }
  if (auditBox) auditBox.value = g.script_content;
  runContentComplianceAudit().catch(() => {});
}

export function sendScriptToGeoHub(switchViewFn) {
  const g = state.lastContentScript || {};
  const text = g.script_content || String(getVal("csAuditText", "") || "").trim();
  if (!text) {
    showToast("暂无可送入 GEO 诊断的文案", "warn");
    return;
  }
  const geoContent = el("geoStandaloneContent");
  const geoBrand = el("geoStandaloneBrand");
  const geoProd = el("geoStandaloneProduct");
  if (geoContent) geoContent.value = text;
  if (geoBrand) geoBrand.value = String(getVal("csBrand", "科复佳") || "");
  if (geoProd) geoProd.value = String(getVal("csProduct", "科复佳医用修复贴") || "");
  // Also seed the Schema & half-life lab so both GEO workbenches analyse the same copy.
  setVal("geoLabContent", text);
  setVal("geoLabBrand", String(getVal("csBrand", "") || ""));
  setVal("geoLabProduct", String(getVal("csProduct", "") || ""));
  if (typeof switchViewFn === "function") switchViewFn("ai-geo-hub");
  showToast("已将内容稿件送入模块三（4阶段诊断 + Schema 实验室）", "ok", 3000);
}

export function initContentStudioFromDomestic() {
  if (state.contentStudioInitialized) return;
  state.contentStudioInitialized = true;
  const brand = String(getVal("brandName", "") || "").replace(/\s*\(.*?\)\s*/g, "").trim();
  const product = String(getVal("productName", "") || "").trim();
  const points = String(getVal("sellingPoints", "") || "")
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (brand) setVal("csBrand", brand);
  if (product) setVal("csProduct", product);
  if (points.length) setVal("csSellingPoints", points.join(", "));
  const plat = getVal("platformSelect", "");
  if (plat && el("csPlatform") && [...el("csPlatform").options].some((o) => o.value === plat)) setVal("csPlatform", plat);
}

export function syncContentToDomestic(switchViewFn) {
  const brand = String(getVal("csBrand", "") || "").trim();
  const product = String(getVal("csProduct", "") || "").trim();
  const points = String(getVal("csSellingPoints", "") || "")
    .replace(/，/g, ",")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (brand) setVal("brandName", brand);
  if (product) setVal("productName", product);
  if (points.length) setVal("sellingPoints", points.join("\n"));
  if (state.contentStudioPriceRmb) setVal("sellingPriceRmb", String(state.contentStudioPriceRmb));
  const g = state.lastContentScript || {};
  if (g.script_content) setVal("scriptContent", g.script_content);
  const topics = g.topics || g.topics_hashtags;
  if (Array.isArray(topics) && topics.length) setVal("topicsInput", topics.join(" "));
  if (g.campaign_theme) setVal("campaignTheme", g.campaign_theme);
  if (typeof switchViewFn === "function") switchViewFn("domestic-seeding");
  showToast("已同步品牌/产品/卖点/脚本到国内工作台，点击「Stage 2 重算」查看 ROI", "ok", 3500);
}
