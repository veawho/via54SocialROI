// via54SocialROIPro v4.0.0 — Pure CSP-Safe Theme-Adaptive SVG Chart Renderers (Zero Inline Style Attributes)

import { escapeHtml, fmtNum } from "../utils/dom.js";

export function renderIndexCurveSvg(series) {
  if (!Array.isArray(series) || series.length === 0) {
    return '<div class="text-muted text-sm">暂无时序曲线数据</div>';
  }
  const w = 780;
  const h = 225;
  const padL = 54;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const keys = ["wechat_index", "baidu_index", "juliang_index", "xhs_search_index"];
  const colors = {
    wechat_index: "#10b981",
    baidu_index: "#0866ff",
    juliang_index: "#ff9500",
    xhs_search_index: "#ff3b30",
  };
  const labels = {
    wechat_index: "微信指数",
    baidu_index: "百度指数",
    juliang_index: "巨量算数",
    xhs_search_index: "小红书指数",
  };

  let maxVal = 10;
  for (const pt of series) {
    for (const k of keys) {
      maxVal = Math.max(maxVal, Number(pt[k] || 0));
    }
  }

  function buildPath(k) {
    return series
      .map((pt, idx) => {
        const x = padL + (idx / Math.max(1, series.length - 1)) * plotW;
        const y = padT + plotH - (Number(pt[k] || 0) / maxVal) * plotH;
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }

  const paths = keys
    .map((k) => `<path d="${buildPath(k)}" fill="none" stroke="${colors[k]}" stroke-width="2.2" />`)
    .join("");
  const legend = keys
    .map(
      (k, idx) =>
        `<rect x="${padL + idx * 140}" y="4" width="10" height="10" fill="${colors[k]}" rx="3" />` +
        `<text x="${padL + idx * 140 + 15}" y="13" class="v54-svg-legend" font-size="11">${escapeHtml(labels[k])}</text>`
    )
    .join("");

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="30-Day Index Lift Curve">
      <rect x="0" y="0" width="${w}" height="${h}" class="v54-svg-bg" rx="12" />
      ${legend}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" class="v54-svg-axis" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" class="v54-svg-axis" />
      <text x="6" y="${padT + 10}" class="v54-svg-label" font-size="10">${fmtNum(Math.round(maxVal))}</text>
      <text x="6" y="${padT + plotH}" class="v54-svg-label" font-size="10">0</text>
      <text x="${padL}" y="${h - 10}" class="v54-svg-label" font-size="10">Day 1</text>
      <text x="${padL + plotW / 2 - 20}" y="${h - 10}" class="v54-svg-label" font-size="10">Day ${Math.ceil(series.length / 2)}</text>
      <text x="${w - padR - 42}" y="${h - 10}" class="v54-svg-label" font-size="10">Day ${series.length}</text>
      ${paths}
    </svg>
  `;
}

export function renderMatrixBubbleSvg(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return '<div class="text-muted text-sm">暂无矩阵账号图表数据</div>';
  }
  const w = 780;
  const h = 240;
  const padL = 56;
  const padR = 30;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxRoas = Math.max(3.0, ...rows.map((r) => Number(r.expected_roas || 0))) * 1.15;
  const maxViews = Math.max(1000, ...rows.map((r) => Number(r.expected_views || 0)));

  const platColors = {
    xiaohongshu: "#ff3b30",
    douyin: "#0866ff",
    bilibili: "#ec4899",
    wechat_channels: "#34c759",
    tiktok: "#0d9488",
    youtube: "#ef4444",
    instagram: "#af52de",
    facebook: "#3b82f6",
    x_twitter: "#64748b",
  };

  const bubbles = rows
    .map((r) => {
      const fit = Math.min(1.5, Math.max(0.5, Number(r.fit_multiplier || 1.0)));
      const roas = Number(r.expected_roas || 0);
      const x = padL + ((fit - 0.5) / 1.0) * plotW;
      const y = padT + plotH - (roas / maxRoas) * plotH;
      const rad = 10 + (Number(r.expected_views || 0) / maxViews) * 18;
      const col = platColors[r.platform] || "#0ea5e9";
      const label = escapeHtml(String(r.account_name || "").split(" ")[0].slice(0, 12));
      return (
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}" fill="${col}" fill-opacity="0.55" stroke="${col}" stroke-width="1.5" />` +
        `<text x="${x.toFixed(1)}" y="${(y - rad - 4).toFixed(1)}" class="v54-svg-bubble-label" font-size="10.5" text-anchor="middle">${label} (${roas.toFixed(2)}x)</text>`
      );
    })
    .join("");

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Creator Matrix Fit vs ROAS Bubble Chart">
      <rect x="0" y="0" width="${w}" height="${h}" class="v54-svg-bg" rx="12" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" class="v54-svg-axis" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" class="v54-svg-axis" />
      <text x="${padL + plotW / 2}" y="${h - 8}" class="v54-svg-label" font-size="11" text-anchor="middle">人货契合度乘数 (Account-Product Fit 0.5x → 1.5x)</text>
      <text x="8" y="${padT + 10}" class="v54-svg-label" font-size="10">ROAS ${maxRoas.toFixed(1)}x</text>
      <text x="8" y="${padT + plotH}" class="v54-svg-label" font-size="10">0x</text>
      ${bubbles}
    </svg>
  `;
}

export function renderBacktestComparisonSvg(pairs) {
  if (!Array.isArray(pairs) || pairs.length === 0) {
    return '<div class="text-muted text-sm p-10">暂无历史预测-真实回传对比样本，请在左侧录入样本或导入 CSV。</div>';
  }
  const items = pairs.slice(0, 16);
  const w = 780;
  const h = 230;
  const padL = 62;
  const padR = 20;
  const padT = 26;
  const padB = 40;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxGmv = Math.max(1000, ...items.flatMap((p) => [Number(p.predicted_gmv_rmb || 0), Number(p.actual_gmv_rmb || 0)])) * 1.15;

  const groupW = plotW / Math.max(1, items.length);
  const barW = Math.min(22, Math.max(6, groupW * 0.32));

  const bars = items
    .map((p, idx) => {
      const x0 = padL + idx * groupW + groupW * 0.15;
      const hPred = (Number(p.predicted_gmv_rmb || 0) / maxGmv) * plotH;
      const hAct = (Number(p.actual_gmv_rmb || 0) / maxGmv) * plotH;
      const lbl = escapeHtml(String(p.channel || "").slice(0, 6));
      return (
        `<rect x="${x0.toFixed(1)}" y="${(padT + plotH - hPred).toFixed(1)}" width="${barW.toFixed(1)}" height="${hPred.toFixed(1)}" fill="#0866ff" rx="3" />` +
        `<rect x="${(x0 + barW + 2).toFixed(1)}" y="${(padT + plotH - hAct).toFixed(1)}" width="${barW.toFixed(1)}" height="${hAct.toFixed(1)}" fill="#34c759" rx="3" />` +
        `<text x="${(x0 + barW).toFixed(1)}" y="${h - 14}" class="v54-svg-label" font-size="9.5" text-anchor="middle">${lbl}</text>`
      );
    })
    .join("");

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Predicted vs Actual GMV Backtest">
      <rect x="0" y="0" width="${w}" height="${h}" class="v54-svg-bg" rx="12" />
      <rect x="${padL}" y="6" width="10" height="10" fill="#0866ff" rx="3" />
      <text x="${padL + 15}" y="15" class="v54-svg-legend" font-size="11">投前预测 GMV (Predicted RMB)</text>
      <rect x="${padL + 220}" y="6" width="10" height="10" fill="#34c759" rx="3" />
      <text x="${padL + 235}" y="15" class="v54-svg-legend" font-size="11">实际结案 GMV (Actual RMB)</text>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" class="v54-svg-axis" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" class="v54-svg-axis" />
      <text x="6" y="${padT + 10}" class="v54-svg-label" font-size="10">¥${fmtNum(Math.round(maxGmv))}</text>
      <text x="6" y="${padT + plotH}" class="v54-svg-label" font-size="10">¥0</text>
      ${bars}
    </svg>
  `;
}

export function renderGeoHalfLifeDecaySvg(decay) {
  const series = (decay && decay.timeseries) || [];
  if (!Array.isArray(series) || series.length === 0) {
    return '<div class="text-muted text-sm p-10">暂无 11 天半衰期衰减曲线数据。</div>';
  }
  const w = 780;
  const h = 220;
  const padL = 56;
  const padR = 24;
  const padT = 26;
  const padB = 36;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxPct = 100.0;

  const points = series
    .map((pt, idx) => {
      const x = padL + (idx / Math.max(1, series.length - 1)) * plotW;
      const y = padT + plotH - (Math.min(100, Math.max(0, Number(pt.retention_pct || 0))) / maxPct) * plotH;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const x14 = padL + (13 / Math.max(1, series.length - 1)) * plotW;
  const y50 = padT + plotH * 0.5;
  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="11-Day AI Citation Half-Life Decay Curve">
      <rect x="0" y="0" width="${w}" height="${h}" class="v54-svg-bg" rx="12" />
      <rect x="${padL}" y="6" width="10" height="10" fill="#af52de" rx="3" />
      <text x="${padL + 15}" y="15" class="v54-svg-legend" font-size="11">AI 引用留存率 Retention % (Half-Life=${decay.half_life_days || 11}d)</text>
      <line x1="${padL}" y1="${y50.toFixed(1)}" x2="${w - padR}" y2="${y50.toFixed(1)}" class="v54-svg-grid" />
      <text x="6" y="${(y50 + 4).toFixed(1)}" class="v54-svg-label" font-size="10">50%</text>
      <line x1="${x14.toFixed(1)}" y1="${padT}" x2="${x14.toFixed(1)}" y2="${padT + plotH}" class="v54-svg-pulse-line" />
      <text x="${(x14 + 4).toFixed(1)}" y="${padT + 14}" class="v54-svg-pulse-text" font-size="10.5">Day 14 建议脉冲补种 (${decay.retention_at_day_14_pct}%)</text>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" class="v54-svg-axis" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" class="v54-svg-axis" />
      <text x="6" y="${padT + 10}" class="v54-svg-label" font-size="10">100%</text>
      <text x="6" y="${padT + plotH}" class="v54-svg-label" font-size="10">0%</text>
      <path d="${points}" fill="none" stroke="#af52de" stroke-width="2.5" />
    </svg>
  `;
}
