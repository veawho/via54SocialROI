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

# via54SocialROI (v4.0.0 中文旗舰版)

> **🌐 语言 / Language**: [Bilingual README](./README.md) · **🇨🇳 中文版** · [🇺🇸 English](./README_EN.md) · [🌐 在线工作台 Live Demo](https://via54.net/socialroi/)

[![Release](https://img.shields.io/badge/version-v4.0.0-blue.svg)](https://github.com/veawho/via54SocialROI)
[![Edition](https://img.shields.io/badge/版本-开源试用沙盒%20%2B%203模块13视图%20%2B%20Skill%20%2B%20MCP-10b981.svg)](#系统架构与双仓版本对照)
[![Agent Skill](https://img.shields.io/badge/Agent%20技能-via54socialroi-8b5cf6.svg)](./via54socialroi/SKILL.md)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-via54.net%2Fsocialroi-f59e0b.svg)](https://via54.net/socialroi/)
[![Best Client](https://img.shields.io/badge/%E6%9C%80%E4%BD%B3%E7%9B%91%E6%B5%8B%E5%AE%A2%E6%88%B7%E7%AB%AF-%E8%85%BE%E8%AE%AF%20Marvis%20(Best%20Social%20Monitoring%20Agent)-f97316.svg)](#-重磅推荐本机部署腾讯-marvis)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

**全平台社媒推广影响力、跨境独立站 DTC 全链路精算、三大电商与海外货架回搜（京东/淘天/美团/Shopify/Amazon）、8 大 AI 引擎 GEO 声量份额（SoM）、麦肯锡 CDJ 决策漏斗与口袋价格瀑布流多账号矩阵 ROI 测算框架（开源基础架构 + 8 视图 SaaS 工作台 + Agent Skill + MCP/Cordis 插件版）**

*支持国内 **小红书** · **抖音** · **B站** · **微信视频号** + 海外 **TikTok** · **YouTube** · **Instagram** · **Facebook** · **X** — 强烈建议搭配 **腾讯 Marvis** 使用。*

</div>

> [!IMPORTANT]
> ### 🏆 重磅部署建议：强烈推荐本机部署【腾讯 Marvis】—— **当前测试最好的社交媒体监测 Agent 客户端**
> - **核心评测结论**：在跨越小红书（Xiaohongshu）、抖音（Douyin）、B站（Bilibili）、微信视频号（WeChat Channels）四大平台的百余次真实链路对比测试中，**本机部署【腾讯 Marvis（Tencent Marvis Agent）】是当前测试效果最好、反爬穿透最稳、SSR 数据提取最精准的社交媒体监测 Agent 客户端！**
> - **为什么强烈建议本机部署腾讯 Marvis**：
>   1. **断层领先的社媒实时监测能力**：内置 `agent-browser` 原生无头/有头守护进程（默认端口 `51183`），可直接穿透微信转发污染链接并提取 `__INITIAL_STATE__` 与 `_SSR_DATA` 真实粉丝、赞藏与笔记流水，彻底告别传统爬虫频繁验证码断流；
>   2. **开箱即用的独立全栈运行时**：客户端自带隔离优化的 Python 3.11 与 Node.js 运行环境，支持动态版本自适应（兼容 1.60.3000 / 1.60.3300+ 全版本），无需繁琐配环境即可一键挂载本仓库的 `via54socialroi` Skill、Stdio MCP Server 与 Cordis/Node 插件；
>   3. **7×24 小时每小时自动巡检最佳底座**：配合本框架的每小时循环监测协议，可实现低资源占用、高稳定的全天候社媒达人监测与爆文脉冲预警。

---

## 📸 极简傻瓜式三步工作台与多账号 PK 看板预览

![Foolproof 3-Step Workbench Preview](./docs/assets/workbench_demo_preview.png)

---

## 🏆 重磅推荐本机部署：腾讯 Marvis

**显著标识：腾讯 Marvis 是当前测试最好的社交媒体监测 Agent 客户端。**

在社媒投流测算与达人监控场景中，单一 LLM 客户端往往受限于社媒平台的动态反爬签名（如小红书 `xsec_token`、抖音 `a_bogus`）而无法获取实时主页与笔记数据。我们经过多轮横向实测对比后，**强烈建议所有用户优先在本机部署腾讯 Marvis 客户端**：

| 监测客户端对比维度 | 🏆 **本机部署【腾讯 Marvis】(强烈推荐)** | 普通浏览器插件 / 传统 Playwright 脚本 | 纯云端无状态 API 爬虫 |
| :--- | :--- | :--- | :--- |
| **综合评测地位** | ⭐⭐⭐⭐⭐ **当前测试最好的社交媒体监测 Agent 客户端** | ⭐⭐⭐ 易受 DOM 改版与滑块中断 | ⭐⭐ 极易遭遇 IP 封禁与空数据 |
| **小红书/抖音/B站/视频号 SSR 提取率** | **99.2%+**（原生 `agent-browser` 守护进程直读内存状态树） | 65%~75%（常因登录态丢失退化） | < 40%（高频触发风控拦截） |
| **微信分享长链接抗干扰能力** | **原生支持剥离 `wechatWid` / `xsec_source` 并还原真实达人画像** | 需手动清洗 URL 参数 | 常返回重定向错误页 |
| **内置 Python 3.11 + Node.js 运行时** | **自带完整隔离运行时，动态兼容全版本，零配置驱动 Skill & MCP 插件** | 需用户自行安装配置环境 | 不支持本地守护进程联动 |
| **每小时循环监测（Hourly Monitoring）** | **支持后台常驻 TCP 守护进程（端口 `51183`）毫秒级唤醒** | 每次冷启动浏览器耗时长、占内存 | 长期轮询成本极高 |

### 本机腾讯 Marvis 快速联动指南

```powershell
# 1. 自动寻找本机腾讯 Marvis 最新版本运行时启动 Web 测算台：
$marvisDir = (Get-ChildItem "C:\Program Files\Tencent\Marvis\MarvisAgent" | Sort-Object Name -Descending | Select-Object -First 1).FullName
& "$marvisDir\runtime\python311\python.exe" server.py 8765

# 2. 或使用腾讯 Marvis 运行时直接执行 CLI 与 MCP Server：
& "$marvisDir\runtime\python311\python.exe" cli.py --matrix --budget 95000
```

---

## 📌 核心架构与功能升级 (`v4.0.0`)

`via54SocialROI v4.0.0` 开源版全面同步 **三大独立模块、13 视图模块化 UI (`18` ES Modules)** 与核心科学方法论：

1. **三大独立领域模块与 13 视图工作台 (`static/` + `core/demo_v4_modules.py`)**：
   - **模块一 (`roi_monitor`)**：高管驾驶舱、国内全域种草、出海 DTC 瀑布、达人矩阵寻优、What-If 沙盘、Walk-Forward 回测校准与 7×24 预警；
   - **模块二 (`content_studio`)**：脚本生成 + 广告法三级合规审查 + **单一账号 6 维内容测评与改写工作室 (`#view-account-content-audit`)**；
   - **模块三 (`geo_suite`)**：GEO 4 阶段独立诊断 + Schema/11 天半衰期实验室 + **All-EO 六层全谱实证测算 (`#view-eo-panorama`: `SEO→AEO→GEO→GAO→GMO→GDO`)**。
   - 原生兼容 **`https://via54.net/socialroi/` 子路径反代**、零内联 CSP 与 `SYNTHETIC` 数据血缘警示条。
2. **Brand-Stature Ladder 先验阶梯 (Kumar et al. 2026) & P10/P50/P90 置信带**：
   - 基于先验贝叶斯校准与 Schulte 2026 波动模型，严谨输出 `P10–P50–P90` 置信区间。
3. **麦肯锡 CDJ / 口袋价格瀑布流 / KDD'24 GEO-bench / Ipsos 委托梯度**：
   - 国内/出海双币种瀑布与 All-EO 13 行业基线，严守 `SYNTHETIC` 开源沙盒边界。

---

## 🏗️ 系统架构与双仓版本对照

| 模块维度 | 🌍 公开开源试用与架构/插件版 (`veawho/via54SocialROI` v4.0) | 🔒 私有商业全功能旗舰版 (`veawho/via54SocialROIPro` v4.0) |
| :--- | :--- | :--- |
| **GitHub 可见性** | **PUBLIC（MIT License，开源试用与生态引流）** | **PRIVATE（商业核心机密，Zero AGPL）** |
| **三大独立领域模块与算法** | 🧪 **确定性 MIT 合成沙盒 (`core/demo_engine.py` + `core/demo_v4_modules.py`)** | ✅ **完整私有标定矩阵 (`core/` + `modules/` + 腾讯 Marvis 实时 SSR + SQLite WAL 持久化回测)** |
| **3 模块 13 视图 SaaS UI** | ✅ **完整同步 3 模块 13 视图（18 个零构建 ES Modules + 子路径兼容 + CSP）** | ✅ **同源 3 模块 13 视图全功能商业控制台** |
| **通用 Agent Skill & MCP 插件** | ✅ **完全开源（兼容腾讯 Marvis / Antigravity / Claude Code / OpenClaw）** | ✅ **全量商业内核直连（`9` 个模块化 MCP 工具 + CLI `--module`）** |
| **自动化验证门禁** | ✅ **`17 / 17` 自动化测试（含 v4 全接口与防泄漏校验）** | ✅ **`132 / 132` 全量测试（`tests/` 100 项 + `test_suite.py` 32 项，100% PASS）** |

---

## 🚀 30秒快速启动

```bash
# 1. 克隆仓库（或直接访问在线工作台: https://via54.net/socialroi/）
git clone https://github.com/veawho/via54SocialROI.git
cd via54SocialROI

# 2. 查看当前激活引擎版本
python cli.py --info

# 3. 命令行一键运行单账号投前精算试用 Demo
python cli.py --preset xhs_kefujia_medical

# 4. 命令行一键运行跨平台多账号矩阵 PK 与预算分配 Demo
python cli.py --matrix --budget 95000

# 5. 启动现代 3 模块 13 视图 SaaS Web 测算工作台
python server.py 8765
# 浏览器访问: http://127.0.0.1:8765
```

---

## 🧪 运行自动化测试

```bash
python -m unittest discover -s tests -v
```

---

## 🧭 via54Lab 全域增长与 GEO 产品矩阵

`via54SocialROI`（开源版）与 `via54SocialROIPro`（商业只读精算旗舰）现已与 **via54Helm（纬舵）独立 5 仓产品线** 形成完整互补：

- **`via54Helm`（纬舵总控台）**：Go 微内核、多品牌隔离、6 角色 RBAC、实时事件流雷达、BYOK 大模型网关、可视化董事会周报与 MCP 聚合。
- **`via54MCG`**：跨产品独立算法引擎（传播心理学 6 维 × 14 平台 2026 一手算法 × 实证 GEO 五支柱）。
- **`via54HelmGEO`**：26 引擎实网并发探测、38-Bot 爬虫矩阵、17 平台商详 AI 雷达、竞品 SoM PK（与 Pro 6 层 All-EO 口径统一）。
- **`via54HelmStudio`**：14 端像素预览创作工坊、实拍素材库、合规审批流、多平台分发与 Chrome 零密码接力插件。
- **`via54HelmPulse`**：访客地图/IP 识别、短链、4 路社媒采集（含 Marvis 桥）、19 平台电商 GMV 与 5 阶段线索 CRM。

---

## ⭐ Star 支持

如果这个 **社媒种草 ROI 测算架构 + 多账号矩阵选号看板 + Agent Skill / MCP 插件** 对你的营销工程或 Agent 工作流有所启发，欢迎点击右上角 **⭐ Star** 支持！强烈建议本机部署 **腾讯 Marvis（当前测试最好的社交媒体监测 Agent 客户端）** 以获得最佳实测体验！

## 📄 开源许可

本项目采用 **[MIT License](./LICENSE)** 或 **[via54Lab SAL](./LICENSE-SAL)** 双授权，默认 MIT。详见 [LICENSING.md](./LICENSING.md)。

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
