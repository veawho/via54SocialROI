// via54SocialROIPro v4.0.0 — View 3: Global Cross-Border DTC Workbench

import { apiFetch } from "../api/client.js";
import { state } from "../state/store.js";
import { el, escapeHtml, fmtNum, getVal, setText, setVal, showToast } from "../utils/dom.js";
import { syncCockpitGlobal } from "./cockpit.js";
import { updateGlobalProvenanceBanner } from "./provenance.js";

const GLOBAL_TEMPLATES = {
  tiktok: {
    url: "https://www.tiktok.com/@sarahglows",
    followers: 480000,
    title: "✅ 已载入: [TikTok] Sarah Lin | Biohacking & K-Beauty (@sarahglows)",
    accountKey: "tiktok_beauty_lifestyle_creator",
  },
  youtube: {
    url: "https://www.youtube.com/@DavidTechReviews",
    followers: 620000,
    title: "✅ 已载入: [YouTube] David Tech Lab | Hardware & GaN Reviews",
    accountKey: "youtube_tech_edc_reviewer",
  },
  instagram: {
    url: "https://www.instagram.com/dr.elena_derma",
    followers: 310000,
    title: "✅ 已载入: [Instagram] Dr. Elena Vance | Aesthetic Derma",
    accountKey: "instagram_aesthetic_derma",
  },
  facebook: {
    url: "https://www.facebook.com/ModernFamilyWellness",
    followers: 240000,
    title: "✅ 已载入: [Facebook] Modern Family Wellness Community",
    accountKey: "facebook_family_home_wellness",
  },
  x_twitter: {
    url: "https://x.com/AlexTechLead",
    followers: 185000,
    title: "✅ 已载入: [X / Twitter] Alex Chen | Hardware & AI Founder",
    accountKey: "x_twitter_ai_hardware_pro",
  },
};

export function syncGlobalCreatorTemplate(plat) {
  const tpl = GLOBAL_TEMPLATES[plat] || GLOBAL_TEMPLATES.tiktok;
  const uEl = el("globalAccountUrl");
  const fEl = el("globalFollowers");
  if (uEl) uEl.value = tpl.url;
  if (fEl) fEl.value = String(tpl.followers);
  setText("globalAcctTitle", tpl.title);
}

export function loadGlobalPresetFromInput() {
  const url = String(getVal("globalAccountUrl") || "").toLowerCase();
  let matched = "tiktok";
  if (url.includes("youtube") || url.includes("youtu.be")) matched = "youtube";
  else if (url.includes("instagram")) matched = "instagram";
  else if (url.includes("facebook") || url.includes("fb.com")) matched = "facebook";
  else if (url.includes("x.com") || url.includes("twitter")) matched = "x_twitter";
  const sel = el("globalPlatformSelect");
  if (sel) sel.value = matched;
  syncGlobalCreatorTemplate(matched);
  showToast(`已切换出海平台模型: ${matched.toUpperCase()}（预设基准）`, "ok", 2500);
}

export function updateGlobalDtcLiveWaterfall() {
  // Live per-unit preview for the Global DTC page only. The executive cockpit is updated
  // exclusively from a real backend calculation (runGlobalDtcCalculation), never from this estimate.
  const aov = Math.max(1, parseFloat(getVal("globalSellingPriceUsd", "29.99")) || 29.99);
  const weightG = Math.max(50, parseFloat(getVal("globalPackageWeight", "250")) || 250);

  const shipUsd = weightG <= 300 ? 6.5 : weightG <= 600 ? 9.0 : 13.2;
  const gatewayFee = aov * 0.0408 + 0.36;
  const returnRes = aov * 0.055 * 0.75;
  const cogsUsd = aov * 0.22;
  const unitProfit = aov - gatewayFee - shipUsd - returnRes - cogsUsd;

  setText("gUnitProfitUsd", "$" + unitProfit.toFixed(2));
  const hint = el("globalLivePreviewHint");
  if (hint) hint.textContent = "实时预估（未提交测算）· 点击「测算出海独立站 ROI」更新 GMV / ROAS / 驾驶舱";
}

export function applyGlobalPreset(preset) {
  if (!preset) return;
  const prod = preset.product || {};
  const s2 = preset.stage2 || {};
  const url = String(preset.account_url || "");
  let plat = "tiktok";
  if (url.includes("youtube") || url.includes("youtu.be")) plat = "youtube";
  else if (url.includes("instagram")) plat = "instagram";
  else if (url.includes("facebook")) plat = "facebook";
  else if (url.includes("x.com") || url.includes("twitter")) plat = "x_twitter";
  const tpl = GLOBAL_TEMPLATES[plat] || GLOBAL_TEMPLATES.tiktok;

  setVal("globalPlatformSelect", plat);
  setVal("globalAccountUrl", url || tpl.url);
  setVal("globalFollowers", String(tpl.followers));
  setText("globalAcctTitle", tpl.title);
  setVal("globalProductName", prod.product_name || "");
  if (prod.selling_price_usd !== undefined) setVal("globalSellingPriceUsd", String(prod.selling_price_usd));
  if (prod.msrp_usd !== undefined) setVal("globalMsrpUsd", String(prod.msrp_usd));
  if (prod.package_weight_grams !== undefined) setVal("globalPackageWeight", String(prod.package_weight_grams));
  if (prod.exchange_rate_to_rmb !== undefined) setVal("globalExchangeRate", String(prod.exchange_rate_to_rmb));
  if (prod.global_ecommerce_destination) setVal("globalDestinationSelect", prod.global_ecommerce_destination);
  if (s2.script_content) setVal("globalScriptContent", s2.script_content);
  state.globalPresetBrand = prod.brand_name || "";
  state.globalPresetBudgetRmb = Number(prod.campaign_budget_rmb || 0) || null;
  updateGlobalDtcLiveWaterfall();
}

export async function runGlobalDtcCalculation() {
  const plat = getVal("globalPlatformSelect", "tiktok");
  const tpl = GLOBAL_TEMPLATES[plat] || GLOBAL_TEMPLATES.tiktok;
  const aovUsd = Math.max(1, parseFloat(getVal("globalSellingPriceUsd", "29.99")) || 29.99);
  const msrpUsd = Math.max(aovUsd, parseFloat(getVal("globalMsrpUsd", "38.00")) || 38.0);
  const fx = Math.max(1, parseFloat(getVal("globalExchangeRate", "7.25")) || 7.25);
  const weightG = Math.max(50, parseFloat(getVal("globalPackageWeight", "250")) || 250);
  const followers = Math.max(1000, parseInt(getVal("globalFollowers", "480000"), 10) || 480000);
  const dest = getVal("globalDestinationSelect", "shopify_dtc");

  const payload = {
    account_url: getVal("globalAccountUrl") || tpl.accountKey,
    platform_override: plat,
    use_marvis_live: false,
    account_overrides: {
      platform: plat,
      followers,
    },
    product: {
      product_name: getVal("globalProductName") || "Kefujia Cica Barrier Repair Serum",
      brand_name: state.globalPresetBrand || "Kefujia",
      category: "美妆个护/敏肌屏障修护/跨境独立站DTC",
      target_region: "global",
      currency: "USD",
      selling_price_usd: aovUsd,
      msrp_usd: msrpUsd,
      selling_price_rmb: Math.round(aovUsd * fx * 100) / 100,
      msrp_rmb: Math.round(msrpUsd * fx * 100) / 100,
      exchange_rate_to_rmb: fx,
      package_weight_grams: weightG,
      global_ecommerce_destination: dest,
      campaign_budget_rmb: state.globalPresetBudgetRmb || Math.round(4500 * fx),
    },
    stage2: {
      topics_hashtags: ["#globaldtc", "#shopify", "#review"],
      campaign_theme: getVal("globalProductName") || "Global DTC Campaign",
      script_content: getVal("globalScriptContent") || "",
      post_count_matrix: 1,
      include_pinned_comment_link: true,
    },
  };

  const data = await apiFetch("/api/calculate/stage2", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const res = data.result || {};
  // Keep the Global DTC result separate so it never overwrites the domestic Stage 2 state.
  state.lastGlobalDtc = data;
  updateGlobalProvenanceBanner(res.data_provenance);

  const dtc = res.cross_border_dtc_waterfall || {};
  const u = dtc.metrics_usd || {};
  const orders = Math.max(1, Number(u.orders || 1));
  const unitProf = u.pocket_margin_usd !== undefined ? Number(u.pocket_margin_usd) / orders : 10.0;

  setText("gGmvUsd", "$" + fmtNum(Math.round(Number(u.gross_gmv_usd || 0))));
  setText("gUnitProfitUsd", "$" + Number(unitProf).toFixed(2));
  setText("gRoasUsd", Number(u.roas || 0).toFixed(2) + "x");
  setText("gLtvCac", Number(u.ltv_to_cac_ratio || 0).toFixed(1) + "x");
  const hint = el("globalLivePreviewHint");
  if (hint) hint.textContent = `已完成后端测算 · ${new Date().toLocaleTimeString()} · 已同步驾驶舱出海瀑布`;
  syncCockpitGlobal(u, `出海工作台 (${plat.toUpperCase()})`, Number(dtc.exchange_rate_to_rmb || fx));

  const ggeo = res.global_geo_and_schema || {};
  const som = ggeo.global_4_ai_som_projection || {};
  if (som.chatgpt_search !== undefined) setText("somChatGpt", som.chatgpt_search + "%");
  if (som.perplexity_pro !== undefined) setText("somPerplexity", som.perplexity_pro + "%");
  if (som.google_ai_overviews !== undefined) setText("somGoogleAi", som.google_ai_overviews + "%");
  if (som.claude_search !== undefined) setText("somClaude", som.claude_search + "%");

  const sch = ggeo.schema_org_readiness || {};
  if (sch.status) setText("schemaStatusBadge", String(sch.status));
  if (sch.product_schema_score !== undefined) setText("schemaProductScore", `${sch.product_schema_score} / 100`);
  const faqScore = sch.faqpage_schema_score ?? sch.faq_schema_score;
  if (faqScore !== undefined) setText("schemaFaqScore", `${faqScore} / 100`);
  const earned = (ggeo.third_party_earned_media_signal || {}).score ?? ggeo.earned_media_reddit_score;
  if (earned !== undefined) setText("schemaEarnedScore", `${earned} / 100`);

  showToast(`✅ 出海 DTC (${plat.toUpperCase()}) 与全球 4 大 AI GEO 区间估算完成`, "ok", 3500);
}
