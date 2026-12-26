// via54SocialROIPro v4.0.0 — Module 3: Full-Spectrum All-EO 6-Layer Panorama Workbench (SEO -> AEO -> GEO -> GAO -> GMO -> GDO)

import { apiFetch } from "../api/client.js";
import { state } from "../state/store.js";
import {
  downloadTextFile,
  el,
  escapeHtml,
  fmtNum,
  getVal,
  setVal,
  showToast,
} from "../utils/dom.js";
import { updateGlobalProvenanceBanner } from "./provenance.js";

const INDUSTRY_OPTIONS = [
  ["healthcare_medical", "大健康 / 医美器械护肤 (Healthcare 14.1%)"],
  ["ecommerce_dtc", "电商零售 / 跨境 DTC (E-commerce DTC 19.3%)"],
  ["manufacturing_b2b", "制造业 / B2B 工业品 (Manufacturing B2B 31.2%)"],
  ["saas_software", "SaaS / 软件与科技工具 (SaaS 13.2%)"],
  ["travel_hospitality", "旅游 / 酒店文旅 (Travel 25.0%)"],
  ["media_community", "媒体内容 / 社区平台 (Media 18.6%)"],
  ["education", "教育培训 / 知识服务 (Education 11.9%)"],
  ["local_services", "本地生活 / 门店服务 (Local Services 11.7%)"],
  ["marketing_agency", "营销服务 / 广告代理 (Agency 10.6%)"],
  ["real_estate", "房地产 / 家装耐消 (Real Estate 9.9%)"],
  ["legal", "法律合规服务 (Legal YMYL 4.0%)"],
  ["finance_insurance", "金融 / 银行保险 (Finance YMYL 2.1%)"],
  ["overall", "全行业均值 (Overall 13.9%)"],
];

const CHANNEL_OPTIONS = [
  ["official_site", "官方网站 (Official)", true],
  ["reddit_zhihu", "知乎 / Reddit 社区", true],
  ["industry_media", "行业媒体 / 白皮书", true],
  ["linkedin_b2b", "LinkedIn / B2B 名录", false],
  ["g2_capterra_dianping", "G2 / 点评真实口碑", false],
  ["registry_business_info", "国械注准 / 工商资质", true],
];

const DEFAULT_EO_CORPUS = [
  "【核心结论】科复佳医用透明质酸钠修复贴（$39.9 / ¥118）适用医美光子嫩肤术后及敏感肌泛红修护场景，临床观察显示72小时泛红下降42.6%，不适用开放性渗血创面。",
  "背景与实测过程：针对屏障受损痛点，本方案采用国械注准二类医用无菌透明质酸钠敷料，14天对照组临床测试显示经皮水分流失改善显著。在知乎与行业医疗媒体对比中，兼具第三方检测报告与透明报价。",
  "FAQ常见问题：是否支持退换与售后SLA？京东/天猫旗舰店及官网有售，支持7天无忧退换、专业药师咨询与完整验收说明。",
].join("\n\n");

function toneClass(score) {
  if (score >= 78) return "text-emerald";
  if (score >= 60) return "text-blue";
  if (score >= 48) return "text-amber";
  return "text-crimson";
}

function consensusBadgeHtml(taxonomy = {}) {
  const lvl = taxonomy.consensus_level || "";
  if (lvl === "VENDOR_COINED_LOW_CONSENSUS") {
    return `<span class="stage-badge badge-amber">${escapeHtml(taxonomy.consensus_badge_cn || "厂商概念·实质映射")}</span>`;
  }
  return `<span class="stage-badge badge-emerald">${escapeHtml(taxonomy.consensus_badge_cn || "高共识")}</span>`;
}

export function mountEoPanoramaView() {
  const root = el("eoPanoramaRoot");
  if (!root || state.eoPanoramaMounted) return;
  state.eoPanoramaMounted = true;

  const indOpts = INDUSTRY_OPTIONS.map(([val, label]) => `<option value="${escapeHtml(val)}">${escapeHtml(label)}</option>`).join("");
  const chChecks = CHANNEL_OPTIONS.map(
    ([val, label, checked]) =>
      `<label class="inline-check text-xs"><input type="checkbox" class="eo-channel-cb" value="${escapeHtml(val)}" ${checked ? "checked" : ""} /> ${escapeHtml(label)}</label>`
  ).join("");

  root.innerHTML = `
    <div class="card border-l-purple">
      <div class="card-header">
        <h2>🧭 模块三 · 全谱系 EO 六层实证测算 (SEO → AEO → GEO[AIO/LLMO/GSO] → GAO → GMO → GDO)</h2>
        <span class="module-pill-badge">2026-11 KB Calibrated</span>
      </div>
      <div class="text-sm text-muted mb-10">
        依据知识库 4 份实证基线严格标定：区分学术/行业高共识层 (SEO/AEO/GEO) 与厂商概念的实质映射层 (GAO/GMO/GDO)，内置 Boring Marketing 17,206 查询行业基准、Ansvisor 坑位稀缺度、Pew 1% 现实点击、JSON-LD 双面实证与 Ipsos/Zeta/G2 购买委托评估。
      </div>
      <div class="form-grid mb-10">
        <div><label>品牌名称 / Brand Name</label><input type="text" id="eoBrandName" value="科复佳 (Kefujia)" /></div>
        <div><label>产品或解决方案 / Product</label><input type="text" id="eoProductName" value="科复佳医用透明质酸钠修复贴" /></div>
        <div><label>所属行业基准 (Boring Marketing 12行业)</label><select id="eoIndustrySelect">${indOpts}</select></div>
        <div><label>有效客单价 (AOV USD · 决定 GMO AI委托梯度)</label><input type="number" id="eoAovUsd" value="39.9" min="1" step="0.1" /></div>
        <div><label>上游传统 SEO / IR 排名分 (0-100 · C-SEO P0门限)</label><input type="number" id="eoBaselineSeo" value="68" min="0" max="100" /></div>
        <div><label>竞品拥挤度 (Competitors Optimizing Query)</label><input type="number" id="eoCompetitorCount" value="4" min="1" max="30" /></div>
        <div><label>内容距今未更新月数 (<=12月享 +88% 时效加成)</label><input type="number" id="eoUpdatedMonths" value="3" min="0" max="60" step="0.5" /></div>
        <div><label>Prompt 采样次数 N (快速>=3 / 稳定基线 30-40)</label><input type="number" id="eoSampleRuns" value="3" min="1" max="100" /></div>
        <div><label>月度 AI 相关提问盘量 (用于 Pew 现实点击估算)</label><input type="number" id="eoMonthlyQueries" value="10000" min="100" step="500" /></div>
        <div class="flex-row gap-6 flex-wrap mt-10">
          <label class="inline-check text-xs"><input type="checkbox" id="eoHasSitemap" checked /> sitemap.xml</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoHasCanonical" checked /> canonical</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoSsrRendered" checked /> SSR 服务端渲染</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoAllowCitationBots" checked /> 允许引用Bot (OAI-SearchBot / Claude-SearchBot / PerplexityBot / Perplexity-User)</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoHasIndexNow" checked /> IndexNow 秒级索引</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoHasCleanI18n" checked /> 独立 /en/ 多语子目录</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoOgImageRaster" checked /> PNG/WebP 社交卡片</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoContentSignals" checked /> Content Signals 声明</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoHasJsonLdGraph" checked /> JSON-LD @graph/@id/sameAs</label>
          <label class="inline-check text-xs"><input type="checkbox" id="eoHasLlmsTxt" /> llms.txt (P3非KPI)</label>
        </div>
        <div class="form-full">
          <label>跨平台实体与第三方挣得媒体覆盖 (GAO · Muck Rack 84% 外部引用来源):</label>
          <div class="flex-row gap-8 flex-wrap surface-inset">${chChecks}</div>
        </div>
        <div class="form-full">
          <label>待测页面 / 详情页 / 案例与 FAQ 全文本 (同步评估 AEO 40词直答、GEO 九策略、GMO 承接与 GDO 三问):</label>
          <textarea id="eoCorpusText" rows="5">${escapeHtml(DEFAULT_EO_CORPUS)}</textarea>
        </div>
        <div class="form-full flex-row gap-6 flex-wrap">
          <button class="btn btn-purple btn-lockable" id="btnRunEoPanorama" type="button">🧭 运行全谱系 EO 六层测算</button>
          <button class="btn btn-sm" id="btnEoSyncWorkbench" type="button">🔄 同步工作台语料</button>
          <button class="btn btn-teal btn-sm" id="btnEoExportMd" type="button">📄 导出双语 EO 报告 (.md)</button>
        </div>
      </div>
    </div>
    <div id="eoPanoramaResults"></div>
  `;

  el("btnRunEoPanorama")?.addEventListener("click", () => runEoPanoramaEvaluation().catch(() => {}));
  el("btnEoSyncWorkbench")?.addEventListener("click", () => {
    const b = String(getVal("brandName", "") || getVal("geoStandaloneBrand", "") || "").trim();
    const p = String(getVal("productName", "") || getVal("geoStandaloneProduct", "") || "").trim();
    const txt = String(getVal("scriptContent", "") || getVal("geoStandaloneContent", "") || "").trim();
    const rmb = parseFloat(getVal("sellingPriceRmb", "0") || "0");
    if (b) setVal("eoBrandName", b);
    if (p) setVal("eoProductName", p);
    if (txt) setVal("eoCorpusText", txt);
    if (rmb > 0) setVal("eoAovUsd", (rmb / 7.25).toFixed(1));
    showToast("已同步当前工作台品牌、客单与文案语料", "ok", 2200);
  });
  el("btnEoExportMd")?.addEventListener("click", () => {
    if (!state.lastEoPanorama || !state.lastEoPanorama.markdown_report) {
      showToast("请先运行一次全谱系 EO 测算", "warn");
      return;
    }
    downloadTextFile("via54_All_EO_6Layer_Report.md", state.lastEoPanorama.markdown_report, "text/markdown;charset=utf-8");
  });
}

export async function runEoPanoramaEvaluation() {
  mountEoPanoramaView();
  const checkedChannels = Array.from(document.querySelectorAll(".eo-channel-cb:checked")).map((cb) => cb.value);
  const numOr = (raw, fallback) => {
    const n = Number(raw);
    return raw !== "" && raw != null && Number.isFinite(n) ? n : fallback;
  };
  const intOr = (raw, fallback) => {
    const n = parseInt(String(raw ?? ""), 10);
    return Number.isFinite(n) ? n : fallback;
  };

  const payload = {
    brand_name: String(getVal("eoBrandName", "科复佳 (Kefujia)") || "").trim(),
    product_name: String(getVal("eoProductName", "科复佳医用透明质酸钠修复贴") || "").trim(),
    industry: String(getVal("eoIndustrySelect", "healthcare_medical") || "healthcare_medical"),
    aov_usd: numOr(getVal("eoAovUsd", "39.9"), 39.9),
    baseline_seo_rank_score: numOr(getVal("eoBaselineSeo", "68"), 68),
    competitor_adoption_count: intOr(getVal("eoCompetitorCount", "4"), 4),
    updated_months_ago: numOr(getVal("eoUpdatedMonths", "3"), 3),
    sample_runs: intOr(getVal("eoSampleRuns", "3"), 3),
    monthly_ai_queries: intOr(getVal("eoMonthlyQueries", "10000"), 10000),
    has_sitemap: Boolean(el("eoHasSitemap")?.checked),
    has_canonical: Boolean(el("eoHasCanonical")?.checked),
    ssr_rendered: Boolean(el("eoSsrRendered")?.checked),
    allow_citation_bots: Boolean(el("eoAllowCitationBots")?.checked),
    has_indexnow: Boolean(el("eoHasIndexNow")?.checked),
    has_clean_i18n_subdir: Boolean(el("eoHasCleanI18n")?.checked),
    og_image_is_raster: Boolean(el("eoOgImageRaster")?.checked),
    content_signals_declared: Boolean(el("eoContentSignals")?.checked),
    has_json_ld_graph: Boolean(el("eoHasJsonLdGraph")?.checked),
    has_llms_txt: Boolean(el("eoHasLlmsTxt")?.checked),
    third_party_channels: checkedChannels,
    content_text: String(getVal("eoCorpusText", "") || "").trim(),
  };

  if (!payload.brand_name && !payload.product_name && !payload.content_text) {
    showToast("请至少填写品牌、产品名或待测文本", "warn");
    return;
  }

  const res = await apiFetch("/api/geo/eo_full", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  state.lastEoPanorama = res;
  updateGlobalProvenanceBanner(res.data_provenance);
  renderEoPanoramaResult(res);
  showToast("✅ 模块三：全谱系 EO 六层实证测算完成", "ok", 3000);
}

function renderEoPanoramaResult(res) {
  const host = el("eoPanoramaResults");
  if (!host || !res) return;

  const layers = res.layers || {};
  const ind = res.industry_benchmark || {};
  const cvm = res.citation_vs_mention_summary || {};
  const engines = res.engine_matrix || [];
  const tf = res.traffic_realism_funnel || {};
  const stab = res.sampling_stability || {};
  const jld = res.json_ld_dual_evidence || {};
  const llms = res.llms_txt_honest_note || {};
  const cnComp = res.china_compliance_audit || {};
  const seoChecks = (layers.seo || {}).checks || {};
  const ghostGuard = (layers.geo || {}).ghost_citation_guard || {};
  const gmoC = (layers.gmo || {}).checks || {};
  const gdoQ = (layers.gdo || {}).three_questions || {};
  const gdoG2 = (layers.gdo || {}).g2_2026_buyer_benchmarks || {};
  const road = res.priority_roadmap || {};
  const syn = res.synonym_map || {};

  const layerCardsHtml = ["seo", "aeo", "geo", "gao", "gmo", "gdo"]
    .map((k) => {
      const lr = layers[k] || {};
      const tx = lr.taxonomy || {};
      const f0 = (lr.findings_cn || [])[0] || "";
      return `
        <div class="kpi-box">
          <div class="flex-between mb-6">
            <strong>${escapeHtml(tx.code || k.toUpperCase())} · ${escapeHtml(tx.short_goal_cn || "")}</strong>
            ${consensusBadgeHtml(tx)}
          </div>
          <div class="kpi-val ${toneClass(Number(lr.score_100 || 0))}">${Number(lr.score_100 || 0).toFixed(1)} <span class="text-xs text-muted">/ 100</span></div>
          <div class="kpi-sub">${escapeHtml(tx.name_cn || "")}</div>
          <div class="text-xs text-muted mt-4">${escapeHtml(f0)}</div>
        </div>
      `;
    })
    .join("");

  const synHtml = Object.entries(syn)
    .map(([k, v]) => `<span class="hint-tag">${escapeHtml(k)} → ${escapeHtml(v.canonical_layer)} (${escapeHtml(v.full_name)})</span>`)
    .join(" ");

  const evidenceBadge = (ev) => {
    if (ev === "KB_VERIFIED") return `<span class="stage-badge badge-emerald">KB实测</span>`;
    if (ev === "PARTIAL_KB") return `<span class="stage-badge badge-teal">部分实测</span>`;
    return `<span class="stage-badge badge-amber">模型假设</span>`;
  };

  const engineRowsHtml = engines
    .map(
      (r) => `
      <tr>
        <td><strong>${escapeHtml(r.name)}</strong> <span class="stage-badge">${escapeHtml(r.region === "china" ? "国内" : "海外")}</span></td>
        <td class="text-nowrap">${evidenceBadge(r.evidence)}</td>
        <td>~${fmtNum(r.avg_slots)} 位 <span class="text-xs text-muted">(${escapeHtml(r.slot_scarcity)})</span></td>
        <td>${Number(r.baseline_citation_pct || 0).toFixed(2)}%</td>
        <td class="${r.citation_delta_pts >= 0 ? "delta-up" : "text-rose"}">${Number(r.projected_citation_pct || 0).toFixed(2)}% (${r.citation_delta_pts >= 0 ? "+" : ""}${escapeHtml(String(r.citation_delta_pts))})</td>
        <td class="text-purple font-bold">${Number(r.projected_mention_ars_pct || 0).toFixed(1)}%</td>
        <td>#${escapeHtml(String(r.estimated_slot_position))} · ${r.datos_slot_ctr_pct == null ? "CTR 未测" : `CTR ${escapeHtml(String(r.datos_slot_ctr_pct))}%`}</td>
        <td class="text-muted">[${escapeHtml(String((r.schulte_ci_band || [])[0]))}% ~ ${escapeHtml(String((r.schulte_ci_band || [])[1]))}%]</td>
      </tr>
    `
    )
    .join("");
  const engineNotesHtml = (res.engine_evidence_notes_cn || []).map((n) => `<li class="text-xs text-muted">${escapeHtml(n)}</li>`).join("");
  const autoPct = gmoC.autonomous_purchase_willingness_pct;
  const autoRange = gmoC.autonomous_purchase_willingness_range_pct || [16, 48];
  const autoTxt = autoPct == null ? `未测 (${autoRange[0]}–${autoRange[1]}%)` : `${Number(autoPct).toFixed(0)}%`;

  const ahrefs = jld.ahrefs_did_study || {};
  const volpini = jld.volpini_rag_study || {};
  const q1 = gdoQ.q1_fit_and_boundaries || {};
  const q2 = gdoQ.q2_capability_and_cases || {};
  const q3 = gdoQ.q3_value_and_risk_control || {};

  const roadmapRowsHtml = (road.priority_actions || [])
    .map((a) => {
      const cls = a.priority === "P0" ? "badge-rose" : a.priority === "P1" ? "badge-amber" : "badge-teal";
      return `
        <tr>
          <td><span class="stage-badge ${cls}">${escapeHtml(a.priority)}</span></td>
          <td><strong>${escapeHtml(a.layer)}</strong></td>
          <td class="text-sm">${escapeHtml(a.action_cn)}</td>
          <td class="text-xs text-muted">${escapeHtml(a.action_en)}</td>
        </tr>
      `;
    })
    .join("");

  const p3Html = (road.p3_non_kpi || []).map((x) => `<li class="text-xs text-muted">${escapeHtml(x)}</li>`).join("");
  const redHtml = (road.forbidden_redlines || []).map((x) => `<li class="text-xs text-rose">${escapeHtml(x)}</li>`).join("");

  host.innerHTML = `
    <div class="card border-l-emerald">
      <div class="card-header">
        <div>
          <strong class="text-lg">综合 All-EO 健康度总分：</strong>
          <strong class="text-xl ml-8 ${toneClass(Number(res.overall_eo_score_100 || 0))}">${Number(res.overall_eo_score_100 || 0).toFixed(1)} / 100</strong>
          <span class="stage-badge stage2-badge ml-8">${escapeHtml(res.overall_grade || "")}</span>
        </div>
        <div class="text-xs text-muted">行业基准: <strong>${escapeHtml(ind.label_cn || "")}</strong> (基准引用 ${ind.citation_rate_pct ?? 13.9}% · 四大引擎 54% 品牌全零)</div>
      </div>
      <div class="mb-10 flex-row gap-6 flex-wrap">${synHtml}</div>
      <div class="kpi-grid">${layerCardsHtml}</div>
    </div>

    <div class="card border-l-blue">
      <div class="card-header">
        <h2>📊 Citation ≠ Mention 口径拆分、Ansvisor 坑位稀缺度与 10 大 AI 引擎测算</h2>
        <span class="stage-badge">平均 Citation ${escapeHtml(String(cvm.avg_projected_citation_rate_pct))}% vs 推算 Mention ${escapeHtml(String(cvm.avg_projected_mention_rate_ars_pct))}%</span>
      </div>
      <div class="surface-subtle mb-10 text-sm">
        <strong>${escapeHtml(cvm.ars_health_tier_cn || "")}</strong> · ${escapeHtml(cvm.metric_separation_rule_cn || "")}
        <div class="text-xs text-muted mt-4">${escapeHtml(cvm.mention_method_evidence || "")}</div>
        <div class="text-xs text-amber mt-4"><strong>采样稳定性 (${escapeHtml(stab.stability_tier || "")}):</strong> ${escapeHtml(stab.note_cn || "")}</div>
      </div>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>AI 引擎</th>
              <th>证据等级</th>
              <th>平均引用槽位</th>
              <th>行业基准 Citation</th>
              <th>预期 Citation 引用率</th>
              <th>推算 Mention 提及率</th>
              <th>预估排位 &amp; Datos CTR</th>
              <th>Schulte 波动区间</th>
            </tr>
          </thead>
          <tbody>${engineRowsHtml}</tbody>
        </table>
      </div>
      <ul class="mt-6">${engineNotesHtml}</ul>
    </div>

    <div class="grid-2">
      <div class="card border-l-amber">
        <div class="card-header"><h2>🚦 Pew 现实点击漏斗与 40% 极限警示</h2></div>
        <div class="kpi-grid">
          <div class="kpi-box"><div class="kpi-title">月提问 ${fmtNum(tf.monthly_ai_queries)} 次引流引用</div><div class="kpi-val">${fmtNum(tf.projected_cited_impressions)}</div><div class="kpi-sub">零点击占比 ${tf.zero_click_share_pct}%+</div></div>
          <div class="kpi-box"><div class="kpi-title">预期直接内联点击 (Pew 1%)</div><div class="kpi-val text-amber">${fmtNum(tf.expected_direct_citation_clicks)}</div><div class="kpi-sub">区间 ${(tf.direct_clicks_range || [])[0]}-${(tf.direct_clicks_range || [])[1]} · 辅助回搜 ~${fmtNum(tf.expected_brand_assisted_search_clicks)}</div></div>
        </div>
        <div class="surface-inset text-xs text-body">${escapeHtml(tf.reality_caveat_cn || "")}</div>
      </div>

      <div class="card border-l-teal">
        <div class="card-header"><h2>⚖️ JSON-LD 双面实证、llms.txt 与国内团标合规</h2></div>
        <div class="surface-inset mb-8 text-xs">
          <strong>Ahrefs 1,885页 DiD:</strong> ChatGPT ${ahrefs.chatgpt_effect_pct ?? 2.2}% | AI Mode ${ahrefs.google_ai_mode_effect_pct ?? 2.4}% | AI Overviews ${ahrefs.ai_overviews_effect_pct ?? -4.6}% (FAQPage 已于 ${escapeHtml(ahrefs.faqpage_rich_result_retired || ahrefs.faqpage_retired_date || "2026-05-07")} 退役)。<br/>
          <strong class="text-emerald-soft">Volpini (arXiv 2026-03):</strong> <code>@graph/@id/sameAs</code> 助力内部 RAG 实体检索 <strong class="text-emerald-soft">+${volpini.entity_retrieval_lift_pct ?? 29.6}%</strong>。
        </div>
        <div class="surface-inset mb-8 text-xs">
          <strong>llms.txt 评级 [${escapeHtml(llms.priority_tier || "P3_NON_KPI")}]:</strong> ${escapeHtml(llms.verdict_cn || "")}
        </div>
        <div class="surface-inset mb-8 text-xs">
          <strong>2026 技术就绪与 Ghost Citation 防护:</strong>
          IndexNow:${seoChecks.has_indexnow === false ? "✗" : "✓"} · /en/子目录:${seoChecks.has_clean_i18n_subdir === false ? "✗" : "✓"} · PNG/WebP卡片:${seoChecks.og_image_is_raster === false ? "✗" : "✓"} ·
          <span class="${ghostGuard.status === "ANCHORED" ? "text-emerald-soft" : "text-amber"}">${escapeHtml(ghostGuard.status || "ANCHORED")}</span>
          <div class="text-muted mt-4">${escapeHtml(ghostGuard.note_cn || "")}</div>
        </div>
        <div class="surface-inset text-xs">
          <strong class="${cnComp.anti_poisoning_passed ? "text-emerald-soft" : "text-rose"}">国内 2026-11 标准与防投毒:</strong> ${escapeHtml(cnComp.status_cn || "")}
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card border-l-purple">
        <div class="card-header"><h2>🛒 GMO 客单价 AI 委托梯度 (Ipsos 价格阈值 · Zeta/Salesforce 信任度)</h2><span class="stage-badge">${escapeHtml(gmoC.delegation_tier || "")}</span></div>
        <div class="kpi-grid">
          <div class="kpi-box"><div class="kpi-title">有效客单价 (AOV)</div><div class="kpi-val">$${Number(gmoC.effective_aov_usd || 0).toFixed(1)}</div><div class="kpi-sub">74%-92% 信任推荐 vs 仅 9% 愿无审核放权</div></div>
          <div class="kpi-box"><div class="kpi-title">当前客单 AI 自主下单意愿</div><div class="kpi-val text-purple">${escapeHtml(autoTxt)}</div><div class="kpi-sub">&lt;$50: 48% | &gt;$100: 16% | &gt;$250: 8% | $50-$100 未测</div></div>
        </div>
        <div class="surface-inset text-sm text-sub">${escapeHtml(gmoC.handoff_strategy_cn || "")}</div>
        <div class="text-xs text-muted mt-4">${escapeHtml(gmoC.delegation_source || "")}</div>
      </div>

      <div class="card border-l-blue">
        <div class="card-header"><h2>📑 GDO 三问量化可验证度 (G2 2026 CFO 否决防线)</h2><span class="stage-badge badge-amber">CFO 否决率 ~${gdoG2.cfo_veto_rate_pct ?? 50}% · ${escapeHtml(gdoG2.shorter_contract_demand_ratio || "7/10")} 要求短约</span></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>GDO 验证问题</th><th>得分</th><th>核心证据检查</th></tr></thead>
            <tbody>
              <tr><td><strong>${escapeHtml(q1.label_cn || "Q1 适用与边界")}</strong></td><td class="${toneClass(q1.score_100)}">${q1.score_100 ?? 0}</td><td class="text-xs">场景:${q1.has_persona_scenario ? "✓" : "✗"} · 前提:${q1.has_prerequisites ? "✓" : "✗"} · <strong>显式边界:${q1.has_explicit_boundaries ? "✓" : "✗"}</strong></td></tr>
              <tr><td><strong>${escapeHtml(q2.label_cn || "Q2 能力与案例")}</strong></td><td class="${toneClass(q2.score_100)}">${q2.score_100 ?? 0}</td><td class="text-xs">6段案例: ${q2.case_parts_count ?? 0}/6 · 第三方外证: ${q2.has_external_proof ? "✓" : "✗"}</td></tr>
              <tr><td><strong>${escapeHtml(q3.label_cn || "Q3 报价与风控")}</strong></td><td class="${toneClass(q3.score_100)}">${q3.score_100 ?? 0}</td><td class="text-xs">透明价格:${q3.has_pricing_tco ? "✓" : "✗"} · 验收SLA:${q3.has_sla_acceptance ? "✓" : "✗"} · 售后/短约:${q3.has_warranty_refund ? "✓" : "✗"}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card border-l-rose">
      <div class="card-header"><h2>🛠️ 务实 P0–P3 优先级落地路线图与绝对红线禁区</h2></div>
      <div class="table-responsive mb-10">
        <table>
          <thead><tr><th>优先级</th><th>归属层</th><th>中文执行动作</th><th>English Action</th></tr></thead>
          <tbody>${roadmapRowsHtml}</tbody>
        </table>
      </div>
      <div class="grid-2">
        <div class="surface-inset"><strong class="text-xs text-muted">P3 非核心 KPI 项（仅零成本顺手配置）</strong><ul class="mt-4">${p3Html}</ul></div>
        <div class="surface-inset"><strong class="text-xs text-rose">合规与防投毒绝对红线 (FORBIDDEN)</strong><ul class="mt-4">${redHtml}</ul></div>
      </div>
    </div>
  `;
}
