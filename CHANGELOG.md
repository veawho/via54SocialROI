# Changelog / 版本变更记录

## [v4.0.0] - 2026-11-23 (同步三大独立模块 13 视图模块化 UI 与全谱 All-EO 开源沙盒 / 3-Module 13-View Modular UI, Content Audit & All-EO Open-Core Sandbox Release)
- **Complete 13-View Modular SaaS UI Sync (`static/`)**: Upgraded the single-file legacy UI to the modular 3-domain architecture (`roi_monitor`, `content_studio`, `geo_suite`) with `static/index.html`, `3` CSS stylesheets (`tokens.css`, `layout.css`, `components.css`), `18` ES modules (`views/account_audit.js`, `views/eo_suite.js`, `views/backtest.js`, `views/content_studio.js`, `views/geo.js`, etc.), zero-inline CSP, topbar `#moduleSwitcherBar`, global provenance banner (`SYNTHETIC`), and subpath reverse-proxy safe asset/API loading (`https://via54.net/socialroi/`).
- **Pure MIT Open-Core v4 Sandbox (`core/demo_v4_modules.py` + `server.py`)**: Added zero-leak MIT sandbox handlers for `/api/modules`, `/api/config`, `/api/config/update`, `/api/crawler/audit`, `/api/backtest/{summary,forecast,actual,import_csv}`, `/api/content/{script/generate,compliance/audit,ingest,account/evaluate}`, `/api/geo/{standalone,history,schema_check,eo_full,eo_taxonomy}`, and `DELETE /api/monitor/target/<id>`, plus `/static/*`, `/health`, `/api/health`, `/version`.
- **17/17 Automated Tests Passed**: Added `test_17_v4_modular_sandbox_endpoints` and expanded `test_16` in `tests/test_demo.py` to validate all 18 ES modules, MIME types, CSP/subpath compatibility, `422` validation on invalid industry/`NaN`, and strict zero-proprietary-leakage (`test_06`).

## [v3.1.0] - 2026-11-22 (反向代理子路径全兼容、健康检查端点与双仓架构对齐 / Subpath Proxy Compatibility, Health Endpoint & Dual-Repo Docs Sync)
- **Subpath Reverse-Proxy Support (`static/index.html`)**: Converted all relative API requests to subpath-safe `api/...` paths (plus `fetch` interceptor compatibility for both `/api/` and `api/`) so the 8-view SaaS Workbench runs seamlessly both locally (`http://127.0.0.1:8765/`) and behind `https://via54.net/socialroi/`.
- **Health Check & `HEAD` Support (`server.py`)**: Added `GET /api/health` returning `version: "3.1.0"`, `edition`, `has_private_core`, and `marvis_daemon_port`, plus `do_HEAD` handling for `/`, `/index.html`, and `/api/health`.
- **Synchronized Trilingual Documentation & Dual-Repo Matrix**: Updated `README.md`, `README.zh-CN.md`, `README_EN.md`, `package.json`, `plugin.json`, `.claude-plugin/plugin.json`, and `.project.yml` to v3.1.0, accurately contrasting Open-Core v3.1 with private flagship `via54SocialROIPro` v4.0 (3-domain modules, single-account 6-dim content audit, KB-grounded 6-layer All-EO estimation, `132 / 132 PASS`).
- **16/16 Automated Tests Passed**: Added `test_16_subpath_relative_api_and_health_endpoint` in `tests/test_demo.py` verifying zero root-relative `/api/` JS calls plus ephemeral-port HTTP `HEAD /` and `GET /api/health`.

## [v3.0.0] - 2026-11-04 (企业级 8 视图 SaaS 架构、出海独立站 DTC 瀑布、Global Schema.org & 腾讯 Marvis 集成 / Enterprise 8-View SaaS, Global DTC & Schema.org)
- **8-View Enterprise Multi-View SaaS Workbench**: Upgraded to 8 workspace views (`Executive Cockpit`, `Domestic Seeding`, `Global DTC`, `GEO Hub`, `Creator Portfolio`, `What-If Simulator`, `Monitor & Risk`, `Client Hub`).
- **5 Global Platforms & Cross-Border DTC Pocket Waterfall**: Added TikTok, YouTube, Instagram, Facebook, X detectors, USD/RMB dual-currency ledger, Stripe/PayPal fees (`4.08% + $0.36`), 3PL weight tiers (`$6.50 / $9.00 / $13.20`), return allowance (`5.5%`), and LTV/CAC telemetry.
- **Global Schema.org & Marvis Article Analysis**: Added `POST /api/marvis/analyze_article`, Reddit/LinkedIn verification heuristics, and expanded automated tests to `15 / 15 PASS`.

## [v2.8.0] - 2026-11-04 (REA 重构与工业级产品体验升级 / REA Architecture & UX Polish)
- **KDD 2024 GEO-bench 9-Strategy Content Evaluator**: Integrated compute_geo_bench_9_strategies scoring content against 9 empirical citation levers (Authoritative tone, Stats, Citations, Quotations, BLUF structure, Technical terms, Fluency, USPs, Comparison readiness) with 0-100 composite score and actionable suggestions.
- **Google Meridian Adstock 30-Day Half-Life Decay Curve**: Integrated compute_adstock_decay_curve with (t) = S_0 \cdot 2^{-t / 11}$, cumulative AUC calculation, and bi-weekly content refresh guidance.
- **Interactive Sensitivity & What-If Simulation Drawer**: Added #interactiveSensitivityBox in Tab 5 with dynamic sliders for budget, price, and repeat purchase rates, calling /api/simulate/sensitivity for millisecond-level KPI updates.
- **Excel-Grade CSV (BOM-encoded \ufeff), JSON & PDF Print Exports**: Added POST /api/export/csv, POST /api/export/json, and executive print CSS styling.
- **12/12 Automated Tests Passed**: Expanded 	ests/test_demo.py from 10 to 12 tests, verifying 9-strategy GEO-bench, Meridian adstock decay, interactive sensitivity, and CSV exports (100% PASS).
- **Benchmark REA Alignment**: Synthesized best patterns from NanmiCoder/MediaCrawler, google/meridian, pymc-marketing, and KDD 2024 GEO-bench.

## [v2.7.0] - 2026-11-04
- **Kumar et al. (2026) Brand-Stature Ladder Prior**: Embedded empirical bayesian baseline priors across Household Name (73%), Established Challenger (44%), and Emerging Niche (11%) tiers into open-core demo engine and UI.
- **Schulte et al. (2026) Stochastic AI Citation Variance**: Embedded 65% day-to-day volatility modeling and computed 8-LLM GEO P10 / P50 / P90 confidence interval bands.
- **McKinsey Consumer Decision Journey (CDJ) 4-Stage Funnel**: Embedded 4-stage non-linear decision loop (Initial Consideration $\to$ Active Evaluation $\to$ Moment of Purchase / Closure $\to$ Postpurchase Loyalty Loop) with repeat order GMV multiplier.
- **McKinsey Pocket Price Waterfall & 1% Pricing Leverage Law**: Embedded Marn & Rosiello waterfall leakage deduction (MSRP $\to$ Promotional Discount $\to$ Platform Commission $\to$ Fulfillment/Return $\to$ Net Pocket Price) and real-time 1% pricing leverage multiplier calculation.
- **Dynamic Tencent Marvis Version Detection**: Fully auto-detects `1.60.3300.765+` directory layout and node runtime without hardcoded version strings.
- **10/10 Automated Tests Passed**: Complete verification of demo math, schema contracts, MCP protocol, and leak-free IP protection.

## [v2.4.0] - 2026-10-24
- **Foolproof 3-Step Web Workbench (`static/index.html`)**: Progressive disclosure UI with One-Glance Plain-Language Decision Verdict Card (`#foolproofVerdictCard`) and Simple/Expert mode toggle.
- **Multi-Account Matrix Portfolio Board**: Cross-platform KOL comparison, Sainsbury deduplicated reach, cross-platform synergy multiplier, quadrant SVG bubble chart, and optimal budget allocator.
- **Open-Core Dual-Tier Loader (`core/__init__.py`)**: Seamless runtime switching between `PRO_PRIVATE_CORE` (local private core) and `OPEN_CORE_DEMO` (public GitHub sandbox).
- **Universal Agent Skill & MCP Server**: Added `via54socialroi/SKILL.md`, `mcp_server.py`, `cli.py`, and `plugin.json`.
