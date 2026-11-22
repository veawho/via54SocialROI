// via54SocialROIPro v4.0.0 — View 1: Executive Cockpit Controller
// Domestic waterfall, global DTC waterfall and currency display are synced independently,
// so a domestic Stage 2 run never overwrites a dedicated Global DTC calculation.

import { state } from "../state/store.js";
import { el, escapeHtml, fmtNum, setText } from "../utils/dom.js";
import { formatDualCurrency, normalizePerUnitWaterfall, perUnitDtc } from "../utils/normalize.js";

const FX_DEFAULT = 7.25;

function hideEmptyState() {
  el("execEmptyState")?.classList.add("is-hidden");
}

export function renderCockpitCurrency() {
  const money = state.cockpitMoney;
  if (!money) return;
  const fx = Number(money.fx || FX_DEFAULT);
  const b = formatDualCurrency(money.budgetRmb, state.currencyMode, fx);
  const g = formatDualCurrency(money.gmvRmb, state.currencyMode, fx);
  setText("execKpiBudget", b.main);
  setText("execKpiBudgetUsd", b.sub);
  setText("execKpiGmv", g.main);
  setText("execKpiGmvUsd", g.sub);
  document.querySelectorAll("#execKpiGrid .currency-tag[data-currency-tag]").forEach((tag) => {
    tag.textContent = state.currencyMode === "USD" ? "USD" : "RMB";
    tag.classList.toggle("tag-usd", state.currencyMode === "USD");
    tag.classList.toggle("tag-rmb", state.currencyMode !== "USD");
  });
}

export function syncCockpitDomestic(res) {
  if (!res) return;
  const isS2 = !!res.enhanced_influence_effect;
  const s1 = isS2 ? res.stage1_baseline : res;
  const roi = (res.roi_and_unit_economics && res.roi_and_unit_economics.roi_and_profitability) || {};
  const attr = (res.roi_and_unit_economics && res.roi_and_unit_economics.omni_channel_gmv_attribution) || {};
  const prod = (s1 && s1.product_summary) || {};
  const ppw = res.mckinsey_pocket_price_waterfall || {};

  const fx = Number(prod.exchange_rate_to_rmb || FX_DEFAULT);
  state.cockpitMoney = {
    budgetRmb: Number(prod.campaign_budget_rmb || roi.campaign_budget_rmb || 0),
    gmvRmb: Number(attr.omni_total_gmv_rmb || 0),
    fx,
  };
  renderCockpitCurrency();

  setText("execKpiOrders", fmtNum(Number(attr.omni_total_orders || 0)) + " 单");
  const roas = roi.omni_channel_roas !== undefined ? roi.omni_channel_roas : 0;
  setText("execKpiRoas", roas + "x");
  setText(
    "execKpiRoasSub",
    roi.break_even_orders !== undefined
      ? `盈亏平衡订单: ${fmtNum(roi.break_even_orders)} 单 | P10–P90 区间估算`
      : "含回测误差校准系数（以历史实测为准）"
  );

  const lev = ppw.mckinsey_1pct_pricing_leverage || {};
  if (lev.operating_profit_lift_from_1pct_price_increase_pct !== undefined) {
    setText("execKpiPricingLift", "+" + lev.operating_profit_lift_from_1pct_price_increase_pct + "%");
  }
  if (roi.ltv_to_cac_ratio !== undefined) {
    setText("execKpiLtvCac", roi.ltv_to_cac_ratio + "x");
  }

  const w = normalizePerUnitWaterfall(ppw.per_unit_waterfall_rmb || {});
  if (w.hasData) {
    setText("execMsrpRmb", "¥" + w.msrp.toFixed(2));
    setText("execDiscountRmb", "-¥" + w.discount.toFixed(2));
    setText("execInvoiceRmb", "¥" + w.invoice.toFixed(2));
    setText("execPlatformFeeRmb", "-¥" + w.platformFee.toFixed(2));
    setText("execFulfillmentRmb", "-¥" + w.fulfillment.toFixed(2));
    setText("execPocketPriceRmb", "¥" + w.pocket.toFixed(2));
    setText("execCogsRmb", "-¥" + w.cogs.toFixed(2));
    setText("execPocketMarginRmb", `¥${w.margin.toFixed(2)} (${w.marginPct.toFixed(1)}%)`);
  }

  // Domestic run only feeds the global waterfall when no dedicated Global DTC run exists.
  const dtc = res.cross_border_dtc_waterfall || {};
  if (!state.lastGlobalDtc && dtc.metrics_usd) {
    syncCockpitGlobal(dtc.metrics_usd, "国内测算推导 (未运行出海工作台)", Number(dtc.exchange_rate_to_rmb || fx));
  }

  const ecom = (isS2 ? res.enhanced_ecommerce_search_lift_effect : s1 && s1.ecommerce_search_lift_effect) || {};
  const channels = ecom.channels || {};
  const tbody = el("execChannelsTableBody");
  if (tbody && Object.keys(channels).length > 0) {
    tbody.innerHTML = Object.entries(channels)
      .map(([k, ch]) => {
        const nameCn = escapeHtml(ch.platform_name_cn || ch.name_cn || k);
        const market = k.includes("shopify") || k.includes("amazon") || k.includes("tiktok_shop")
          ? '<span class="currency-tag tag-usd">出海</span>'
          : '<span class="currency-tag tag-rmb">国内</span>';
        const gmvRmb = Number(ch.attributed_search_gmv_rmb || 0);
        return `
          <tr>
            <td><strong>${nameCn}</strong></td>
            <td>${market}</td>
            <td>${fmtNum(ch.store_visit_uv || 0)}</td>
            <td>${fmtNum(ch.add_to_cart_uv || 0)}</td>
            <td>${fmtNum(ch.expected_orders || 0)}</td>
            <td class="delta-up">¥${fmtNum(Math.round(gmvRmb))}</td>
            <td>$${fmtNum(Math.round(gmvRmb / fx))}</td>
          </tr>
        `;
      })
      .join("");
  }

  const verdictHost = el("execVerdictHost");
  const btCal = (s1 && s1.model_diagnostics && s1.model_diagnostics.backtest_calibration) || res.backtest_calibration_status || {};
  if (verdictHost && btCal.status !== undefined) {
    verdictHost.innerHTML = `
      <div class="card border-l-blue">
        <div class="flex-between">
          <strong>📐 回测误差校准状态 (Backtest Calibration Notice)</strong>
          <span class="stage-badge">${escapeHtml(btCal.status_label_cn || btCal.status || "未校准")}</span>
        </div>
        <div class="text-sm text-body mt-4">
          样本数: ${fmtNum(btCal.sample_count)} · MAPE: ${btCal.mape_pct !== null && btCal.mape_pct !== undefined ? escapeHtml(btCal.mape_pct + "%") : "暂无"} · 置信折减系数: ${escapeHtml(String(btCal.confidence_multiplier ?? 1.0))}x
        </div>
      </div>
    `;
  }
  hideEmptyState();
}

export function syncCockpitGlobal(metricsUsd, sourceLabel = "出海工作台", fx = FX_DEFAULT) {
  const u = perUnitDtc(metricsUsd);
  if (!u.hasData) return;
  const rate = Number(fx) > 0 ? Number(fx) : FX_DEFAULT;
  setText("execAovUsd", "$" + u.aov.toFixed(2) + " (¥" + (u.aov * rate).toFixed(2) + ")");
  setText("execGatewayFeeUsd", "-$" + u.gateway.toFixed(2));
  setText("execFulfillment3plUsd", "-$" + u.fulfillment.toFixed(2));
  setText("execReturnReserveUsd", "-$" + u.returns.toFixed(2));
  setText("execCogsUsd", "-$" + u.cogs.toFixed(2));
  setText("execPocketProfitUsd", "$" + u.pocket.toFixed(2) + " (" + u.pocketPct.toFixed(1) + "%)");
  setText("execLtvUsd", "$" + u.ltv.toFixed(2) + " (LTV/CAC: " + u.ltvCac + "x)");
  setText(
    "execTotalDtcNetProfit",
    "$" + fmtNum(Math.round(u.netProfit * 100) / 100) + " USD (¥" + fmtNum(Math.round(u.netProfit * rate)) + ")"
  );
  setText("execGlobalSourceTag", "来源: " + sourceLabel);
  hideEmptyState();
}

// Backward-compatible entry point used by the domestic workbench.
export function syncExecutiveCockpitFromStage2(res) {
  syncCockpitDomestic(res);
}
