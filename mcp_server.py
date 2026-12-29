#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
via54SocialROI — Standard Model Context Protocol (MCP) Server (Zero-Dependency JSON-RPC 2.0 over Stdio)
全平台社媒推广影响力、电商回搜、GEO与ROI测算系统 — 标准 MCP 服务端 (支持 Claude Code / Antigravity / Cursor / DeepSeek Harness)
"""

from __future__ import annotations

import json
import sys
from typing import Any, Dict

from core import (
    EDITION,
    MarvisSocialCrawler,
    OmniSocialPromotionEngine,
    ProductInput,
    Stage2ContentInput,
    generate_smart_stage2_from_product,
)
from server import PRESET_SCENARIOS, build_product_from_dict, build_stage2_from_dict

CRAWLER = MarvisSocialCrawler()
ENGINE = OmniSocialPromotionEngine()

MCP_TOOLS = [
    {
        "name": "social_roi_evaluate_single",
        "title": "单账号投放 ROI 测算",
        "description": (
            "Estimate the commercial return of ONE social account promoting ONE product, using a deterministic "
            "offline model (no live crawl). Returns projected views, cross-platform e-commerce search UV, "
            "average post-campaign GEO share of model, omni-channel GMV, omni-channel ROAS and net profit after ad spend. "
            "Use when the account is already known and a go/no-go number is needed. "
            "Use social_roi_evaluate_matrix for several accounts, social_roi_generate_script for the post copy. "
            "Call social_roi_list_presets first when a valid key is unknown. "
            "Every input is optional and falls back to a built-in demo scenario.\n"
            "中文：测算单个社媒账号推广单个商品的商业回报，基于确定性离线模型（不联网抓取真实数据）。"
            "返回预计曝光、跨平台电商搜索 UV、投放后 GEO 心智占比均值、全渠道 GMV、全渠道 ROAS 与扣广告费后净利润。"
            "适用于已确定账号、需要给出投或不投结论的场景；多账号请用 social_roi_evaluate_matrix，"
            "需要投放文案请用 social_roi_generate_script；不确定账号键时先用 social_roi_list_presets 查。"
            "全部入参均可省略，缺省时回落到内置示范场景。"
        ),
        "annotations": {
            "readOnlyHint": True,
            "destructiveHint": False,
            "idempotentHint": True,
            "openWorldHint": False,
        },
        "inputSchema": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "account_url_or_key": {
                    "type": "string",
                    "description": (
                        "Social profile URL, or a preset key returned by social_roi_list_presets. "
                        "中文：社媒主页链接，或 social_roi_list_presets 返回的预设键。缺省 xhs_medical_skincare_kol。"
                    ),
                },
                "product_name": {
                    "type": "string",
                    "description": "Product name to promote. 中文：推广的商品名，缺省为内置示范商品。",
                },
                "brand_name": {
                    "type": "string",
                    "description": "Brand name used for product facts and copy. 中文：品牌名，缺省「示范品牌」。",
                },
                "category": {
                    "type": "string",
                    "description": "Product category used for e-commerce shelf probing. 中文：商品品类，缺省「医疗健康/品质消费」。",
                },
                "selling_price_rmb": {
                    "type": "number",
                    "minimum": 0,
                    "description": (
                        "Unit selling price in RMB; MSRP is derived as price x 1.25. "
                        "中文：成交单价（元），建议零售价按 1.25 倍推算。缺省 118。"
                    ),
                },
                "campaign_budget_rmb": {
                    "type": "number",
                    "minimum": 0,
                    "description": (
                        "KOL quote or total ad spend in RMB. Falls back to the account quote, then 18500. "
                        "中文：达人报价或投放总预算（元），缺省取账号报价，再缺省 18500。"
                    ),
                },
            },
            "required": [],
        },
    },
    {
        "name": "social_roi_evaluate_matrix",
        "title": "多账号矩阵 ROI 测算",
        "description": (
            "Compare SEVERAL KOL/KOC accounts within one campaign, using a deterministic offline model (no live crawl). "
            "Returns a portfolio summary (deduplicated reach and cross-platform synergy multiplier), "
            "the single best-performing account, and an optimal budget split. "
            "Only the top-ranked account is returned, never the full ranking: narrow account_keys and call again "
            "when per-account detail is needed. "
            "Use social_roi_evaluate_single for one account. "
            "Product facts and copy are fixed to a built-in demo scenario; only product name and price can be overridden.\n"
            "中文：在同一 campaign 内横向比较多个达人账号，基于确定性离线模型（不联网）。"
            "返回组合汇总（去重触达、跨平台协同倍率）、排名第一的账号与最优预算分配。"
            "注意只返回冠军账号，不返回全量排名；需要逐账号明细时请缩小 account_keys 再调用。"
            "单账号请用 social_roi_evaluate_single。商品信息与文案固定沿用内置示范场景，仅商品名与价格可覆盖。"
        ),
        "annotations": {
            "readOnlyHint": True,
            "destructiveHint": False,
            "idempotentHint": True,
            "openWorldHint": False,
        },
        "inputSchema": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "account_keys": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": (
                        "Account URLs or preset keys. Falls back to four built-in demo accounts. "
                        "中文：账号链接或预设键列表，缺省为 4 个内置演示账号。"
                    ),
                },
                "product_name": {
                    "type": "string",
                    "description": "Override the demo product name. 中文：覆盖示范商品名。",
                },
                "selling_price_rmb": {
                    "type": "number",
                    "minimum": 0,
                    "description": "Override the demo unit price in RMB. 中文：覆盖示范单价（元）。",
                },
                "matrix_total_budget_rmb": {
                    "type": "number",
                    "minimum": 0,
                    "description": "Total campaign budget in RMB. 中文：矩阵投放总预算（元），缺省 95000。",
                },
            },
            "required": [],
        },
    },
    {
        "name": "social_roi_generate_script",
        "title": "生成投放文案与话题",
        "description": (
            "Produce a promotion kit for one KOL plus one product: five vertical hashtags, a campaign theme, "
            "and a four-section GEO-oriented script. "
            "The text is rendered from a deterministic Chinese template, not generated by a language model, "
            "and it is always written for Xiaohongshu. Only the first three selling points are used. "
            "Use this to draft copy; when the goal is a decision, call social_roi_evaluate_single for the numbers first. "
            "Every input is optional and falls back to a built-in demo.\n"
            "中文：生成达人＋商品的投放素材包：5 个垂直话题标签、campaign 主题、4 段式面向 GEO 的投放脚本。"
            "文案由固定中文模板渲染，不是大模型即时生成，且固定按小红书平台撰写；核心卖点仅取前 3 条。"
            "用于起草文案；若目的是做投放决策，请先调用 social_roi_evaluate_single 拿数据。"
            "全部入参均可省略，缺省回落内置示范。"
        ),
        "annotations": {
            "readOnlyHint": True,
            "destructiveHint": False,
            "idempotentHint": True,
            "openWorldHint": False,
        },
        "inputSchema": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "account_name": {
                    "type": "string",
                    "description": "KOL display name written into the copy. 中文：写入文案的达人名，缺省「示范达人」。",
                },
                "product_name": {
                    "type": "string",
                    "description": "Product name to write about. 中文：要写的商品名，缺省内置示范商品。",
                },
                "brand_name": {
                    "type": "string",
                    "description": "Brand name written into the copy. 中文：文案中的品牌名，缺省「示范品牌」。",
                },
                "core_selling_points": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": (
                        "Selling points; extra items beyond the first three are ignored. "
                        "中文：核心卖点列表，仅取前 3 条，缺省为内置三条。"
                    ),
                },
            },
            "required": [],
        },
    },
    {
        "name": "social_roi_list_presets",
        "title": "列出内置基准场景",
        "description": (
            "List the built-in benchmark scenario keys together with the active engine edition "
            "(PRO_PRIVATE_CORE or OPEN_CORE_DEMO). "
            "Call this first when a valid key is unknown. "
            "These keys are scenario ids for the demo engine, not account keys: they cannot be passed to "
            "account_url_or_key of social_roi_evaluate_single without being resolved to an account first. "
            "Read-only, no side effects, no arguments.\n"
            "中文：列出内置基准场景键与当前引擎版本（PRO_PRIVATE_CORE 或 OPEN_CORE_DEMO）。"
            "不确定可用键时先调用本工具。"
            "注意这些是示范引擎的场景 id，不是账号键，不能直接传给 social_roi_evaluate_single 的 account_url_or_key。"
            "只读、无副作用、无参数。"
        ),
        "annotations": {
            "readOnlyHint": True,
            "destructiveHint": False,
            "idempotentHint": True,
            "openWorldHint": False,
        },
        "inputSchema": {"type": "object", "additionalProperties": False, "properties": {}},
    },
]


def handle_tool_call(name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    if name == "social_roi_list_presets":
        return {
            "edition": EDITION,
            "presets": list(PRESET_SCENARIOS.keys()),
        }

    if name == "social_roi_generate_script":
        return generate_smart_stage2_from_product(
            account={"account_name": arguments.get("account_name", "示范达人"), "platform": "xiaohongshu"},
            product={
                "product_name": arguments.get("product_name", "示范产品"),
                "brand_name": arguments.get("brand_name", "示范品牌"),
                "core_selling_points": arguments.get("core_selling_points") or ["权威标准认证", "高纯度核心成分", "多渠道正品保障"],
            },
        )

    if name == "social_roi_evaluate_single":
        acct_key = arguments.get("account_url_or_key") or "xhs_medical_skincare_kol"
        prof = CRAWLER.fetch_account_profile(acct_key, use_marvis_live=False)
        price = float(arguments.get("selling_price_rmb") or 118.0)
        budget = float(arguments.get("campaign_budget_rmb") or prof.commercial_quote_rmb or 18500.0)
        prod = ProductInput(
            product_name=str(arguments.get("product_name") or "科复佳医用透明质酸钠修复贴"),
            brand_name=str(arguments.get("brand_name") or "示范品牌"),
            category=str(arguments.get("category") or "医疗健康/品质消费"),
            selling_price_rmb=price,
            msrp_rmb=round(price * 1.25, 2),
            campaign_budget_rmb=budget,
            core_selling_points=["权威临床或行业标准背书", "核心成分协同修护", "京东/淘天/美团多渠道覆盖"],
        )
        gen = generate_smart_stage2_from_product(prof, prod)
        s2 = Stage2ContentInput(
            topics_hashtags=gen["topics"],
            campaign_theme=gen["campaign_theme"],
            script_content=gen["script_content"],
        )
        shelf = CRAWLER.probe_ecommerce_shelves(prod.product_name, prod.category)
        res = ENGINE.compute_stage2_enhanced(prof, prod, s2, shelf_probe=shelf)
        return {
            "edition": EDITION,
            "account": prof.account_name,
            "platform": prof.platform_cn,
            "expected_views": res["enhanced_influence_effect"]["expected_views"],
            "ecommerce_search_uv": res["enhanced_ecommerce_search_lift_effect"]["total_cross_platform_search_uv"],
            "avg_geo_som_pct": res["geo_effect"]["share_of_model_summary"]["avg_post_campaign_som_pct"],
            "omni_gmv_rmb": res["roi_and_unit_economics"]["omni_channel_gmv_attribution"]["omni_total_gmv_rmb"],
            "omni_roas": res["roi_and_unit_economics"]["roi_and_profitability"]["omni_channel_roas"],
            "net_profit_rmb": res["roi_and_unit_economics"]["roi_and_profitability"]["net_profit_after_ad_spend_rmb"],
        }

    if name == "social_roi_evaluate_matrix":
        keys = arguments.get("account_keys") or [
            "xhs_medical_skincare_kol",
            "douyin_health_otc_kol",
            "bili_hardcore_tech_review",
            "channels_family_wellness_kol",
        ]
        profiles = [CRAWLER.fetch_account_profile(k, use_marvis_live=False) for k in keys]
        scen = PRESET_SCENARIOS["xhs_kefujia_medical"]
        prod = build_product_from_dict(scen["product"])
        if arguments.get("product_name"):
            prod.product_name = str(arguments["product_name"])
        if arguments.get("selling_price_rmb"):
            prod.selling_price_rmb = float(arguments["selling_price_rmb"])
        s2 = build_stage2_from_dict(scen["stage2"])
        budget = float(arguments.get("matrix_total_budget_rmb") or 95000.0)
        res = ENGINE.compute_multi_account_matrix(
            accounts=profiles,
            product=prod,
            stage2_input=s2,
            matrix_total_budget_rmb=budget,
        )
        return {
            "edition": EDITION,
            "portfolio_summary": res["portfolio_summary"],
            "top_ranked_account": res["account_ranking"][0] if res["account_ranking"] else None,
            "budget_optimization": res["budget_optimization"],
        }

    raise ValueError(f"Unknown tool: {name}")


def main() -> None:
    for line in sys.stdin:
        raw = line.strip()
        if not raw:
            continue
        try:
            req = json.loads(raw)
        except Exception:
            continue
        req_id = req.get("id")
        method = req.get("method", "")
        params = req.get("params") or {}

        if method == "initialize":
            resp = {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "via54-social-roi-mcp", "version": "4.0.0"},
                },
            }
        elif method == "tools/list":
            resp = {"jsonrpc": "2.0", "id": req_id, "result": {"tools": MCP_TOOLS}}
        elif method == "tools/call":
            t_name = params.get("name", "")
            t_args = params.get("arguments") or {}
            try:
                out = handle_tool_call(t_name, t_args)
                resp = {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False, indent=2)}]},
                }
            except Exception as e:
                resp = {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {"code": -32000, "message": str(e)},
                }
        else:
            if req_id is None:
                continue
            resp = {"jsonrpc": "2.0", "id": req_id, "result": {}}

        sys.stdout.write(json.dumps(resp, ensure_ascii=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
