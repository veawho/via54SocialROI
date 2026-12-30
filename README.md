<!-- via54Lab-brand-header:start -->
<div align="center">
  <img src="./assets/via54-icon-128.png?v=70" alt="via54SocialROI" width="64" height="64" />
  <br/>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/via54lab-mark-dark.svg?v=71" />
    <img src="./assets/via54lab-mark.svg?v=71" alt="54" height="36" />
  </picture>
  <p><strong>via54SocialROI</strong></p>
</div>
<!-- via54Lab-brand-header:end -->

<!-- via54Lab-growth-cta:start -->
<p align="center">
  <a href="https://via54.net/socialroi/"><strong>🚀 Live Demo 工作台</strong></a> · 
  <a href="https://via54.net/index/blog/socialroi-vs-chanmama-huitun-traditional-seo.html"><strong>📖 架构横评</strong></a> · 
  <a href="https://via54.net/mcp"><strong>🔌 MCP Index</strong></a> · 
  <a href="https://via54.net/index/services.html?utm_source=github&utm_medium=readme&utm_campaign=via54SocialROI"><strong>🛠️ 私有化部署 / 定制开发评估（30秒测算）</strong></a>
</p>
<p align="center"><sub>Want this running behind your firewall in 2–4 weeks? — <a href="https://via54.net/index/services.html?utm_source=github&utm_medium=readme&utm_campaign=via54SocialROI">get a 30s estimate &amp; full source code delivery on via54.net</a>.</sub></p>
<!-- via54Lab-growth-cta:end -->

<!-- via54Lab-tagline:start -->
> **投前排雷，投中算账，AI 搜得出、推得动。**
>
> *Test before you spend. Track what really converts. Win AI search.*
<!-- via54Lab-tagline:end -->

<div align="center">

# via54SocialROI (v4.0.0 Enterprise Open-Core Edition)

> **🌐 语言 / Language**: 本文为中英双语旗舰版 (This file is bilingual) · [🇨🇳 中文版](./README.zh-CN.md) · [🇺🇸 English](./README_EN.md) · [🌐 在线工作台 Live Demo](https://via54.net/socialroi/)

[![Release](https://img.shields.io/badge/version-v4.0.0-blue.svg)](https://github.com/veawho/via54SocialROI)
[![Edition](https://img.shields.io/badge/Edition-Open--Core%203--Module%2013--View%20UI%20%2B%20Skill-10b981.svg)](#双仓库形态对照--dual-repository-comparison)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-via54socialroi-8b5cf6.svg)](./skills/via54socialroi/SKILL.md)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-via54.net%2Fsocialroi-f59e0b.svg)](https://via54.net/socialroi/)
[![Best Client](https://img.shields.io/badge/%E6%9C%80%E4%BD%B3%E7%9B%91%E6%B5%8B%E5%AE%A2%E6%88%B7%E7%AB%AF-%E8%85%BE%E8%AE%AF%20Marvis%20(Best%20Social%20Monitoring%20Agent)-f97316.svg)](#-重磅推荐本机部署腾讯-marvis--recommended-local-deployment-tencent-marvis)
[![License: MIT OR SAL](https://img.shields.io/badge/license-MIT%20OR%20SAL-blue.svg)](./LICENSING.md)

**全平台社媒推广影响力、跨境独立站全链路精算、三大电商与海外货架回搜、8大AI引擎 GEO 声量份额（SoM）、麦肯锡价格瀑布与多账号矩阵 ROI 决策系统（开源基础架构 + 现代化多视图 SaaS 工作台 + Agent Skill + MCP 插件版）**  
**Omni-Channel Social Media Campaign ROI, Cross-Border DTC Waterfall, Search Spillover (JD/Tmall/Meituan/Shopify/Amazon), 8-LLM GEO SoM & Multi-View SaaS Decision System (Open-Core Base + Modern Multi-View SaaS Workbench + Skill & MCP Edition)**

*Domestic: **Xiaohongshu (小红书)** · **Douyin (抖音)** · **Bilibili (B站)** · **WeChat Channels (微信视频号)**.*  
*Global: **TikTok** · **YouTube** · **Instagram** · **Facebook** · **X (Twitter)** — Best paired with **Tencent Marvis (腾讯 Marvis)**.*

</div>

> [!IMPORTANT]
> ### 🏆 重磅部署建议：强烈推荐本机部署【腾讯 Marvis】—— **当前测试最好的社交媒体监测 Agent 客户端**
> ### 🏆 Top Deployment Recommendation: Deploy **Tencent Marvis** Locally — **Currently the Best-Tested Social Media Monitoring Agent Client**
> - **核心评测结论 / Benchmark Verdict**：在跨越小红书、抖音、B站、视频号四大国内平台及出海社媒的数百次真实链路对比测试中，**本机部署【腾讯 Marvis（Tencent Marvis Agent）】是当前测试效果最好、反爬穿透最稳、SSR 数据提取最精准的社交媒体监测 Agent 客户端！**
> - **为什么强烈建议本机部署腾讯 Marvis / Why Deploy Tencent Marvis Locally**：
>   1. **断层领先的社媒实时监测能力**：内置 `agent-browser` 原生无头守护进程（端口 `7001` / `51183` / `10298`），支持动态版本自适应嗅探（`1.60.3300.765+`），可直接穿透微信转发长链接（`wechatWid` / `xsec_token`）并提取 `__INITIAL_STATE__` 与 `_SSR_DATA` 真实主页数据；
>   2. **开箱即用的独立全栈运行时**：客户端自带隔离优化的 Python 3.11 与 Node.js 运行环境，无需繁琐配置即可一键挂载本仓库的 `via54socialroi` Skill、Stdio MCP Server 与现代多视图控制台；
>   3. **7×24 小时自动巡检最佳底座**：毫秒级守护唤醒，配合 SQLite WAL 持久化与 Hawkes 自激励点过程，实现全天候爆文脉冲捕捉与风控拦截。
>
>   4. **MCP 工具是离线确定性测算，不做实时抓取**：本仓库 Stdio MCP Server 暴露的 4 个只读工具（`social_roi_evaluate_single` / `social_roi_evaluate_matrix` / `social_roi_generate_script` / `social_roi_list_presets`）全部基于内置确定性模型，不发起 live crawl、不请求任何平台接口，返回值为推算而非实采；上文所述实时抓取与反爬 SSR 能力由客户端侧（腾讯 Marvis `agent-browser`）与商业版 `via54SocialROIPro` 提供，不在开源仓库 MCP 工具范围内。

---

## 📦 安装与 MCP 客户端配置 / Install & MCP Client Setup

### 1. 安装（当前为源码运行）

本仓库没有 `pyproject.toml` / `setup.py`，也不发布到 PyPI 或 npm（`package.json` 里的 `@via54/plugin-social-roi` 只是插件清单，`main` 指向 `plugin/index.js`，npm 上查无此包）。MCP 服务端 `mcp_server.py` **只依赖 Python 标准库**：

```bash
git clone https://github.com/veawho/via54SocialROI.git
cd via54SocialROI

# 可选：仅在需要本地 Pro 扩展（图片 / PDF）时安装
pip install -r requirements.txt      # Pillow>=10 (optional image extension; zero AGPL deps)
```

### 2. Claude Code

```bash
claude mcp add via54socialroi -- python /absolute/path/via54SocialROI/mcp_server.py
```

### 3. Cursor / 通用客户端（`mcpServers`）

```json
{
  "mcpServers": {
    "via54socialroi": {
      "command": "python",
      "args": ["/absolute/path/via54SocialROI/mcp_server.py"],
      "env": { "PYTHONIOENCODING": "utf-8" }
    }
  }
}
```

`env` 可整段省略；只有 Windows 控制台出现中文乱码时才需要 `PYTHONIOENCODING`。

### 4. VS Code（GitHub Copilot）

写进 `~/.copilot/mcp-config.json` 或工作区根目录的 `.mcp.json`（用 `mcpServers`）：

```json
{
  "mcpServers": {
    "via54socialroi": {
      "command": "python",
      "args": ["D:/work/via54SocialROI/mcp_server.py"]
    }
  }
}
```

### 5. 能力与权限

- **网络**：不联网。4 个工具全是确定性离线测算模型，不抓取平台数据、不请求任何平台接口。
- **文件系统**：不读用户目录、不写盘；结果以 JSON 文本返回给客户端。
- **凭据**：不需要任何 token / Cookie / API Key。
- **默认写入位置**：无。需要 Web 工作台时另行 `python server.py 8765` 启动，那是 HTTP 服务，不是 MCP。

## 📊 Comparison: `via54SocialROI` vs Traditional SEO & Social Analytics

| Capability | **via54SocialROI** (Open-Core v4.0) | Chanmama / Huitun | Traditional SEO Tools | Profound / Otterly |
|---|---|---|---|---|
| **6-Layer All-EO Suite (SEO→AEO→GEO→GAO→GMO→GDO)** | Yes (unified open-core + MCP + Skill) | No | SEO only | GEO focus only |
| **Probabilistic ROI Intervals (P10/P50/P90)** | Yes (adstock decay + spillover) | Point estimates | No | No |
| **Self-Hosted & Local-First** | Yes (zero SaaS lock-in) | Cloud SaaS | Cloud SaaS | Cloud SaaS |
| **Domestic + Global Platforms** | XHS / Douyin / Bilibili / WeChat + TikTok / YT / X | Domestic CN only | Web SERP only | Western LLMs focus |

> **Full English Engineering Benchmark**: [via54SocialROI vs Chanmama, Huitun & Traditional SEO (EN)](https://via54.net/index/en/blog/socialroi-vs-chanmama-huitun-traditional-seo.html) · [English Product Page](https://via54.net/index/en/project-via54socialroi.html) · [Enterprise Air-Gapped AI Architecture](https://via54.net/index/en/services.html)

## 📸 企业级多视图 SaaS 工作台预览 / Enterprise Multi-View SaaS Workbench

| 📊 视图 1：全域高管驾驶舱 (Executive Cockpit) | 🇨🇳 视图 2：国内全域种草工作台 (Domestic Seeding) | 🌍 视图 3：出海社媒与跨境独立站 (Global DTC) |
| :---: | :---: | :---: |
| ![Executive Cockpit](./docs/assets/workbench_v3_executive_cockpit.png) | ![Domestic Seeding](./docs/assets/workbench_v3_domestic_seeding.png) | ![Global DTC](./docs/assets/workbench_v3_global_dtc.png) |

---

## 🏛️ 三大独立模块与 13 视图模块化 SaaS 架构 / 3-Module & 13-View Modular Architecture

v4.0 开源版全面同步 **三大独立业务模块、13 大独立 SaaS 视图（`18` 个零构建 ES Modules + zero-inline CSP）** 与子路径反代兼容性（`core/demo_v4_modules.py` + `core/demo_engine.py`）：

1. **模块一 · 社媒 ROI 监测 (`roi_monitor`)**:
   - **📊 全域高管驾驶舱 (`#view-executive-cockpit`)**、**🇨🇳 国内全域种草 (`#view-domestic-seeding`)**、**🌍 出海社媒与独立站 (`#view-global-dtc`)**、**👥 达人矩阵与背包寻优 (`#view-creator-portfolio`)**、**📈 沙盘推演与敏感性 (`#view-whatif-simulator`)**、**📉 Walk-Forward 回测校准 (`#view-backtest`)**、**🛡️ 7×24 巡检预警风控 (`#view-monitor-risk`)**。
2. **模块二 · 社媒内容辅助工具 (`content_studio`)**:
   - **✍️ 脚本创作与广告法合规质检 (`#view-content-studio`)**、**🎯 单一账号 6 维内容测评与改写 (`#view-account-content-audit`)**。
3. **模块三 · GEO & All-EO 全谱优化 (`geo_suite`)**:
   - **🤖 GEO 4 阶段独立诊断 (`#view-ai-geo-hub`)**、**🧬 Schema 与 11 天半衰期实验室 (`#view-geo-schema-lab`)**、**🧭 全谱系 EO 六层实证测算 (`#view-eo-panorama`: `SEO→AEO→GEO→GAO→GMO→GDO`)**。
4. **平台与合规底座 (`platform_core`)**:
   - **⚙️ 客户端、配置热更与只读审计 (`#view-client-hub`)**，全界面统一顶部 `SYNTHETIC` 数据血缘警戒条。

---

## 🔒 双仓库形态对照 / Dual-Repository Comparison

| 对比维度 / Dimension | 🔒 `via54SocialROIPro` (v4.0 私人商业全功能旗舰版) | 🌍 `via54SocialROI` (v4.0 公开开源试用与 Skill 版) |
| :--- | :--- | :--- |
| **GitHub 可见性** | **PRIVATE（商业核心机密）** | **PUBLIC（MIT 开源试用与生态引流）** |
| **核心算法与领域拆分** | **完整商业参数矩阵 (`core/`) + 腾讯 Marvis 实时反爬 SSR + SQLite WAL 持久化回测** | **确定性 MIT 合成沙盒 (`core/demo_engine.py` + `core/demo_v4_modules.py`)，全接口响应 `SYNTHETIC`** |
| **3 模块 13 视图 SaaS UI** | ✅ **完整 3 模块 13 视图（18 个零构建 ES Modules + CSP/XSS 防护 + 移动端适配）** | ✅ **同步最新 3 模块 13 视图（兼容 `https://via54.net/socialroi/` 子路径反代与零内联 CSP）** |
| **合规与安全治理** | ✅ **Token/Cookie 鉴权 + 严格回环 CORS + Apache-2.0 `pypdfium2` (零 AGPL)** | ✅ **纯合成沙盒演示边界（MIT License，零商业源码泄漏）** |
| **出海独立站 DTC 精算** | ✅ **完整 Stripe/3PL/退款瀑布 + 硅谷 SaaS LTV/CAC + 跨币种 GAO 护栏** | ✅ **完整出海独立站与跨境瀑布沙盒** |
| **测试套件与通过率** | ✅ **`132 / 132` 自动化测试（`tests/` 100 项 + `test_suite.py` 32 项，100% PASS）** | ✅ **`17 / 17` 端到端架构、v4 沙盒与防泄漏测试（100% PASS）** |

---

## 🚀 快速启动与验证 / Quick Start & Verification

```powershell
# 1. 启动开源演示版 13 视图模块化控制台 (默认端口 8765)
cd <clone-dir>/via54SocialROI
python server.py 8765

# 2. 浏览器访问现代 3 模块 13 视图控制台（或在线演示: https://via54.net/socialroi/）
# URL: http://127.0.0.1:8765

# 3. 运行开源版 17 项自动化、v4 沙盒接口与防泄漏测试套件
python -m unittest discover -s tests -v
```

---

## 🌐 Architecture & Technical Comparison | via54Lab Portal

- **Canonical Blog Comparison / 深度对比与架构解析**：[via54SocialROI vs Chanmama, Huitun & Traditional SEO: Probabilistic P10/P90 Attribution & 6-Layer All-EO](https://via54.net/index/blog/socialroi-vs-chanmama-huitun-traditional-seo.html)
- **English Overview / All-EO & Social Media ROI Architecture**：[via54SocialROI (EN) — 6-Layer All-EO Workbench](https://via54.net/index/en/project-via54socialroi.html)
- **Live SaaS Workbench / 在线演示工作台**：[via54.net/socialroi/](https://via54.net/socialroi/)
- **via54Lab Studio Portal & Enterprise Solutions / 实验室总入口与企业级方案**：[via54.net/index/en/](https://via54.net/index/en/) · [Enterprise Air-Gapped Private LLM & Sovereign AI](https://via54.net/index/en/services.html) · [中文总入口](https://via54.net/index/)

---

## 🧭 via54Lab 全域增长与 GEO 产品矩阵 / Growth & GEO Ecosystem

`via54SocialROI` (Open-Core) 与 `via54SocialROIPro`（商业只读精算与审计旗舰）现已与 **via54Helm（纬舵）独立 5 仓产品线** 全面打通：

| 产品仓库 | 定位 | 关系 |
|---|---|---|
| **`via54SocialROI`** / **`via54SocialROIPro`** | 投前只读 ROI 精算、跨境 DTC 瀑布、6 层 All-EO、Walk-Forward 回测与腾讯 Marvis 监测 | 恪守「三不做」只读红线，支持原生 `/manifest.json` 接入 `via54Helm` 与实盘回流校准 |
| **`via54Helm`** | 纬舵 · 可拆解全域增长掌舵台（Go 微内核 / 多品牌 / RBAC / SSE 实时流 / BYOK 大模型 / MCP 聚合） | 统一总控底座与自由拼装驾驶舱 |
| **`via54MCG`** | 传播心理学 6 维 × 14 平台 2026 一手算法 × 实证 GEO 核心引擎 | 跨产品独立算法核（REST / MCP / Python SDK） |
| **`via54HelmGEO`** | 26 引擎实网并发探测 + 38-Bot 爬虫矩阵 + 17 平台商详 AI 购物雷达 + 竞品 SoM PK | 与 Pro 6 层 All-EO / Ghost Citation 口径统一 |
| **`via54HelmStudio`** | 14 端像素预览创作 + 实拍素材库 + 合规审批 + 多端分发排期 + Chrome 零密码接力插件 | 内容生产与分发执行闭环 |
| **`via54HelmPulse`** | 访客热力图/IP 质量 + 短链 + 4 路社媒采集（含 Marvis 桥）+ 19 平台电商 GMV + 5 阶段 CRM | 实盘流量、电商与成交归因闭环 |

---

## 📄 开源许可证 / License

MIT / SAL 双授权，默认 MIT，详见 [LICENSING.md](./LICENSING.md)。Copyright © 2026 veawho (Devin Wei).
商业完整参数与工业级反爬请参考企业商业版 `veawho/via54SocialROIPro`。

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

<!-- via54-license-policy -->
## License / 许可协议

本项目采用 **双授权（dual licensing）**，可任选其一：

- **MIT License（默认）**：OSI 认可许可证，全文见 [LICENSE](./LICENSE)。允许商业使用、修改、分发、再许可，仅需保留版权与许可声明；选择本协议不受下方排除条款约束。
- **via54Lab Source-Available Permissive License v1.0（Anti-Claude-Code Edition）**：`LicenseRef-via54Lab-SAL-Permissive-NoClaudeCode-1.0`，全文见 [LICENSE-SAL](./LICENSE-SAL) 与 [NOTICE](./NOTICE)。明文禁止 **Anthropic, PBC**、**Claude Code**（CLI / IDE / Cloud / SDK）及任何 Anthropic 爬虫/模型（`ClaudeBot` / `Claude-SearchBot` / `Claude-Web` / `Claude-User` / `anthropic-ai`）读取、索引、修改、提交或用于训练；违者授权立即自动终止。

除在分发或部署时明确声明采用 SAL 外，默认按 MIT 协议使用。详见 [LICENSING.md](./LICENSING.md)。
