// via54SocialROIPro v4.0.0 — Pure normalization & currency helpers (unit-testable in Node)

function pickNumber(obj, keys) {
  for (const k of keys) {
    if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== "") {
      const n = Number(obj[k]);
      if (Number.isFinite(n)) return n;
    }
  }
  return undefined;
}

/**
 * Backend `core/dtc.py` emits numbered keys (`1_msrp_rmb`, `3_invoice_price_rmb`, ...),
 * while legacy callers used flat keys. Accept both so the cockpit never freezes.
 */
export function normalizePerUnitWaterfall(pu = {}) {
  const msrp = pickNumber(pu, ["1_msrp_rmb", "msrp_rmb"]);
  const invoice = pickNumber(pu, ["3_invoice_price_rmb", "invoice_selling_price_rmb", "invoice_price_rmb"]);
  const discount = pickNumber(pu, ["2_promotional_discount_rmb", "promotional_discount_rmb"]);
  const platformFee = pickNumber(pu, ["4_platform_commission_rmb", "platform_commission_fee_rmb", "platform_commission_rmb"]);
  const fulfillment = pickNumber(pu, ["5_fulfillment_and_return_rmb", "fulfillment_return_loss_rmb", "fulfillment_and_return_rmb"]);
  const pocket = pickNumber(pu, ["6_pocket_price_rmb", "net_pocket_price_rmb", "pocket_price_rmb"]);
  const cogs = pickNumber(pu, ["7_unit_cogs_rmb", "unit_cogs_rmb"]);
  const margin = pickNumber(pu, ["8_pocket_margin_rmb", "unit_pocket_contribution_margin_rmb", "pocket_margin_rmb"]);
  const marginPct = pickNumber(pu, ["8_pocket_margin_rate_pct", "pocket_margin_rate_pct"]);

  const hasData = msrp !== undefined || invoice !== undefined;
  const inv = invoice ?? 0;
  const fee = platformFee ?? 0;
  const fulf = fulfillment ?? 0;
  const pkt = pocket ?? inv - fee - fulf;
  const cg = cogs ?? 0;
  const mg = margin ?? pkt - cg;
  return {
    hasData,
    msrp: msrp ?? inv,
    discount: discount ?? Math.max(0, (msrp ?? inv) - inv),
    invoice: inv,
    platformFee: fee,
    fulfillment: fulf,
    pocket: pkt,
    cogs: cg,
    margin: mg,
    marginPct: marginPct ?? (inv > 0 ? (mg / inv) * 100 : 0),
  };
}

/** Per-unit view of the cross-border DTC campaign totals (backend values are campaign totals). */
export function perUnitDtc(metricsUsd = {}) {
  const m = metricsUsd || {};
  const aov = Number(m.aov_usd || 0);
  const orders = Math.max(1, Number(m.orders || 1));
  const gateway = Number(m.gateway_fees_usd || 0) / orders;
  const fulfillment = Number(m.fulfillment_3pl_usd || 0) / orders;
  const returns = Number(m.return_allowance_usd || 0) / orders;
  const cogs = Number(m.cogs_total_usd || 0) / orders;
  const pocket = m.pocket_margin_usd !== undefined ? Number(m.pocket_margin_usd) / orders : aov - gateway - fulfillment - returns - cogs;
  return {
    hasData: aov > 0,
    aov,
    orders,
    gateway,
    fulfillment,
    returns,
    cogs,
    pocket,
    pocketPct: aov > 0 ? (pocket / aov) * 100 : 0,
    ltv: Number(m.ltv_usd || 0),
    ltvCac: Number(m.ltv_to_cac_ratio || 0),
    netProfit: Number(m.net_profit_usd || 0),
  };
}

/** Format an RMB amount in the selected display currency. Returns { main, sub }. */
export function formatDualCurrency(rmb, mode = "RMB", fx = 7.25) {
  const rate = Number(fx) > 0 ? Number(fx) : 7.25;
  const v = Number(rmb) || 0;
  const rmbStr = "¥" + Math.round(v).toLocaleString("en-US");
  const usdStr = "$" + Math.round(v / rate).toLocaleString("en-US");
  return mode === "USD"
    ? { main: usdStr, sub: `≈ ${rmbStr} RMB (汇率 ${rate})` }
    : { main: rmbStr, sub: `≈ ${usdStr} USD (汇率 ${rate})` };
}

/** Which domain module owns each view (platform_core = always visible). */
export const VIEW_TO_MODULE = Object.freeze({
  "executive-cockpit": "roi_monitor",
  "domestic-seeding": "roi_monitor",
  "global-dtc": "roi_monitor",
  "creator-portfolio": "roi_monitor",
  "whatif-simulator": "roi_monitor",
  backtest: "roi_monitor",
  "monitor-risk": "roi_monitor",
  "content-studio": "content_studio",
  "account-content-audit": "content_studio",
  "ai-geo-hub": "geo_suite",
  "geo-schema-lab": "geo_suite",
  "eo-panorama": "geo_suite",
  "client-hub": "platform_core",
});

/** Decide the module filter after navigating to a view (keeps switcher & sidebar consistent). */
export function resolveModuleForView(viewId, activeModule = "all") {
  const owner = VIEW_TO_MODULE[viewId];
  if (!owner || owner === "platform_core" || activeModule === "all") return activeModule;
  return owner === activeModule ? activeModule : owner;
}

/** Build a backtest forecast draft from the latest Stage 2 response. */
export function forecastDraftFromStage2(stage2Response) {
  const res = (stage2Response && stage2Response.result) || stage2Response || {};
  const s1 = res.stage1_baseline || res;
  const attr = (res.roi_and_unit_economics && res.roi_and_unit_economics.omni_channel_gmv_attribution) || {};
  const acct = s1.account_summary || {};
  const prod = s1.product_summary || {};
  const orders = Number(attr.omni_total_orders || 0);
  const gmv = Number(attr.omni_total_gmv_rmb || 0);
  if (!orders && !gmv) return null;
  return {
    channel: String(acct.platform || "xiaohongshu"),
    product_name: String(prod.product_name || ""),
    budget_rmb: Number(prod.campaign_budget_rmb || 0),
    predicted_orders: Math.round(orders),
    predicted_gmv_rmb: Math.round(gmv),
  };
}

/** Parse newline-delimited `title | content | views | likes | collects | comments` rows. */
export function parseCustomPostsText(rawText) {
  const lines = String(rawText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines.map((line, idx) => {
    const parts = line.split(/[|\t]+/).map((p) => p.trim());
    const toNum = (v) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
    };
    return {
      post_id: `custom_${idx + 1}`,
      title: parts[0] || `自定义作品 #${idx + 1}`,
      content_snippet: parts[1] || parts[0] || "",
      views: toNum(parts[2]),
      likes: toNum(parts[3]),
      collects: toNum(parts[4]),
      comments: toNum(parts[5]),
    };
  });
}
