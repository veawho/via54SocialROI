// via54SocialROIPro v4.0.0 — View 4: Standalone 4-Stage GEO Hub & C-SEO/SAGEO Audit

import { apiFetch } from "../api/client.js";
import { renderGeoHalfLifeDecaySvg } from "../charts/svg.js";
import { state } from "../state/store.js";
import { downloadTextFile, el, escapeHtml, fmtNum, getVal, showToast } from "../utils/dom.js";
import { updateGlobalProvenanceBanner } from "./provenance.js";

export async function runGeoStandalone() {
  const brand_name = String(getVal("geoStandaloneBrand") || "").trim() || String(getVal("brandName") || "科复佳");
  const product_name = String(getVal("geoStandaloneProduct") || "").trim() || String(getVal("productName") || "医用修复贴");
  const content_text = String(getVal("geoStandaloneContent") || "").trim() || String(getVal("scriptContent") || "");
  const category = String(getVal("productCategory") || "").trim();
  const baseline_seo_rank_score = parseFloat(getVal("geoBaselineSeo", "68")) || 68.0;

  if (!brand_name && !product_name && !content_text) {
    showToast("请至少填写品牌、产品名或待评测文案", "warn");
    return;
  }

  const pkg = await apiFetch("/api/geo/standalone", {
    method: "POST",
    body: JSON.stringify({
      brand_name,
      product_name,
      content_text,
      category,
      baseline_seo_rank_score,
      record_snapshot: true,
    }),
  });
  state.lastGeoStandalone = pkg;
  updateGlobalProvenanceBanner(pkg.data_provenance);
  renderGeoStandaloneResult(pkg);
  await refreshGeoHistory(pkg.brand_key);
  showToast("✅ GEO 四阶段独立诊断 + 周期复测快照已写入 SQLite", "ok", 3500);
}

export async function refreshGeoHistory(brandKey = "") {
  const host = el("geoHistoryContainer");
  if (!host) return;
  const qs = brandKey ? `?brand_key=${encodeURIComponent(brandKey)}&limit=12` : "?limit=12";
  const data = await apiFetch(`/api/geo/history${qs}`, { silent: true });
  const rows = data.history || [];
  if (!rows.length) {
    host.innerHTML = '<div class="text-muted text-sm">暂无历史 GEO 复测快照，点击上方执行评测后将自动入库对比。</div>';
    return;
  }
  host.innerHTML = `
    <div class="table-responsive">
      <table>
        <thead>
          <tr>
            <th>#ID</th>
            <th>品牌/产品键 (Brand Key)</th>
            <th>记录时间 (Captured)</th>
            <th>平均 SoM (%)</th>
            <th>GEO-bench 9策略得分</th>
            <th>C-SEO/SAGEO 现实度</th>
            <th>PAWC 可见度</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `
            <tr>
              <td>#${fmtNum(r.id)}</td>
              <td><strong>${escapeHtml(r.brand_key)}</strong></td>
              <td class="text-muted text-sm">${escapeHtml(r.recorded_at)}</td>
              <td class="text-emerald font-bold">${Number(r.avg_som_pct || 0).toFixed(2)}%</td>
              <td>${Number(r.geo_bench_score || 0).toFixed(1)} / 100</td>
              <td class="text-purple font-bold">${Number(r.realism_score || 0).toFixed(1)} / 100</td>
              <td>${Number(r.pawc_score || 0).toFixed(1)}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

export function exportGeoMarkdownReport() {
  if (!state.lastGeoStandalone || !state.lastGeoStandalone.markdown_report) {
    showToast("请先运行一次独立 GEO 诊断", "warn");
    return;
  }
  downloadTextFile("via54SocialROI_GEO_4Stage_Report.md", state.lastGeoStandalone.markdown_report, "text/markdown;charset=utf-8");
}

export function renderGeoStandaloneResult(pkg) {
  const host = el("geoDedicatedContainer");
  if (!host || !pkg) return;

  const s1 = pkg.stage1_diagnosis || {};
  const s2 = pkg.stage2_scorecard || {};
  const s3 = pkg.stage3_pulse_plan || {};
  const s4 = pkg.stage4_retest_comparison || {};
  const realism = s1.cseo_sageo_realism_audit || {};
  const weights = realism.component_weights || {};
  const bench = s2.geo_bench_9_strategies || {};
  const engines = s1.engines || [];
  const strats = bench.strategies || [];
  const checklist = s3.biweekly_checklist || [];
  const delta = s4.delta || {};

  host.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-box">
        <div class="kpi-title">Stage 1 · 8大AI引擎平均 SoM</div>
        <div class="kpi-val">${Number(s1.avg_projected_som_pct || 0).toFixed(2)}%</div>
        <div class="kpi-sub">基线 ${Number(s1.avg_baseline_som_pct || 0).toFixed(2)}% | 梯队: ${escapeHtml((s1.brand_stature || {}).tier_name_cn || "")}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">Stage 1 · C-SEO / SAGEO 现实度得分</div>
        <div class="kpi-val text-purple">${Number(realism.realism_adjusted_geo_score || 0).toFixed(1)} / 100</div>
        <div class="kpi-sub">上游IR权重 ${weights.upstream_ir_seo_weight ?? 0.45} · 文案权重 ${weights.content_rewrite_weight ?? 0.25}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">Stage 2 · GEO-bench 九策略总分</div>
        <div class="kpi-val text-emerald">${Number(bench.composite_geo_bench_score || 0).toFixed(1)} / 100</div>
        <div class="kpi-sub">${escapeHtml(bench.grade || "")}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">Stage 4 · 复测变化对比</div>
        <div class="kpi-val text-sky">${delta.has_previous ? (delta.som_delta_pct_pts >= 0 ? "+" : "") + delta.som_delta_pct_pts + " pts" : "基线已录入"}</div>
        <div class="kpi-sub">${escapeHtml(delta.verdict_cn || "")}</div>
      </div>
    </div>

    <div class="surface-subtle mb-12">
      <div class="flex-between mb-6">
        <strong class="text-purple">🔬 学术现实度审计 (NeurIPS 2025 C-SEO Bench & KDD 2026 SAGEO Arena)</strong>
        <button class="btn btn-sm btn-primary" id="btnExportGeoMd">📥 导出 4-Stage GEO 报告 (.md)</button>
      </div>
      <div class="text-sm text-body">${escapeHtml(realism.academic_reality_warning_cn || (realism.warnings_cn || []).join("；") || "")}</div>
      <div class="text-xs text-muted mt-4">${escapeHtml(realism.remedy_summary_cn || (realism.warnings_en || []).join(" ") || "")}</div>
    </div>

    <div class="table-responsive mb-12">
      <table>
        <thead>
          <tr>
            <th>Stage 1 · AI 引擎</th>
            <th>基准 SoM (%)</th>
            <th>预计区间 SoM (%)</th>
            <th>P10 – P90 波动带 (Schulte 65% CV)</th>
            <th>净变化</th>
          </tr>
        </thead>
        <tbody>
          ${engines
            .map(
              (e) => `
            <tr>
              <td><strong>${escapeHtml(e.name || e.id)}</strong></td>
              <td>${e.baseline_som_pct}%</td>
              <td class="delta-up">${e.projected_som_pct}%</td>
              <td class="text-muted">[${(e.ci_p10_p90 || [])[0]}% ~ ${(e.ci_p10_p90 || [])[1]}%]</td>
              <td class="delta-up">+${e.lift_pts}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    </div>

    <div class="grid-2">
      <div class="card border-l-purple">
        <div class="card-header"><h2>Stage 2 · KDD'24 GEO-bench 九策略改进清单</h2></div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>策略</th><th>得分</th><th>实操改进建议</th></tr></thead>
            <tbody>
              ${strats
                .map(
                  (st) => `
                <tr>
                  <td><strong>${escapeHtml(st.name_cn)}</strong></td>
                  <td>${st.score} / 10</td>
                  <td class="text-sm text-muted">${escapeHtml(st.recommendation_cn)}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card border-l-teal">
        <div class="card-header"><h2>Stage 3 · 14天双周脉冲补种节拍 (Half-Life=11d)</h2></div>
        ${checklist
          .map(
            (c) => `
          <div class="agent-card">
            <strong class="text-teal">${escapeHtml(c.day)}</strong>
            <div class="text-sm text-main mt-4">${escapeHtml(c.action_cn)}</div>
            <div class="text-xs text-muted">${escapeHtml(c.action_en)}</div>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  const btnExp = el("btnExportGeoMd");
  if (btnExp) btnExp.addEventListener("click", exportGeoMarkdownReport);
}

export async function runGeoSchemaLab() {
  const brand_name = String(getVal("geoLabBrand", "Kefujia") || "").trim();
  const product_name = String(getVal("geoLabProduct", "Cica Repair Serum") || "").trim();
  const initial_som_pct = parseFloat(getVal("geoLabInitialSom", "28")) || 28.0;
  const content_text = String(getVal("geoLabContent", "") || "").trim();

  const data = await apiFetch("/api/geo/schema_check", {
    method: "POST",
    body: JSON.stringify({ brand_name, product_name, initial_som_pct, content_text, days: 30 }),
  });
  state.lastGeoSchemaLab = data;
  updateGlobalProvenanceBanner(data.data_provenance);

  const gg = data.global_geo_readiness || {};
  const sc = gg.schema_org_readiness || {};
  const g4 = gg.global_4_ai_som_projection || {};
  const dual = gg.json_ld_dual_evidence || {};
  const ahrefs = dual.ahrefs_did_study || {};
  const volpini = dual.volpini_rag_study || {};
  const llms = gg.llms_txt_status || {};
  const crawlers = gg.ai_crawler_policy_2026 || {};
  const ghost = gg.ghost_citation_guard || {};
  const idxNow = gg.indexnow_readiness_note || {};
  const assets = data.agent_era_5_assets || {};
  const decay = data.citation_half_life_decay || {};

  const host = el("geoSchemaLabResult");
  if (host) {
    const assetRows = [
      ["1. 品牌/价格事实一致性", (assets.asset_1_brand_facts_consistency || {}).score, (assets.asset_1_brand_facts_consistency || {}).status],
      ["2. 五元场景证据链", (assets.asset_2_scenario_5chain_alignment || {}).score, (assets.asset_2_scenario_5chain_alignment || {}).chain_completeness_ratio],
      ["3. 第三方临床/社区信源", (assets.asset_3_third_party_sources || {}).score, "Ahrefs r=0.664"],
      ["4. Agent 结构化可读性", (assets.asset_4_agent_machine_accessibility || {}).score, (assets.asset_4_agent_machine_accessibility || {}).mcp_yuanbao_friendly ? "MCP Friendly" : "Needs BLUF"],
      ["5. 全渠道搜索转化锚点", (assets.asset_5_conversion_fulfillment || {}).score, "Shelf Anchor"],
    ];
    host.innerHTML = `
      <div class="kpi-grid mb-12">
        <div class="kpi-box"><div class="kpi-title">Global GEO 综合得分</div><div class="kpi-val text-purple">${gg.composite_global_geo_score ?? 0} / 100</div><div class="kpi-sub">Schema 状态: ${escapeHtml(sc.status || "")}</div></div>
        <div class="kpi-box"><div class="kpi-title">Product / FAQ Schema</div><div class="kpi-val text-emerald">${sc.product_schema_score ?? 0} / ${sc.faqpage_schema_score ?? 0}</div><div class="kpi-sub">JSON-LD 实证校准</div></div>
        <div class="kpi-box"><div class="kpi-title">Agent 5 资产综合分</div><div class="kpi-val text-blue">${assets.composite_asset_score_100 ?? 0} / 100</div><div class="kpi-sub">ChatGPT ${g4.chatgpt_search}% · Perplexity ${g4.perplexity_pro}%</div></div>
        <div class="kpi-box"><div class="kpi-title">Day 14 半衰期留存率</div><div class="kpi-val text-amber">${decay.retention_at_day_14_pct ?? 0}%</div><div class="kpi-sub">半衰期 ${decay.half_life_days ?? 11}d (建议每14天补种)</div></div>
      </div>
      <div class="surface-subtle mb-12 text-xs">
        <strong>⚖️ JSON-LD 双面实证与 llms.txt 诚实披露：</strong>
        ${escapeHtml(ahrefs.takeaway_cn || "Ahrefs 1,885页 DiD 显示端到端引用变化近零")}
        ｜ <strong class="text-emerald-soft">Volpini (arXiv 2026-03):</strong> <code>@graph/@id/sameAs</code> 助力内部 RAG 实体检索 <strong>+${volpini.rag_entity_retrieval_lift_pct ?? 29.6}%</strong>
        ｜ <strong class="text-amber">llms.txt [${escapeHtml(llms.priority || "P3_NON_KPI")}]:</strong> ${escapeHtml(llms.note_cn || "97% 站点零 AI 爬虫访问，Google 官方忽略，仅作 P3 零成本配置")}
        <div class="mt-4">
          <strong>2026 AI 爬虫策略:</strong> 检索 <code>${escapeHtml((crawlers.ai_search || []).join(", "))}</code> · 实时代理 <code>${escapeHtml((crawlers.ai_user_agent || []).join(", "))}</code>
          ｜ <strong>Ghost Citation [${escapeHtml(ghost.status || "ANCHORED")}]:</strong> ${escapeHtml(ghost.note_cn || "")}
          ｜ <strong>IndexNow [${escapeHtml(idxNow.priority || "P1_INDEXING")}]:</strong> ${escapeHtml(idxNow.note_cn || "")}
        </div>
      </div>
      <div class="table-responsive">
        <table>
          <thead><tr><th>Topify Agent 5 核心资产</th><th>评分 (0-1.0)</th><th>状态 / 备注</th></tr></thead>
          <tbody>${assetRows.map(([n, s, st]) => `<tr><td><strong>${escapeHtml(n)}</strong></td><td>${s ?? "-"}</td><td class="text-sub">${escapeHtml(String(st || ""))}</td></tr>`).join("")}</tbody>
        </table>
      </div>
    `;
  }
  const chartHost = el("geoPulseChartContainer");
  if (chartHost) {
    chartHost.innerHTML = renderGeoHalfLifeDecaySvg(decay);
  }
  showToast("✅ 模块三：Schema.org、5 资产与 11 天半衰期脉冲分析完成", "ok", 3000);
}
