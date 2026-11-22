// via54SocialROIPro v4.0.0 — View 8: Settings, Runtime Config Editor, Audit Logs & Marvis Modal

import { apiFetch } from "../api/client.js";
import { downloadTextFile, el, escapeHtml, fmtNum, getVal, setText, setVal, showToast } from "../utils/dom.js";

export async function loadRuntimeConfig() {
  const data = await apiFetch("/api/config", { silent: true });
  setVal("configEditorTextarea", JSON.stringify(data.config || {}, null, 2));
  setText("configHashLabel", `SHA-256: ${String(data.config_sha256 || "").slice(0, 16)}`);
  setText("configValidationFeedback", "已加载当前生效配置。修改后点击保存将实时执行边界校验（权重之和 / 限流速度上限 ≤2x）。");
  el("configValidationFeedback")?.classList.remove("text-crimson");
}

export async function saveRuntimeConfig() {
  const raw = String(getVal("configEditorTextarea") || "").trim();
  const fb = el("configValidationFeedback");
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    setText("configValidationFeedback", `❌ JSON 语法错误: ${err.message}`);
    fb?.classList.add("text-crimson");
    showToast(`JSON 格式错误: ${err.message}`, "error");
    return;
  }
  let data;
  try {
    data = await apiFetch("/api/config/update", {
      method: "POST",
      body: JSON.stringify({ patch: parsed, persist_to_file: false }),
      silent: true,
    });
  } catch (err) {
    setText("configValidationFeedback", `❌ 配置未生效（${err.status || "网络"}）：${err.message}`);
    fb?.classList.add("text-crimson");
    showToast("配置校验未通过，详见编辑器下方提示", "error");
    return;
  }
  setVal("configEditorTextarea", JSON.stringify(data.config || {}, null, 2));
  setText("configHashLabel", `SHA-256: ${String(data.config_sha256 || "").slice(0, 16)}`);
  setText("configValidationFeedback", "✅ 运行时参数已通过边界/权重和 Schema 校验并热生效！");
  fb?.classList.remove("text-crimson");
  showToast("✅ 运行时 model_params 配置更新成功", "ok", 3500);
}

export async function refreshCrawlerAudit() {
  const host = el("crawlerAuditContainer");
  if (!host) return;
  const data = await apiFetch("/api/crawler/audit", { silent: true });
  const rl = data.rate_limiter || {};
  const audit = data.audit || {};
  const entries = audit.recent_entries || [];
  const cbMap = data.circuit_breakers || {};

  host.innerHTML = `
    <div class="kpi-grid mb-10">
      <div class="kpi-box">
        <div class="kpi-title">只读预算已使用 / Session Budget</div>
        <div class="kpi-val">${fmtNum(rl.session_pages_used || 0)} / ${fmtNum(rl.session_page_budget || 3000)}</div>
        <div class="kpi-sub">剩余预算: ${fmtNum(rl.remaining_budget || 0)} 页 | 累计限速等待: ${rl.total_sleep_sec || 0}s</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-title">近 200 次只读采集审计事件</div>
        <div class="kpi-val">${fmtNum(audit.recent_count || 0)} 条</div>
        <div class="kpi-sub">熔断器监控平台: ${escapeHtml(Object.keys(cbMap).join(", ") || "全部 CLOSED 健康")}</div>
      </div>
    </div>
    <div class="table-responsive">
      <table>
        <thead>
          <tr>
            <th>时间戳 (UTC)</th>
            <th>平台</th>
            <th>动作 (只读契约)</th>
            <th>来源分级</th>
            <th>状态</th>
            <th>错误分类</th>
            <th>耗时 (ms)</th>
            <th>脱敏 URL</th>
          </tr>
        </thead>
        <tbody>
          ${
            entries.length
              ? entries
                  .slice(0, 20)
                  .map(
                    (e) => `
              <tr>
                <td class="text-xs text-muted">${escapeHtml(e.timestamp)}</td>
                <td>${escapeHtml(e.platform)}</td>
                <td class="text-teal">${escapeHtml(e.action)}</td>
                <td>${escapeHtml(e.provenance)}</td>
                <td>${escapeHtml(e.status)}</td>
                <td>${escapeHtml(e.error_kind)}</td>
                <td>${Number(e.latency_ms || 0).toFixed(1)}</td>
                <td class="text-xs break-all">${escapeHtml(e.url)}</td>
              </tr>
            `
                  )
                  .join("")
              : '<tr><td colspan="8" class="text-muted text-center">暂无只读抓取日志记录</td></tr>'
          }
        </tbody>
      </table>
    </div>
  `;
}

export async function testMarvisConnectionLive() {
  setText("marvisTestResult", "⏳ 正在检测本地服务与腾讯 Marvis 守护进程…");
  try {
    const [h, v] = await Promise.all([
      apiFetch("/health", { silent: true }),
      apiFetch("/version", { silent: true }).catch(() => ({})),
    ]);
    const ver = v.marvis_version || {};
    setText("marvisPortVal", h.marvis_daemon_ready ? `${h.marvis_daemon_port || 3765} (Active)` : "Idle (按需拉起)");
    const lines = [
      `服务状态: ${h.status || "unknown"} · v${h.version || "-"} · 运行 ${Math.round(Number(h.uptime_seconds || 0))}s`,
      `Marvis 守护进程: ${h.marvis_daemon_ready ? "在线 · 端口 " + (h.marvis_daemon_port || "-") : "待命（首次采集时按需拉起）"}`,
      `已安装版本: ${ver.version_detected || "未检测到"} · daemon.js ${ver.daemon_js_available ? "✅" : "❌"} · Node ${ver.node_available ? "✅" : "❌"}`,
      `检测时间: ${new Date().toLocaleString()}`,
    ];
    setText("marvisTestResult", lines.join("\n"));
    showToast(
      h.marvis_daemon_ready ? "✅ 腾讯 Marvis 守护进程在线，可进行实时只读主页采集" : "ℹ️ 服务健康；Marvis 当前待命，采集时按需拉起",
      "ok",
      3500
    );
  } catch (err) {
    setText("marvisTestResult", `⚠️ 无法连接本地服务 /health：${err.message}`);
    showToast("⚠️ 无法连接到本地 HTTP 服务端 /health", "warn");
  }
}

export async function exportFullDiagnosticReport() {
  const [health, audit, bt] = await Promise.all([
    apiFetch("/health", { silent: true }).catch(() => ({})),
    apiFetch("/api/crawler/audit", { silent: true }).catch(() => ({})),
    apiFetch("/api/backtest/summary", { silent: true }).catch(() => ({})),
  ]);
  const bundle = { exported_at: new Date().toISOString(), health, crawler_audit: audit, backtest_summary: bt };
  downloadTextFile("via54SocialROIPro_diagnostics_v4.json", JSON.stringify(bundle, null, 2), "application/json");
}

export function openMarvisArticleModal() {
  const modal = el("marvisArticleModal");
  if (modal) modal.classList.remove("is-hidden");
}

export function closeMarvisArticleModal() {
  const modal = el("marvisArticleModal");
  if (modal) modal.classList.add("is-hidden");
}

export async function runMarvisArticleAnalysis() {
  const url = String(getVal("marvisArticleUrlInput") || "").trim();
  if (!url) {
    showToast("请先输入要分析的公众号或行业报告 URL", "warn");
    return;
  }
  const box = el("marvisArticleResultBox");
  if (box) {
    box.classList.remove("is-hidden");
    box.textContent = "⏳ 正在调度腾讯 Marvis 只读浏览提取全文并计算 Agent 5大资产得分...";
  }
  const data = await apiFetch("/api/marvis/analyze_article", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
  if (!box) return;
  const assets = data.agent_era_5_assets || {};
  const hl = data.ai_citation_half_life_dynamics || {};
  box.innerHTML = `
    <div class="mb-8">
      <strong class="text-purple text-lg">${escapeHtml(data.title || url)}</strong>
      <div class="text-xs text-muted mt-4">作者: ${escapeHtml(data.author || "-")} · 发布时间: ${escapeHtml(data.publish_date || "-")} · 正文字数: ${fmtNum(data.character_count || 0)}</div>
    </div>
    <div class="surface-inset mb-8">
      <div><strong>Agent 5大资产综合分:</strong> <span class="text-emerald font-bold">${Number(assets.composite_asset_score_100 || 0).toFixed(1)} / 100</span></div>
      <div class="text-sm text-body mt-4">${escapeHtml(hl.strategic_takeaway_cn || "")}</div>
    </div>
    <div class="text-sm text-muted">${escapeHtml(data.content_snippet || "")}</div>
  `;
}
