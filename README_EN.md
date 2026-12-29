<!-- via54Lab-brand-header:start -->
<div align="center">
  <img src="./assets/via54-icon-128.png?v=62" alt="via54SocialROI" width="64" height="64" />
  <br/>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/via54lab-mark-dark.svg?v=71" />
    <img src="./assets/via54lab-mark.svg?v=71" alt="54" height="36" />
  </picture>
  <p><strong>via54SocialROI</strong></p>
</div>
<!-- via54Lab-brand-header:end -->

<div align="center">

# via54SocialROI (v4.0.0 English Edition)

> **🌐 Language**: [Bilingual README](./README.md) · [🇨🇳 中文版](./README.zh-CN.md) · **🇺🇸 English** · [🌐 Live Workbench Demo](https://via54.net/socialroi/)

[![Release](https://img.shields.io/badge/version-v4.0.0-blue.svg)](https://github.com/veawho/via54SocialROI)
[![Edition](https://img.shields.io/badge/Edition-Open--Core%203--Module%2013--View%20UI%20%2B%20Skill-10b981.svg)](#architecture--dual-repository-matrix)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-via54socialroi-8b5cf6.svg)](./via54socialroi/SKILL.md)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-via54.net%2Fsocialroi-f59e0b.svg)](https://via54.net/socialroi/)
[![Best Client](https://img.shields.io/badge/%E6%9C%80%E4%BD%B3%E7%9B%91%E6%B5%8B%E5%AE%A2%E6%88%B7%E7%AB%AF-%E8%85%BE%E8%AE%AF%20Marvis%20(Best%20Social%20Monitoring%20Agent)-f97316.svg)](#-top-deployment-recommendation-deploy-tencent-marvis-locally)
[![License: MIT OR SAL](https://img.shields.io/badge/License-MIT%20OR%20SAL-blue.svg)](./LICENSING.md)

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

## 📌 Scientific Foundations & Modular 13-View Upgrades (`v4.0.0`)

`via54SocialROI v4.0.0` brings the **3-Module / 13-View Enterprise Modular UI (`18` ES modules)** to the Open-Core MIT edition (`core/demo_v4_modules.py` + `core/demo_engine.py`):

1. **3 Domain Modules & 13 Views (`static/` + `server.py`)**:
   - **Module 1 (`roi_monitor`)**: Executive Cockpit, Domestic Seeding, Global DTC Waterfall, Creator Portfolio, What-If Simulator, Walk-Forward Backtest Calibration, Monitor & Risk.
   - **Module 2 (`content_studio`)**: Script Studio + Ad Law Audit + **Single-Account 6-Dim Content Audit & Rewrite Studio (`#view-account-content-audit`)**.
   - **Module 3 (`geo_suite`)**: 4-Stage GEO Hub + Schema/11-Day Half-Life Lab + **6-Layer All-EO Panorama (`#view-eo-panorama`: `SEO→AEO→GEO→GAO→GMO→GDO`)**.
   - Compatible out-of-the-box with **subpath reverse proxies (`https://via54.net/socialroi/`)**, zero-inline CSP, and `SYNTHETIC` provenance tagging.
2. **Scientific Calibration**:
   - Integrates Kumar et al. (2026) Brand-Stature Prior, Schulte et al. (2026) `P10/P50/P90` bands, Boring Marketing 13-industry baselines, Pew 1% click realism, Ipsos AOV delegation thresholds, McKinsey CDJ / Pocket Price Waterfall, and KDD 2024 GEO-bench 9 strategies.

---

## 🏗️ Architecture & Dual-Repository Matrix

| Capability Dimension | 🌍 Open-Core Trial Sandbox (`veawho/via54SocialROI` v4.0) | 🔒 Private Full Commercial Edition (`veawho/via54SocialROIPro` v4.0) |
| :--- | :--- | :--- |
| **GitHub Visibility** | **PUBLIC (MIT License Open-Core Sandbox)** | **PRIVATE (Commercial Flagship, Zero AGPL)** |
| **3 Domain Modules & Core Calibration** | 🧪 **Deterministic MIT Sandbox (`core/demo_engine.py` + `core/demo_v4_modules.py`)** | ✅ **Full Proprietary Weights (`core/` + `modules/`) + Tencent Marvis Live SSR + SQLite WAL Backtest** |
| **3-Module 13-View SaaS UI** | ✅ **Full 13-View Modular UI (`18` ES Modules + subpath proxy safe at `https://via54.net/socialroi/`)** | ✅ **Full 13-View Commercial Workbench (`18` ES Modules + Token/Cookie Auth + strict CORS)** |
| **Universal Agent Skill & MCP Server** | ✅ **Fully Open Source** (Tencent Marvis / Antigravity / Claude Code) | ✅ **Direct Commercial Integration (`9` modular MCP tools + CLI `--module`)** |
| **Automated Verification Gate** | ✅ **`17 / 17` Tests PASS** (v4 sandbox endpoints + zero-leakage guard) | ✅ **`132 / 132` Tests PASS** (`100` modular/EO/security + `32` E2E) |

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

Dual-licensed under the **[MIT License](./LICENSE)** or the **[via54Lab SAL](./LICENSE-SAL)**; MIT is the default. See [LICENSING.md](./LICENSING.md).

<!-- via54Lab-brand-footer:start -->
<br/>
---
<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/via54lab-lockup-horizontal-dark.svg?v=71" />
    <img src="./assets/via54lab-lockup-horizontal.svg?v=71" alt="via54Lab · Scalable Automation Lab" height="30" />
  </picture>
  <p><sub><a href="https://via54.net/index/">via54Lab · Scalable Automation Lab</a> · Brand Protocol v7.1 (D4)</sub></p>
</div>
<!-- via54Lab-brand-footer:end -->
