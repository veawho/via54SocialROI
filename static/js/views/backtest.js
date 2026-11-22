// via54SocialROIPro v4.0.0 — View 9: Walk-Forward Backtest & Calibration Circuit Breaker

import { apiFetch } from "../api/client.js";
import { renderBacktestComparisonSvg } from "../charts/svg.js";
import { state } from "../state/store.js";
import { el, escapeHtml, fmtNum, getVal, setText, setVal, showToast } from "../utils/dom.js";
import { forecastDraftFromStage2 } from "../utils/normalize.js";

export async function refreshBacktestSummary() {
  const hostChart = el("btChartContainer");
  const hostChannels = el("btChannelsContainer");
  const data = await apiFetch("/api/backtest/summary", { silent: true });
  state.lastBacktestSummary = data;

  const ov = data.overall || {};
  setText("btMape", ov.mape_pct !== null && ov.mape_pct !== undefined ? `${ov.mape_pct}%` : "暂无");
  setText("btWape", ov.wape_pct !== null && ov.wape_pct !== undefined ? `${ov.wape_pct}%` : "暂无");
  setText("btRmse", ov.rmse_gmv_rmb !== null && ov.rmse_gmv_rmb !== undefined ? `¥${fmtNum(Math.round(ov.rmse_gmv_rmb))}` : "暂无");
  setText("btSampleSub", `有效对照样本: ${fmtNum(ov.sample_count || 0)} 条 | 预测合计 ${fmtNum(data.forecasts_total ?? data.forecast_count ?? 0)} 条`);

  const badge = el("btBreakerStatus");
  if (badge) {
    const status = ov.status || "UNCALIBRATED";
    badge.textContent = ov.status_label_cn || status;
    badge.className = "stage-badge " + (
      status === "CIRCUIT_BREAKER_ALERT"
        ? "badge-rose"
        : status === "CALIBRATION_ADVISORY"
        ? "badge-amber"
        : status === "HEALTHY"
        ? "badge-emerald"
        : ""
    );
  }

  if (hostChart) {
    hostChart.innerHTML = renderBacktestComparisonSvg(data.paired_records || data.recent_pairs || []);
  }

  if (hostChannels) {
    const chMap = data.by_channel || {};
    const entries = Object.entries(chMap);
    if (!entries.length) {
      hostChannels.innerHTML = '<div class="text-muted text-sm">尚无分渠道校准统计，请先录入预测与实际结案样本。</div>';
    } else {
      hostChannels.innerHTML = `
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>渠道 / Channel</th>
                <th>样本数</th>
                <th>MAPE (%)</th>
                <th>WAPE (%)</th>
                <th>RMSE (RMB)</th>
                <th>偏差方向 / Bias</th>
                <th>建议缩放校准系数</th>
                <th>置信系数 (熔断状态)</th>
              </tr>
            </thead>
            <tbody>
              ${entries
                .map(
                  ([ch, g]) => `
                <tr>
                  <td><strong>${escapeHtml(ch)}</strong></td>
                  <td>${fmtNum(g.sample_count)}</td>
                  <td class="font-bold">${g.mape_pct ?? "-"}%</td>
                  <td>${g.wape_pct ?? "-"}%</td>
                  <td>¥${fmtNum(Math.round(g.rmse_gmv_rmb || 0))}</td>
                  <td>${escapeHtml(g.bias_direction || "")}</td>
                  <td class="text-sky font-bold">${g.calibration_scale_factor}x</td>
                  <td class="${g.circuit_breaker_tripped ? "text-crimson font-bold" : "text-emerald"}">
                    ${g.confidence_multiplier}x ${g.circuit_breaker_tripped ? "🔴 触发熔断" : "🟢 正常"}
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
  }
}

export function prefillBacktestFromStage2(onlyIfDefault = false) {
  const draft = forecastDraftFromStage2(state.lastStage2);
  if (!draft) {
    if (!onlyIfDefault) showToast("暂无 Stage 2 测算结果，请先在国内工作台完成一次区间估算", "warn");
    return false;
  }
  if (onlyIfDefault && state.backtestPrefilledFrom === state.lastStage2) return false;
  const untouched = ["btChannel", "btProductName", "btBudget", "btPredOrders", "btPredGmv"].every((id) => {
    const node = el(id);
    return !node || node.value === node.defaultValue;
  });
  if (onlyIfDefault && !untouched) return false;
  setVal("btChannel", draft.channel);
  setVal("btProductName", draft.product_name);
  if (draft.budget_rmb) setVal("btBudget", String(Math.round(draft.budget_rmb)));
  setVal("btPredOrders", String(draft.predicted_orders));
  setVal("btPredGmv", String(draft.predicted_gmv_rmb));
  state.backtestPrefilledFrom = state.lastStage2;
  [ "btChannel", "btProductName", "btBudget", "btPredOrders", "btPredGmv" ].forEach((id) => {
    const node = el(id);
    if (node) node.defaultValue = node.value;
  });
  showToast(`📥 已带入最新 Stage 2 预测：${draft.predicted_orders} 单 / ¥${fmtNum(draft.predicted_gmv_rmb)}`, "ok", 3000);
  return true;
}

export async function submitBacktestForecast() {
  const channel = getVal("btChannel", "xiaohongshu").trim();
  const product_name = getVal("btProductName", "科复佳测试单品").trim();
  const budget_rmb = parseFloat(getVal("btBudget", "10000"));
  const predicted_orders = parseInt(getVal("btPredOrders", "100"), 10);
  const predicted_gmv_rmb = parseFloat(getVal("btPredGmv", "35000"));

  const data = await apiFetch("/api/backtest/forecast", {
    method: "POST",
    body: JSON.stringify({
      channel,
      platform: channel,
      product_name,
      budget_rmb,
      predicted_orders,
      predicted_gmv_rmb,
    }),
  });
  const fid = data.forecast && data.forecast.forecast_id;
  const fidInput = el("btForecastId");
  if (fidInput && fid) fidInput.value = fid;
  showToast(`✅ 已录入投前预测快照 ${fid}`, "ok", 3500);
  await refreshBacktestSummary();
}

export async function submitBacktestActual() {
  const forecast_id = String(getVal("btForecastId") || "").trim();
  const actual_orders = parseInt(getVal("btActualOrders", "90"), 10);
  const actual_gmv_rmb = parseFloat(getVal("btActualGmv", "31000"));
  if (!forecast_id) {
    showToast("请填写要关联的 forecast_id", "warn");
    return;
  }
  await apiFetch("/api/backtest/actual", {
    method: "POST",
    body: JSON.stringify({ forecast_id, actual_orders, actual_gmv_rmb }),
  });
  showToast(`✅ 已回填真实成交并重算 MAPE/RMSE 校准系数`, "ok", 3500);
  await refreshBacktestSummary();
}

export async function importBacktestCsv() {
  const csv_text = String(getVal("btCsvInput") || "").trim();
  if (!csv_text) {
    showToast("请先粘贴 CSV 回测数据", "warn");
    return;
  }
  const data = await apiFetch("/api/backtest/import_csv", {
    method: "POST",
    body: JSON.stringify({ csv_text }),
  });
  const res = data.import_result || {};
  showToast(`📥 CSV 批量导入完成：成功 ${res.imported_count || 0} 条，错误 ${res.error_count || 0} 条`, "ok", 4500);
  await refreshBacktestSummary();
}
