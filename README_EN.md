<div align="center">

# via54SocialROI (v3.1.0 English Edition)

> **🌐 Language**: [Bilingual README](./README.md) · [🇨🇳 中文版](./README.zh-CN.md) · **🇺🇸 English** · [🌐 Live Workbench Demo](https://via54.net/socialroi/)

[![Release](https://img.shields.io/badge/version-v3.1.0-blue.svg)](https://github.com/veawho/via54SocialROI)
[![Edition](https://img.shields.io/badge/Edition-Open--Core%20Trial%20%2B%208--View%20SaaS%20%2B%20Skill-10b981.svg)](#architecture--dual-repository-matrix)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-via54socialroi-8b5cf6.svg)](./via54socialroi/SKILL.md)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-via54.net%2Fsocialroi-f59e0b.svg)](https://via54.net/socialroi/)
[![Best Client](https://img.shields.io/badge/%E6%9C%80%E4%BD%B3%E7%9B%91%E6%B5%8B%E5%AE%A2%E6%88%B7%E7%AB%AF-%E8%85%BE%E8%AE%AF%20Marvis%20(Best%20Social%20Monitoring%20Agent)-f97316.svg)](#-top-deployment-recommendation-deploy-tencent-marvis-locally)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

**Omni-Channel Social Media Influence, Cross-Border DTC Pocket Waterfall, E-Commerce Search Spillover (JD / Tmall / Meituan / Shopify / Amazon), 8-LLM Generative Engine Optimization (GEO SoM), McKinsey CDJ Decision Journey & 8-View Enterprise SaaS Multi-Account Matrix ROI Framework (Base Architecture + Open-Core Sandbox + Skill & Plugin Edition)**

*Domestic: **Xiaohongshu** · **Douyin** · **Bilibili** · **WeChat Channels** | Global: **TikTok** · **YouTube** · **Instagram** · **Facebook** · **X** — Best paired with **Tencent Marvis**.*

</div>

> [!IMPORTANT]
> ### 🏆 Top Deployment Recommendation: Deploy **Tencent Marvis** Locally — **Currently the Best-Tested Social Media Monitoring Agent Client**
> - **Benchmark Verdict**: Across 100+ live integration tests on Xiaohongshu, Douyin, Bilibili, and WeChat Channels, **running Tencent Marvis locally delivers the highest scraping accuracy, steadiest anti-bot bypass, and most reliable SSR state extraction of any social media monitoring agent client tested.**
> - **Why Tencent Marvis**:
>   1. **Unrivaled Social Monitoring**: Embedded `agent-browser` daemon (port `51183`) strips tracking tokens (`wechatWid`, `xsec_token`) and extracts authentic `__INITIAL_STATE__` without captcha blockages;
>   2. **Pre-Bundled Isolated Runtime**: Bundles isolated Python 3.11 and Node.js environments with dynamic multi-version discovery (compatible with `1.60.3000` / `1.60.3300+`), running skills and MCP servers without configuration overhead;
>   3. **Hourly Monitoring Foundation**: Supports 24/7 background inspection with instant daemon wakeups.

---

## 📌 Scientific Foundations & Enterprise Workbench Upgrades (`v3.1.0`)

`via54SocialROI v3.1.0` integrates rigorous marketing science, an 8-view SaaS workbench, and 2026 SOTA GEO research:

1. **8-View Enterprise Multi-View SaaS Workbench (`static/index.html`)**:
   - Executive Cockpit, Domestic Seeding, Global DTC Waterfall, 8-LLM GEO Hub, Creator Matrix Portfolio, What-If Sensitivity Simulator, Monitor & Risk, and Client Hub — **subpath reverse-proxy compatible (`https://via54.net/socialroi/`) with `GET /api/health` and `HEAD` support**.
2. **Brand-Stature Ladder Prior & Stochastic AI Citation Variance (Kumar et al. 2026; Schulte et al. 2026)**:
   - Bayesian baseline priors (Household 73%, Challenger 44%, Niche 11%) paired with ~65% stochastic citation volatility to output conservative/median/optimistic **P10 / P50 / P90** confidence bands across 8 LLMs.
3. **Cross-Border DTC Pocket Waterfall, McKinsey CDJ & 1% Pricing Leverage**:
   - Models Stripe/PayPal fees (4.08% + $0.36), 3PL weight tiers ($6.50 / $9.00 / $13.20), 5.5% return reserve, and Silicon Valley SaaS LTV/CAC unit economics alongside KDD 2024 GEO-bench 9-strategy scoring and Google Meridian 30-day Adstock decay.

---

## 🏗️ Architecture & Dual-Repository Matrix

| Capability Dimension | 🌍 Open-Core Trial Sandbox (`veawho/via54SocialROI` v3.1) | 🔒 Private Full Commercial Edition (`veawho/via54SocialROIPro` v4.0) |
| :--- | :--- | :--- |
| **GitHub Visibility** | **PUBLIC (MIT License Open-Core Sandbox)** | **PRIVATE (Commercial Flagship, Zero AGPL)** |
| **3 Domain Modules & Core Calibration** | 🧪 **Deterministic Trial Sandbox (`core/demo_engine.py`) + Typed Contracts (`core/interfaces.py`)** | ✅ **3 Independent Modules (`roi_monitor`, `content_studio` + Single-Account 6-Dim Audit, `geo_suite` + KB-Grounded 6-Layer All-EO `SEO→AEO→GEO→GAO→GMO→GDO`) + Walk-Forward Backtest Calibration** |
| **Multi-View Enterprise SaaS UI** | ✅ **8 Independent Views (subpath-safe live demo at `https://via54.net/socialroi/`)** | ✅ **13 Independent Views across 3 Modules (`18` ES Modules + zero-inline CSP + XSS defense + mobile responsive)** |
| **Universal Agent Skill & MCP Server** | ✅ **Fully Open Source** (Tencent Marvis / Antigravity / Claude Code) | ✅ **Direct Commercial Integration (`9` modular MCP tools + CLI `--module`)** |
| **Automated Verification Gate** | ✅ **`16 / 16` Tests PASS** (subpath proxy + zero-leakage guard) | ✅ **`132 / 132` Tests PASS** (`100` modular/EO/security + `32` E2E) |

---

## 🚀 30-Second Quick Start

```bash
# 1. Clone repository (or try live online at https://via54.net/socialroi/)
git clone https://github.com/veawho/via54SocialROI.git
cd via54SocialROI

# 2. Check engine edition
python cli.py --info

# 3. Single-account CLI evaluation
python cli.py --preset xhs_kefujia_medical

# 4. Multi-account matrix evaluation
python cli.py --matrix --budget 95000

# 5. Launch Foolproof Web Workbench
python server.py 8765
# Open in browser: http://127.0.0.1:8765
```

---

## 🧪 Running Automated Tests

```bash
python -m unittest discover -s tests -v
```

---

## 📄 License

Open-source portions are licensed under the **[MIT License](./LICENSE)**.
