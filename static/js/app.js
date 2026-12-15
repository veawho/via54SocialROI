// via54SocialROIPro v4.0.0 — Main ES Module Bootloader & Event Wiring (Zero Inline Handlers)

import { apiFetch, closeAuthModal, openAuthModal } from "./api/client.js";
import { state } from "./state/store.js";
import { el, setText, setVal, showToast } from "./utils/dom.js";
import { resolveModuleForView, VIEW_TO_MODULE } from "./utils/normalize.js";
import { renderCockpitCurrency } from "./views/cockpit.js";
import {
  importBacktestCsv,
  prefillBacktestFromStage2,
  refreshBacktestSummary,
  submitBacktestActual,
  submitBacktestForecast,
} from "./views/backtest.js";
import {
  applyRecommendedScript,
  collectFormPayload,
  crawlAccountViaMarvis,
  exportCsvResult,
  exportMarkdownReport,
  handleFileUpload,
  handleImageUpload,
  ingestRawText,
  loadPreset,
  populateAccountForm,
  runStage1Calculation,
  runStage2Calculation,
  smartGenerateStage2FromCurrentForm,
  switchTab,
  triggerLiveAgentCouncil,
  updateLiveSensitivitySimulation,
} from "./views/domestic.js";
import {
  generateContentScript,
  initContentStudioFromDomestic,
  syncContentToDomestic,
  runContentComplianceAudit,
  runContentTextIngest,
  sendScriptToCompliance,
  sendScriptToGeoHub,
} from "./views/content_studio.js";
import {
  applyRevisedDraftToDomestic,
  exportAccountAuditMarkdown,
  runAccountContentAudit,
  sendRevisedDraftToGeo,
  syncAccountAuditFromDomestic,
} from "./views/account_audit.js";
import { refreshGeoHistory, runGeoSchemaLab, runGeoStandalone } from "./views/geo.js";
import { mountEoPanoramaView, runEoPanoramaEvaluation } from "./views/eo_suite.js";
import {
  applyGlobalPreset,
  loadGlobalPresetFromInput,
  runGlobalDtcCalculation,
  syncGlobalCreatorTemplate,
  updateGlobalDtcLiveWaterfall,
} from "./views/global.js";
import {
  addCurrentFormAccountToMatrixList,
  removeMatrixAccount,
  resetDefaultMatrixPool,
  runMultiAccountMatrixAnalysis,
  syncDedicatedMatrixView,
} from "./views/matrix.js";
import {
  addCurrentToHourlyMonitor,
  pollMonitorTargetNow,
  refreshMonitorList,
  removeMonitorTarget,
  simulateMonitor24h,
} from "./views/monitor.js";
import {
  closeMarvisArticleModal,
  exportFullDiagnosticReport,
  loadRuntimeConfig,
  openMarvisArticleModal,
  refreshCrawlerAudit,
  runMarvisArticleAnalysis,
  saveRuntimeConfig,
  testMarvisConnectionLive,
} from "./views/settings.js";

const VIEW_TITLES = {
  "executive-cockpit": "📊 模块一 · 全域高管驾驶舱 / Executive Cockpit",
  "domestic-seeding": "🇨🇳 模块一 · 国内全域种草工作台 / Domestic Seeding Workbench",
  "global-dtc": "🌍 模块一 · 出海社媒与跨境独立站 / Global DTC Workbench",
  "ai-geo-hub": "🤖 模块三 · GEO 4阶段独立诊断中心 / GEO Hub",
  "geo-schema-lab": "🧬 模块三 · Schema 与 11天半衰期实验室 / GEO Schema & Pulse Lab",
  "eo-panorama": "🧭 模块三 · 全谱系 EO 六层实证测算 (SEO→GDO) / All-EO Panorama",
  "content-studio": "✍️ 模块二 · 社媒内容辅助工具工作室 / Content Studio",
  "account-content-audit": "🎯 模块二 · 单一账号内容测评与改稿 / Single-Account Content Audit",
  "creator-portfolio": "👥 模块一 · 达人矩阵与背包寻优 / Creator Portfolio & Knapsack",
  "whatif-simulator": "📈 模块一 · 沙盘推演与敏感性实验室 / What-If Sandbox",
  "monitor-risk": "🛡️ 模块一 · 7×24 巡检预警风控 / Monitor & Risk Control",
  "client-hub": "⚙️ 共享底座 · 客户端、配置热更与审计 / Platform Settings & Audit",
  "backtest": "📉 模块一 · 历史回测误差与熔断校准 / Backtest & Calibration",
};

const MODULE_PRIMARY_VIEW = {
  roi_monitor: "executive-cockpit",
  content_studio: "content-studio",
  geo_suite: "ai-geo-hub",
};

const REGION_BTN_FOR_VIEW = {
  "executive-cockpit": "btnRegionAll",
  "domestic-seeding": "btnRegionDomestic",
  "global-dtc": "btnRegionGlobal",
};

const THEME_STORAGE_KEY = "via54_theme";

function resolveSavedTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : "light";
  } catch (_) {
    return "light";
  }
}

function applyTheme(theme, persist = false) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (_) {
      /* ignore storage restrictions */
    }
  }
  document.querySelectorAll("#themeSwitchGroup .v54-seg-btn[data-theme-choice]").forEach((btn) => {
    const active = btn.dataset.themeChoice === next;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

applyTheme(resolveSavedTheme(), false);

function isMobileViewport() {
  return window.matchMedia("(max-width: 768px)").matches;
}

function applyModuleFilter() {
  document.querySelectorAll("#moduleSwitcherBar .module-switch-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.module === state.activeModule);
  });
  const enabled = Array.isArray(state.enabledModules) ? state.enabledModules : ["roi_monitor", "content_studio", "geo_suite"];
  document.querySelectorAll("#appSidebar [data-module-group]").forEach((grpEl) => {
    const grp = grpEl.dataset.moduleGroup;
    if (grp !== "platform_core" && !enabled.includes(grp)) {
      grpEl.classList.add("module-group-hidden");
      return;
    }
    const show = state.activeModule === "all" || grp === "platform_core" || grp === state.activeModule;
    grpEl.classList.toggle("module-group-hidden", !show);
  });
}

export function selectProductModule(moduleId) {
  state.activeModule = moduleId || "all";
  applyModuleFilter();
  if (state.activeModule !== "all" && VIEW_TO_MODULE[state.activeView] !== state.activeModule) {
    const primary = MODULE_PRIMARY_VIEW[state.activeModule];
    if (primary) switchView(primary);
  }
}

function markStep(stepNo) {
  for (let i = 1; i <= 4; i += 1) {
    el(`stepItem${i}`)?.classList.toggle("step-active", i <= stepNo);
  }
}

function onViewEnter(viewId) {
  if (viewId === "backtest") {
    refreshBacktestSummary().catch(() => {});
    prefillBacktestFromStage2(true);
  }
  if (viewId === "client-hub") {
    loadRuntimeConfig().catch(() => {});
    refreshCrawlerAudit().catch(() => {});
  }
  if (viewId === "ai-geo-hub") refreshGeoHistory().catch(() => {});
  if (viewId === "eo-panorama") {
    mountEoPanoramaView();
    if (!state.lastEoPanorama) runEoPanoramaEvaluation().catch(() => {});
  }
  if (viewId === "monitor-risk") refreshMonitorList(true).catch(() => {});
  if (viewId === "creator-portfolio") syncDedicatedMatrixView();
  if (viewId === "whatif-simulator" && state.lastStage2) updateLiveSensitivitySimulation().catch(() => {});
  if (viewId === "content-studio") initContentStudioFromDomestic();
  if (viewId === "account-content-audit") {
    syncAccountAuditFromDomestic(false);
    if (!state.lastAccountContentAudit) runAccountContentAudit().catch(() => {});
  }
}

export function switchView(viewId) {
  state.activeView = viewId;

  // Keep the module switcher & sidebar consistent with wherever the user navigates.
  const nextModule = resolveModuleForView(viewId, state.activeModule);
  if (nextModule !== state.activeModule) {
    state.activeModule = nextModule;
  }
  applyModuleFilter();

  document.querySelectorAll(".view-panel").forEach((p) => p.classList.remove("active"));
  document.querySelectorAll(".sidebar-nav-item").forEach((n) => n.classList.remove("active"));
  el(`view-${viewId}`)?.classList.add("active");
  el(`nav-${viewId}`)?.classList.add("active");
  setText("topViewTitle", VIEW_TITLES[viewId] || viewId);

  document.querySelectorAll(".region-toggle-btn").forEach((b) => b.classList.remove("active"));
  const regionBtn = REGION_BTN_FOR_VIEW[viewId];
  if (regionBtn) el(regionBtn)?.classList.add("active");

  const sb = el("appSidebar");
  const bd = el("mobileSidebarBackdrop");
  if (sb) sb.classList.remove("mobile-open");
  if (bd) bd.classList.remove("active");

  onViewEnter(viewId);
}

function toggleSidebar() {
  const sb = el("appSidebar");
  const bd = el("mobileSidebarBackdrop");
  if (!sb) return;
  if (isMobileViewport()) {
    sb.classList.remove("collapsed");
    sb.classList.toggle("mobile-open");
    if (bd) bd.classList.toggle("active", sb.classList.contains("mobile-open"));
  } else {
    sb.classList.remove("mobile-open");
    if (bd) bd.classList.remove("active");
    sb.classList.toggle("collapsed");
  }
}

function setRegionFilter(region) {
  if (region === "domestic") switchView("domestic-seeding");
  else if (region === "global") switchView("global-dtc");
  else switchView("executive-cockpit");
}

function wireEvents() {
  // Sidebar navigation via data-view attributes
  document.querySelectorAll(".sidebar-nav-item[data-view]").forEach((nav) => {
    nav.addEventListener("click", () => switchView(nav.dataset.view));
  });
  el("marvisSidebarCard")?.addEventListener("click", () => switchView("client-hub"));
  el("marvisPillBadge")?.addEventListener("click", () => switchView("client-hub"));
  el("btnSidebarToggle")?.addEventListener("click", toggleSidebar);
  el("btnMobileSidebarClose")?.addEventListener("click", () => {
    el("appSidebar")?.classList.remove("mobile-open");
    el("mobileSidebarBackdrop")?.classList.remove("active");
  });
  el("mobileSidebarBackdrop")?.addEventListener("click", toggleSidebar);
  window.addEventListener("resize", () => {
    const sb = el("appSidebar");
    const bd = el("mobileSidebarBackdrop");
    if (!sb) return;
    if (isMobileViewport()) {
      sb.classList.remove("collapsed");
    } else {
      sb.classList.remove("mobile-open");
      if (bd) bd.classList.remove("active");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      el("appSidebar")?.classList.remove("mobile-open");
      el("mobileSidebarBackdrop")?.classList.remove("active");
    }
  });

  // Theme Switcher (Light / Dark via localStorage['via54_theme'])
  document.querySelectorAll("#themeSwitchGroup .v54-seg-btn[data-theme-choice]").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeChoice, true));
  });

  // 3-Module Switcher Bar
  document.querySelectorAll("#moduleSwitcherBar .module-switch-btn[data-module]").forEach((btn) => {
    btn.addEventListener("click", () => selectProductModule(btn.dataset.module));
  });

  // Top navbar actions
  el("presetDropdown")?.addEventListener("change", async (e) => {
    const id = e.target.value;
    if (!id) return;
    const p = state.presets[id] || {};
    const isGlobal = p.region === "global" || (p.product && p.product.target_region === "global");
    try {
      if (isGlobal) {
        applyGlobalPreset(p);
        switchView("global-dtc");
        await runGlobalDtcCalculation();
      } else {
        if (!["executive-cockpit", "domestic-seeding"].includes(state.activeView)) switchView("domestic-seeding");
        await loadPreset(id);
        showToast("✅ 已载入国内案例并完成区间估算", "ok", 2500);
      }
    } catch (_) {
      /* errors already surfaced by apiFetch */
    }
  });
  el("btnRegionAll")?.addEventListener("click", () => setRegionFilter("all"));
  el("btnRegionDomestic")?.addEventListener("click", () => setRegionFilter("domestic"));
  el("btnRegionGlobal")?.addEventListener("click", () => setRegionFilter("global"));
  el("currencyToggleBtn")?.addEventListener("click", () => {
    state.currencyMode = state.currencyMode === "RMB" ? "USD" : "RMB";
    setText("currencyToggleBtn", `💱 显示: ${state.currencyMode === "RMB" ? "¥ RMB" : "$ USD"}`);
    renderCockpitCurrency();
    showToast(state.cockpitMoney ? `驾驶舱金额已切换为 ${state.currencyMode}` : "请先完成一次测算，驾驶舱金额将按所选币种显示", "ok", 2200);
  });
  el("btnQuickCalculate")?.addEventListener("click", () => {
    if (state.activeView === "global-dtc") {
      runGlobalDtcCalculation().catch(() => {});
      return;
    }
    if (!["executive-cockpit", "domestic-seeding"].includes(state.activeView)) switchView("domestic-seeding");
    smartGenerateStage2FromCurrentForm(false).then(() => markStep(3)).catch(() => {});
  });
  el("btnOpenMarvisModal")?.addEventListener("click", openMarvisArticleModal);
  el("btnExportCsv")?.addEventListener("click", exportCsvResult);
  el("btnPrintReport")?.addEventListener("click", () => window.print());

  // Domestic workbench actions
  el("btnCrawlAccount")?.addEventListener("click", () => crawlAccountViaMarvis(true));
  el("accountUrl")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      crawlAccountViaMarvis(true);
    }
  });
  el("btnAddAcctToMatrix")?.addEventListener("click", () => {
    addCurrentFormAccountToMatrixList();
    switchTab("tab-matrix", el("btnTabMatrix"));
    runMultiAccountMatrixAnalysis(collectFormPayload);
  });
  el("btnTriggerFileUpload")?.addEventListener("click", () => el("fileUploadInput")?.click());
  el("btnTriggerImageUpload")?.addEventListener("click", () => el("imageUploadInput")?.click());
  el("btnToggleTextDrawer")?.addEventListener("click", () => {
    el("quickTextPasteDrawer")?.classList.toggle("is-hidden");
  });
  el("fileUploadInput")?.addEventListener("change", (e) => handleFileUpload(e.target.files?.[0]));
  el("imageUploadInput")?.addEventListener("change", (e) => handleImageUpload(e.target.files?.[0]));
  el("btnIngestRawText")?.addEventListener("click", ingestRawText);
  el("sellingPriceRmb")?.addEventListener("input", () => setText("priceSourceHint", "手动输入"));
  el("msrpRmb")?.addEventListener("input", () => setText("priceSourceHint", "手动输入"));
  el("campaignBudgetRmb")?.addEventListener("input", () => {
    state.userLockedBudget = true;
    setText("budgetSourceHint", "用户锁定");
  });
  ["followers", "avgViews", "medianViews", "avgLikes", "avgCollects", "avgComments", "avgShares"].forEach((id) => {
    el(id)?.addEventListener("input", () => {
      state.accountMetricsEdited = true;
    });
  });

  el("btnHeroCalculate")?.addEventListener("click", () => smartGenerateStage2FromCurrentForm(false, true).then(() => markStep(3)).catch(() => {}));
  el("btnStage1Calc")?.addEventListener("click", runStage1Calculation);
  el("btnStage2Calc")?.addEventListener("click", runStage2Calculation);
  el("btnBannerStage1")?.addEventListener("click", runStage1Calculation);
  el("btnBannerStage2")?.addEventListener("click", runStage2Calculation);
  el("btnRegenScript")?.addEventListener("click", () => smartGenerateStage2FromCurrentForm(false, true));
  el("btnAddToMonitor")?.addEventListener("click", addCurrentToHourlyMonitor);
  el("btnVerdictMatrix")?.addEventListener("click", () => {
    switchTab("tab-matrix", el("btnTabMatrix"));
    runMultiAccountMatrixAnalysis(collectFormPayload);
  });
  el("btnVerdictAgents")?.addEventListener("click", () => switchTab("tab-agents", el("btnTabAgents")));

  // Stepper shortcuts
  el("stepItem1")?.addEventListener("click", () => { markStep(1); el("accountUrl")?.focus(); });
  el("stepItem2")?.addEventListener("click", () => { markStep(2); el("productName")?.focus(); });
  el("stepItem3")?.addEventListener("click", () => runStage2Calculation().then(() => markStep(3)).catch(() => {}));
  el("stepItem4")?.addEventListener("click", () => {
    switchTab("tab-matrix", el("btnTabMatrix"));
    runMultiAccountMatrixAnalysis(collectFormPayload);
  });

  // Tab switcher via data-tab
  document.querySelectorAll("#view-domestic-seeding .tab-btn[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab, btn);
      if (btn.dataset.tab === "tab-matrix") runMultiAccountMatrixAnalysis(collectFormPayload);
      if (btn.dataset.tab === "tab-monitor") refreshMonitorList(true);
    });
  });

  // Tab 6 & Tab 7 & Tab 8 & Tab 9 buttons
  el("btnTriggerAgentCouncil")?.addEventListener("click", triggerLiveAgentCouncil);
  el("btnApplyRecScript")?.addEventListener("click", applyRecommendedScript);
  el("btnMonAddTop")?.addEventListener("click", addCurrentToHourlyMonitor);
  el("btnMonRefresh")?.addEventListener("click", () => refreshMonitorList(false));
  el("btnRunMatrix")?.addEventListener("click", () => runMultiAccountMatrixAnalysis(collectFormPayload));
  el("btnMatrixAddCur")?.addEventListener("click", addCurrentFormAccountToMatrixList);
  el("btnMatrixReset")?.addEventListener("click", resetDefaultMatrixPool);
  el("matrixSortSelect")?.addEventListener("change", () => {
    if (state.lastMatrix) runMultiAccountMatrixAnalysis(collectFormPayload);
  });
  el("btnExportMdReport")?.addEventListener("click", exportMarkdownReport);

  // Global DTC view
  el("btnGlobalParse")?.addEventListener("click", loadGlobalPresetFromInput);
  el("globalPlatformSelect")?.addEventListener("change", (e) => syncGlobalCreatorTemplate(e.target.value));
  ["globalSellingPriceUsd", "globalPackageWeight", "globalExchangeRate"].forEach((id) => {
    el(id)?.addEventListener("input", updateGlobalDtcLiveWaterfall);
  });
  el("btnGlobalCalc")?.addEventListener("click", runGlobalDtcCalculation);

  // View 4 & View 11: Standalone GEO Suite
  el("btnRunGeoStandalone")?.addEventListener("click", runGeoStandalone);
  el("btnRunGeoSchemaLab")?.addEventListener("click", runGeoSchemaLab);

  // View 10: Module 2 Content Studio
  el("btnCsGenerateScript")?.addEventListener("click", generateContentScript);
  el("btnCsSendToAudit")?.addEventListener("click", sendScriptToCompliance);
  el("btnCsSendToGeo")?.addEventListener("click", () => sendScriptToGeoHub(switchView));
  el("btnCsRunCompliance")?.addEventListener("click", runContentComplianceAudit);
  el("btnCsIngestText")?.addEventListener("click", runContentTextIngest);
  el("btnCsSyncToRoi")?.addEventListener("click", () => syncContentToDomestic(switchView));
  el("btnCsOpenMarvisModal")?.addEventListener("click", openMarvisArticleModal);

  // View 12: Single-Account Content Audit & Rewrite
  el("btnRunAccountContentAudit")?.addEventListener("click", runAccountContentAudit);
  el("btnAuditSyncFromDomestic")?.addEventListener("click", () => {
    syncAccountAuditFromDomestic(true);
    showToast("已从工作台同步当前账号、产品与脚本草稿", "ok", 2200);
  });
  el("btnAuditApplyToDomestic")?.addEventListener("click", () => applyRevisedDraftToDomestic(switchView));
  el("btnAuditSendToGeo")?.addEventListener("click", () => sendRevisedDraftToGeo(switchView));
  el("btnAuditExportMd")?.addEventListener("click", exportAccountAuditMarkdown);

  // View 6: What-If sensitivity sliders
  ["sliderBudgetDelta", "sliderPriceDelta", "sliderRepeatDelta"].forEach((id) => {
    el(id)?.addEventListener("input", updateLiveSensitivitySimulation);
  });

  // View 8: Settings, Runtime Config & Audit
  el("btnTestMarvis")?.addEventListener("click", testMarvisConnectionLive);
  el("btnExportDiag")?.addEventListener("click", exportFullDiagnosticReport);
  el("btnLoadConfig")?.addEventListener("click", () => loadRuntimeConfig().then(() => showToast("已重载当前运行配置", "ok", 2000)).catch(() => {}));
  el("btnSaveRuntimeConfig")?.addEventListener("click", saveRuntimeConfig);
  el("btnRefreshCrawlerAudit")?.addEventListener("click", refreshCrawlerAudit);
  el("btnCloseMarvisModal")?.addEventListener("click", closeMarvisArticleModal);
  el("btnRunMarvisArticle")?.addEventListener("click", runMarvisArticleAnalysis);

  // View 9: Backtest & Calibration
  el("btnBtSubmitForecast")?.addEventListener("click", submitBacktestForecast);
  el("btnBtSubmitActual")?.addEventListener("click", submitBacktestActual);
  el("btnBtImportCsv")?.addEventListener("click", importBacktestCsv);
  el("btnBtRefresh")?.addEventListener("click", refreshBacktestSummary);
  el("btnBtPrefillStage2")?.addEventListener("click", () => prefillBacktestFromStage2(false));

  // Auth Token Modal
  el("btnAuthSave")?.addEventListener("click", () => {
    const tok = String(el("authTokenInput")?.value || "").trim();
    if (!tok) return;
    state.apiToken = tok;
    closeAuthModal();
    initWorkbench();
  });
  el("btnAuthClose")?.addEventListener("click", closeAuthModal);

  // Delegated dynamic actions (matrix/monitor tables inside containers)
  document.body.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "mon-poll") pollMonitorTargetNow(btn.dataset.targetId);
    else if (act === "mon-sim") simulateMonitor24h(btn.dataset.targetId);
    else if (act === "mon-remove") removeMonitorTarget(btn.dataset.targetId);
    else if (act === "run-matrix") runMultiAccountMatrixAnalysis(collectFormPayload);
    else if (act === "edit-matrix") {
      switchView("domestic-seeding");
      switchTab("tab-matrix", el("btnTabMatrix"));
      el("matrixAccountsInput")?.focus();
    }
    else if (act === "audit-account-content") {
      syncAccountAuditFromDomestic(true);
      switchView("account-content-audit");
      runAccountContentAudit().catch(() => {});
    }
    else if (act === "matrix-remove") removeMatrixAccount(btn.dataset.accountUrl);
    else if (act === "matrix-inspect") {
      const idx = parseInt(btn.dataset.rowIndex || "0", 10);
      const row = state.lastMatrix && state.lastMatrix.account_ranking && state.lastMatrix.account_ranking[idx];
      if (row) {
        populateAccountForm(
          {
            platform: row.platform,
            platform_cn: row.platform_cn,
            account_url: row.account_url,
            account_name: row.account_name,
            followers: row.followers,
            avg_views: row.stage2_views,
            commercial_quote_rmb: row.unit_quote_rmb,
          },
          row.account_url,
          false
        );
        switchTab("tab-influence", el("btnTabInfluence"));
        runStage2Calculation();
      }
    }
  });
}

async function initWorkbench() {
  try {
    const modData = await apiFetch("/api/modules", { silent: true }).catch(() => null);
    if (modData && Array.isArray(modData.enabled_modules)) {
      state.enabledModules = modData.enabled_modules;
      document.querySelectorAll("#moduleSwitcherBar .module-switch-btn[data-module]").forEach((btn) => {
        const m = btn.dataset.module;
        if (m !== "all" && !state.enabledModules.includes(m)) {
          btn.classList.add("module-group-hidden");
        }
      });
      selectProductModule("all");
    }

    const data = await apiFetch("/api/presets", { silent: true });
    if (data && data.presets) {
      state.presets = data.presets;
      state.kbProfiles = data.kb_profiles || {};
      const mStatus = data.marvis_status || {};
      setText("marvisPortVal", mStatus.daemon_ready ? `${mStatus.daemon_port || 3765} (Active)` : "Idle (按需待命)");
      setText("marvisCdpVal", mStatus.cdp_bridge_detected ? "Active (Chrome / Edge)" : "Standby (Stealth Bridge)");
      if (state.enabledModules.includes("roi_monitor")) {
        await loadPreset("xhs_kefujia_medical");
        await refreshMonitorList(true);
      } else if (state.enabledModules.includes("content_studio")) {
        switchView("content-studio");
      } else if (state.enabledModules.includes("geo_suite")) {
        switchView("ai-geo-hub");
      }
    }
  } catch (err) {
    if (err.status === 401) {
      openAuthModal();
    } else {
      showToast(`初始化警告: ${err.message}`, "warn", 4000);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  applyTheme(resolveSavedTheme(), false);
  wireEvents();
  initWorkbench();
});
