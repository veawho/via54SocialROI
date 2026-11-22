// via54SocialROIPro v4.0.0 — View 2: Domestic Seeding Workbench, Smart Script & Tabs

import { apiFetch } from "../api/client.js";
import { renderIndexCurveSvg } from "../charts/svg.js";
import { state } from "../state/store.js";
import {
  confidenceBadgeHtml,
  downloadTextFile,
  el,
  escapeHtml,
  fileToBase64,
  fmtNum,
  getVal,
  setText,
  setVal,
  showToast,
} from "../utils/dom.js";
import { syncExecutiveCockpitFromStage2 } from "./cockpit.js";
import { updateGlobalProvenanceBanner } from "./provenance.js";

let RECOMMENDED_SCRIPT_CACHE = "";
let LAST_SYNCED_PRODUCT_NAME = "";
let LAST_CRAWLED_URL = "";

export function switchTab(tabId, btnEl) {
  document.querySelectorAll("#view-domestic-seeding .tab-pane").forEach((p) => p.classList.remove("active"));
  document.querySelectorAll("#view-domestic-seeding .tab-btn").forEach((b) => b.classList.remove("active"));
  const pane = el(tabId);
  if (pane) pane.classList.add("active");
  if (btnEl) btnEl.classList.add("active");
}

export function validateCoreInputs() {
  const priceEl = el("sellingPriceRmb");
  const budgetEl = el("campaignBudgetRmb");
  if (priceEl) priceEl.classList.remove("input-invalid");
  if (budgetEl) budgetEl.classList.remove("input-invalid");

  const price = parseFloat(getVal("sellingPriceRmb", "0"));
  const budget = parseFloat(getVal("campaignBudgetRmb", "0"));
  if (!Number.isFinite(price) || price <= 0) {
    if (priceEl) priceEl.classList.add("input-invalid");
    showToast("请填写大于 0 的实际售价 (¥)", "warn");
    return false;
  }
  if (!Number.isFinite(budget) || budget <= 0) {
    if (budgetEl) budgetEl.classList.add("input-invalid");
    showToast("请填写大于 0 的投放预算 (¥)", "warn");
    return false;
  }
  return true;
}

export function collectFormPayload() {
  const rawTopics = String(getVal("topicsInput") || "").trim();
  const topics = rawTopics ? rawTopics.split(/[\s,，]+/).filter(Boolean) : [];
  const rawPoints = String(getVal("sellingPoints") || "").trim();
  const sellingPoints = rawPoints
    ? rawPoints.split(/\n+/).map((s) => s.replace(/^\d+[\.\、\)\s]+/, "").trim()).filter(Boolean)
    : [];

  return {
    account_url: String(getVal("accountUrl") || "").trim(),
    platform_override: getVal("platformSelect", "xiaohongshu"),
    use_marvis_live: false,
    post_count_matrix: parseInt(getVal("postCountMatrix", "1"), 10) || 1,
    account_overrides: {
      platform: getVal("platformSelect", "xiaohongshu"),
      account_name: String(getVal("accountName") || "").trim(),
      followers: parseInt(getVal("followers", "100000"), 10) || 100000,
      avg_views: parseInt(getVal("avgViews", "30000"), 10) || 30000,
      median_views: parseInt(getVal("medianViews", "25000"), 10) || 25000,
      avg_likes: parseInt(getVal("avgLikes", "1000"), 10) || 1000,
      avg_collects: parseInt(getVal("avgCollects", "800"), 10) || 800,
      avg_comments: parseInt(getVal("avgComments", "150"), 10) || 150,
      avg_shares: parseInt(getVal("avgShares", "200"), 10) || 200,
      avg_3s_retention: parseFloat(getVal("avg3sRet", "0.65")) || 0.65,
      avg_completion_rate: parseFloat(getVal("avgCompletion", "0.45")) || 0.45,
      metrics_user_confirmed: state.accountMetricsEdited,
    },
    product: {
      product_name: String(getVal("productName") || "").trim(),
      brand_name: String(getVal("brandName") || "").trim(),
      category: String(getVal("productCategory") || "").trim(),
      msrp_rmb: parseFloat(getVal("msrpRmb", "148")) || 148,
      selling_price_rmb: parseFloat(getVal("sellingPriceRmb", "118")) || 118,
      campaign_budget_rmb: parseFloat(getVal("campaignBudgetRmb", "18500")) || 18500,
      cogs_rate: parseFloat(getVal("cogsRate", "0.22")) || 0.22,
      gross_margin_rate: 1.0 - (parseFloat(getVal("cogsRate", "0.22")) || 0.22),
      platform_commission_rate: parseFloat(getVal("commissionRate", "0.05")) || 0.05,
      repeat_purchase_rate_annual: parseFloat(getVal("repeatRate", "0.35")) || 0.35,
      Repeat_orders_per_buyer: parseFloat(getVal("repeatOrders", "2.4")) || 2.4,
      core_selling_points: sellingPoints,
      target_audience: String(getVal("targetAudience") || "").trim(),
    },
    stage2: {
      topics_hashtags: topics,
      campaign_theme: String(getVal("campaignTheme") || "").trim(),
      post_count_matrix: parseInt(getVal("postCountMatrix", "1"), 10) || 1,
      account_compliance_track: getVal("complianceTrack", "official_compliant"),
      script_content: String(getVal("scriptContent") || ""),
      include_pinned_comment_link: !!(el("pinnedLinkCheck") && el("pinnedLinkCheck").checked),
      visual_ctr_multiplier: parseFloat(getVal("visualCtrMult", "1.0")) || 1.0,
      visual_aesthetics_score: parseFloat(getVal("visualScore100", "82.0")) || 82.0,
    },
  };
}

export function populateAccountForm(prof, urlOverride, preserveBudget = false) {
  if (!prof) return;
  setVal("platformSelect", prof.platform || "xiaohongshu");
  const resolvedUrl = urlOverride || prof.account_url || "";
  setVal("accountUrl", resolvedUrl);
  if (resolvedUrl) LAST_CRAWLED_URL = resolvedUrl.trim();
  setVal("accountName", prof.account_name || "");
  setVal("followers", prof.followers || 100000);
  setVal("avgViews", prof.avg_views || 30000);
  setVal("medianViews", prof.median_views || 25000);
  setVal("avgLikes", prof.avg_likes || 1000);
  setVal("avgCollects", prof.avg_collects || 800);
  setVal("avgComments", prof.avg_comments || 150);
  setVal("avgShares", prof.avg_shares || 200);
  setVal("avg3sRet", prof.avg_3s_retention || 0.65);
  setVal("avgCompletion", prof.avg_completion_rate || 0.45);

  if (!preserveBudget && !state.userLockedBudget && prof.commercial_quote_rmb) {
    setVal("campaignBudgetRmb", prof.commercial_quote_rmb);
    setText("budgetSourceHint", "博主刊例参考");
  }

  const qTitle = el("quickAcctTitle");
  const qMetrics = el("quickAcctMetrics");
  if (qTitle && qMetrics) {
    const pCount = (prof.recent_posts || []).length;
    const meta = prof.crawl_metadata || {};
    qTitle.innerHTML = `✅ 已识别：[${escapeHtml(prof.platform_cn || "小红书")}] ${escapeHtml(prof.account_name || "")}${confidenceBadgeHtml(meta)}`;
    qMetrics.textContent =
      `👥 粉丝 ${fmtNum(prof.followers)} · 👁️ 均阅 ${fmtNum(prof.avg_views)} · ❤️ 均赞 ${fmtNum(prof.avg_likes)} · ⭐ 均藏 ${fmtNum(prof.avg_collects)} · 📑 笔记 ${pCount} 篇` +
      (meta.metrics_estimated ? " · ⚠️ 含基准推算字段，请核对数据来源徽章" : "");
  }
}

export async function crawlAccountViaMarvis(autoRunCalc = true) {
  const url = String(getVal("accountUrl") || "").trim() || "xhs_medical_skincare_kol";
  const data = await apiFetch("/api/crawl", {
    method: "POST",
    body: JSON.stringify({ account_url: url, use_marvis_live: true }),
  });
  const prof = data.account_profile;
  populateAccountForm(prof, url, false);
  const prov = (prof && prof.data_provenance) || (prof && prof.crawl_metadata && prof.crawl_metadata.data_provenance);
  updateGlobalProvenanceBanner(prov);
  if (prof && prof.crawl_metadata && prof.crawl_metadata.relogin_required) {
    showToast(prof.crawl_metadata.relogin_guidance_cn || "Cookie 已过期或触发登录墙，已回退 SYNTHETIC 估算", "warn", 6500);
  }
  if (autoRunCalc) {
    await runStage2Calculation();
  }
}

export async function loadPreset(presetId) {
  const p = state.presets[presetId];
  if (!p) return;
  state.userLockedBudget = false;
  state.accountMetricsEdited = false;
  setVal("accountUrl", p.account_url || "");
  LAST_CRAWLED_URL = String(p.account_url || "").trim();

  const data = await apiFetch("/api/crawl", {
    method: "POST",
    body: JSON.stringify({ account_url: p.account_key, use_marvis_live: false }),
  });
  if (data.success && data.account_profile) {
    populateAccountForm(data.account_profile, p.account_url, false);
    const prov = data.account_profile.data_provenance || (data.account_profile.crawl_metadata || {}).data_provenance;
    updateGlobalProvenanceBanner(prov);
  }

  const prod = p.product || {};
  setVal("productName", prod.product_name || "");
  LAST_SYNCED_PRODUCT_NAME = prod.product_name || "";
  setVal("brandName", prod.brand_name || "");
  setVal("productCategory", prod.category || "");
  setVal("msrpRmb", prod.msrp_rmb ?? 148);
  setVal("sellingPriceRmb", prod.selling_price_rmb ?? 118);
  setVal("campaignBudgetRmb", prod.campaign_budget_rmb ?? 18500);
  setText("priceSourceHint", "基准案例价");
  setText("budgetSourceHint", "基准案例预算");
  setVal("cogsRate", prod.cogs_rate ?? 0.22);
  setVal("commissionRate", prod.platform_commission_rate ?? 0.05);
  setVal("repeatRate", prod.repeat_purchase_rate_annual ?? 0.35);
  setVal("repeatOrders", prod.Repeat_orders_per_buyer ?? 2.4);
  setVal("sellingPoints", (prod.core_selling_points || []).join("\n"));
  setVal("targetAudience", prod.target_audience || "");

  const s2 = p.stage2 || {};
  setVal("topicsInput", (s2.topics_hashtags || []).join(" "));
  setVal("campaignTheme", s2.campaign_theme || "");
  setVal("postCountMatrix", s2.post_count_matrix ?? 1);
  setVal("complianceTrack", s2.account_compliance_track || "official_compliant");
  setVal("scriptContent", s2.script_content || "");
  const chk = el("pinnedLinkCheck");
  if (chk) chk.checked = s2.include_pinned_comment_link !== false;

  await runStage2Calculation();
}

export async function runStage1Calculation() {
  if (!validateCoreInputs()) return;
  const payload = collectFormPayload();
  const data = await apiFetch("/api/calculate/stage1", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  state.lastStage1 = data;
  state.lastStage1BaselineCache = data.result;
  state.lastMarkdownReport = data.markdown_report || "";
  if (data.result && data.result.data_provenance) {
    updateGlobalProvenanceBanner(data.result.data_provenance);
  }
  renderDashboard(data.result, false);
  setText("markdownReportPreview", data.markdown_report || "");
}

export async function smartGenerateStage2FromCurrentForm(silent = false, forceRegenerate = false) {
  // 一键估算: reuse the user's current script so identical inputs give identical results.
  // Only synthesize a new script when the script box is empty or a rewrite is explicitly requested.
  const hasScript = String(getVal("scriptContent") || "").trim().length > 0;
  if (hasScript && !forceRegenerate) {
    await runStage2Calculation();
    if (!silent) showToast("✅ 已按当前脚本完成区间估算（如需重写脚本请点「🪄 重写脚本」）", "ok", 3000);
    return;
  }
  const payload = collectFormPayload();
  const data = await apiFetch("/api/generate/stage2_script", {
    method: "POST",
    body: JSON.stringify({
      account: payload.account_overrides,
      product: payload.product,
    }),
    silent,
  });
  if (data.success && data.stage2_generated) {
    const gen = data.stage2_generated;
    setVal("topicsInput", (gen.topics_hashtags || gen.topics || []).join(" "));
    if (gen.campaign_theme) setVal("campaignTheme", gen.campaign_theme);
    if (gen.script_content) setVal("scriptContent", gen.script_content);
    LAST_SYNCED_PRODUCT_NAME = payload.product.product_name || "";
    if (!silent) showToast("✨ 已根据当前产品与博主自动生成高 GEO 推广脚本", "ok", 3000);
  }
  await runStage2Calculation();
}

export async function runStage2Calculation() {
  if (!validateCoreInputs()) return;
  const currentUrl = String(getVal("accountUrl") || "").trim();
  if (currentUrl && currentUrl !== LAST_CRAWLED_URL && currentUrl.startsWith("http")) {
    await crawlAccountViaMarvis(false);
  }
  const payload = collectFormPayload();
  const data = await apiFetch("/api/calculate/stage2", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  state.lastStage2 = data;
  state.lastMarkdownReport = data.markdown_report || "";
  if (data.result && data.result.data_provenance) {
    updateGlobalProvenanceBanner(data.result.data_provenance);
  }
  renderDashboard(data.result, true);
  syncExecutiveCockpitFromStage2(data.result);
  setText("markdownReportPreview", data.markdown_report || "");
}

function showMultimodalFeedback(htmlContent) {
  const box = el("multimodalFeedbackBox");
  if (!box) return;
  box.innerHTML = htmlContent;
  box.classList.remove("is-hidden");
}

export function applyStructuredExtraction(structured, visualMetrics) {
  if (!structured) return;
  const prod = structured.product_overrides || {};
  const s2 = structured.stage2_overrides || {};
  const acct = structured.account_overrides || {};

  if (prod.product_name) setVal("productName", prod.product_name);
  if (prod.brand_name) setVal("brandName", prod.brand_name);
  if (prod.category) setVal("productCategory", prod.category);
  if (prod.selling_price_rmb) {
    setVal("sellingPriceRmb", prod.selling_price_rmb);
    setText("priceSourceHint", prod.price_is_benchmark_estimate ? "行业参考价" : "文档提取");
  }
  if (prod.msrp_rmb) setVal("msrpRmb", prod.msrp_rmb);
  if (prod.campaign_budget_rmb && !state.userLockedBudget) {
    setVal("campaignBudgetRmb", prod.campaign_budget_rmb);
    setText("budgetSourceHint", "方案提取预算");
  }
  if (Array.isArray(prod.core_selling_points) && prod.core_selling_points.length) {
    setVal("sellingPoints", prod.core_selling_points.join("\n"));
  }
  if (prod.target_audience) setVal("targetAudience", prod.target_audience);
  if (Array.isArray(s2.topics_hashtags) && s2.topics_hashtags.length) {
    setVal("topicsInput", s2.topics_hashtags.join(" "));
  }
  if (s2.script_content_candidate) setVal("scriptContent", s2.script_content_candidate);
  if (acct.followers) setVal("followers", acct.followers);
  if (visualMetrics && visualMetrics.visual_ctr_multiplier) {
    setVal("visualCtrMult", visualMetrics.visual_ctr_multiplier);
    setVal("visualScore100", visualMetrics.visual_aesthetics_score || 82);
  }
}

export async function handleFileUpload(file) {
  if (!file) return;
  const b64 = await fileToBase64(file);
  const data = await apiFetch("/api/ingest/multimodal", {
    method: "POST",
    body: JSON.stringify({ file_name: file.name, file_base64: b64 }),
  });
  applyStructuredExtraction(data.structured_fields, data.visual_metrics);
  const snippet = escapeHtml(String(data.extracted_text_preview || "").slice(0, 260));
  showMultimodalFeedback(
    `<strong>✅ 文档解析完成:</strong> ${escapeHtml(file.name)} (${escapeHtml(data.file_type || "")}, ${fmtNum(data.extracted_char_count || 0)} 字)<br/><span class="text-muted">${snippet}</span>`
  );
  await smartGenerateStage2FromCurrentForm(true);
}

export async function handleImageUpload(file) {
  if (!file) return;
  const b64 = await fileToBase64(file);
  const data = await apiFetch("/api/ingest/multimodal", {
    method: "POST",
    body: JSON.stringify({ file_name: file.name || "screenshot.png", image_base64: b64 }),
  });
  applyStructuredExtraction(data.structured_fields, data.visual_metrics);
  showMultimodalFeedback(`<strong>🖼️ 视觉/OCR 解析完成:</strong> ${escapeHtml(file.name || "clipboard.png")}`);
  await runStage2Calculation();
}

export async function ingestRawText() {
  const raw_text = String(getVal("rawTextInput") || "").trim();
  if (!raw_text) {
    showToast("请先输入要解析的文字简介", "warn");
    return;
  }
  const data = await apiFetch("/api/ingest/multimodal", {
    method: "POST",
    body: JSON.stringify({ raw_text }),
  });
  applyStructuredExtraction(data.structured_fields, data.visual_metrics);
  showMultimodalFeedback(`<strong>✨ 文本智能拆解完成</strong> (${fmtNum(raw_text.length)} 字已映射至表单)`);
  await smartGenerateStage2FromCurrentForm(true);
}

function updateWorkflowStepperAndBanner(res, isStage2) {
  const s1 = isStage2 ? res.stage1_baseline : res;
  const acct = s1.account_summary || {};
  const prod = s1.product_summary || {};
  const fit = s1.account_product_fit || {};

  setText("step1Main", `${acct.platform_cn || "小红书"} · ${acct.account_name || ""}`);
  setText("step1Sub", `粉丝 ${fmtNum(acct.followers || 0)} | 笔记 ${(acct.recent_posts || []).length} 篇`);
  setText("step2Main", prod.product_name || "");
  setText("step2Sub", `售价 ¥${prod.selling_price_rmb || 0} | 预算 ¥${fmtNum(prod.campaign_budget_rmb || 0)} | 卖点 ${(prod.core_selling_points || []).length} 条`);
  setText("step3Main", isStage2 ? "Stage 2 区间增强估值已生成" : "Stage 1 基线估值已生成");

  const badge = el("activeStageModeBadge");
  if (badge) {
    badge.textContent = isStage2 ? "Stage 2 全维增强估值" : "Stage 1 基线视图";
  }

  if (isStage2) {
    const roi = (res.roi_and_unit_economics && res.roi_and_unit_economics.roi_and_profitability) || {};
    const attr = (res.roi_and_unit_economics && res.roi_and_unit_economics.omni_channel_gmv_attribution) || {};
    const gmv = Number(attr.omni_total_gmv_rmb || 0);
    const net = Number(roi.net_profit_after_ad_spend_rmb || 0);
    const roas = roi.omni_channel_roas || 0;
    const isProf = net > 0 && Number(roas) >= 1.5;

    setText("verdictGradeTitle", isProf ? "🟢 建议深度推进" : "🟡 建议审慎压价/改稿");
    setText("verdictSubScore", `人货契合度 ${fit.fit_grade || "A级"}`);
    setText(
      "verdictHeadlineText",
      `当前方案估算 GMV 区间中位 ¥${fmtNum(gmv)}，ROAS ${roas}x，扣成本净贡献 ¥${fmtNum(net)}。`
    );
    setText(
      "verdictPlainSummary",
      `预计成交 ${fmtNum(attr.omni_total_orders || 0)} 单（P10–P90 受内容与回测校准影响；请确认上方数据源级别，SYNTHETIC 数据仅作方案参考）。`
    );
    setText("stageComparisonText", `曝光较 S1 +${res.enhanced_influence_effect.views_lift_vs_stage1_pct}% · 全渠道订单 ${fmtNum(attr.omni_total_orders || 0)} 单`);
  }
}

export function renderDashboard(res, isStage2) {
  if (!res) return;
  const s1 = isStage2 ? res.stage1_baseline : res;
  const acct = s1.account_summary || {};
  if (acct.account_name) populateAccountForm(acct, acct.account_url, true);
  updateWorkflowStepperAndBanner(res, isStage2);

  const fit = s1.account_product_fit || {};
  const inf = isStage2 ? res.enhanced_influence_effect : s1.influence_effect;
  const idx = isStage2 ? res.enhanced_index_lift_effect : s1.index_lift_effect;
  const ecom = isStage2 ? res.enhanced_ecommerce_search_lift_effect : s1.ecommerce_search_lift_effect;

  setText("fitGradeBadge", `${fit.fit_grade || "-"} (M_fit=${fit.fit_multiplier || 1.0})`);
  setText("adstockModelBadge", (idx && idx.adstock_model) || "Weibull PDF Adstock");

  const topKpis = el("topKpiGrid");
  if (topKpis && isStage2) {
    const geo = res.geo_effect || {};
    const som = geo.share_of_model_summary || {};
    const roi = res.roi_and_unit_economics || {};
    const prof = roi.roi_and_profitability || {};
    const attr = roi.omni_channel_gmv_attribution || {};
    topKpis.innerHTML = `
      <div class="kpi-box">
        <div class="kpi-title">预期曝光估值 / Expected Views</div>
        <div class="kpi-val">${fmtNum(inf.expected_views)}</div>
        <div class="kpi-sub">较 S1 <span class="delta-up">+${inf.views_lift_vs_stage1_pct}%</span> | 互动 ${fmtNum(inf.total_interactions)}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">三大电商回搜 UV (京/淘/美)</div>
        <div class="kpi-val">${fmtNum(ecom.total_cross_platform_search_uv)}</div>
        <div class="kpi-sub">进店 ${fmtNum(ecom.total_store_visit_uv)} UV (<span class="delta-up">+${ecom.search_uv_lift_vs_stage1_pct}%</span>)</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">8大 AI 引擎平均 SoM</div>
        <div class="kpi-val">${som.avg_post_campaign_som_pct ?? 0}%</div>
        <div class="kpi-sub">基线 ${som.avg_baseline_som_pct ?? 0}% (+${som.avg_som_lift_pts ?? 0} pts)</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">全渠道 GMV 区间中位估值</div>
        <div class="kpi-val">¥${fmtNum(attr.omni_total_gmv_rmb)}</div>
        <div class="kpi-sub">${fmtNum(attr.omni_total_orders)} 单 (<span class="delta-up">+${attr.gmv_lift_vs_stage1_pct}%</span>)</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">全域 ROAS & 净利</div>
        <div class="kpi-val">${prof.omni_channel_roas}x</div>
        <div class="kpi-sub">净贡献: <span class="delta-up">¥${fmtNum(prof.net_profit_after_ad_spend_rmb)}</span> | LTV/CAC ${prof.ltv_to_cac_ratio}x</div>
      </div>
    `;
  } else if (topKpis) {
    topKpis.innerHTML = `
      <div class="kpi-box">
        <div class="kpi-title">[Stage 1] 基线曝光估值</div>
        <div class="kpi-val">${fmtNum(inf.expected_views)}</div>
        <div class="kpi-sub">独立触达 ${fmtNum(inf.unique_reach_uv)} UV</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">[Stage 1] 电商回搜 UV</div>
        <div class="kpi-val">${fmtNum(ecom.total_cross_platform_search_uv)}</div>
        <div class="kpi-sub">归因 GMV ¥${fmtNum(ecom.total_attributed_search_gmv_rmb)}</div>
      </div>
    `;
  }

  // Tab 1: Influence & Compliance
  const s1Inf = s1.influence_effect || {};
  const bd1 = s1Inf.breakdown || {};
  const bd2 = inf.breakdown || {};
  const infHost = el("influenceComparisonContent");
  if (infHost) {
    infHost.innerHTML = `
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>维度</th>
              <th>Stage 1 基线</th>
              <th>${isStage2 ? "Stage 2 增强" : "P10–P90 区间"}</th>
              <th>变化 / 权重</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>预期曝光量</strong></td>
              <td>${fmtNum(s1Inf.expected_views)}</td>
              <td><strong>${isStage2 ? fmtNum(inf.expected_views) : `${fmtNum((s1Inf.views_ci_p10_p90 || [])[0])} ~ ${fmtNum((s1Inf.views_ci_p10_p90 || [])[1])}`}</strong></td>
              <td class="delta-up">${isStage2 ? "+" + inf.views_lift_vs_stage1_pct + "%" : "M_fit=" + fit.fit_multiplier}</td>
            </tr>
            <tr>
              <td><strong>赞 / 藏 / 评 / 分享</strong></td>
              <td>${fmtNum(bd1.likes)} / ${fmtNum(bd1.collects)} / ${fmtNum(bd1.comments)} / ${fmtNum(bd1.shares)}</td>
              <td><strong>${fmtNum(bd2.likes)} / ${fmtNum(bd2.collects)} / ${fmtNum(bd2.comments)} / ${fmtNum(bd2.shares)}</strong></td>
              <td class="delta-up">${isStage2 ? "互动 +" + inf.interactions_lift_vs_stage1_pct + "%" : "CES 1/1/4/4"}</td>
            </tr>
            <tr>
              <td><strong>霍克斯分支比 n*</strong></td>
              <td>${(s1Inf.cascade_dynamics || {}).hawkes_branching_ratio_n_star ?? "-"}</td>
              <td><strong>${(inf.cascade_dynamics || {}).hawkes_branching_ratio_n_star ?? "-"}</strong></td>
              <td>二传放大 ${(s1Inf.cascade_dynamics || {}).cascade_amplification_factor ?? "-"}x</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  const compHost = el("complianceAndPostsContent");
  if (compHost) {
    let modHtml = "";
    if (isStage2 && res.script_nlp_and_compliance_analysis) {
      const nlp = res.script_nlp_and_compliance_analysis;
      const comp = nlp.compliance || {};
      const viols = comp.detected_violations || [];
      modHtml += `
        <div class="card ${viols.length ? "border-l-amber" : "border-l-emerald"}">
          <div><strong>三级审核与广告法合规:</strong> ${escapeHtml(comp.status)}</div>
          <div class="text-sm text-muted mt-4">钩子 ${nlp.hook_score} | 话题 ${nlp.topic_score} | 锚点 ${nlp.anchor_score} | 流量系数 ${comp.traffic_moderation_factor}</div>
          ${viols.map((v) => `<div class="text-amber text-sm mt-4">⚠️ [${escapeHtml(v.rule)}] <code>${escapeHtml((v.matched_terms || []).join(", "))}</code> → ${escapeHtml(v.compliant_rewrite)}</div>`).join("")}
        </div>
      `;
    }
    const posts = acct.recent_posts || [];
    modHtml += `
      <div class="flex-between mb-8">
        <span class="text-sm text-muted">近期代表作表现与内容深度诊断入口</span>
        <button class="btn btn-purple btn-sm" type="button" data-action="audit-account-content">🎯 深度测评该账号内容并生成修改建议</button>
      </div>
    `;
    modHtml += posts
      .map(
        (p) => `
      <div class="surface-inset mb-6 text-sm">
        <strong class="text-blue-soft">[${escapeHtml(p.publish_date)}] ${escapeHtml(p.title)}</strong> (${p.is_viral ? "🔥 爆文" : "常规"})<br/>
        <span class="text-muted">曝光 ${fmtNum(p.views)} | 赞 ${fmtNum(p.likes)} | 藏 ${fmtNum(p.collects)} | 评 ${fmtNum(p.comments)}</span>
      </div>
    `
      )
      .join("");
    compHost.innerHTML = modHtml;
  }

  // Tab 2: Index Lift
  const idxHost = el("indexLiftTableContainer");
  if (idxHost && idx) {
    const idxPlats = Object.values(idx.platforms || {});
    idxHost.innerHTML = `
      <div class="table-responsive">
        <table>
          <thead>
            <tr><th>指数平台</th><th>日均基线</th><th>峰值日增量</th><th>峰值增幅</th><th>30天累计脉冲</th></tr>
          </thead>
          <tbody>
            ${idxPlats
              .map(
                (p) => `
              <tr>
                <td><strong>${escapeHtml(p.name_cn)} (${escapeHtml(p.name_en)})</strong></td>
                <td>${fmtNum(p.baseline_daily)}</td>
                <td class="delta-up">+${fmtNum(p.peak_daily_delta)}</td>
                <td class="delta-up">+${p.peak_lift_pct}%</td>
                <td>${fmtNum(p.cumulative_30d_search_impulse)}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }
  const curveHost = el("indexCurveSvgContainer");
  if (curveHost && idx) {
    curveHost.innerHTML = renderIndexCurveSvg(idx.daily_30d_curve || []);
  }

  // Tab 3: E-Commerce Search Lift (CSP-safe SVG progress bars)
  const chList = Object.values((ecom && ecom.channels) || {});
  const maxUv = Math.max(1, ...chList.map((c) => Number(c.incremental_search_uv || 0)));
  const ecomBars = el("ecommerceBarsContainer");
  if (ecomBars) {
    ecomBars.innerHTML = chList
      .map((c) => {
        const pct = Math.min(100, Math.round((Number(c.incremental_search_uv || 0) / maxUv) * 100));
        return `
          <div class="bar-row">
            <div class="bar-label"><strong>${escapeHtml(String(c.name_cn || "").split(" ")[0])}</strong> 回搜 → 进店</div>
            <div class="bar-track">
              <svg width="100%" height="15" preserveAspectRatio="none"><rect x="0" y="0" width="${pct}%" height="15" fill="#14b8a6" rx="3"/></svg>
            </div>
            <div class="bar-val">${fmtNum(c.incremental_search_uv)} → ${fmtNum(c.store_visit_uv)} UV</div>
          </div>
        `;
      })
      .join("");
  }
  const ecomTbl = el("ecommerceTableContainer");
  if (ecomTbl && ecom) {
    ecomTbl.innerHTML = `
      <div class="table-responsive">
        <table>
          <thead><tr><th>电商货架</th><th>新增回搜UV</th><th>进店UV</th><th>加购UV</th><th>预估订单</th><th>归因GMV (¥)</th></tr></thead>
          <tbody>
            ${chList
              .map(
                (c) => `
              <tr>
                <td><strong>${escapeHtml(c.name_cn)}</strong></td>
                <td class="delta-up">${fmtNum(c.incremental_search_uv)}</td>
                <td>${fmtNum(c.store_visit_uv)}</td>
                <td>${fmtNum(c.add_to_cart_uv)}</td>
                <td><strong>${fmtNum(c.expected_orders)}</strong></td>
                <td class="delta-up"><strong>¥${fmtNum(c.attributed_search_gmv_rmb)}</strong></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // Tab 4: GEO Effect
  const geoHost = el("geoContentContainer");
  if (geoHost && isStage2 && res.geo_effect) {
    const geo = res.geo_effect;
    const som = geo.share_of_model_summary || {};
    const engs = geo.ai_engines_breakdown || [];
    geoHost.innerHTML = `
      <div class="kpi-grid mb-10">
        <div class="kpi-box">
          <div class="kpi-title">KDD'24 PAWC 位置加权可见度</div>
          <div class="kpi-val">${(geo.pawc_visibility_score || {}).post_campaign_pawc ?? 0}</div>
          <div class="kpi-sub">投前基线 ${(geo.pawc_visibility_score || {}).baseline_pawc ?? 0}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-title">8大AI引擎平均 SoM</div>
          <div class="kpi-val">${som.avg_post_campaign_som_pct ?? 0}%</div>
          <div class="kpi-sub">较基线 +${som.avg_som_lift_pts ?? 0} pct pts</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-title">90天 GEO 长尾 GMV 估值</div>
          <div class="kpi-val">¥${fmtNum((geo.geo_90d_longtail_conversion || {}).attributed_geo_longtail_gmv_rmb)}</div>
          <div class="kpi-sub">高意向引流 ${fmtNum((geo.geo_90d_longtail_conversion || {}).incremental_geo_high_intent_uv_90d)} UV</div>
        </div>
      </div>
      <div class="table-responsive">
        <table>
          <thead><tr><th>AI 引擎</th><th>基线 SoM</th><th>预计中位 SoM</th><th>P10 – P90 区间</th><th>净提升</th></tr></thead>
          <tbody>
            ${engs
              .map(
                (e) => `
              <tr>
                <td><strong>${escapeHtml(e.name_cn)}</strong></td>
                <td>${e.baseline_som_pct}%</td>
                <td class="delta-up">${e.post_campaign_som_pct}%</td>
                <td class="text-muted">${e.som_p10_pct}% ~ ${e.som_p90_pct}%</td>
                <td class="delta-up">+${e.som_lift_percentage_points}%</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (geoHost) {
    geoHost.innerHTML = '<div class="surface-inset text-center p-12"><p class="text-muted mb-8">运行 Stage 2 可解锁 8 大商业 AI 引擎 GEO 测算，或切换左侧「AI声量与全球GEO」独立运行。</p></div>';
  }

  // Tab 5: ROI & Waterfall
  const roiHost = el("roiContentContainer");
  if (roiHost && isStage2 && res.roi_and_unit_economics) {
    const roi = res.roi_and_unit_economics;
    const prof = roi.roi_and_profitability || {};
    const eff = roi.media_efficiency_metrics || {};
    const mc = roi.monte_carlo_1000_runs || {};
    roiHost.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-title">CPM / CPE / CPUV</div><div class="kpi-val">¥${eff.cpm_rmb} / ¥${eff.cpe_cost_per_engagement_rmb}</div><div class="kpi-sub">CPUV: ¥${eff.cpuv_cost_per_store_or_search_uv_rmb}</div></div>
        <div class="kpi-box"><div class="kpi-title">全域 ROAS</div><div class="kpi-val">${prof.omni_channel_roas}x</div><div class="kpi-sub">Stage 1: ${prof.stage1_baseline_roas}x</div></div>
        <div class="kpi-box"><div class="kpi-title">口袋净贡献利润</div><div class="kpi-val text-emerald">¥${fmtNum(prof.net_profit_after_ad_spend_rmb)}</div><div class="kpi-sub">盈亏平衡 ${fmtNum(prof.break_even_orders)} 单</div></div>
        <div class="kpi-box"><div class="kpi-title">Monte Carlo 胜率</div><div class="kpi-val">${mc.profitable_probability_pct}%</div><div class="kpi-sub">LTV/CAC: ${prof.ltv_to_cac_ratio}x</div></div>
      </div>
    `;
  } else if (roiHost) {
    roiHost.innerHTML = '<div class="surface-inset text-muted">请运行 Stage 2 查看完整 ROI 与 Monte Carlo 分布。</div>';
  }

  // Tab 6: Agent Council
  if (isStage2 && res.agent_council) {
    renderAgentCouncil(res.agent_council);
  }
}

export function renderAgentCouncil(council) {
  const container = el("agentCouncilContainer");
  if (!container || !council) return;
  const diags = council.council_diagnostics || {};
  RECOMMENDED_SCRIPT_CACHE = String(council.recommended_optimized_script || "");

  container.innerHTML =
    Object.values(diags)
      .map(
        (d) => `
      <div class="agent-card">
        <div class="flex-between mb-6">
          <strong class="text-white text-md">${escapeHtml(d.provider)}</strong>
          <span class="stage-badge">${escapeHtml(d.status)}</span>
        </div>
        <div class="text-sub text-md mb-6">${escapeHtml(d.diagnosis_cn)}</div>
        <div class="text-muted text-sm">${escapeHtml(d.diagnosis_en)}</div>
      </div>
    `
      )
      .join("") +
    `
    <div class="surface-inset mt-10">
      <div class="text-purple font-bold mb-6">✨ 四核协同推荐合规高 GEO 脚本：</div>
      <pre class="report-pre">${escapeHtml(RECOMMENDED_SCRIPT_CACHE)}</pre>
    </div>
  `;
}

export async function triggerLiveAgentCouncil() {
  const payload = collectFormPayload();
  payload.enable_live_llm = true;
  payload.deepseek_api_key = String(getVal("deepseekApiKeyInput") || "").trim() || undefined;
  const data = await apiFetch("/api/agents/analyze", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  renderAgentCouncil(data);
  showToast("🤖 四核专家会诊完成", "ok", 3000);
}

export async function applyRecommendedScript() {
  if (!RECOMMENDED_SCRIPT_CACHE) {
    showToast("请先运行 Stage 2 或触发会诊生成推荐脚本", "warn");
    return;
  }
  setVal("scriptContent", RECOMMENDED_SCRIPT_CACHE);
  await runStage2Calculation();
}

export async function updateLiveSensitivitySimulation() {
  const res = (state.lastStage2 && state.lastStage2.result) || state.lastStage2;
  if (!res) return;
  const bDelta = parseFloat(getVal("sliderBudgetDelta", "0")) || 0;
  const pDelta = parseFloat(getVal("sliderPriceDelta", "0")) || 0;
  const rDelta = parseFloat(getVal("sliderRepeatDelta", "0")) || 0;

  setText("labelBudgetDelta", `${bDelta > 0 ? "+" : ""}${bDelta}%`);
  setText("labelPriceDelta", `${pDelta > 0 ? "+" : ""}${pDelta}%`);
  setText("labelRepeatDelta", `${rDelta > 0 ? "+" : ""}${rDelta}%`);

  const d = await apiFetch("/api/simulate/sensitivity", {
    method: "POST",
    body: JSON.stringify({
      stage2_result: res,
      budget_delta_pct: bDelta,
      price_delta_pct: pDelta,
      repeat_delta_pct: rDelta,
    }),
    silent: true,
  });
  const grid = el("liveSimulationResultGrid");
  if (!grid || !d.simulation) return;
  const fin = d.simulation.simulated_financials || {};
  const wf = fin.pocket_price_waterfall || {};
  const lev = wf.mckinsey_1pct_pricing_leverage || {};
  grid.innerHTML = `
    <div class="kpi-box"><div class="kpi-title">模拟全域订单</div><div class="kpi-val">${fmtNum(fin.simulated_orders)} 单</div><div class="kpi-sub">ROAS ${fin.simulated_roas}x</div></div>
    <div class="kpi-box"><div class="kpi-title">模拟总 GMV</div><div class="kpi-val text-emerald">¥${fmtNum(fin.simulated_gmv_rmb)}</div><div class="kpi-sub">1%定价杠杆 ${lev.operating_profit_lift_from_1pct_price_increase_pct || 0}%</div></div>
    <div class="kpi-box"><div class="kpi-title">口袋净利</div><div class="kpi-val ${Number(fin.net_pocket_profit_rmb) >= 0 ? "text-emerald" : "text-crimson"}">¥${fmtNum(fin.net_pocket_profit_rmb)}</div></div>
    <div class="kpi-box"><div class="kpi-title">含复购 LTV GMV</div><div class="kpi-val text-purple">¥${fmtNum(fin.total_lifetime_gmv_rmb)}</div><div class="kpi-sub">复购 +${fmtNum(fin.repeat_orders)} 单</div></div>
  `;
}

export async function exportCsvResult() {
  const payload = state.lastStage2 || state.lastMatrix || {};
  const type = state.lastStage2 ? "stage2" : "matrix";
  const d = await apiFetch("/api/export/csv", {
    method: "POST",
    body: JSON.stringify({ type, data: payload }),
  });
  downloadTextFile(d.filename || "via54SocialROI_export.csv", d.csv_content || "", "text/csv;charset=utf-8");
}

export function exportMarkdownReport() {
  const md = state.lastMarkdownReport || getVal("markdownReportPreview") || "# via54SocialROIReport\n";
  downloadTextFile("via54SocialROI_Report.md", md, "text/markdown;charset=utf-8");
}
