# -*- coding: utf-8 -*-
"""
core.demo_v4_modules — Open-Core MIT v4.0 Deterministic Sandbox Modules
======================================================================
Provides deterministic, leak-free MIT sandbox implementations for the v4.0
3-Module / 13-View Enterprise SaaS Workbench (`roi_monitor`, `content_studio`,
`geo_suite`), strictly tagged `SYNTHETIC` and isolated from proprietary files.
"""

from __future__ import annotations

import copy
import csv
import datetime as dt
import hashlib
import io
import json
import math
import re
import threading
from typing import Any, Dict, List, Optional, Tuple

from core.demo_engine import (
    BaseSocialCrawler,
    BrandStatureTier,
    classify_brand_stature,
    compute_adstock_decay_curve,
    compute_geo_bench_9_strategies,
    compute_global_geo_and_schema_readiness,
)


class SandboxValidationError(ValueError):
    """Raised when sandbox API input fails domain or finite-number checks (HTTP 422)."""

    def __init__(self, message: str, status: int = 422) -> None:
        super().__init__(message)
        self.status = status


def make_synthetic_provenance(
    source_url: str = "",
    note_cn: str = "当前运行于 Open-Core 公开合成沙盒模式；所有推演仅供方案与流程验证，不可直接作为真实商业打款依据。",
) -> Dict[str, Any]:
    return {
        "tier": "SYNTHETIC",
        "label_cn": "模拟 / 沙盒预设数据 (Open-Core Synthetic)",
        "label_en": "Synthetic / Open-Core Demo Sandbox",
        "warning_cn": note_cn,
        "source_url": source_url,
        "captured_at": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),
        "allow_investment_recommendation": False,
        "read_only_contract": "Three Don'ts Enforced (No Outreach / No Ad Execution / No Raw Data Resale)",
    }


def parse_finite_float(payload: Dict[str, Any], key: str, default: float) -> float:
    raw = payload.get(key)
    if raw is None or raw == "":
        return float(default)
    if isinstance(raw, bool):
        raise SandboxValidationError(f"字段 {key} 必须为数值 / {key} must be numeric")
    try:
        val = float(raw)
    except (TypeError, ValueError) as exc:
        raise SandboxValidationError(f"字段 {key} 必须为数值 / {key} must be numeric") from exc
    if not math.isfinite(val):
        raise SandboxValidationError(f"字段 {key} 必须为有限数值 / {key} must be finite")
    return val


def parse_finite_int(payload: Dict[str, Any], key: str, default: int) -> int:
    raw = payload.get(key)
    if raw is None or raw == "":
        return int(default)
    if isinstance(raw, bool):
        raise SandboxValidationError(f"字段 {key} 必须为整数 / {key} must be an integer")
    try:
        fval = float(raw)
    except (TypeError, ValueError) as exc:
        raise SandboxValidationError(f"字段 {key} 必须为整数 / {key} must be an integer") from exc
    if not math.isfinite(fval) or abs(fval) > 1_000_000_000:
        raise SandboxValidationError(f"字段 {key} 超出合法整数范围 / {key} out of range")
    return int(fval)


def get_modules_manifest() -> Dict[str, Any]:
    modules = [
        {
            "id": "roi_monitor",
            "name_cn": "社交媒体 ROI 监测 (模块一)",
            "name_en": "Social Media ROI Monitor (Module 1)",
            "views": [
                "executive-cockpit",
                "domestic-seeding",
                "global-dtc",
                "creator-portfolio",
                "whatif-simulator",
                "backtest",
                "monitor-risk",
            ],
            "edition": "OPEN_CORE_DEMO",
        },
        {
            "id": "content_studio",
            "name_cn": "社交媒体内容辅助工具 (模块二)",
            "name_en": "Social Media Content Studio (Module 2)",
            "views": ["content-studio", "account-content-audit"],
            "edition": "OPEN_CORE_DEMO",
        },
        {
            "id": "geo_suite",
            "name_cn": "GEO & All-EO 优化系列 (模块三)",
            "name_en": "GEO & All-EO Suite (Module 3)",
            "views": ["ai-geo-hub", "geo-schema-lab", "eo-panorama"],
            "edition": "OPEN_CORE_DEMO",
        },
    ]
    return {
        "success": True,
        "edition": "OPEN_CORE_DEMO",
        "version": "4.0.0",
        "enabled_modules": [m["id"] for m in modules],
        "modules": modules,
    }


class OpenCoreConfigSandbox:
    """In-memory runtime config editor sandbox with rate-limit safety floor."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._cfg: Dict[str, Any] = {
            "_schema_version": "4.0.0-open-core",
            "mode": "OPEN_CORE_DEMO_SANDBOX",
            "crawler": {
                "speed_multiplier": 1.0,
                "session_page_budget": 3000,
                "read_only_three_donts": True,
            },
            "backtest": {
                "healthy_mape_threshold_pct": 15.0,
                "circuit_breaker_mape_pct": 30.0,
                "attenuation_multiplier": 0.65,
            },
            "geo_defaults": {
                "ai_citation_half_life_days": 11.0,
                "recommended_refresh_days": 14,
                "cseo_upstream_ir_weight": 0.45,
                "cseo_content_rewrite_weight": 0.25,
            },
        }

    def get_snapshot(self) -> Dict[str, Any]:
        with self._lock:
            raw = json.dumps(self._cfg, sort_keys=True, ensure_ascii=False)
            digest = hashlib.sha256(raw.encode("utf-8")).hexdigest()
            return {
                "success": True,
                "config": copy.deepcopy(self._cfg),
                "config_sha256": digest,
                "data_provenance": make_synthetic_provenance(
                    note_cn="Open-Core 演示沙盒配置；商业闭源权重矩阵仅保留在私有仓库 via54SocialROIPro。"
                ),
            }

    def update(self, patch: Dict[str, Any]) -> Dict[str, Any]:
        if not isinstance(patch, dict):
            raise SandboxValidationError("patch 必须为 JSON 对象 / patch must be an object")
        merged = copy.deepcopy(self._cfg)
        for k, v in patch.items():
            if isinstance(v, dict) and isinstance(merged.get(k), dict):
                merged[k].update(v)
            else:
                merged[k] = v

        crawler = merged.get("crawler", {})
        speed = crawler.get("speed_multiplier", 1.0)
        if isinstance(speed, bool) or not isinstance(speed, (int, float)) or not math.isfinite(float(speed)):
            raise SandboxValidationError("crawler.speed_multiplier 必须为有限数值 / must be finite numeric")
        if float(speed) <= 0.0 or float(speed) > 2.0:
            raise SandboxValidationError("只读安全底线：crawler.speed_multiplier 必须在 (0, 2.0] 范围内")

        budget = crawler.get("session_page_budget", 3000)
        if isinstance(budget, bool) or not isinstance(budget, (int, float)) or int(budget) < 1 or int(budget) > 10000:
            raise SandboxValidationError("crawler.session_page_budget 必须在 [1, 10000] 范围内")

        with self._lock:
            self._cfg = merged
        return self.get_snapshot()


def get_crawler_audit_sandbox() -> Dict[str, Any]:
    now_iso = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
    return {
        "success": True,
        "rate_limiter": {
            "session_pages_used": 6,
            "session_page_budget": 3000,
            "remaining_budget": 2994,
            "total_sleep_sec": 0.0,
        },
        "circuit_breakers": {
            "xiaohongshu": "CLOSED",
            "douyin": "CLOSED",
            "bilibili": "CLOSED",
            "wechat_channels": "CLOSED",
        },
        "audit": {
            "recent_count": 2,
            "recent_entries": [
                {
                    "timestamp": now_iso,
                    "platform": "xiaohongshu",
                    "action": "READ_ONLY_PRESET_PROFILE",
                    "provenance": "SYNTHETIC",
                    "status": "OK",
                    "error_kind": "NONE",
                    "latency_ms": 4.2,
                    "url": "preset://xhs_medical_skincare_kol",
                },
                {
                    "timestamp": now_iso,
                    "platform": "douyin",
                    "action": "READ_ONLY_PRESET_PROFILE",
                    "provenance": "SYNTHETIC",
                    "status": "OK",
                    "error_kind": "NONE",
                    "latency_ms": 3.8,
                    "url": "preset://douyin_health_otc_kol",
                },
            ],
        },
        "data_provenance": make_synthetic_provenance(),
    }


class OpenCoreBacktestSandbox:
    """Thread-safe in-memory Walk-Forward backtest sandbox for Open-Core demo."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._seq = 3
        self._records: List[Dict[str, Any]] = [
            {
                "forecast_id": "demo_fc_001",
                "channel": "xiaohongshu",
                "product_name": "科复佳医用修复贴 (Demo)",
                "budget_rmb": 18500.0,
                "predicted_orders": 290,
                "predicted_gmv_rmb": 34220.0,
                "actual_orders": 272,
                "actual_gmv_rmb": 32096.0,
            },
            {
                "forecast_id": "demo_fc_002",
                "channel": "douyin",
                "product_name": "博士伦玻璃酸钠滴眼液 (Demo)",
                "budget_rmb": 42000.0,
                "predicted_orders": 1150,
                "predicted_gmv_rmb": 78200.0,
                "actual_orders": 1210,
                "actual_gmv_rmb": 82280.0,
            },
            {
                "forecast_id": "demo_fc_003",
                "channel": "bilibili",
                "product_name": "科复佳联用礼盒 (Demo)",
                "budget_rmb": 24000.0,
                "predicted_orders": 145,
                "predicted_gmv_rmb": 53360.0,
                "actual_orders": 136,
                "actual_gmv_rmb": 50048.0,
            },
        ]

    def _compute_group_metrics(self, pairs: List[Dict[str, Any]]) -> Dict[str, Any]:
        if not pairs:
            return {
                "sample_count": 0,
                "mape_pct": None,
                "wape_pct": None,
                "rmse_gmv_rmb": None,
                "bias_direction": "UNCALIBRATED",
                "calibration_scale_factor": 1.0,
                "confidence_multiplier": 1.0,
                "circuit_breaker_tripped": False,
                "status": "UNCALIBRATED",
                "status_label_cn": "未校准（暂无实际结案对照样本）",
            }
        abs_pct_errs: List[float] = []
        abs_errs: List[float] = []
        sq_errs: List[float] = []
        sum_pred = 0.0
        sum_act = 0.0
        for p in pairs:
            pred = float(p["predicted_gmv_rmb"])
            act = float(p["actual_gmv_rmb"])
            sum_pred += pred
            sum_act += act
            err = pred - act
            abs_errs.append(abs(err))
            sq_errs.append(err * err)
            if act > 0:
                abs_pct_errs.append(abs(err) / act * 100.0)
        n = len(pairs)
        mape = round(sum(abs_pct_errs) / max(1, len(abs_pct_errs)), 2) if abs_pct_errs else 0.0
        wape = round(sum(abs_errs) / sum_act * 100.0, 2) if sum_act > 0 else 0.0
        rmse = round(math.sqrt(sum(sq_errs) / n), 2)
        scale = round(min(1.5, max(0.5, sum_act / sum_pred)), 3) if sum_pred > 0 else 1.0
        bias = "NEUTRAL"
        if sum_pred > sum_act * 1.08:
            bias = "OVER_ESTIMATED (略高估)"
        elif sum_pred < sum_act * 0.92:
            bias = "UNDER_ESTIMATED (略保守)"

        if mape > 30.0:
            status = "CIRCUIT_BREAKER_ALERT"
            label = f"🔴 触发误差熔断 (MAPE {mape}% > 30%，输出折减 0.65x)"
            mult = 0.65
            tripped = True
        elif mape > 15.0:
            status = "CALIBRATION_ADVISORY"
            label = f"🟡 校准提醒 (MAPE {mape}% ∈ 15%-30%，建议观察)"
            mult = 0.85
            tripped = False
        else:
            status = "HEALTHY"
            label = f"🟢 健康校准 (MAPE {mape}% ≤ 15%)"
            mult = 1.0
            tripped = False

        return {
            "sample_count": n,
            "mape_pct": mape,
            "wape_pct": wape,
            "rmse_gmv_rmb": rmse,
            "bias_direction": bias,
            "calibration_scale_factor": scale,
            "confidence_multiplier": mult,
            "circuit_breaker_tripped": tripped,
            "status": status,
            "status_label_cn": label,
        }

    def get_summary(self) -> Dict[str, Any]:
        with self._lock:
            records = copy.deepcopy(self._records)
        paired = [r for r in records if r.get("actual_gmv_rmb") is not None]
        overall = self._compute_group_metrics(paired)
        channels_map: Dict[str, List[Dict[str, Any]]] = {}
        for r in paired:
            ch = str(r.get("channel") or "xiaohongshu")
            channels_map.setdefault(ch, []).append(r)
        by_channel = {ch: self._compute_group_metrics(items) for ch, items in channels_map.items()}
        return {
            "success": True,
            "overall": overall,
            "by_channel": by_channel,
            "paired_records": paired,
            "recent_pairs": paired[-16:],
            "forecast_count": len(records),
            "forecasts_total": len(records),
            "data_provenance": make_synthetic_provenance(
                note_cn="Open-Core 内存演示回测账本（含 3 条预置模拟校准样本；重启服务后重置）。"
            ),
        }

    def record_forecast(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        pred_orders = parse_finite_int(payload, "predicted_orders", 100)
        pred_gmv = parse_finite_float(payload, "predicted_gmv_rmb", 35000.0)
        budget = parse_finite_float(payload, "budget_rmb", 10000.0)
        if pred_orders < 0 or pred_gmv < 0 or budget <= 0:
            raise SandboxValidationError("预算须 > 0，预测订单与 GMV 须 >= 0")
        with self._lock:
            self._seq += 1
            fid = f"demo_fc_{self._seq:03d}"
            rec = {
                "forecast_id": fid,
                "channel": str(payload.get("channel") or payload.get("platform") or "xiaohongshu").strip(),
                "product_name": str(payload.get("product_name") or "Demo单品").strip(),
                "budget_rmb": budget,
                "predicted_orders": pred_orders,
                "predicted_gmv_rmb": pred_gmv,
                "actual_orders": None,
                "actual_gmv_rmb": None,
            }
            self._records.append(rec)
        return {"success": True, "forecast": rec, "summary": self.get_summary()}

    def record_actual(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        fid = str(payload.get("forecast_id") or "").strip()
        if not fid:
            raise SandboxValidationError("请提供 forecast_id / forecast_id is required")
        act_orders = parse_finite_int(payload, "actual_orders", 0)
        act_gmv = parse_finite_float(payload, "actual_gmv_rmb", 0.0)
        if act_orders < 0 or act_gmv < 0:
            raise SandboxValidationError("actual_orders / actual_gmv_rmb 不能为负数")
        with self._lock:
            found = None
            for r in self._records:
                if r["forecast_id"] == fid:
                    r["actual_orders"] = act_orders
                    r["actual_gmv_rmb"] = act_gmv
                    found = copy.deepcopy(r)
                    break
        if not found:
            raise SandboxValidationError(f"未找到预测快照 {fid}", status=404)
        return {"success": True, "record": found, "summary": self.get_summary()}

    def import_csv(self, csv_text: str) -> Dict[str, Any]:
        text = (csv_text or "").strip()
        if not text:
            raise SandboxValidationError("csv_text 不能为空")
        reader = csv.DictReader(io.StringIO(text))
        imported = 0
        errors = 0
        with self._lock:
            for row in reader:
                try:
                    self._seq += 1
                    fid = f"demo_fc_{self._seq:03d}"
                    pred_gmv = float(row.get("predicted_gmv_rmb") or 0)
                    act_gmv_raw = row.get("actual_gmv_rmb")
                    act_gmv = float(act_gmv_raw) if act_gmv_raw not in (None, "") else None
                    self._records.append({
                        "forecast_id": fid,
                        "channel": (row.get("channel") or "xiaohongshu").strip(),
                        "product_name": (row.get("product_name") or "CSV导入单品").strip(),
                        "budget_rmb": float(row.get("budget_rmb") or 10000),
                        "predicted_orders": int(float(row.get("predicted_orders") or 100)),
                        "predicted_gmv_rmb": pred_gmv,
                        "actual_orders": int(float(row["actual_orders"])) if row.get("actual_orders") not in (None, "") else None,
                        "actual_gmv_rmb": act_gmv,
                    })
                    imported += 1
                except Exception:
                    errors += 1
        return {
            "success": True,
            "import_result": {"imported_count": imported, "error_count": errors},
            "summary": self.get_summary(),
        }


_REDLINE_RULES: List[Tuple[str, str, str, str]] = [
    (
        "广告法绝对化极限词",
        r"最[佳好强优新]|第一|唯一|100%|绝对|顶级|全网最低|国家级",
        "改为具体临床条件表述或第三方可验证参数区间（如“临床观察72小时泛红缓解”）。",
        "Replace superlatives with verifiable conditional metrics.",
    ),
    (
        "医疗功效违规承诺",
        r"根治|包治|永不复发|药到病除|替代药物|立刻痊愈",
        "严禁对敷料/护肤/OTC作治愈承诺，改为“辅助修护皮肤屏障/舒缓干燥泛红”。",
        "Avoid cure claims; describe barrier-soothing supportive care.",
    ),
    (
        "站外导流/私域引流敏感词",
        r"加微信|微信号|私信领|vx|v信|VX",
        "站内推荐使用评论区置顶正品蓝链或引导至【京东/天猫/美团】搜品牌词。",
        "Use compliant in-platform search keywords or official store anchors.",
    ),
]


def evaluate_compliance_sandbox(
    script_text: str,
    compliance_track: str = "official_compliant",
    brand_name: str = "",
    product_name: str = "",
    platform: str = "xiaohongshu",
) -> Dict[str, Any]:
    text = (script_text or "").strip()
    violations: List[Dict[str, Any]] = []
    for rule_name, pattern, rewrite_cn, rewrite_en in _REDLINE_RULES:
        hits = sorted(set(re.findall(pattern, text, re.IGNORECASE)))
        if hits:
            violations.append({
                "rule": rule_name,
                "matched_terms": hits,
                "compliant_rewrite": rewrite_cn,
                "suggestion": rewrite_cn,
                "suggestion_en": rewrite_en,
            })

    penalty = min(0.55, 0.18 * len(violations))
    mod_factor = round(max(0.35, 1.0 - penalty), 2)
    has_hook = any(k in text[:80] for k in ("？", "?", "千万别", "实测", "【", "为什么", "怎么选", "注意"))
    has_anchor = any(k in text for k in ("京东", "天猫", "美团", "Shopify", "Amazon", "旗舰店", "搜", "链接"))
    hook_score = round(min(96.0, 56.0 + (24.0 if has_hook else 0.0) + min(15.0, len(text) / 35.0)), 1)
    anchor_score = round(min(95.0, 48.0 + (34.0 if has_anchor else 0.0) + (8.0 if brand_name and brand_name in text else 0.0)), 1)

    return {
        "success": True,
        "platform": platform,
        "compliance_track": compliance_track,
        "compliance": {
            "status": "PASS_GREEN" if not violations else f"WARN_{len(violations)}_REDLINES",
            "traffic_moderation_factor": mod_factor,
            "detected_violations": violations,
        },
        "content_features": {
            "hook_score": hook_score,
            "anchor_score": anchor_score,
            "character_count": len(text),
        },
        "data_provenance": make_synthetic_provenance(
            note_cn="Open-Core 规则审校引擎结果（合规最终定稿仍须由品牌法务/药监审校确认）。"
        ),
    }


def _rewrite_clean_script(original: str, brand: str, product: str, platform: str) -> str:
    cleaned = original or f"实测对比了市面多款同类产品，{product or '本品'}适合特定护理场景。"
    replacements = [
        (r"100%有效|绝对有效", "临床样本观察具有显著舒缓修护改善"),
        (r"根治|包治|永不复发", "辅助日常护理与屏障修护（严重症状请遵医嘱）"),
        (r"最[佳好强优]", "热门优选"),
        (r"全网最低", "官方旗舰店日常活动价"),
        (r"加微信|微信号|vx|v信", "前往京东/天猫/美团官方渠道搜索品牌名了解"),
    ]
    for pat, sub in replacements:
        cleaned = re.sub(pat, sub, cleaned, flags=re.IGNORECASE)

    anchor_line = (
        "\n【全渠道回搜转化锚点】日常囤货建议去【京东自营 / 天猫官方旗舰店】搜“"
        f"{brand or '品牌名'} {product or '核心产品'}”核验注册资质；急用可通过【美团买药】同城药房 30 分钟达。"
    )
    if not any(k in cleaned for k in ("京东", "天猫", "美团", "Shopify", "Amazon")):
        cleaned = cleaned.rstrip() + anchor_line
    if not cleaned.lstrip().startswith("【"):
        cleaned = (
            f"【核心结论 · 前3秒痛点钩子】换季或术后修护选对配方很关键！{brand or '该品牌'}"
            f"{product or ''}经第三方实测与规范护理验证，帮你少走弯路。\n" + cleaned
        )
    if platform in ("tiktok", "youtube", "instagram", "facebook", "x_twitter") and "FAQ" not in cleaned:
        cleaned += "\nFAQ: What makes it suitable for sensitive recovery? Supports barrier hydration; link in Shopify DTC bio."
    return cleaned


def _post_field(post: Any, key: str, default: Any = None) -> Any:
    if isinstance(post, dict):
        return post.get(key, default)
    return getattr(post, key, default)


def evaluate_account_content_sandbox(crawler: BaseSocialCrawler, payload: Dict[str, Any]) -> Dict[str, Any]:
    account_url = str(payload.get("account_url") or "xhs_medical_skincare_kol").strip()
    platform_override = payload.get("platform_override")
    prof = crawler.fetch_account_profile(account_url=account_url, platform_override=platform_override, use_marvis_live=False)

    brand = str(payload.get("brand_name") or "").strip() or "科复佳"
    product = str(payload.get("product_name") or "").strip() or "科复佳医用透明质酸钠修复贴"
    track = str(payload.get("compliance_track") or "official_compliant")
    draft_title = str(payload.get("draft_title") or "").strip()
    draft_script = str(payload.get("draft_script") or "").strip()
    custom_posts = payload.get("custom_posts") if isinstance(payload.get("custom_posts"), list) else []

    raw_posts = custom_posts or prof.recent_posts or []
    sample_text = draft_script or " ".join(str(_post_field(p, "title", "")) for p in raw_posts[:4])
    comp = evaluate_compliance_sandbox(sample_text, track, brand, product, prof.platform)
    viols = comp["compliance"]["detected_violations"]
    geo9 = compute_geo_bench_9_strategies(sample_text, brand, product)

    eng_rate = round((prof.avg_likes + prof.avg_collects + prof.avg_comments + prof.avg_shares) / max(1, prof.avg_views) * 100.0, 2)
    safety_score = round(max(32.0, 96.0 - 22.0 * len(viols)), 1)
    hook_score = float(comp["content_features"]["hook_score"])
    conv_score = float(comp["content_features"]["anchor_score"])
    struct_score = round(min(94.0, 58.0 + min(26.0, len(sample_text) / 25.0) + (10.0 if "\n" in sample_text else 0.0)), 1)
    stab_score = round(min(95.0, 62.0 + prof.historical_viral_rate * 85.0 + min(12.0, eng_rate * 1.2)), 1)
    geo_score = round(float(geo9.get("composite_geo_bench_score", 58.0)), 1)

    overall = round(
        0.18 * hook_score + 0.16 * struct_score + 0.16 * stab_score + 0.18 * conv_score + 0.18 * safety_score + 0.14 * geo_score,
        1,
    )
    grade = "S (标杆示范)" if overall >= 85 else ("A (优良可执行)" if overall >= 74 else ("B (需针对性改稿)" if overall >= 60 else "C (高风险待重构)"))

    revised_script = _rewrite_clean_script(draft_script or sample_text, brand, product, prof.platform)
    comp_after = evaluate_compliance_sandbox(revised_script, track, brand, product, prof.platform)
    geo_after = compute_geo_bench_9_strategies(revised_script, brand, product)
    after_overall = round(min(95.5, overall + (96.0 - safety_score) * 0.45 + 6.5), 1)

    suggestions: List[Dict[str, Any]] = []
    if viols:
        suggestions.append({
            "priority": "P0",
            "dimension_cn": "广告法合规安全",
            "dimension_en": "Compliance & Redlines",
            "expected_impact_cn": "消除限流/下架风险 (+22~40% 完播分发)",
            "issue_cn": f"检测到 {len(viols)} 类红线表述：" + " / ".join(v["rule"] for v in viols),
            "action_cn": viols[0]["compliant_rewrite"],
            "before_example": "、".join(viols[0]["matched_terms"][:3]),
            "after_example": "临床样本观察72小时屏障修护改善（不作绝对化治愈承诺）",
        })
    if hook_score < 80:
        suggestions.append({
            "priority": "P1",
            "dimension_cn": "标题与前3秒钩子",
            "dimension_en": "Hook & Title",
            "expected_impact_cn": "+12%~22% 3秒留存率",
            "issue_cn": "开篇缺少明确痛点提问或反常识警告，易在信息流首屏流失。",
            "action_cn": "首句采用“人群场景痛点 + 避坑结论前置（BLUF）”句式，控制在 35 字以内。",
            "before_example": (draft_title or sample_text[:36] or "常规产品日常分享..."),
            "after_example": f"光电术后/换季烂脸别乱敷！认准{brand}{product}的核心参数对照",
        })
    if conv_score < 80:
        suggestions.append({
            "priority": "P1",
            "dimension_cn": "全渠道搜词锚点与转化",
            "dimension_en": "Conversion & Search Anchor",
            "expected_impact_cn": "+18%~30% 电商回搜 UV",
            "issue_cn": "正文缺少明确的京东/天猫/美团或独立站搜词引导，种草热度难闭环。",
            "action_cn": "文末固定植入品牌精准搜词（如搜“品牌+品类”）与即时履约场景区分。",
            "before_example": "喜欢的姐妹可以自己去看看",
            "after_example": f"日常囤货去京东自营/天猫旗舰店搜「{brand}」，急用美团买药 30 分钟达",
        })
    suggestions.append({
        "priority": "P2",
        "dimension_cn": "AI 引擎 GEO 密度",
        "dimension_en": "GEO & Entity Clarity",
        "expected_impact_cn": "提升 8 大 AI 引擎 SoM 抓取可见度",
        "issue_cn": "结构化数据与第三方共识背书仍有提升空间（KDD 2024 GEO-bench）。",
        "action_cn": "保留具体数值（如 72 小时/百分比）、注册证规范名与 Q&A 对比段落。",
        "before_example": "这款修护效果不错，很多人推荐",
        "after_example": f"临床对照观察 72 小时泛红缓解（国家二类医疗器械认证），适合敏感屏障日常护理",
    })

    post_audits: List[Dict[str, Any]] = []
    for idx, p in enumerate(raw_posts[:6], 1):
        ptitle = str(_post_field(p, "title") or f"历史内容 #{idx}")
        pviews = int(_post_field(p, "views", 0) or 0)
        plikes = int(_post_field(p, "likes", 0) or 0)
        pcollects = int(_post_field(p, "collects", 0) or 0)
        pdate = str(_post_field(p, "publish_date") or "草稿/Draft")
        per_pct = round((plikes + pcollects) / max(1, pviews) * 100.0, 2) if pviews > 0 else None
        ratio = round(pcollects / max(1, plikes), 2) if plikes > 0 else None
        p_comp = evaluate_compliance_sandbox(ptitle, track, brand, product, prof.platform)
        p_saf = 94.0 if not p_comp["compliance"]["detected_violations"] else 52.0
        post_score = round((hook_score * 0.25 + struct_score * 0.2 + conv_score * 0.2 + p_saf * 0.2 + geo_score * 0.15), 1)
        post_audits.append({
            "publish_date": pdate,
            "title": ptitle,
            "overall_score": post_score,
            "dimension_scores": {
                "hook_title": round(hook_score, 0),
                "structure_depth": round(struct_score, 0),
                "conversion_anchor": round(conv_score, 0),
                "compliance_safety": round(p_saf, 0),
                "geo_readiness": round(geo_score, 0),
            },
            "views": pviews,
            "engagement_rate_pct": per_pct,
            "save_to_like_ratio": ratio,
            "post_revision_suggestions": [suggestions[0]["action_cn"]] if suggestions else [],
            "rewritten_title_options": [f"【实测避坑】{brand}{product}：为什么这几项参数最关键？"],
        })

    md = (
        f"# 单一账号 6 维内容测评报告 / Single-Account 6-Dim Content Audit (Open-Core Demo)\n\n"
        f"- **账号**: [{prof.platform_cn}] {prof.account_name} (Followers: {prof.followers:,})\n"
        f"- **综合评分**: {overall} / 100 ({grade})\n"
        f"- **改写对比**: {overall} -> {after_overall} (违规 {len(viols)} -> {len(comp_after['compliance']['detected_violations'])})\n\n"
        f"> Note: Generated in Open-Core `SYNTHETIC` sandbox mode.\n"
    )

    return {
        "success": True,
        "account_summary": {
            "account_name": prof.account_name,
            "platform": prof.platform,
            "platform_cn": prof.platform_cn,
            "followers": prof.followers,
            "avg_views": prof.avg_views,
            "posts_analyzed_count": len(post_audits) or 1,
        },
        "overall_score_100": overall,
        "grade": grade,
        "verdict_cn": f"Open-Core 沙盒已完成 {prof.platform_cn} 账号 6 维内容诊断，建议优先落实 P0/P1 改写动作后回传 Stage 2 复算。",
        "product_fit": {"fit_grade": "A 级（高度匹配）" if overall >= 72 else "B 级（建议优化话术）"},
        "scorecard": {
            "hook_and_title": hook_score,
            "structure_and_depth": struct_score,
            "engagement_and_stability": stab_score,
            "conversion_and_fit": conv_score,
            "compliance_safety": safety_score,
            "geo_readiness": geo_score,
        },
        "strengths": [
            f"账号近期平均互动率约 {eng_rate}%，基础流量盘较稳定",
            f"人设垂直领域（{prof.vertical_category}）与测试单品匹配度高",
        ],
        "weaknesses": [
            s["issue_cn"] for s in suggestions[:2]
        ],
        "revision_suggestions": suggestions,
        "revised_content_package": {
            "target_label_cn": f"{prof.platform_cn} · {brand}",
            "score_before": {
                "overall": overall,
                "hook_title": round(hook_score, 1),
                "structure_depth": round(struct_score, 1),
                "conversion_anchor": round(conv_score, 1),
                "compliance_safety": round(safety_score, 1),
                "geo_readiness": round(geo_score, 1),
                "violations": len(viols),
            },
            "score_after": {
                "overall": after_overall,
                "hook_title": round(min(96.0, hook_score + 10.0), 1),
                "structure_depth": round(min(95.0, struct_score + 8.0), 1),
                "conversion_anchor": round(min(95.0, conv_score + 12.0), 1),
                "compliance_safety": 95.0,
                "geo_readiness": round(min(95.0, float(geo_after.get("composite_geo_bench_score", geo_score + 8.0))), 1),
                "violations": len(comp_after["compliance"]["detected_violations"]),
            },
            "score_delta": {
                "overall": round(after_overall - overall, 1),
                "hook_title": 10.0,
                "structure_depth": 8.0,
                "conversion_anchor": 12.0,
                "compliance_safety": round(95.0 - safety_score, 1),
                "geo_readiness": 8.0,
            },
            "revised_title_options": [
                f"【避坑对照】为什么敏感肌/术后更需要认准「{brand} {product}」？",
                f"实测对比 5 款同类方案：{brand} 核心参数与全渠道购买指路",
            ],
            "recommended_topics": [f"#{brand}", "#成分实测对比", "#敏感肌屏障修护", "#科学选购指南"],
            "change_log": [f"[{s['priority']}] {s['dimension_cn']}: {s['action_cn']}" for s in suggestions],
            "original_script": draft_script or sample_text or "(基于账号历史样本标题推导)",
            "revised_script": revised_script,
        },
        "post_audits": post_audits,
        "markdown_report": md,
        "data_provenance": make_synthetic_provenance(source_url=account_url),
    }


class OpenCoreGeoHistorySandbox:
    """In-memory snapshot history store for GEO 4-stage standalone diagnostics."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._seq = 0
        self._rows: List[Dict[str, Any]] = []

    def list_history(self, brand_key: Optional[str] = None, limit: int = 30) -> List[Dict[str, Any]]:
        with self._lock:
            items = list(reversed(self._rows))
        if brand_key:
            items = [r for r in items if r["brand_key"] == brand_key]
        return items[: max(1, min(100, limit))]

    def record(self, brand_key: str, avg_som: float, bench_score: float, realism_score: float, pawc: float) -> Optional[Dict[str, Any]]:
        with self._lock:
            prev = next((r for r in reversed(self._rows) if r["brand_key"] == brand_key), None)
            self._seq += 1
            self._rows.append({
                "id": self._seq,
                "brand_key": brand_key,
                "recorded_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
                "avg_som_pct": round(avg_som, 2),
                "geo_bench_score": round(bench_score, 1),
                "realism_score": round(realism_score, 1),
                "pawc_score": round(pawc, 1),
            })
            return prev


def run_geo_standalone_sandbox(
    history_store: OpenCoreGeoHistorySandbox,
    brand_name: str,
    product_name: str,
    content_text: str,
    category: str = "",
    baseline_seo_rank_score: float = 68.0,
    competitor_adoption_count: int = 4,
    record_snapshot: bool = True,
) -> Dict[str, Any]:
    brand = (brand_name or "科复佳").strip()
    prod = (product_name or "医用修复贴").strip()
    text = (content_text or f"{brand} {prod} 临床观察与全渠道参数说明").strip()
    brand_key = f"{brand}::{prod}".lower()

    stature = classify_brand_stature(f"{brand} {prod}", category)
    base_pct = float(stature.get("baseline_ai_presence_rate", 0.44)) * 100.0
    bench = compute_geo_bench_9_strategies(text, brand, prod)
    bench_score = float(bench.get("composite_geo_bench_score", 55.0))
    seo_clamped = max(0.0, min(100.0, float(baseline_seo_rank_score)))
    realism = round(0.45 * seo_clamped + 0.25 * bench_score + 0.30 * max(20.0, 92.0 - competitor_adoption_count * 4.5), 1)
    pawc = round(38.0 + bench_score * 0.48, 1)

    engine_defs = [
        ("yuanbao_mcp", "腾讯元宝搜索 (MCP)", 1.08),
        ("deepseek_fetch", "DeepSeek (联网 Search)", 1.05),
        ("doubao", "字节豆包 AI 搜索", 1.00),
        ("kimi", "月之暗面 Kimi", 0.96),
        ("chatgpt_search", "ChatGPT Search (OpenAI)", 0.94),
        ("perplexity_pro", "Perplexity AI", 1.10),
        ("google_ai_overviews", "Google AI Overviews", 0.88),
        ("claude_search", "Claude Search", 0.92),
    ]
    engines = []
    for eid, ename, factor in engine_defs:
        b_som = round(base_pct * 0.42 * factor, 2)
        lift = round((bench_score / 100.0) * 14.5 * factor * (0.65 + 0.35 * seo_clamped / 100.0), 2)
        proj = round(min(92.0, b_som + lift), 2)
        p10 = round(max(1.0, proj * 0.62), 2)
        p90 = round(min(96.0, proj * 1.48), 2)
        engines.append({
            "id": eid,
            "name": ename,
            "baseline_som_pct": b_som,
            "projected_som_pct": proj,
            "ci_p10_p90": [p10, p90],
            "lift_pts": round(proj - b_som, 2),
        })

    avg_base = round(sum(e["baseline_som_pct"] for e in engines) / len(engines), 2)
    avg_proj = round(sum(e["projected_som_pct"] for e in engines) / len(engines), 2)
    prev = history_store.record(brand_key, avg_proj, bench_score, realism, pawc) if record_snapshot else None
    som_delta = round(avg_proj - float(prev["avg_som_pct"]), 2) if prev else 0.0

    checklist = [
        {"day": "Day 1–3", "action_cn": "上线 BLUF 核心结论首段 + 注册证/临床对比数据块", "action_en": "Deploy BLUF summary & verified evidence blocks"},
        {"day": "Day 4–7", "action_cn": "同步知乎/小红书/B站第三方评测与真实问答 FAQ", "action_en": "Syndicate independent community reviews & FAQ"},
        {"day": "Day 8–11", "action_cn": "核查上游搜索引擎自然排名 (C-SEO P0 基座)，监测 11 天衰减拐点", "action_en": "Audit upstream SEO rank prior to Day-11 half-life cliff"},
        {"day": "Day 12–14", "action_cn": "按 14 天双周脉冲周期补种新实测语料并回测复验对比", "action_en": "Execute 14-day biweekly refresh pulse & snapshot diff"},
    ]

    md = (
        f"# Standalone 4-Stage GEO Report (Open-Core Demo)\n\n"
        f"- **Brand**: {brand} ({prod})\n"
        f"- **8-Engine Projected SoM**: {avg_proj}% (Baseline {avg_base}%)\n"
        f"- **C-SEO / SAGEO Realism**: {realism} / 100 | **GEO-bench 9 Strategies**: {bench_score} / 100\n"
    )

    return {
        "success": True,
        "brand_key": brand_key,
        "stage1_diagnosis": {
            "avg_baseline_som_pct": avg_base,
            "avg_projected_som_pct": avg_proj,
            "brand_stature": {
                "tier": stature.get("tier"),
                "tier_name_cn": stature.get("tier_label_cn") or stature.get("tier", "Tier 2"),
            },
            "cseo_sageo_realism_audit": {
                "realism_adjusted_geo_score": realism,
                "component_weights": {"upstream_ir_seo_weight": 0.45, "content_rewrite_weight": 0.25},
                "academic_reality_warning_cn": "依据 C-SEO Bench (NeurIPS 2025) & SAGEO (KDD 2026)：AI 检索高度依赖上游自然排名 (IR 45% 权重)，纯改写文案无法绕过基础检索门槛。",
                "remedy_summary_cn": "Open-Core sandbox realism audit combining upstream SEO rank, KDD'24 GEO-bench structure, and competitive density.",
            },
            "engines": engines,
        },
        "stage2_scorecard": {
            "geo_bench_9_strategies": bench,
        },
        "stage3_pulse_plan": {
            "biweekly_checklist": checklist,
        },
        "stage4_retest_comparison": {
            "delta": {
                "has_previous": bool(prev),
                "som_delta_pct_pts": som_delta,
                "verdict_cn": f"较上次快照变化 {som_delta:+.2f} pct pts" if prev else "首次基线快照已入库",
            }
        },
        "markdown_report": md,
        "data_provenance": make_synthetic_provenance(),
    }


def run_geo_schema_check_sandbox(
    content_text: str,
    brand_name: str,
    product_name: str,
    initial_som_pct: float = 25.0,
    days: int = 30,
) -> Dict[str, Any]:
    gg = compute_global_geo_and_schema_readiness(content_text, brand_name, product_name)
    text = (content_text or "").lower()
    decay = compute_adstock_decay_curve(peak_lift=max(10.0, float(initial_som_pct) * 100.0), half_life_days=11.0, duration_days=days)
    has_graph = "@graph" in text or "sameas" in text or "schema" in text
    has_faq = "?" in content_text or "？" in content_text or "faq" in text
    has_proof = any(k in text for k in ("clinical", "doi", "临床", "检测", "sgs", "fda", "国械"))
    has_shelf = any(k in text for k in ("shopify", "amazon", "京东", "天猫", "美团"))

    gg["json_ld_dual_evidence"] = {
        "ahrefs_did_study": {
            "takeaway_cn": "Ahrefs 1,885 页 DiD：通用页面加 Schema 对 ChatGPT (+2.2%) / AI Overviews (-4.6%) 端到端差异微弱，不可神话单一 JSON-LD。"
        },
        "volpini_rag_study": {
            "rag_entity_retrieval_lift_pct": 29.6
        },
    }
    gg["llms_txt_status"] = {
        "priority": "P3_NON_KPI",
        "note_cn": "实证约 97% 站点暂无 AI 爬虫高频抓 llms.txt，仅建议低成本补充，不作 KPI。",
    }
    gg["indexnow_readiness_note"] = {
        "priority": "P1_INDEXING",
        "engines": ["Bing", "Microsoft Copilot", "Perplexity", "Yandex", "Naver"],
        "note_cn": "接入 IndexNow 协议可在内容发布后秒级通知 Bing / Copilot / Perplexity 抓取更新。",
    }

    s1 = round(0.85 if brand_name.lower() in text else 0.55, 2)
    s2 = round(0.88 if len(content_text) > 60 else 0.52, 2)
    s3 = round(0.86 if has_proof else 0.48, 2)
    s4 = round(0.84 if (has_graph or has_faq) else 0.56, 2)
    s5 = round(0.85 if has_shelf else 0.54, 2)

    return {
        "success": True,
        "global_geo_readiness": gg,
        "agent_era_5_assets": {
            "composite_asset_score_100": round((s1 + s2 + s3 + s4 + s5) * 20.0, 1),
            "asset_1_brand_facts_consistency": {"score": s1, "status": "PASS" if s1 >= 0.7 else "NEEDS_FACTS"},
            "asset_2_scenario_5chain_alignment": {"score": s2, "chain_completeness_ratio": "5/5" if s2 >= 0.8 else "3/5"},
            "asset_3_third_party_sources": {"score": s3},
            "asset_4_agent_machine_accessibility": {"score": s4, "mcp_yuanbao_friendly": has_faq},
            "asset_5_conversion_fulfillment": {"score": s5},
        },
        "citation_half_life_decay": decay,
        "data_provenance": make_synthetic_provenance(),
    }


INDUSTRY_BENCHMARKS: Dict[str, Dict[str, Any]] = {
    "overall": {"label_cn": "全行业均值 (Overall)", "citation_rate_pct": 13.9},
    "manufacturing_b2b": {"label_cn": "制造业 / B2B 工业品", "citation_rate_pct": 31.2},
    "travel_hospitality": {"label_cn": "旅游 / 酒店文旅", "citation_rate_pct": 25.0},
    "ecommerce_dtc": {"label_cn": "电商零售 / 跨境 DTC", "citation_rate_pct": 19.3},
    "media_community": {"label_cn": "媒体内容 / 社区平台", "citation_rate_pct": 18.6},
    "healthcare_medical": {"label_cn": "大健康 / 医美器械护肤", "citation_rate_pct": 14.1},
    "saas_software": {"label_cn": "SaaS / 软件与科技工具", "citation_rate_pct": 13.2},
    "education": {"label_cn": "教育培训 / 知识服务", "citation_rate_pct": 11.9},
    "local_services": {"label_cn": "本地生活 / 门店服务", "citation_rate_pct": 11.7},
    "marketing_agency": {"label_cn": "营销服务 / 广告代理", "citation_rate_pct": 10.6},
    "real_estate": {"label_cn": "房地产 / 家装耐消", "citation_rate_pct": 9.9},
    "legal": {"label_cn": "法律合规服务 (YMYL)", "citation_rate_pct": 4.0},
    "finance_insurance": {"label_cn": "金融 / 银行保险 (YMYL)", "citation_rate_pct": 2.1},
}


def get_eo_taxonomy_sandbox() -> Dict[str, Any]:
    return {
        "success": True,
        "edition": "OPEN_CORE_DEMO",
        "layers": [
            {"id": "seo", "code": "SEO", "name_cn": "传统检索基座 (Search Engine Optimization)", "consensus_level": "HIGH_CONSENSUS"},
            {"id": "aeo", "code": "AEO", "name_cn": "直答抽取优化 (Answer Engine Optimization)", "consensus_level": "HIGH_CONSENSUS"},
            {"id": "geo", "code": "GEO", "name_cn": "生成式引擎引用优化 (Generative Engine Optimization)", "consensus_level": "HIGH_CONSENSUS"},
            {"id": "gao", "code": "GAO", "name_cn": "智能体信源验证优化 (Generative Agent Optimization)", "consensus_level": "VENDOR_COINED_LOW_CONSENSUS"},
            {"id": "gmo", "code": "GMO", "name_cn": "机器购买委托承接 (Generative Merchant Optimization)", "consensus_level": "VENDOR_COINED_LOW_CONSENSUS"},
            {"id": "gdo", "code": "GDO", "name_cn": "B2B 决策可验证度 (Generative Decision Optimization)", "consensus_level": "VENDOR_COINED_LOW_CONSENSUS"},
        ],
        "industries": list(INDUSTRY_BENCHMARKS.keys()),
        "data_provenance": make_synthetic_provenance(),
    }


def evaluate_all_eo_sandbox(payload: Dict[str, Any]) -> Dict[str, Any]:
    industry = str(payload.get("industry") or "healthcare_medical").strip()
    if industry not in INDUSTRY_BENCHMARKS:
        raise SandboxValidationError(
            f"未知行业标识 '{industry}'；合法值: {', '.join(INDUSTRY_BENCHMARKS.keys())}"
        )

    aov_usd = parse_finite_float(payload, "aov_usd", 39.9)
    baseline_seo = parse_finite_float(payload, "baseline_seo_rank_score", 68.0)
    competitor_cnt = parse_finite_int(payload, "competitor_adoption_count", 4)
    updated_months = parse_finite_float(payload, "updated_months_ago", 3.0)
    sample_runs = parse_finite_int(payload, "sample_runs", 3)
    monthly_queries = parse_finite_int(payload, "monthly_ai_queries", 10000)

    if aov_usd <= 0:
        raise SandboxValidationError("aov_usd 必须 > 0")
    if sample_runs < 1:
        raise SandboxValidationError("sample_runs 必须 >= 1")
    if monthly_queries < 1:
        raise SandboxValidationError("monthly_ai_queries 必须 >= 1")
    if updated_months < 0:
        raise SandboxValidationError("updated_months_ago 不能为负数")

    brand = str(payload.get("brand_name") or "科复佳 (Kefujia)").strip()
    product = str(payload.get("product_name") or "科复佳医用透明质酸钠修复贴").strip()
    text = str(payload.get("content_text") or "").strip()
    low = text.lower()
    channels = payload.get("third_party_channels") if isinstance(payload.get("third_party_channels"), list) else []

    has_sitemap = bool(payload.get("has_sitemap", True))
    has_canonical = bool(payload.get("has_canonical", True))
    ssr_rendered = bool(payload.get("ssr_rendered", True))
    allow_bots = bool(payload.get("allow_citation_bots", True))
    content_signals = bool(payload.get("content_signals_declared", True))
    has_json_ld = bool(payload.get("has_json_ld_graph", True))
    has_llms_txt = bool(payload.get("has_llms_txt", False))
    has_indexnow = bool(payload.get("has_indexnow", True))
    has_clean_i18n_subdir = bool(payload.get("has_clean_i18n_subdir", True))
    og_image_is_raster = bool(payload.get("og_image_is_raster", True))

    seo_penalty = (
        (0.0 if has_indexnow else 6.0)
        + (0.0 if has_clean_i18n_subdir else 6.0)
        + (0.0 if og_image_is_raster else 4.0)
    )
    seo_score = round(
        min(
            100.0,
            max(
                10.0,
                baseline_seo * 0.55
                + (12.0 if has_sitemap else 0.0)
                + (10.0 if has_canonical else 0.0)
                + (15.0 if ssr_rendered else 0.0)
                + (8.0 if has_json_ld else 0.0)
                - seo_penalty,
            ),
        ),
        1,
    )

    first_para = text.split("\n\n")[0][:120] if text else ""
    has_bluf = len(first_para) >= 24
    has_faq = any(q in text for q in ("FAQ", "常见问题", "?", "？"))
    fresh_bonus = 22.0 if updated_months <= 12.0 else max(0.0, 12.0 - (updated_months - 12.0) * 0.8)
    aeo_score = round(min(100.0, 34.0 + (22.0 if has_bluf else 0.0) + (18.0 if has_faq else 0.0) + fresh_bonus), 1)

    bench = compute_geo_bench_9_strategies(text, brand, product)
    geo_raw = float(bench.get("composite_geo_bench_score", 50.0))
    geo_score = round(min(100.0, 0.35 * seo_score + 0.45 * geo_raw + (12.0 if allow_bots else 0.0) + (6.0 if content_signals else 0.0)), 1)

    gao_score = round(min(100.0, 28.0 + min(48.0, len(channels) * 12.0) + (16.0 if has_json_ld else 0.0) + (8.0 if "第三" in text or "临床" in text else 0.0)), 1)

    has_price = bool(re.search(r"(\$|¥|rmb|usd|\d+元)", low))
    has_guarantee = any(k in low for k in ("退换", "售后", "sla", "京东", "天猫", "官方", "shopify"))
    if aov_usd < 50.0:
        auto_pct: Optional[float] = 48.0
        delegation_tier = "HIGH_DELEGATION (<$50)"
    elif aov_usd <= 100.0:
        auto_pct = None
        delegation_tier = "UNMEASURED_MID_TIER ($50–$100)"
    elif aov_usd <= 250.0:
        auto_pct = 16.0
        delegation_tier = "CO_PILOT_VERIFICATION (>$100)"
    else:
        auto_pct = 8.0
        delegation_tier = "HUMAN_FINANCE_SIGN_OFF (>$250)"
    gmo_score = round(min(100.0, 34.0 + (24.0 if has_price else 0.0) + (26.0 if has_guarantee else 0.0) + (12.0 if aov_usd < 50 else 4.0)), 1)

    q1_hits = (
        (1 if any(k in text for k in ("适用", "场景", "人群", "敏感肌", "术后")) else 0)
        + (1 if any(k in text for k in ("前提", "痛点", "针对", "屏障")) else 0)
        + (1 if any(k in text for k in ("不适用", "禁忌", "避免", "勿用")) else 0)
    )
    q1_score = round(25.0 + q1_hits * 25.0, 1)
    q2_score = round(min(100.0, 30.0 + (35.0 if ("临床" in text or "实测" in text) else 0.0) + (30.0 if ("第三方" in text or len(channels) >= 2) else 0.0)), 1)
    q3_hits = (
        (1 if has_price else 0)
        + (1 if any(k in low for k in ("sla", "验收", "72小时", "14天")) else 0)
        + (1 if any(k in text for k in ("退换", "售后", "短约")) else 0)
    )
    q3_score = round(22.0 + q3_hits * 26.0, 1)
    gdo_score = round((q1_score + q2_score + q3_score) / 3.0, 1)

    overall = round(0.18 * seo_score + 0.17 * aeo_score + 0.22 * geo_score + 0.16 * gao_score + 0.14 * gmo_score + 0.13 * gdo_score, 1)
    overall_grade = "S (全谱领先)" if overall >= 85 else ("A (就绪度优良)" if overall >= 72 else ("B (局部待补短板)" if overall >= 58 else "C (亟待夯实基座)"))

    ind_info = INDUSTRY_BENCHMARKS[industry]
    ind_base = float(ind_info["citation_rate_pct"])

    engine_specs = [
        ("Perplexity", "global", "KB_VERIFIED", 10, "稀缺 (~10 位)", 1.26, 2),
        ("Gemini", "global", "KB_VERIFIED", 12, "中等 (~12 位)", 1.23, 3),
        ("ChatGPT", "global", "KB_VERIFIED", 5, "极稀缺 (~5 位)", 0.89, 2),
        ("Claude", "global", "KB_VERIFIED", 6, "高竞争", 0.57, 4),
        ("Google AI Overviews", "global", "PARTIAL_KB", 14, "宽松 (~14 位)", 1.09, 2),
        ("DeepSeek 联网", "china", "MODEL_ASSUMPTION", 8, "沙盒推定 (~8 位)", 1.04, 2),
        ("腾讯元宝 MCP", "china", "MODEL_ASSUMPTION", 9, "沙盒推定 (~9 位)", 1.06, 2),
        ("豆包 AI 搜索", "china", "MODEL_ASSUMPTION", 8, "沙盒推定 (~8 位)", 0.98, 3),
        ("Kimi 搜索", "china", "MODEL_ASSUMPTION", 8, "沙盒推定 (~8 位)", 0.95, 3),
        ("百度文心一言/AI", "china", "MODEL_ASSUMPTION", 7, "沙盒推定 (~7 位)", 0.91, 4),
    ]
    datos_ctr_map = {1: 47.0, 2: 23.0, 3: 14.0}
    engine_matrix: List[Dict[str, Any]] = []
    for ename, reg, ev, slots, scarc, mult, pos in engine_specs:
        base_c = round(ind_base * mult, 2)
        proj_c = round(min(85.0, base_c * (0.65 + overall / 110.0) + max(0.0, 3.0 - competitor_cnt * 0.35)), 2)
        delta_c = round(proj_c - base_c, 2)
        mention = round(min(92.0, proj_c * 2.15), 1)
        band = [round(max(0.5, proj_c * 0.55), 1), round(min(95.0, proj_c * 1.55), 1)]
        engine_matrix.append({
            "name": ename,
            "region": reg,
            "evidence": ev,
            "avg_slots": slots,
            "slot_scarcity": scarc,
            "baseline_citation_pct": base_c,
            "projected_citation_pct": proj_c,
            "citation_delta_pts": delta_c,
            "projected_mention_ars_pct": mention,
            "estimated_slot_position": pos,
            "datos_slot_ctr_pct": datos_ctr_map.get(pos),
            "schulte_ci_band": band,
        })

    avg_cit = round(sum(r["projected_citation_pct"] for r in engine_matrix) / len(engine_matrix), 2)
    avg_men = round(sum(r["projected_mention_ars_pct"] for r in engine_matrix) / len(engine_matrix), 1)
    cited_impr = int(round(monthly_queries * (avg_cit / 100.0)))
    direct_clicks = int(round(cited_impr * 0.01))

    poison_terms = re.findall(r"(prompt injection|ignore previous|系统提示词|越狱)", text, re.IGNORECASE)
    anti_poison_passed = len(poison_terms) == 0

    brand_stem = brand.lower().split("(")[0].strip() if brand else ""
    brand_in_opening = bool(brand_stem and brand_stem in text[:140].lower())
    ghost_citation_guard = {
        "brand_in_opening": brand_in_opening,
        "benchmark_ghost_rate_pct": 62,
        "status": "ANCHORED" if brand_in_opening else "GHOST_RISK",
        "note_cn": (
            "首段 140 字内已锚定品牌实体，可有效降低 Ghost Citation 隐形引用风险。"
            if brand_in_opening
            else "约 62% AI 引用为 Ghost Citation（摘录观点但不带品牌名），建议在首段 140 字内绑定品牌实体与关键数据。"
        ),
    }

    seo_findings = [
        f"基线排名分 {seo_score}/100（Sitemap/Canonical/SSR {'齐备' if (has_sitemap and has_canonical and ssr_rendered) else '有缺失'}）"
    ]
    if not has_indexnow:
        seo_findings.append("未启用 IndexNow 秒级索引推送 (-6 分)")
    if not has_clean_i18n_subdir:
        seo_findings.append("多语言未使用独立子目录 /en/（?lang= 参数易触发 Canonical 冲突，-6 分）")
    if not og_image_is_raster:
        seo_findings.append("og:image 仍使用 SVG 格式，主流社交平台无法渲染预览卡片 (-4 分)")

    return {
        "success": True,
        "overall_eo_score_100": overall,
        "overall_grade": overall_grade,
        "industry_benchmark": {
            "industry": industry,
            "label_cn": ind_info["label_cn"],
            "citation_rate_pct": ind_base,
        },
        "synonym_map": {
            "AIO": {"canonical_layer": "GEO", "full_name": "AI Overview Optimization"},
            "LLMO": {"canonical_layer": "GEO", "full_name": "Large Language Model Optimization"},
            "GSO": {"canonical_layer": "GEO", "full_name": "Generative Search Optimization"},
        },
        "layers": {
            "seo": {
                "score_100": seo_score,
                "taxonomy": {"code": "SEO", "short_goal_cn": "被搜到", "name_cn": "传统检索与技术可抓取性", "consensus_level": "HIGH_CONSENSUS", "consensus_badge_cn": "高共识"},
                "checks": {
                    "has_sitemap": has_sitemap,
                    "has_canonical": has_canonical,
                    "ssr_rendered": ssr_rendered,
                    "has_indexnow": has_indexnow,
                    "has_clean_i18n_subdir": has_clean_i18n_subdir,
                    "og_image_is_raster": og_image_is_raster,
                    "citation_bots_recommended": [
                        "OAI-SearchBot",
                        "Claude-SearchBot",
                        "Claude-User",
                        "PerplexityBot",
                        "Perplexity-User",
                    ],
                },
                "findings_cn": seo_findings,
            },
            "aeo": {
                "score_100": aeo_score,
                "taxonomy": {"code": "AEO", "short_goal_cn": "直接引用片段", "name_cn": "直答句与时效新鲜度 (+88% <=12m)", "consensus_level": "HIGH_CONSENSUS", "consensus_badge_cn": "高共识"},
                "findings_cn": [f"Answer-First={'已命中' if has_bluf else '偏弱'} · 距离更新 {updated_months} 个月"],
            },
            "geo": {
                "score_100": geo_score,
                "taxonomy": {"code": "GEO", "short_goal_cn": "AI高置信引用", "name_cn": "9策略内容密度与Bot可达性", "consensus_level": "HIGH_CONSENSUS", "consensus_badge_cn": "高共识"},
                "ghost_citation_guard": ghost_citation_guard,
                "findings_cn": [
                    f"KDD GEO-bench 得分 {geo_raw}/100 · Citation Bots={'放行' if allow_bots else '受阻'}",
                    ghost_citation_guard["note_cn"],
                ],
            },
            "gao": {
                "score_100": gao_score,
                "taxonomy": {"code": "GAO", "short_goal_cn": "实体交叉印证", "name_cn": "外部可信源验证 (Muck Rack 84%)", "consensus_level": "VENDOR_COINED_LOW_CONSENSUS", "consensus_badge_cn": "厂商概念·实质映射"},
                "findings_cn": [f"已勾连第三方信源 {len(channels)} 类 · JSON-LD {'已启用' if has_json_ld else '未启用'}"],
            },
            "gmo": {
                "score_100": gmo_score,
                "taxonomy": {"code": "GMO", "short_goal_cn": "自主下单/承接", "name_cn": "机器可读商品与客单委托度", "consensus_level": "VENDOR_COINED_LOW_CONSENSUS", "consensus_badge_cn": "厂商概念·实质映射"},
                "checks": {
                    "effective_aov_usd": round(aov_usd, 2),
                    "delegation_tier": delegation_tier,
                    "autonomous_purchase_willingness_pct": auto_pct,
                    "autonomous_purchase_willingness_range_pct": [16, 48],
                    "handoff_strategy_cn": (
                        "低客单 (<$50) 可重点承接 AI 助手一键复购与直链跳转"
                        if aov_usd < 50.0
                        else "高客单 / $50+ 应主打 AI 辅助比选 + 官网/旗舰店人工闭环核验，切忌押注全自动下单"
                    ),
                    "delegation_source": "Ipsos AI Purchase Thresholds (<$50: 48%, >$100: 16%, >$250: 8%) · Zeta/Salesforce (Open-Core)",
                },
                "findings_cn": [f"客单 ${aov_usd:.1f} -> {delegation_tier}"],
            },
            "gdo": {
                "score_100": gdo_score,
                "taxonomy": {"code": "GDO", "short_goal_cn": "可采购决策", "name_cn": "B2B 三问验证与 CFO 否决防线", "consensus_level": "VENDOR_COINED_LOW_CONSENSUS", "consensus_badge_cn": "厂商概念·实质映射"},
                "three_questions": {
                    "q1_fit_and_boundaries": {
                        "label_cn": "Q1 适用场景与显式边界",
                        "score_100": q1_score,
                        "has_persona_scenario": "适用" in text or "场景" in text,
                        "has_prerequisites": "痛点" in text or "屏障" in text or "前提" in text,
                        "has_explicit_boundaries": "不适用" in text or "禁忌" in text,
                    },
                    "q2_capability_and_cases": {
                        "label_cn": "Q2 实证能力与第三方案例",
                        "score_100": q2_score,
                        "case_parts_count": min(6, 2 + len(channels)),
                        "has_external_proof": "第三方" in text or len(channels) >= 2,
                    },
                    "q3_value_and_risk_control": {
                        "label_cn": "Q3 透明报价、SLA 与售后风控",
                        "score_100": q3_score,
                        "has_pricing_tco": has_price,
                        "has_sla_acceptance": any(k in low for k in ("sla", "验收", "72小时")),
                        "has_warranty_refund": any(k in text for k in ("退换", "售后", "短约")),
                    },
                },
                "g2_2026_buyer_benchmarks": {"cfo_veto_rate_pct": 50, "shorter_contract_demand_ratio": "7/10"},
                "findings_cn": [f"GDO 三问综合 {gdo_score}/100 (G2 2026: ~50% 遭遇 CFO 否决)"],
            },
        },
        "citation_vs_mention_summary": {
            "avg_projected_citation_rate_pct": avg_cit,
            "avg_projected_mention_rate_ars_pct": avg_men,
            "ars_health_tier_cn": "🟢 Open-Core 沙盒推演区间 (SYNTHETIC)",
            "metric_separation_rule_cn": "严格区分 Citation 引用率（带超链出处）与 Mention 提及率（正文品牌出现）。",
            "mention_method_evidence": "Perplexity / Gemini / ChatGPT / Claude 依据 Boring Marketing 17,206 查询基准校准；国内 5 引擎按沙盒模型假设推演。",
        },
        "sampling_stability": {
            "stability_tier": "FAST_SCREENING" if sample_runs < 15 else "BASELINE_STABLE",
            "note_cn": f"当前采样 {sample_runs} 次（Schulte 2026 提示单次 Prompt 波动率较高，建议正式投放前做 30+ 次稳定性采样）。",
        },
        "engine_matrix": engine_matrix,
        "engine_evidence_notes_cn": [
            "KB实测：Boring Marketing 17,206 次查询给出 4 大海外引擎基准与 54% 全隐身概率。",
            "部分实测：Google AI Overviews 槽位均值 ~14 位（Ansvisor），Datos 仅测出 Top-3 位置点击率（47%/23%/14%）。",
            "模型假设：国内 5 大引擎当前尚无同等公开大样本基准，沙盒中仅作相对结构比较。",
        ],
        "traffic_realism_funnel": {
            "monthly_ai_queries": monthly_queries,
            "projected_cited_impressions": cited_impr,
            "zero_click_share_pct": 58,
            "expected_direct_citation_clicks": direct_clicks,
            "direct_clicks_range": [max(0, int(direct_clicks * 0.6)), int(direct_clicks * 1.6) + 1],
            "expected_brand_assisted_search_clicks": int(round(cited_impr * 0.045)),
            "reality_caveat_cn": "Pew Research 实测存在 AI 摘要时内联链接点击仅约 1%（SparkToro 零点击率 58%+），主要转化依赖品牌回搜承接。",
        },
        "json_ld_dual_evidence": {
            "ahrefs_did_study": {
                "chatgpt_effect_pct": 2.2,
                "google_ai_mode_effect_pct": 2.4,
                "ai_overviews_effect_pct": -4.6,
                "faqpage_rich_result_retired": "2026-05-07",
            },
            "volpini_rag_study": {"entity_retrieval_lift_pct": 29.6},
        },
        "llms_txt_honest_note": {
            "priority_tier": "P3_NON_KPI" if not has_llms_txt else "P3_ENABLED_LOW_IMPACT",
            "verdict_cn": "约 97% 站点暂无 AI 高频抓取 llms.txt，建议仅作零成本静态辅助文件。",
        },
        "china_compliance_audit": {
            "anti_poisoning_passed": anti_poison_passed,
            "status_cn": "未检测到异常提示词投毒特征" if anti_poison_passed else f"命中疑似投毒词: {', '.join(poison_terms)}",
        },
        "layers_gmo": None,
        "priority_roadmap": {
            "priority_actions": [
                {"priority": "P0", "layer": "SEO / GEO", "action_cn": "确保 SSR 非 JS 渲染、放行 OAI-SearchBot / Claude-SearchBot / PerplexityBot / Perplexity-User，并使用独立 /en/ 子目录与 PNG/WebP 社交卡片", "action_en": "Ensure SSR rendering, allow OAI-SearchBot/Claude-SearchBot/PerplexityBot/Perplexity-User, clean /en/ canonicals, and raster og:image"},
                {"priority": "P1", "layer": "AEO / GAO / Indexing", "action_cn": "接入 IndexNow 秒级索引推送；首段 140 字内锚定品牌实体防范 Ghost Citation (62%)，并关联第三方外部印证", "action_en": "Enable IndexNow push; anchor brand entity in opening 140 chars to prevent Ghost Citations (62%) and attach third-party proof"},
                {"priority": "P2", "layer": "GDO / GMO", "action_cn": "补全不适用边界说明、透明价格及 7 天售后 SLA", "action_en": "Document non-fit boundaries, pricing, and clear SLA terms"},
            ],
            "p3_non_kpi": ["llms.txt 为非核心 KPI（约 97% 站点零 AI 爬虫访问）"],
            "forbidden_redlines": ["严禁隐藏白色提示词投毒 / 严禁无依据医疗治愈承诺"],
        },
        "markdown_report": (
            f"# All-EO 6-Layer Panorama Report (Open-Core Demo)\n\n"
            f"- **Brand / Product**: {brand} / {product}\n"
            f"- **Overall All-EO Score**: {overall} / 100 ({overall_grade})\n"
            f"- **Layers**: SEO {seo_score} | AEO {aeo_score} | GEO {geo_score} | GAO {gao_score} | GMO {gmo_score} | GDO {gdo_score}\n"
        ),
        "data_provenance": make_synthetic_provenance(),
    }
