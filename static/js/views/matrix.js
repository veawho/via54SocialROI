// via54SocialROIPro v4.0.0 — Multi-Account Detection & Matrix Portfolio Views (Tab 8 & View 5)

import { apiFetch } from "../api/client.js";
import { renderMatrixBubbleSvg } from "../charts/svg.js";
import { state } from "../state/store.js";
import { el, escapeHtml, fmtNum, getVal, setText, setVal, showToast } from "../utils/dom.js";
import { updateGlobalProvenanceBanner } from "./provenance.js";

const DEFAULT_MATRIX_POOL = [
  "https://www.xiaohongshu.com/user/profile/64a8b91c000000001203d9f1",
  "xhs_medical_skincare_kol",
  "douyin_health_otc_kol",
  "bili_hardcore_tech_review",
  "channels_family_wellness_kol",
].join("\n");

export function resetDefaultMatrixPool() {
  setVal("matrixAccountsInput", DEFAULT_MATRIX_POOL);
  showToast("已恢复跨平台 5 账号示范池（PRESETS · SYNTHETIC）", "ok", 2500);
}

export function addCurrentFormAccountToMatrixList() {
  const url = String(getVal("accountUrl") || "").trim() || String(getVal("platformSelect") || "xiaohongshu");
  const box = el("matrixAccountsInput");
  if (!box) return;
  const lines = box.value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (!lines.includes(url)) {
    lines.unshift(url);
    box.value = lines.join("\n");
    showToast(`已追加账号至矩阵队列: ${url}`, "ok", 2500);
  }
}

export function removeMatrixAccount(urlToRemove) {
  const box = el("matrixAccountsInput");
  if (!box) return;
  const lines = box.value
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s && s !== urlToRemove);
  box.value = lines.join("\n");
  runMultiAccountMatrixAnalysis();
}

export async function runMultiAccountMatrixAnalysis(collectPayloadFn) {
  const rawLines = String(getVal("matrixAccountsInput") || "")
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const formPayload = typeof collectPayloadFn === "function" ? collectPayloadFn() : {
    product: {
      product_name: getVal("productName") || "科复佳医用修复贴",
      brand_name: getVal("brandName") || "科复佳",
      category: getVal("productCategory") || "医疗器械/医用敷料",
      selling_price_rmb: parseFloat(getVal("sellingPriceRmb", "118")) || 118,
      msrp_rmb: parseFloat(getVal("msrpRmb", "148")) || 148,
      campaign_budget_rmb: parseFloat(getVal("campaignBudgetRmb", "18500")) || 18500,
    },
    stage2: {
      script_content: getVal("scriptContent") || "",
      campaign_theme: getVal("campaignTheme") || "",
    },
  };

  const accountsSpec = rawLines.map((line) => ({
    account_url: line,
    use_marvis_live: false,
  }));

  const data = await apiFetch("/api/calculate/matrix", {
    method: "POST",
    body: JSON.stringify({
      accounts: accountsSpec,
      product: formPayload.product,
      stage2: formPayload.stage2,
      matrix_total_budget_rmb: parseFloat(getVal("matrixTotalBudgetInput", "95000")) || 95000,
    }),
  });
  state.lastMatrix = data;
  if (data.data_provenance) {
    updateGlobalProvenanceBanner(data.data_provenance);
  }
  renderMultiAccountMatrix(data);
  syncDedicatedMatrixView();
  return data;
}

export function syncDedicatedMatrixView() {
  const srcSummary = el("matrixPortfolioSummaryContainer");
  const srcRank = el("matrixRankingTableContainer");
  const dest = el("matrixDedicatedContainer");
  if (!dest) return;
  if (srcSummary && srcSummary.innerHTML) {
    dest.innerHTML = `
      <div class="mb-12">${srcSummary.innerHTML}</div>
      <div class="card border-l-blue">
        <div class="card-header"><h2>横向 PK 与最优分配</h2></div>
        ${srcRank ? srcRank.innerHTML : ""}
      </div>
    `;
  } else {
    dest.innerHTML = `
      <div class="surface-inset text-center p-12">
        <p class="text-body mb-8">点击下方按钮运行多平台达人矩阵检测与 Hill 边际收益背包寻优。</p>
        <button class="btn btn-teal" data-action="run-matrix">⚡ 运行多账号矩阵精算</button>
      </div>
    `;
  }
}

export function renderMultiAccountMatrix(data) {
  if (!data) return;
  const ps = data.portfolio_summary || {};
  const opt = data.budget_optimization || {};
  const rows = [...(data.account_ranking || [])];
  const sortBy = String(getVal("matrixSortSelect", "efficiency"));

  if (sortBy === "roas") rows.sort((a, b) => Number(b.omni_roas) - Number(a.omni_roas));
  else if (sortBy === "fit") rows.sort((a, b) => Number(b.fit_score) - Number(a.fit_score));
  else if (sortBy === "views") rows.sort((a, b) => Number(b.stage2_views) - Number(a.stage2_views));
  else if (sortBy === "search_uv") rows.sort((a, b) => Number(b.total_search_uv) - Number(a.total_search_uv));
  else rows.sort((a, b) => Number(b.efficiency_score_100) - Number(a.efficiency_score_100));

  setText("matrixCountBadge", `${ps.account_count || rows.length} 个账号 · 覆盖 ${ps.platform_count || 1} 大平台`);
  setText("matrixOptLiftBadge", `算法预算寻优较均分提升 +${opt.gmv_lift_vs_equal_split_pct || 0}% GMV`);

  const topWinner = rows[0] || {};
  const fundedPlans = (opt.allocation_plan || []).filter((a) => Number(a.recommended_posts || 0) > 0);
  const topAlloc = fundedPlans[0] || (opt.allocation_plan && opt.allocation_plan[0]) || {};
  const allocSummaryPhrase = fundedPlans.length > 0
    ? `建议优先给 <strong>${escapeHtml(topAlloc.account_name || topWinner.account_name || "")}</strong> 分配 <strong>¥${fmtNum(topAlloc.allocated_budget_rmb || 0)}（投 ${topAlloc.recommended_posts} 篇）</strong>，共组合投放 <strong>${fundedPlans.length} 个高优账号</strong>，预期总成交估值 <strong class="delta-up">¥${fmtNum(opt.optimized_portfolio_gmv_rmb)}</strong>（比均分多 +${opt.gmv_lift_vs_equal_split_pct || 0}%）`
    : `当前总预算 ¥${fmtNum(opt.target_total_budget_rmb)} 低于单篇最低报价，建议上调预算。`;

  const sumHost = el("matrixPortfolioSummaryContainer");
  if (sumHost) {
    sumHost.innerHTML = `
      <div class="feedback-banner-teal mt-8 mb-10">
        <strong class="text-emerald text-md">🏆 多账号选号区间结论：</strong>
        综合效能第 1 名 <strong>[${escapeHtml(topWinner.platform_cn || "")}] ${escapeHtml(topWinner.account_name || "")}</strong>
        （综合分 <strong>${topWinner.efficiency_score_100 || 0}</strong>，ROAS <strong>${topWinner.omni_roas || 0}x</strong>）。<br/>
        💡 <strong>总预算 ¥${fmtNum(opt.target_total_budget_rmb)} 寻优配比：</strong>${allocSummaryPhrase}
      </div>
      <div class="kpi-grid">
        <div class="kpi-box">
          <div class="kpi-title">矩阵曝光 / Sainsbury 去重触达</div>
          <div class="kpi-val">${fmtNum(ps.total_expected_views)} / ${fmtNum(ps.deduplicated_net_reach_uv || ps.deduplicated_unique_reach_uv)}</div>
          <div class="kpi-sub">受众重合率 ${ps.audience_overlap_rate_pct}% | 触达频次 ${ps.avg_touch_frequency}x</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-title">跨平台协同乘数 (Synergy)</div>
          <div class="kpi-val text-purple">${ps.cross_platform_synergy_multiplier}x</div>
          <div class="kpi-sub">覆盖 ${ps.platform_count} 平台 · 粉丝合计 ${fmtNum(ps.total_followers)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-title">三大电商协同回搜 UV</div>
          <div class="kpi-val">${fmtNum(ps.synergized_total_search_uv)}</div>
          <div class="kpi-sub">京 ${fmtNum(ps.synergized_jd_search_uv)} | 淘 ${fmtNum(ps.synergized_tmall_search_uv)} | 美 ${fmtNum(ps.synergized_meituan_search_uv)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-title">联合 GEO 平均声量 (SoM)</div>
          <div class="kpi-val">${ps.portfolio_combined_geo_som_pct}%</div>
          <div class="kpi-sub">较基线 +${ps.portfolio_geo_som_lift_pts} pct pts</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-title">矩阵协同 GMV & ROAS</div>
          <div class="kpi-val text-emerald">¥${fmtNum(ps.synergized_omni_gmv_rmb)} (${ps.portfolio_blended_roas}x)</div>
          <div class="kpi-sub">刊例总预算 ¥${fmtNum(ps.total_matrix_quote_spend_rmb)}</div>
        </div>
      </div>
    `;
  }

  const chartHost = el("matrixVisualChartContainer");
  if (chartHost) {
    chartHost.innerHTML = renderMatrixBubbleSvg(rows);
  }

  const rankHost = el("matrixRankingTableContainer");
  if (rankHost) {
    rankHost.innerHTML = `
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>排名</th>
              <th>[平台] 社媒账号 & 粉丝</th>
              <th>契合度</th>
              <th>刊例价 / CPM</th>
              <th>Stage 2 曝光</th>
              <th>回搜 UV</th>
              <th>GEO SoM</th>
              <th>GMV & ROAS</th>
              <th>效能分 & 建议</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r, idx) => `
              <tr>
                <td><strong>#${idx + 1}</strong></td>
                <td>
                  <strong class="text-white">[${escapeHtml(r.platform_cn)}] ${escapeHtml(r.account_name)}</strong><br/>
                  <span class="text-xs text-muted">粉丝 ${fmtNum(r.followers)} | 笔记 ${r.recent_posts_count || 0} 篇</span>
                </td>
                <td><span class="stage-badge">${escapeHtml(String(r.fit_grade || "").split(" ")[0])} (${r.fit_score})</span></td>
                <td><strong>¥${fmtNum(r.unit_quote_rmb)}</strong><br/><span class="text-xs text-muted">CPM ¥${r.cpm_rmb}</span></td>
                <td><strong>${fmtNum(r.stage2_views)}</strong> <span class="delta-up">(+${r.views_lift_pct}%)</span></td>
                <td><strong class="delta-up">${fmtNum(r.total_search_uv)}</strong></td>
                <td>PAWC ${r.pawc_score}<br/><span class="delta-up">SoM ${r.avg_geo_som_pct}%</span></td>
                <td><strong class="delta-up">¥${fmtNum(r.omni_gmv_rmb)}</strong><br/>ROAS <strong>${r.omni_roas}x</strong></td>
                <td><strong class="text-amber">${r.efficiency_score_100}分</strong> · ${escapeHtml(r.allocation_tier)}</td>
                <td class="text-nowrap">
                  <button class="btn btn-primary btn-sm" data-action="matrix-inspect" data-row-index="${Number(r.index || idx + 1) - 1}">🔍 深潜</button>
                  <button class="btn btn-danger btn-sm" data-action="matrix-remove" data-account-url="${escapeHtml(r.account_url)}">🗑️</button>
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  const plan = opt.allocation_plan || [];
  const optHost = el("matrixBudgetOptimizerContainer");
  if (optHost) {
    optHost.innerHTML = `
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>优先级</th>
              <th>社媒账号</th>
              <th>单篇刊例价</th>
              <th>推荐投放篇数</th>
              <th>最优分配预算 (¥)</th>
              <th>配比权重</th>
              <th>贡献 GMV (¥)</th>
              <th>折算 ROAS</th>
              <th>执行策略</th>
            </tr>
          </thead>
          <tbody>
            ${plan
              .map((p) => {
                const barW = Math.min(100, Math.max(0, Number(p.budget_share_pct || 0)));
                return `
                  <tr>
                    <td><strong>#${p.rank}</strong></td>
                    <td><strong>[${escapeHtml(p.platform_cn)}] ${escapeHtml(p.account_name)}</strong></td>
                    <td>¥${fmtNum(p.unit_quote_rmb)}</td>
                    <td><strong>${p.recommended_posts} 篇</strong></td>
                    <td class="delta-up"><strong>¥${fmtNum(p.allocated_budget_rmb)}</strong></td>
                    <td>
                      <svg width="72" height="10" aria-hidden="true"><rect x="0" y="0" width="72" height="10" fill="#090d16" rx="3"/><rect x="0" y="0" width="${(barW * 0.72).toFixed(1)}" height="10" fill="#10b981" rx="3"/></svg>
                      <strong>${p.budget_share_pct}%</strong>
                    </td>
                    <td class="delta-up"><strong>¥${fmtNum(p.projected_allocated_gmv_rmb)}</strong></td>
                    <td><strong>${p.projected_allocated_roas}x</strong></td>
                    <td class="text-sm text-muted">${escapeHtml(p.allocation_tier)} — ${escapeHtml(p.allocation_advice_cn)}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }
}
