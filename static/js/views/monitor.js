// via54SocialROIPro v4.0.0 — 7x24 Hourly Monitor & Hawkes Tracker (Tab 7 & View 7)

import { apiFetch } from "../api/client.js";
import { state } from "../state/store.js";
import { el, escapeHtml, fmtNum, getVal, provenanceBadgeHtml, setText, showToast } from "../utils/dom.js";

export async function refreshMonitorList(silent = true) {
  const data = await apiFetch("/api/monitor/list", { silent });
  if (data.success && data.monitoring) {
    state.lastMonitor = data.monitoring;
    renderHourlyMonitor(data.monitoring);
    syncDedicatedMonitorView();
  }
  return data;
}

export async function addCurrentToHourlyMonitor() {
  const data = await apiFetch("/api/monitor/add", {
    method: "POST",
    body: JSON.stringify({
      account_url: String(getVal("accountUrl") || "").trim(),
      product_name: String(getVal("productName") || "科复佳医用透明质酸钠修复贴").trim(),
      selling_price_rmb: parseFloat(getVal("sellingPriceRmb", "118")) || 118,
      campaign_budget_rmb: parseFloat(getVal("campaignBudgetRmb", "18500")) || 18500,
      interval_seconds: 3600,
      use_marvis_live: false,
    }),
  });
  state.lastMonitor = data.monitoring;
  renderHourlyMonitor(data.monitoring);
  syncDedicatedMonitorView();
  showToast("✅ 已将当前账号加入 3600s 每小时监控队列", "ok", 3500);
}

export async function pollMonitorTargetNow(targetId) {
  const data = await apiFetch("/api/monitor/poll", {
    method: "POST",
    body: JSON.stringify({ target_id: targetId, use_marvis_live: true }),
  });
  state.lastMonitor = data.monitoring;
  renderHourlyMonitor(data.monitoring);
  syncDedicatedMonitorView();
  showToast("⚡ 已完成即时采数并刷新霍克斯速度快照", "ok", 3000);
}

export async function simulateMonitor24h(targetId) {
  const scenario = String(getVal("monitorScenarioSelect", "viral_breakout"));
  const data = await apiFetch("/api/monitor/simulate24h", {
    method: "POST",
    body: JSON.stringify({ target_id: targetId, hours: 12, scenario }),
  });
  state.lastMonitor = data.monitoring;
  renderHourlyMonitor(data.monitoring);
  syncDedicatedMonitorView();
  showToast("📈 已生成 12 小时沙盒推演序列 (is_simulated=1 / SYNTHETIC)", "ok", 3500);
}

export async function removeMonitorTarget(targetId) {
  const data = await apiFetch(`/api/monitor/target/${encodeURIComponent(targetId)}`, {
    method: "DELETE",
  });
  state.lastMonitor = data.monitoring;
  renderHourlyMonitor(data.monitoring);
  syncDedicatedMonitorView();
  showToast(`🗑️ 已移除监控目标 ${targetId}`, "ok", 2500);
}

export function syncDedicatedMonitorView() {
  const src = el("hourlyMonitorContainer");
  const dest = el("monitorDedicatedContainer");
  if (src && dest) {
    dest.innerHTML = src.innerHTML;
  }
}

export function renderHourlyMonitor(mon) {
  const container = el("hourlyMonitorContainer");
  if (!container || !mon) return;
  const targets = mon.targets || [];
  setText("step4Main", `4-Agent 协同就绪 · 监控队列 ${targets.length} 个`);
  setText("step4Sub", `守护进程每 3600s 自动巡检 | 真实与模拟快照严格隔离`);

  if (!targets.length) {
    container.innerHTML = '<p class="text-muted">当前暂无监控账号，请点击上方按钮加入每小时监控队列。</p>';
    return;
  }

  container.innerHTML = targets
    .map((item) => {
      const t = item.target || {};
      const latest = item.latest_snapshot || {};
      const snaps = item.hourly_snapshots || [];
      const realCnt = Number(item.real_snapshot_count || 0);
      const simCnt = Number(item.simulated_snapshot_count || 0);

      return `
        <div class="card border-l-teal">
          <div class="flex-between mb-8">
            <div>
              <strong class="text-white text-lg">[${escapeHtml(t.platform_cn)}] ${escapeHtml(t.account_name)}</strong>
              <span class="text-sm text-muted ml-8">
                产品: ${escapeHtml(t.product_name)} · 实采快照 ${realCnt} 条 / 模拟快照 ${simCnt} 条
              </span>
            </div>
            <div class="flex-row gap-6 flex-wrap">
              <button class="btn btn-teal btn-sm" data-action="mon-poll" data-target-id="${escapeHtml(t.target_id)}">⚡ 即刻重采 (+1h Poll)</button>
              <button class="btn btn-purple btn-sm" data-action="mon-sim" data-target-id="${escapeHtml(t.target_id)}">📈 模拟12h演进</button>
              <button class="btn btn-danger btn-sm" data-action="mon-remove" data-target-id="${escapeHtml(t.target_id)}">🗑️ 移除</button>
            </div>
          </div>

          <div class="surface-inset mb-10">
            <span class="alert-badge alert-${escapeHtml(latest.alert_level || "NORMAL_STEADY")}">${escapeHtml(latest.alert_level || "ACTIVE")}</span>
            ${provenanceBadgeHtml(latest.data_provenance || "SYNTHETIC")}
            <span class="ml-8 text-sm text-sub">${escapeHtml(latest.alert_message_cn || "")}</span>
          </div>

          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>小时</th>
                  <th>数据来源标签</th>
                  <th>采集时间</th>
                  <th>累计曝光</th>
                  <th>小时新增</th>
                  <th>赞 / 藏 / 评 / 分享</th>
                  <th>速度 v_k</th>
                  <th>加速度 a_k</th>
                  <th>分支比 n̂_k</th>
                  <th>终局估值</th>
                  <th>全域 GMV & ROAS</th>
                  <th>预警状态</th>
                </tr>
              </thead>
              <tbody>
                ${snaps
                  .slice(-10)
                  .map(
                    (s) => `
                  <tr>
                    <td><strong>T+${s.hour_index}h</strong></td>
                    <td>${Number(s.is_simulated) === 1 ? "🧪 模拟/预设" : "🟢 真实实采"} (${escapeHtml(s.data_provenance || "SYNTHETIC")})</td>
                    <td class="text-xs text-muted">${escapeHtml(String(s.captured_at || "").slice(11, 19))}</td>
                    <td><strong>${fmtNum(s.views)}</strong></td>
                    <td class="delta-up">+${fmtNum(s.delta_views)}</td>
                    <td>${fmtNum(s.likes)} / ${fmtNum(s.collects)} / ${fmtNum(s.comments)} / ${fmtNum(s.shares)}</td>
                    <td>${fmtNum(s.velocity_e_per_hr)}</td>
                    <td class="${Number(s.acceleration_e) >= 0 ? "text-emerald" : "text-rose"}">${Number(s.acceleration_e) >= 0 ? "+" : ""}${s.acceleration_e}</td>
                    <td><strong>${s.posterior_hawkes_n}</strong></td>
                    <td><strong>${fmtNum(s.projected_final_views)}</strong></td>
                    <td class="delta-up"><strong>¥${fmtNum(s.projected_omni_gmv_rmb)} (${s.projected_omni_roas}x)</strong></td>
                    <td><span class="alert-badge alert-${escapeHtml(s.alert_level)}">${escapeHtml(s.alert_level)}</span></td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    })
    .join("");
}
