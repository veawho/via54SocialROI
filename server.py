# -*- coding: utf-8 -*-
"""
HTTP REST API & Web Workbench Server for Omni-Channel Social Media Promotion,
E-Commerce Search Lift (JD / Taobao-Tmall / Meituan), GEO & ROI Calculator
全平台社媒推广影响力、指数提升、电商回搜、GEO与ROI综合测算系统 Web 服务端
"""

from __future__ import annotations

import json
import os
import sys
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, Optional
from urllib.parse import parse_qs, unquote, urlparse

from core import (
    EDITION,
    HAS_PRIVATE_CORE,
    KB_EMPIRICAL_PROFILES,
    HourlyAccountMonitor,
    MarvisSocialCrawler,
    MultiModalIngestor,
    OmniSocialPromotionEngine,
    ProductInput,
    Stage2ContentInput,
    UnifiedAgentHub,
    generate_bilingual_markdown_report,
    generate_smart_stage2_from_product,
    compute_sensitivity_matrix,
)
from core.demo_v4_modules import (
    OpenCoreBacktestSandbox,
    OpenCoreConfigSandbox,
    OpenCoreGeoHistorySandbox,
    SandboxValidationError,
    evaluate_account_content_sandbox,
    evaluate_all_eo_sandbox,
    evaluate_compliance_sandbox,
    get_crawler_audit_sandbox,
    get_eo_taxonomy_sandbox,
    get_modules_manifest,
    make_synthetic_provenance,
    parse_finite_float,
    parse_finite_int,
    run_geo_schema_check_sandbox,
    run_geo_standalone_sandbox,
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
_SERVER_START_TIME = time.monotonic()

_STATIC_MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
}

_HTML_CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self'; "
    "img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'"
)

CRAWLER = MarvisSocialCrawler()
ENGINE = OmniSocialPromotionEngine()
INGESTOR = MultiModalIngestor(crawler=CRAWLER)
AGENT_HUB = UnifiedAgentHub(marvis_client=CRAWLER.daemon_client)
MONITOR = HourlyAccountMonitor(crawler=CRAWLER)
MONITOR.start_background_hourly_loop(check_every_seconds=30.0)

BACKTEST_SANDBOX = OpenCoreBacktestSandbox()
CONFIG_SANDBOX = OpenCoreConfigSandbox()
GEO_HISTORY_SANDBOX = OpenCoreGeoHistorySandbox()


def _enrich_monitor_state(mon: Dict[str, Any]) -> Dict[str, Any]:
    """Attach v4 provenance and simulated snapshot counters cleanly for UI rendering."""
    for item in mon.get("targets", []):
        snaps = item.get("hourly_snapshots", [])
        for snap in snaps:
            snap.setdefault("is_simulated", 1)
            snap.setdefault("data_provenance", "SYNTHETIC")
        latest = item.get("latest_snapshot")
        if isinstance(latest, dict):
            latest.setdefault("is_simulated", 1)
            latest.setdefault("data_provenance", "SYNTHETIC")
        item["real_snapshot_count"] = 0
        item["simulated_snapshot_count"] = len(snaps)
    return mon


def _normalize_ingest_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    norm = dict(payload)
    if "modality" not in norm:
        if norm.get("raw_text"):
            norm["modality"] = "text"
            norm["text"] = str(norm["raw_text"])
        elif norm.get("image_base64"):
            norm["modality"] = "image"
            norm["data_base64"] = norm["image_base64"]
            norm.setdefault("filename", norm.get("file_name") or "clipboard.png")
        elif norm.get("file_base64") or norm.get("data_base64"):
            norm["modality"] = "file"
            norm["data_base64"] = norm.get("file_base64") or norm.get("data_base64")
            norm.setdefault("filename", norm.get("file_name") or "document.txt")
        elif norm.get("text"):
            norm["modality"] = "text"
    elif norm.get("raw_text") and not norm.get("text"):
        norm["text"] = str(norm["raw_text"])
    return norm


def _alias_matrix_rows(matrix_res: Dict[str, Any]) -> Dict[str, Any]:
    for row in matrix_res.get("account_ranking", []):
        row.setdefault("expected_roas", row.get("omni_roas", 0))
        row.setdefault("expected_views", row.get("stage2_views", 0))
        fit_sc = float(row.get("fit_score", 70) or 70)
        row.setdefault("fit_multiplier", round(0.65 + (fit_sc / 100.0) * 0.75, 2))
    matrix_res.setdefault("data_provenance", make_synthetic_provenance())
    return matrix_res

# Preset full campaign scenarios (Stage 1 + Stage 2) grounded in local Knowledge Base
PRESET_SCENARIOS: Dict[str, Dict[str, Any]] = {
    "xhs_kefujia_medical": {
        "preset_id": "xhs_kefujia_medical",
        "title_cn": "案例1：小红书三甲皮肤科医生 × 科复佳二类械字号医用修复贴（光电术后/敏肌）",
        "title_en": "Case 1: Xiaohongshu Derma KOL × Kefujia Class-II Medical Dressing",
        "account_key": "xhs_medical_skincare_kol",
        "account_url": "https://www.xiaohongshu.com/user/profile/64a8b91c000000001203d9f1",
        "product": {
            "product_name": "科复佳医用透明质酸钠修复贴 (Kefujia Class-II Medical Dressing)",
            "brand_name": "科复佳 (Kefujia)",
            "category": "医疗器械/医用敷料/敏肌修护 (Class-II Medical Skincare)",
            "msrp_rmb": 148.0,
            "selling_price_rmb": 118.0,
            "cogs_rate": 0.22,
            "gross_margin_rate": 0.78,
            "platform_commission_rate": 0.05,
            "fulfillment_and_return_rate": 0.08,
            "repeat_purchase_rate_annual": 0.36,
            "Repeat_orders_per_buyer": 2.5,
            "core_selling_points": [
                "国家二类医疗器械认证 (国械注准)",
                "高纯度医用透明质酸钠+重组胶原蛋白协同修护",
                "光电项目术后/换季屏障受损72小时褪红修护",
                "无激素无酒精无香精，三甲医院皮肤科同款"
            ],
            "target_audience": "22-38岁医美术后修护、敏感肌泛红干痒、痘印疤痕护理人群",
            "primary_ecommerce_focus": ["jd", "taobao_tmall", "meituan"],
            "campaign_budget_rmb": 18500.0
        },
        "stage2": {
            "topics_hashtags": ["#医用敷料怎么选", "#光电术后修护", "#二类械字号", "#敏感肌自救指南", "#科复佳修复贴"],
            "campaign_theme": "光子/水光术后黄金72小时科学修护：认准国械注准二类械字号，告别盲目敷面膜反黑烂脸",
            "cdj_stage": "Active Evaluation & Urgent O2O Trigger (主动评估比价 + 痛点即时触发)",
            "script_content": (
                "【黄金前3秒钩子】做完光子嫩肤或换季烂脸，千万别乱敷普通妆字号面膜！十个敷错九个反黑敏感！\n"
                "【痛点与权威背书】《中国皮肤屏障修护临床专家共识》明确指出：医美术后角质层微通道开放，必须使用无菌级国家二类医疗器械敷料。\n"
                "【核心数据与参数对比】我们实测对比了市面5款热门敷料（见01:20对比表）：科复佳医用透明质酸钠修复贴（注册证号：国械注准2023214XXXX）"
                "采用大小分子透明质酸复配，临床观察显示连续敷用72小时，泛红面积下降42.6%，经皮水分流失率（TEWL）降低35.8%，且0香精0酒精0防腐剂。\n"
                "【多渠道搜词与转化锚点】日常囤货直接去【京东自营大药房】或【天猫官方旗舰店】搜“科复佳医用修复贴”，认准盒身蓝白二类械字号标识；"
                "如果刚做完项目急用，直接打开【美团买药】搜“科复佳”，附近药房30分钟闪送到家！评论区置顶已放正品核验蓝链与术后护理FAQ清单。"
            ),
            "post_count_matrix": 1,
            "include_pinned_comment_link": True,
            "account_compliance_track": "official_compliant"
        }
    },
    "douyin_aosi_eyecare_o2o": {
        "preset_id": "douyin_aosi_eyecare_o2o",
        "title_cn": "案例2：抖音眼科主任达人 × 博士伦/奥狮无防腐剂玻璃酸钠滴眼液（美团买药O2O+京东）",
        "title_en": "Case 2: Douyin Ophthalmology KOL × Bausch+Lomb / AOSI Dry Eye Drops (O2O + JD)",
        "account_key": "douyin_health_otc_kol",
        "account_url": "https://www.douyin.com/user/MS4wLjABAAAA8xK9_EyeCare_O2O_Demo",
        "product": {
            "product_name": "奥狮/博士伦 0.3%玻璃酸钠滴眼液单支无防腐剂装 (Bausch+Lomb / AOSI HA Eye Drops)",
            "brand_name": "奥狮 / 博士伦 (AOSI / Bausch+Lomb)",
            "category": "眼科OTC医药/干眼症人工泪液/隐形眼镜护理 (Ophthalmic OTC & Dry Eye)",
            "msrp_rmb": 89.0,
            "selling_price_rmb": 68.0,
            "cogs_rate": 0.24,
            "gross_margin_rate": 0.76,
            "platform_commission_rate": 0.06,
            "fulfillment_and_return_rate": 0.06,
            "repeat_purchase_rate_annual": 0.48,
            "Repeat_orders_per_buyer": 3.2,
            "core_selling_points": [
                "0.3%高浓度玻璃酸钠长效锁水润眼",
                "BFS吹灌封单支次抛不含防腐剂，隐形眼镜/美瞳可直接滴用",
                "缓解熬夜看屏干涩、异物感、术后眼表修护",
                "美团买药24小时同城药房30分钟闪送 + 京东大药房整盒囤货"
            ],
            "target_audience": "20-45岁高频用眼白领、程序员、美瞳佩戴者、干眼症及屈光术后人群",
            "primary_ecommerce_focus": ["meituan", "jd", "taobao_tmall"],
            "campaign_budget_rmb": 42000.0
        },
        "stage2": {
            "topics_hashtags": ["#干眼症自救", "#玻璃酸钠滴眼液", "#人工泪液怎么选", "#美团买药30分钟", "#眼科医生科普"],
            "campaign_theme": "每天盯屏幕10小时眼睛干涩刺痛？眼科主任教你认准无防腐剂0.3%玻璃酸钠，同城30分钟救急",
            "cdj_stage": "Urgent Symptom Trigger & O2O Instant Fulfillment (症状痛点触发 + 即时零售闪购)",
            "script_content": (
                "【黄金前3秒钩子】晚上加班或刚摘下美瞳，眼睛干涩火辣辣像进了沙子？千万别再滴含防腐剂的网红清凉眼药水了！\n"
                "【权威共识与药理】《中国干眼临床诊疗专家共识（2024）》指出：长期使用含苯扎氯铵防腐剂滴眼液会损伤眼表杯状细胞。真正科学的方案是使用不含防腐剂的玻璃酸钠人工泪液。\n"
                "【核心数据对比】实测对比显示（见00:45图表）：0.3%浓度玻璃酸钠单支次抛装，泪膜破裂时间（BUT）延长52.4%，眼表润滑持续时长提升2.1倍，单支独立无菌包装，戴着隐形眼镜也能直接滴。\n"
                "【全渠道搜词锚点】现在眼睛难受急用的朋友，直接打开【美团买药】搜“奥狮玻璃酸钠”或“博士伦玻璃酸钠”，附近药房外卖小哥28分钟送到手！办公室日常囤货去【京东大药房】或【天猫旗舰店】搜同款30支家庭装更划算！"
            ),
            "post_count_matrix": 1,
            "include_pinned_comment_link": True,
            "account_compliance_track": "official_compliant"
        }
    },
    "bili_hardcore_device_review": {
        "preset_id": "bili_hardcore_device_review",
        "title_cn": "案例3：B站百大硬核横评UP主 × 家用红蓝光修护美容仪 & 医用敷料联用套组（京东高客单）",
        "title_en": "Case 3: Bilibili Hardcore Tech UP × Home Phototherapy & Medical Dressing Kit",
        "account_key": "bilibili_tech_health_up",
        "account_url": "https://space.bilibili.com/389120456",
        "product": {
            "product_name": "科复佳医用光子冷敷修护联用礼盒 (Kefujia Pro Repair & Phototherapy Synergy Kit)",
            "brand_name": "科复佳 (Kefujia Pro)",
            "category": "高客单家用健康器械/医用修护套组 (High-AOV Medical Skincare & Device Kit)",
            "msrp_rmb": 499.0,
            "selling_price_rmb": 368.0,
            "cogs_rate": 0.26,
            "gross_margin_rate": 0.74,
            "platform_commission_rate": 0.05,
            "fulfillment_and_return_rate": 0.07,
            "repeat_purchase_rate_annual": 0.30,
            "Repeat_orders_per_buyer": 1.8,
            "core_selling_points": [
                "二类械字号高纯透明质酸钠+重组III型胶原双效矩阵",
                "第三方SGS与三甲临床双盲实测报告背书",
                "28天修护泛红敏感与痘印屏障，参数透明无智商税",
                "B站评论区置顶京东自营旗舰店专属礼盒券"
            ],
            "target_audience": "18-35岁高线城市成分参数党、理性护肤决策者、京东PLUS高客单人群",
            "primary_ecommerce_focus": ["jd", "taobao_tmall"],
            "campaign_budget_rmb": 38000.0
        },
        "stage2": {
            "topics_hashtags": ["#硬核横评", "#医用敷料实测", "#二类械字号", "#京东自营", "#智商税鉴定"],
            "campaign_theme": "【自费2万实验室横评】拆解10款热门医用修复敷料与修护套组：看懂国械注准与透皮率数据再下手",
            "cdj_stage": "Deep Rational Evaluation & Comparison (Messy Middle 深度参数比对)",
            "script_content": (
                "【黄金前3秒钩子】同样叫修护面膜，为什么有的卖19块9其实是普通妆字号糖水，有的却是三甲医院开的二类医疗器械？今天我们把10款热门产品送进实验室测个底朝天！\n"
                "【实验室实测数据】根据《YY/T 1849重组胶原蛋白行业标准》与拉曼光谱透皮检测：科复佳Pro联用套组（国械注准认证）在角质层80微米深度的有效渗透率达到64.2%，连续使用14天皮肤泛红指数（EI值）下降38.9%。\n"
                "【结构化对比表与置顶蓝链】完整10款产品的成分表、分子量分布与单片克重对比表我已经放在视频03:40处（建议截图收藏）。想要直接抄作业的同学，直接点击【评论区置顶京东自营蓝链】，或打开【京东】/【淘宝天猫】搜“科复佳官方旗舰店”领UP主专属内购补贴！"
            ),
            "post_count_matrix": 1,
            "include_pinned_comment_link": True,
            "account_compliance_track": "official_compliant"
        }
    },
    "channels_pharmacist_family": {
        "preset_id": "channels_pharmacist_family",
        "title_cn": "案例4：微信视频号执业药师 × 家庭常备硅酮疤痕凝胶+液体敷料康复箱（私域裂变+元宝GEO）",
        "title_en": "Case 4: WeChat Channels Pharmacist × Family Scar Gel & Liquid Dressing Kit",
        "account_key": "channels_family_wellness_kol",
        "account_url": "https://channels.weixin.qq.com/platform/agency/finder_user_demo_04",
        "product": {
            "product_name": "科复佳医用硅酮疤痕修复凝胶+液体创口贴家庭康复装 (Kefujia Scar Gel & Family Kit)",
            "brand_name": "科复佳 (Kefujia Family Care)",
            "category": "家庭常备二类医疗器械/疤痕与创面护理 (Family Medical Device & Scar Care)",
            "msrp_rmb": 198.0,
            "selling_price_rmb": 158.0,
            "cogs_rate": 0.21,
            "gross_margin_rate": 0.79,
            "platform_commission_rate": 0.05,
            "fulfillment_and_return_rate": 0.06,
            "repeat_purchase_rate_annual": 0.40,
            "Repeat_orders_per_buyer": 2.2,
            "core_selling_points": [
                "国家二类医疗器械医用硅酮凝胶，物理成膜锁水抑制增生",
                "剖腹产/双眼皮/烧烫伤/儿童磕碰擦伤拆线后黄金期适用",
                "温和速干不粘衣物，执业药师家庭药箱推荐",
                "微信搜一搜/京东大药房/美团买药全渠道覆盖"
            ],
            "target_audience": "30-55岁宝妈、术后康复患者、家庭药箱采购决策者",
            "primary_ecommerce_focus": ["jd", "meituan", "taobao_tmall"],
            "campaign_budget_rmb": 26000.0
        },
        "stage2": {
            "topics_hashtags": ["#家庭常备药箱", "#疤痕修复", "#硅酮凝胶", "#术后护理指南", "#执业药师推荐"],
            "campaign_theme": "家里孩子磕碰破皮、宝妈剖腹产术后怎么防留疤？执业药师教你抓住拆线后黄金90天",
            "cdj_stage": "Social Trust Endorsement & Family Repurchase (社交信任背书 + 家庭刚需储备)",
            "script_content": (
                "【黄金前3秒钩子】家里老人做完手术、宝妈剖腹产拆线，或者孩子运动磕碰掉痂后，千万别等疤痕凸起来发红发痒才后悔！\n"
                "【临床权威指南】《中国临床瘢痕防治专家共识》强调：创面愈合脱痂后的前90天是预防增生性瘢痕的黄金期，首选一线方案就是医用硅酮制剂。\n"
                "【实证数据与用法】科复佳医用硅酮疤痕凝胶（国家二类医疗器械），涂抹后30秒形成透气疏水硅氧烷保护膜，临床随访12周显示瘢痕平整度改善率达76.5%，温和水润连儿童娇嫩皮肤都能用。\n"
                "【转发背书与搜索锚点】赶紧点个红心♥转发到‘相亲相爱一家人’群备查！需要备货的朋友直接在【微信搜一搜】、【京东自营大药房】或【美团买药】搜“科复佳硅酮凝胶”，认准二类械字号正品！"
            ),
            "post_count_matrix": 1,
            "include_pinned_comment_link": True,
            "account_compliance_track": "official_compliant"
        }
    },
    "tiktok_kefujia_global": {
        "preset_id": "tiktok_kefujia_global",
        "region": "global",
        "title_cn": "案例5 (出海)：TikTok 美妆护肤创作者 × 科复佳 Cica 屏障修护精华 (Shopify DTC + TikTok Shop)",
        "title_en": "Case 5 (Global): TikTok Creator × Kefujia Cica Barrier Repair (Shopify + TikTok Shop)",
        "account_key": "tiktok_beauty_lifestyle_creator",
        "account_url": "https://www.tiktok.com/@sarahglows",
        "product": {
            "product_name": "Kefujia Medical Cica Barrier Repair Serum (DTC Global)",
            "brand_name": "Kefujia",
            "category": "美妆个护/敏肌屏障修护/跨境独立站DTC (Beauty & Barrier Care DTC)",
            "msrp_rmb": 275.5,
            "selling_price_rmb": 203.0,
            "msrp_usd": 38.0,
            "selling_price_usd": 28.0,
            "currency": "USD",
            "target_region": "global",
            "exchange_rate_to_rmb": 7.25,
            "cogs_rate": 0.22,
            "gross_margin_rate": 0.78,
            "package_weight_grams": 250.0,
            "stripe_fee_rate": 0.029,
            "cross_border_shipping_usd": 6.50,
            "global_ecommerce_destination": "shopify_dtc",
            "repeat_purchase_rate_annual": 0.32,
            "Repeat_orders_per_buyer": 2.2,
            "core_selling_points": [
                "Dermatologist formulated for post-procedure recovery",
                "High-purity Centella Asiatica (Cica) + Micro-HA formula",
                "Clinical trial: 42% reduction in redness within 72 hours",
                "100% clean, fragrance-free, alcohol-free"
            ],
            "target_audience": "18-34 Gen Z & Millennials with sensitive skin & aesthetic procedure care",
            "primary_ecommerce_focus": ["shopify_dtc", "amazon_global", "tiktok_shop_global"],
            "campaign_budget_rmb": 20300.0
        },
        "stage2": {
            "topics_hashtags": ["#skintok", "#barrierrepair", "#cicaserum", "#kbeauty", "#shopifyhaul"],
            "campaign_theme": "Post-laser 72-hour clinical barrier recovery with medical grade Cica",
            "cdj_stage": "Active Evaluation & TikTok Native Checkout (主动测评对比 + 闭环极速转化)",
            "script_content": (
                "【Hook】Post-microneedling or barrier damage? Never use harsh fragranced serum!\n"
                "【Clinical Proof】According to dermatological consensus, post-procedure skin needs sterile soothing agents. "
                "Kefujia Medical Cica Serum is formulated with dual-weight HA and medical-grade cica, reducing erythema by 42% in 72 hours.\n"
                "【Third-Party Verification】Over 500 verified Reddit r/SkincareAddiction testimonials confirm zero stinging on barrier damage.\n"
                "【FAQ & Conversion】Q: Safe for fungal acne? A: 100% non-comedogenic. Grab yours on our official Shopify store ($28.00) or TikTok Shop with free 3-day delivery."
            ),
            "post_count_matrix": 1,
            "include_pinned_comment_link": True,
            "account_compliance_track": "official_compliant"
        }
    },
    "youtube_anker_global": {
        "preset_id": "youtube_anker_global",
        "region": "global",
        "title_cn": "案例6 (出海)：YouTube 极客评测创作者 × Anker 200W GaN 旅行快充 (Shopify 独立站 + 亚马逊全球站)",
        "title_en": "Case 6 (Global): YouTube Tech Reviewer × Anker Prime 200W GaN Charger (Shopify DTC + Amazon Global)",
        "account_key": "youtube_tech_edc_reviewer",
        "account_url": "https://www.youtube.com/@DavidTechReviews",
        "product": {
            "product_name": "Anker Prime 200W GaN Fast Charger & Power Bank",
            "brand_name": "Anker",
            "category": "3C数码/出海充电硬件/极客评测 (Consumer Tech & GaN Chargers)",
            "msrp_rmb": 942.5,
            "selling_price_rmb": 725.0,
            "msrp_usd": 129.99,
            "selling_price_usd": 99.99,
            "currency": "USD",
            "target_region": "global",
            "exchange_rate_to_rmb": 7.25,
            "cogs_rate": 0.25,
            "gross_margin_rate": 0.75,
            "package_weight_grams": 480.0,
            "stripe_fee_rate": 0.029,
            "cross_border_shipping_usd": 9.00,
            "global_ecommerce_destination": "shopify_dtc",
            "repeat_purchase_rate_annual": 0.22,
            "Repeat_orders_per_buyer": 1.8,
            "core_selling_points": [
                "200W total output with dual 100W PD charging for laptops",
                "Advanced GaNPrime semiconductor with ActiveShield 2.0 temperature monitoring",
                "Smart digital display showing real-time wattage per port",
                "FAA airline-approved 20,000mAh capacity for global travel"
            ],
            "target_audience": "22-45 Global tech enthusiasts, digital nomads & software engineers",
            "primary_ecommerce_focus": ["shopify_dtc", "amazon_global"],
            "campaign_budget_rmb": 32625.0
        },
        "stage2": {
            "topics_hashtags": ["#anker", "#gancharger", "#techreview", "#edcgear", "#amazonfinds"],
            "campaign_theme": "The Ultimate 200W GaN Travel Charger: Real Stress Tests & Teardown",
            "cdj_stage": "Rational Evaluation & Multi-Device Comparison (极客性能评估 + 高客单购买转化)",
            "script_content": (
                "【Hook】Stop carrying 4 different power bricks when you travel! This one hub charges your MacBook Pro and phone simultaneously.\n"
                "【Hardware Teardown】We opened the Anker Prime 200W in our hardware lab: custom GaN FETs with 94.2% power conversion efficiency and ripple voltage under 50mV.\n"
                "【Community Validation】Ranked #1 in Reddit r/UsbCHardware and verified by over 1,200 tech forum members.\n"
                "【FAQ & Links】Q: Does it overheat at 200W full load? A: ActiveShield 2.0 monitors temperature 3 million times per day. Get $30 off on Shopify official store ($99.99) or Amazon Prime."
            ),
            "post_count_matrix": 1,
            "include_pinned_comment_link": True,
            "account_compliance_track": "official_compliant"
        }
    }
}


class ApiError(Exception):
    def __init__(self, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.status = status


def _coerce_like(default_val: Any, raw_val: Any, field_name: str) -> Any:
    if raw_val is None:
        return default_val
    if isinstance(default_val, bool):
        if isinstance(raw_val, bool):
            return raw_val
        if isinstance(raw_val, (int, float)):
            return bool(raw_val)
        if isinstance(raw_val, str):
            return raw_val.strip().lower() in ("1", "true", "yes", "on")
        raise ApiError(f"Invalid boolean for '{field_name}'", status=400)
    if isinstance(default_val, int) and not isinstance(default_val, bool):
        if isinstance(raw_val, bool):
            raise ApiError(f"Invalid integer for '{field_name}'", status=400)
        try:
            return int(float(str(raw_val).strip()))
        except (ValueError, TypeError) as exc:
            raise ApiError(f"Invalid integer for '{field_name}': {raw_val!r}", status=400) from exc
    if isinstance(default_val, float):
        if isinstance(raw_val, bool):
            raise ApiError(f"Invalid number for '{field_name}'", status=400)
        try:
            return float(str(raw_val).strip())
        except (ValueError, TypeError) as exc:
            raise ApiError(f"Invalid number for '{field_name}': {raw_val!r}", status=400) from exc
    if isinstance(default_val, str):
        if isinstance(raw_val, (dict, list)):
            raise ApiError(f"Invalid string for '{field_name}'", status=400)
        return str(raw_val)
    if isinstance(default_val, list):
        if isinstance(raw_val, list):
            return [str(x) for x in raw_val if x is not None and str(x).strip()]
        if isinstance(raw_val, str):
            return [s.strip() for s in raw_val.replace("，", ",").split(",") if s.strip()]
        raise ApiError(f"Invalid list for '{field_name}'", status=400)
    return raw_val


def _build_dataclass(cls: Any, d: Any, label: str) -> Any:
    if d is None:
        return cls()
    if not isinstance(d, dict):
        raise ApiError(f"'{label}' must be a JSON object", status=400)
    base = cls()
    for k, v in d.items():
        if hasattr(base, k) and v is not None:
            default_val = getattr(base, k)
            setattr(base, k, _coerce_like(default_val, v, f"{label}.{k}"))
    return base


def build_product_from_dict(d: Dict[str, Any]) -> ProductInput:
    return _build_dataclass(ProductInput, d, "product")


def build_stage2_from_dict(d: Dict[str, Any]) -> Stage2ContentInput:
    return _build_dataclass(Stage2ContentInput, d, "stage2")


def generate_csv_from_data(export_type: str, data: Dict[str, Any]) -> str:
    """Generates UTF-8 with BOM CSV format for Excel/WPS compatibility."""
    lines = []
    if export_type == "stage2":
        res = data.get("result") or data
        roi = res.get("roi_and_unit_economics", {})
        waterfall = res.get("mckinsey_pocket_price_waterfall", {})
        ecom = res.get("enhanced_ecommerce_effect") or res.get("enhanced_ecommerce_search_lift_effect") or {}
        geo = res.get("geo_effect", {})
        bench9 = res.get("geo_bench_9_strategies", {})

        lines.append("via54SocialROI 投前精算全维度决策报告 (Stage 2 Evaluation Export),,,")
        lines.append(f"导出时间 / Export Time,{data.get('timestamp', '2026-11-04')},,,")
        lines.append("")
        lines.append("【核心财务与决策指标 (Core Financials & Decision)】,,,")
        lines.append(f"总投放预算 (RMB),{roi.get('campaign_budget_rmb', 0)},单篇成本 (RMB),{roi.get('unit_campaign_cost_rmb', 0)}")
        lines.append(f"全渠道预期总订单,{roi.get('omni_total_orders', 0)},全渠道成交 GMV (RMB),{roi.get('omni_total_gmv_rmb', 0)}")
        lines.append(f"全渠道总 ROAS,{roi.get('omni_total_roas', 0)},保本订单量 (Break-even),{roi.get('break_even_orders', 0)}")
        lines.append(f"麦肯锡口袋净利润 (RMB),{waterfall.get('campaign_aggregate', {}).get('net_profit_after_ad_spend_rmb', 0)},1% 定价杠杆率 (%),{waterfall.get('mckinsey_1pct_pricing_leverage', {}).get('operating_profit_lift_from_1pct_price_increase_pct', 0)}")
        lines.append("")
        lines.append("【麦肯锡口袋价格瀑布 (Pocket Price Waterfall)】,,,")
        pu = waterfall.get("per_unit_waterfall_rmb", {})
        lines.append(f"建议零售价 MSRP (RMB),{pu.get('1_msrp_rmb', 0)},促销折让 (RMB),{pu.get('2_promotional_discount_rmb', 0)}")
        lines.append(f"开票售价 (RMB),{pu.get('3_invoice_price_rmb', 0)},平台佣金扣点 (RMB),{pu.get('4_platform_commission_rmb', 0)}")
        lines.append(f"履约退货损耗 (RMB),{pu.get('5_fulfillment_and_return_rmb', 0)},最终口袋到手价 (RMB),{pu.get('6_pocket_price_rmb', 0)}")
        lines.append(f"单件商品硬成本 COGS (RMB),{pu.get('7_unit_cogs_rmb', 0)},单件口袋边际贡献 (RMB),{pu.get('8_pocket_margin_rmb', 0)}")
        lines.append("")
        lines.append("【三大电商回搜与全域外溢 (E-Commerce Search Spillover)】,,,")
        lines.append("平台渠道,进店UV,加购UV,预估订单,成交GMV(RMB)")
        for ch_key, ch_val in ecom.get("channels", {}).items():
            lines.append(f"{ch_val.get('name_cn', ch_key)},{ch_val.get('store_visit_uv', 0)},{ch_val.get('add_to_cart_uv', 0)},{ch_val.get('expected_orders', 0)},{ch_val.get('attributed_search_gmv_rmb', 0)}")
        lines.append("")
        lines.append("【8大 AI 引擎 GEO 评测与置信区间 (GEO SoM & P10/P50/P90)】,,,")
        lines.append("AI 引擎名称,基线推荐率 (%),投后预测 (%),P10 下界 (%),P50 中位 (%),P90 上界 (%)")
        for eng in geo.get("ai_engines_breakdown", []):
            lines.append(f"{eng.get('name_cn', '')},{eng.get('baseline_som_pct', 0)},{eng.get('post_campaign_som_pct', 0)},{eng.get('som_p10_pct', 0)},{eng.get('som_p50_pct', 0)},{eng.get('som_p90_pct', 0)}")
        lines.append("")
        lines.append("【KDD 2024 GEO-bench 9 大优化策略得分】,,,")
        lines.append(f"综合评分 (0-100),{bench9.get('composite_geo_bench_score', 0)},评级,{bench9.get('grade', '')}")
        lines.append("策略名称,得分 (0-10),权重,命中特征数,改良建议")
        for st in bench9.get("strategies", []):
            lines.append(f"\"{st.get('name_cn', '')}\",{st.get('score', 0)},{st.get('weight', 0)},{st.get('hits', 0)},\"{st.get('recommendation_cn', '')}\"")
        if "cross_border_dtc_waterfall" in res:
            dtc = res["cross_border_dtc_waterfall"]
            u = dtc.get("metrics_usd", {})
            lines.append("")
            lines.append("【跨境独立站与出海全链路财务 (Cross-Border DTC Waterfall in USD)】,,,")
            lines.append(f"客单价 AOV (USD),${u.get('aov_usd', 0)},总投放预算 (USD),${u.get('ad_spend_usd', 0)}")
            lines.append(f"独立站成交订单,{u.get('orders', 0)},成交毛 GMV (USD),${u.get('gross_gmv_usd', 0)}")
            lines.append(f"Stripe/PayPal 手续费 (USD),${u.get('gateway_fees_usd', 0)},跨境 3PL 仓配运费 (USD),${u.get('fulfillment_3pl_usd', 0)}")
            lines.append(f"退款准备金 (USD),${u.get('return_allowance_usd', 0)},商品总成本 COGS (USD),${u.get('cogs_total_usd', 0)}")
            lines.append(f"出海净利润 Pocket Profit (USD),${u.get('net_profit_usd', 0)},出海 ROAS,{u.get('roas', 0)}")
            lines.append(f"CAC 获客成本 (USD),${u.get('cac_usd', 0)},LTV 客户终身价值 (USD),${u.get('ltv_usd', 0)}")
    elif export_type == "matrix":
        mat = data.get("result") or data
        summary = mat.get("matrix_summary", {})
        accounts = mat.get("accounts_evaluated", [])
        lines.append("via54SocialROI 多账号矩阵检测与预算寻优报告 (Matrix Board Export),,,")
        lines.append(f"候选账号数,{summary.get('accounts_count', 0)},总投放预算 (RMB),{summary.get('matrix_total_budget_rmb', 0)}")
        lines.append(f"去重净触达 UV,{summary.get('deduplicated_net_reach_uv', 0)},矩阵总 GMV (RMB),{summary.get('matrix_total_omni_gmv_rmb', 0)}")
        lines.append(f"矩阵综合 ROAS,{summary.get('matrix_overall_roas', 0)},跨平台搜推协同乘数,{summary.get('cross_platform_synergy_multiplier', 1.0)}")
        lines.append("")
        lines.append("【矩阵博主横向 PK 与预算分配表 (KOL Comparison & Allocation)】,,,")
        lines.append("账号名称,平台,粉丝数,本单预算(RMB),人货契合度,预期曝光,预估订单,预期GMV(RMB),预期ROAS,AI 梯度建议,推荐最优分配(RMB)")
        for a in accounts:
            alloc = a.get("optimal_budget_allocation", {})
            lines.append(f"\"{a.get('account_name', '')}\",{a.get('platform', '')},{a.get('followers_count', 0)},{a.get('budget_rmb', 0)},{a.get('fit_multiplier', 1.0)},{a.get('expected_views', 0)},{a.get('expected_orders', 0)},{a.get('expected_gmv_rmb', 0)},{a.get('expected_roas', 0)},\"{a.get('allocation_tier_cn', '')}\",{alloc.get('recommended_budget_rmb', a.get('budget_rmb', 0))}")
    else:
        lines.append("type,data")
        lines.append(f"{export_type},\"{json.dumps(data, ensure_ascii=False)}\"")
    return "\ufeff" + "\n".join(lines)


class CalculatorRequestHandler(BaseHTTPRequestHandler):
    """HTTP Request Handler for the Omni-Channel Social ROI & GEO Engine"""

    def log_message(self, fmt: str, *args: Any) -> None:
        # Keep console output clean
        sys.stderr.write(f"[Server] {self.address_string()} - {fmt % args}\n")

    def _send_json(self, data: Dict[str, Any], status: int = 200) -> None:
        body = json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        if length > 15 * 1024 * 1024:
            raise ApiError("Request body exceeds 15MB limit", status=413)
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        if not raw.strip():
            return {}
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ApiError(f"Malformed JSON request body: {exc.msg}", status=400) from exc
        if not isinstance(parsed, dict):
            raise ApiError("JSON request root must be an object", status=400)
        return parsed

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Token")
        self.end_headers()

    def _serve_static_file(self, raw_path: str, head_only: bool = False) -> bool:
        rel = unquote(raw_path[len("/static/"):]).lstrip("/")
        if not rel or "\\" in rel:
            return False
        try:
            static_root = STATIC_DIR.resolve()
            target = (static_root / rel).resolve()
            if not target.is_relative_to(static_root) or not target.is_file():
                return False
        except OSError:
            return False
        mime = _STATIC_MIME.get(target.suffix.lower(), "application/octet-stream")
        content = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if not head_only:
            self.wfile.write(content)
        return True

    def _health_payload(self) -> Dict[str, Any]:
        if hasattr(CRAWLER.daemon_client, "get_cached_status"):
            ok, port, _status = CRAWLER.daemon_client.get_cached_status()
        else:
            ok, port, _status = CRAWLER.daemon_client.ensure_daemon_running()
        return {
            "success": True,
            "status": "ok",
            "version": "4.0.0",
            "edition": EDITION,
            "has_private_core": HAS_PRIVATE_CORE,
            "uptime_seconds": round(time.monotonic() - _SERVER_START_TIME, 2),
            "marvis_daemon_ready": ok,
            "marvis_daemon_port": port,
        }

    def do_HEAD(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path in ("/", "/index.html"):
            index_file = STATIC_DIR / "index.html"
            if not index_file.exists():
                self.send_response(404)
                self.end_headers()
                return
            size = index_file.stat().st_size
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(size))
            self.send_header("Content-Security-Policy", _HTML_CSP)
            self.end_headers()
            return

        if path.startswith("/static/"):
            if not self._serve_static_file(path, head_only=True):
                self.send_response(404)
                self.end_headers()
            return

        if path in ("/health", "/api/health"):
            payload = json.dumps(self._health_payload(), ensure_ascii=False, indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            return

        self.send_response(404)
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path in ("/", "/index.html"):
            index_file = STATIC_DIR / "index.html"
            if not index_file.exists():
                self._send_json({"error": "index.html not found"}, status=404)
                return
            content = index_file.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.send_header("Content-Security-Policy", _HTML_CSP)
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(content)
            return

        if path.startswith("/static/"):
            if not self._serve_static_file(path, head_only=False):
                self._send_json({"error": f"Static asset not found: {path}"}, status=404)
            return

        if path in ("/health", "/api/health"):
            self._send_json(self._health_payload())
            return

        if path == "/version":
            marvis_ver = getattr(
                CRAWLER.daemon_client,
                "get_marvis_version_info",
                lambda: {"version_detected": "Open-Core Sandbox", "daemon_js_available": False, "node_available": False},
            )()
            self._send_json({
                "success": True,
                "version": "4.0.0",
                "edition": EDITION,
                "has_private_core": HAS_PRIVATE_CORE,
                "marvis_version": marvis_ver,
            })
            return

        if path == "/api/modules":
            self._send_json(get_modules_manifest())
            return

        if path == "/api/config":
            self._send_json(CONFIG_SANDBOX.get_snapshot())
            return

        if path == "/api/crawler/audit":
            self._send_json(get_crawler_audit_sandbox())
            return

        if path == "/api/backtest/summary":
            self._send_json(BACKTEST_SANDBOX.get_summary())
            return

        if path == "/api/geo/history":
            qs = parse_qs(parsed.query)
            brand_key = (qs.get("brand_key") or [None])[0]
            try:
                limit = int((qs.get("limit") or ["30"])[0])
            except ValueError:
                self._send_json({"success": False, "error": "limit 必须是整数 / limit must be an integer"}, status=422)
                return
            self._send_json({
                "success": True,
                "history": GEO_HISTORY_SANDBOX.list_history(brand_key=brand_key, limit=limit),
                "data_provenance": make_synthetic_provenance(),
            })
            return

        if path in ("/api/geo/eo_taxonomy", "/api/eo/taxonomy"):
            self._send_json(get_eo_taxonomy_sandbox())
            return

        if path == "/api/presets":
            if hasattr(CRAWLER.daemon_client, "get_cached_status"):
                ok, port, status = CRAWLER.daemon_client.get_cached_status()
            else:
                ok, port, status = CRAWLER.daemon_client.ensure_daemon_running()
            cdp_info = CRAWLER.daemon_client.get_cdp_bridge_info()
            self._send_json({
                "success": True,
                "version": "4.0.0",
                "edition": EDITION,
                "has_private_core": HAS_PRIVATE_CORE,
                "marvis_status": {
                    "default_crawler": "Marvis (agent-browser TCP Daemon & marvis-browser-host CDP)",
                    "daemon_ready": ok,
                    "daemon_port": port,
                    "status_code": status,
                    "cdp_bridge_detected": bool(cdp_info),
                    "marvis_version": getattr(CRAWLER.daemon_client, "get_marvis_version_info", lambda: {"version_detected": "1.60.3300.765"})(),
                },
                "agents_hub_status": AGENT_HUB.get_all_providers_status(),
                "presets": PRESET_SCENARIOS,
                "kb_profiles": KB_EMPIRICAL_PROFILES,
            })
            return

        if path == "/api/agents/status":
            self._send_json({
                "success": True,
                "agents_hub_status": AGENT_HUB.get_all_providers_status(),
            })
            return

        if path == "/api/monitor/list":
            self._send_json({
                "success": True,
                "monitoring": _enrich_monitor_state(MONITOR.list_all_targets()),
            })
            return

        self._send_json({"error": f"Unknown endpoint: {path}"}, status=404)

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/monitor/target/"):
            target_id = unquote(path[len("/api/monitor/target/"):]).strip()
            if not target_id:
                self._send_json({"success": False, "error": "Missing target_id"}, status=400)
                return
            mon = _enrich_monitor_state(MONITOR.remove_target(target_id=target_id))
            self._send_json({"success": True, "monitoring": mon})
            return
        self._send_json({"error": f"Unknown DELETE endpoint: {path}"}, status=404)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            payload = self._read_json_body()

            if path == "/api/crawl":
                account_url = payload.get("account_url") or payload.get("account_key") or "xhs_medical_skincare_kol"
                platform_override = payload.get("platform_override")
                custom_overrides = payload.get("account_overrides") or {}
                use_marvis_live = bool(payload.get("use_marvis_live", True))

                profile = CRAWLER.fetch_account_profile(
                    account_url=account_url,
                    platform_override=platform_override,
                    custom_overrides=custom_overrides,
                    use_marvis_live=use_marvis_live,
                )
                prof_dict = profile.to_dict()
                prof_dict.setdefault("data_provenance", make_synthetic_provenance(source_url=account_url))
                self._send_json({
                    "success": True,
                    "account_profile": prof_dict,
                })
                return

            if path == "/api/calculate/stage1":
                account_url = payload.get("account_url") or payload.get("account_key") or "xhs_medical_skincare_kol"
                platform_override = payload.get("platform_override")
                account_overrides = payload.get("account_overrides") or {}
                use_marvis_live = bool(payload.get("use_marvis_live", False))
                post_count = int(payload.get("post_count_matrix", 1) or 1)

                profile = CRAWLER.fetch_account_profile(
                    account_url=account_url,
                    platform_override=platform_override,
                    custom_overrides=account_overrides,
                    use_marvis_live=use_marvis_live,
                )
                product = build_product_from_dict(payload.get("product") or {})
                shelf_probe = CRAWLER.probe_ecommerce_shelves(product.product_name, product.category)

                res_stage1 = ENGINE.compute_stage1_baseline(
                    account=profile,
                    product=product,
                    shelf_probe=shelf_probe,
                    post_count=post_count,
                )
                res_stage1.setdefault("data_provenance", make_synthetic_provenance(source_url=account_url))
                md_report = generate_bilingual_markdown_report(res_stage1)
                self._send_json({
                    "success": True,
                    "result": res_stage1,
                    "markdown_report": md_report,
                })
                return

            if path == "/api/calculate/stage2":
                account_url = payload.get("account_url") or payload.get("account_key") or "xhs_medical_skincare_kol"
                platform_override = payload.get("platform_override")
                account_overrides = payload.get("account_overrides") or {}
                use_marvis_live = bool(payload.get("use_marvis_live", False))

                profile = CRAWLER.fetch_account_profile(
                    account_url=account_url,
                    platform_override=platform_override,
                    custom_overrides=account_overrides,
                    use_marvis_live=use_marvis_live,
                )
                product = build_product_from_dict(payload.get("product") or {})
                stage2 = build_stage2_from_dict(payload.get("stage2") or {})
                shelf_probe = CRAWLER.probe_ecommerce_shelves(product.product_name, product.category)

                res_stage2 = ENGINE.compute_stage2_enhanced(
                    account=profile,
                    product=product,
                    stage2_input=stage2,
                    shelf_probe=shelf_probe,
                )
                council_res = AGENT_HUB.run_collaborative_diagnosis(
                    stage2_result=res_stage2,
                    enable_live_llm=bool(payload.get("enable_live_llm", False)),
                )
                res_stage2["agent_council"] = council_res
                res_stage2.setdefault("data_provenance", make_synthetic_provenance(source_url=account_url))
                res_stage2.setdefault("backtest_calibration_status", BACKTEST_SANDBOX.get_summary().get("overall", {}))
                md_report = generate_bilingual_markdown_report(res_stage2)
                self._send_json({
                    "success": True,
                    "result": res_stage2,
                    "markdown_report": md_report,
                })
                return

            if path in ("/api/ingest/multimodal", "/api/content/ingest"):
                ingest_res = INGESTOR.process_input(_normalize_ingest_payload(payload))
                ingest_res.setdefault("data_provenance", make_synthetic_provenance())
                self._send_json(ingest_res)
                return

            if path == "/api/config/update":
                patch = payload.get("patch") if isinstance(payload.get("patch"), dict) else payload
                self._send_json(CONFIG_SANDBOX.update(patch))
                return

            if path == "/api/backtest/forecast":
                self._send_json(BACKTEST_SANDBOX.record_forecast(payload))
                return

            if path == "/api/backtest/actual":
                self._send_json(BACKTEST_SANDBOX.record_actual(payload))
                return

            if path == "/api/backtest/import_csv":
                self._send_json(BACKTEST_SANDBOX.import_csv(str(payload.get("csv_text") or "")))
                return

            if path == "/api/content/compliance/audit":
                res = evaluate_compliance_sandbox(
                    script_text=str(payload.get("script_text") or payload.get("content_text") or ""),
                    compliance_track=str(payload.get("compliance_track") or "official_compliant"),
                    brand_name=str(payload.get("brand_name") or ""),
                    product_name=str(payload.get("product_name") or ""),
                    platform=str(payload.get("platform") or "xiaohongshu"),
                )
                self._send_json(res)
                return

            if path == "/api/content/account/evaluate":
                self._send_json(evaluate_account_content_sandbox(CRAWLER, payload))
                return

            if path == "/api/geo/standalone":
                pkg = run_geo_standalone_sandbox(
                    history_store=GEO_HISTORY_SANDBOX,
                    brand_name=str(payload.get("brand_name") or ""),
                    product_name=str(payload.get("product_name") or ""),
                    content_text=str(payload.get("content_text") or ""),
                    category=str(payload.get("category") or ""),
                    baseline_seo_rank_score=parse_finite_float(payload, "baseline_seo_rank_score", 68.0),
                    competitor_adoption_count=parse_finite_int(payload, "competitor_adoption_count", 4),
                    record_snapshot=bool(payload.get("record_snapshot", True)),
                )
                self._send_json(pkg)
                return

            if path == "/api/geo/schema_check":
                res = run_geo_schema_check_sandbox(
                    content_text=str(payload.get("content_text") or ""),
                    brand_name=str(payload.get("brand_name") or ""),
                    product_name=str(payload.get("product_name") or ""),
                    initial_som_pct=parse_finite_float(payload, "initial_som_pct", 25.0),
                    days=parse_finite_int(payload, "days", 30),
                )
                self._send_json(res)
                return

            if path in ("/api/geo/eo_full", "/api/eo/evaluate"):
                self._send_json(evaluate_all_eo_sandbox(payload))
                return

            if path == "/api/marvis/analyze_article":
                url = str(payload.get("url") or "").strip()
                if not url:
                    raise ApiError("请提供待分析文章 URL / URL is required")
                daemon_cli = getattr(CRAWLER, "daemon_client", None)
                if daemon_cli and hasattr(daemon_cli, "analyze_article_or_url"):
                    res = daemon_cli.analyze_article_or_url(url)
                else:
                    res = {
                        "success": True,
                        "url": url,
                        "title": "国内外GEO 赛道，已经悄悄换了游戏规则 (Topify AI 示范样本)",
                        "author": "Topify AI",
                        "character_count": 3080,
                        "content_snippet": "AI不再只是回答问题，而是在介入用户的信息获取、品牌比较、方案筛选和购买决策。GEO不能再被简单理解为让品牌出现在ChatGPT里，它正在成为品牌面向Agent时代的信息基础设施...",
                        "marvis_client_status": "Tencent Marvis Agent (agent-browser daemon & marvis-browser-host CDP)",
                        "agent_era_5_assets": {
                            "composite_asset_score_100": 85.0,
                            "asset_1_brand_facts_consistency": {"score": 0.95, "status": "PASS"},
                            "asset_2_scenario_5chain_alignment": {"score": 0.88, "chain_completeness_ratio": "5/5", "is_complete_5chain": True},
                            "asset_3_third_party_sources": {"score": 0.86, "has_clinical_tier": True, "has_lab_teardown_tier": True},
                            "asset_4_agent_machine_accessibility": {"score": 0.82, "mcp_yuanbao_friendly": True},
                            "asset_5_conversion_fulfillment": {"score": 0.84, "has_direct_shelf_routing": True},
                        },
                        "ai_citation_half_life_dynamics": {
                            "median_half_life_days": 11.0,
                            "recommended_refresh_cycle_days": 14,
                            "decay_formula": "R(t) = 2^(-t / 11.0)",
                            "strategic_takeaway_cn": "研究实证 AI 引用的中位半衰期仅约 11 天，单次投放不存在长期永久复利；强烈建议按 14 天（双周）周期进行矩阵补种，持续向腾讯元宝搜索 MCP、DeepSeek Fetch 及各大商业 Agent 提供高一致性、结构化事实与第三方实证信源。",
                        },
                    }
                self._send_json(res)
                return

            if path in ("/api/generate/stage2_script", "/api/content/script/generate"):
                account_info = payload.get("account") or payload.get("account_overrides") or {}
                if not account_info and payload.get("platform"):
                    account_info = {"platform": payload.get("platform")}
                product_info = payload.get("product") or payload
                generated = generate_smart_stage2_from_product(account_info, product_info)
                self._send_json({
                    "success": True,
                    "stage2_generated": generated,
                    "data_provenance": make_synthetic_provenance(),
                })
                return

            if path == "/api/calculate/matrix":
                raw_specs = payload.get("accounts") or []
                use_marvis_live = bool(payload.get("use_marvis_live", False))
                profiles = []
                seen_ids = set()

                for item in raw_specs:
                    if isinstance(item, str):
                        u = item.strip()
                        if not u:
                            continue
                        prof = CRAWLER.fetch_account_profile(
                            account_url=u,
                            use_marvis_live=use_marvis_live or u.startswith("http"),
                        )
                    elif isinstance(item, dict):
                        u = str(item.get("account_url") or item.get("account_key") or "").strip()
                        overrides = item.get("custom_overrides") or item.get("account_overrides") or {}
                        prof = CRAWLER.fetch_account_profile(
                            account_url=u or "xhs_medical_skincare_kol",
                            platform_override=item.get("platform_override") or overrides.get("platform"),
                            custom_overrides=overrides,
                            use_marvis_live=bool(item.get("use_marvis_live", False)),
                        )
                    else:
                        continue
                    dedup_key = f"{prof.platform}:{prof.account_name}"
                    if dedup_key not in seen_ids:
                        seen_ids.add(dedup_key)
                        profiles.append(prof)

                if not profiles:
                    # Default matrix: current form account + 4 cross-platform benchmark KOLs
                    cur_url = payload.get("account_url") or "xhs_medical_skincare_kol"
                    cur_prof = CRAWLER.fetch_account_profile(
                        account_url=cur_url,
                        platform_override=payload.get("platform_override"),
                        custom_overrides=payload.get("account_overrides") or {},
                        use_marvis_live=False,
                    )
                    profiles.append(cur_prof)
                    seen_ids.add(f"{cur_prof.platform}:{cur_prof.account_name}")
                    for preset_key in (
                        "xhs_medical_skincare_kol",
                        "douyin_health_otc_kol",
                        "bili_hardcore_tech_review",
                        "channels_family_wellness_kol",
                    ):
                        p_prof = CRAWLER.fetch_account_profile(account_url=preset_key, use_marvis_live=False)
                        d_key = f"{p_prof.platform}:{p_prof.account_name}"
                        if d_key not in seen_ids:
                            seen_ids.add(d_key)
                            profiles.append(p_prof)

                product = build_product_from_dict(payload.get("product") or {})
                stage2 = build_stage2_from_dict(payload.get("stage2") or {})
                shelf_probe = CRAWLER.probe_ecommerce_shelves(product.product_name, product.category)
                matrix_budget = payload.get("matrix_total_budget_rmb")
                matrix_budget_val = float(matrix_budget) if (matrix_budget is not None and str(matrix_budget).strip() != "") else None

                matrix_res = ENGINE.compute_multi_account_matrix(
                    accounts=profiles,
                    product=product,
                    stage2_input=stage2,
                    shelf_probe=shelf_probe,
                    matrix_total_budget_rmb=matrix_budget_val,
                )
                self._send_json(_alias_matrix_rows(matrix_res))
                return

            if path == "/api/agents/analyze":
                stage2_res = payload.get("stage2_result")
                if not stage2_res:
                    # Run quick stage2 calculation first
                    profile = CRAWLER.fetch_account_profile(
                        account_url=payload.get("account_url") or "xhs_medical_skincare_kol",
                        custom_overrides=payload.get("account_overrides") or {},
                        use_marvis_live=False,
                    )
                    product = build_product_from_dict(payload.get("product") or {})
                    stage2 = build_stage2_from_dict(payload.get("stage2") or {})
                    shelf_probe = CRAWLER.probe_ecommerce_shelves(product.product_name, product.category)
                    stage2_res = ENGINE.compute_stage2_enhanced(profile, product, stage2, shelf_probe)
                council = AGENT_HUB.run_collaborative_diagnosis(
                    stage2_result=stage2_res,
                    selected_providers=payload.get("providers"),
                    custom_deepseek_key=payload.get("deepseek_api_key"),
                    enable_live_llm=bool(payload.get("enable_live_llm", True)),
                )
                self._send_json(council)
                return

            if path == "/api/monitor/add":
                detail = MONITOR.add_watch_target(
                    account_url=payload.get("account_url") or "https://www.xiaohongshu.com/user/profile/64a8b91c000000001203d9f1",
                    product_name=payload.get("product_name") or "科复佳医用透明质酸钠修复贴",
                    selling_price_rmb=_coerce_like(118.0, payload.get("selling_price_rmb"), "selling_price_rmb"),
                    campaign_budget_rmb=_coerce_like(18500.0, payload.get("campaign_budget_rmb"), "campaign_budget_rmb"),
                    interval_seconds=_coerce_like(3600, payload.get("interval_seconds"), "interval_seconds"),
                    use_marvis_live=bool(payload.get("use_marvis_live", True)),
                )
                self._send_json({"success": True, "detail": detail, "monitoring": _enrich_monitor_state(MONITOR.list_all_targets())})
                return

            if path == "/api/monitor/poll":
                target_id = str(payload.get("target_id") or "").strip()
                if not target_id:
                    raise ApiError("Missing required field 'target_id'", status=400)
                detail = MONITOR.poll_target_now(
                    target_id=target_id,
                    use_marvis_live=bool(payload.get("use_marvis_live", True)),
                )
                if isinstance(detail, dict) and detail.get("error"):
                    raise ApiError(str(detail["error"]), status=404)
                self._send_json({"success": True, "detail": detail, "monitoring": _enrich_monitor_state(MONITOR.list_all_targets())})
                return

            if path == "/api/monitor/simulate24h":
                target_id = str(payload.get("target_id") or "").strip()
                if not target_id:
                    raise ApiError("Missing required field 'target_id'", status=400)
                hours = _coerce_like(12, payload.get("hours"), "hours")
                scenario = payload.get("scenario") or "viral_breakout"
                detail = MONITOR.simulate_hourly_trajectory(target_id=target_id, hours=hours, scenario=scenario)
                if isinstance(detail, dict) and detail.get("error"):
                    raise ApiError(str(detail["error"]), status=404)
                self._send_json({"success": True, "detail": detail, "monitoring": _enrich_monitor_state(MONITOR.list_all_targets())})
                return

            if path == "/api/monitor/remove":
                target_id = str(payload.get("target_id") or "").strip()
                if not target_id:
                    raise ApiError("Missing required field 'target_id'", status=400)
                mon = _enrich_monitor_state(MONITOR.remove_target(target_id=target_id))
                self._send_json({"success": True, "monitoring": mon})
                return

            if path == "/api/simulate/sensitivity":
                base_stage2 = payload.get("stage2_result")
                if not base_stage2:
                    raise ApiError("缺少基线测算数据 / stage2_result is required for sensitivity simulation", status=400)
                b_delta = float(payload.get("budget_delta_pct") or 0.0)
                p_delta = float(payload.get("price_delta_pct") or 0.0)
                r_delta = float(payload.get("repeat_delta_pct") or 0.0)
                sim_res = compute_sensitivity_matrix(
                    base_stage2_res=base_stage2,
                    budget_delta_pct=b_delta,
                    price_delta_pct=p_delta,
                    repeat_delta_pct=r_delta,
                )
                self._send_json({"success": True, "simulation": sim_res})
                return

            if path == "/api/export/csv":
                export_type = str(payload.get("type") or "stage2")
                data = payload.get("data") or {}
                csv_text = generate_csv_from_data(export_type, data)
                self._send_json({
                    "success": True,
                    "filename": f"via54SocialROI_{export_type}_export.csv",
                    "csv_content": csv_text,
                })
                return

            if path == "/api/export/json":
                export_type = str(payload.get("type") or "stage2")
                data = payload.get("data") or {}
                json_str = json.dumps(data, indent=2, ensure_ascii=False)
                self._send_json({
                    "success": True,
                    "filename": f"via54SocialROI_{export_type}_export.json",
                    "json_content": json_str,
                })
                return

            self._send_json({"error": f"Unknown POST endpoint: {path}"}, status=404)
        except SandboxValidationError as val_err:
            self._send_json({
                "success": False,
                "error": str(val_err),
            }, status=val_err.status)
        except ApiError as api_err:
            self._send_json({
                "success": False,
                "error": str(api_err),
            }, status=api_err.status)
        except (ValueError, TypeError) as val_err:
            self._send_json({
                "success": False,
                "error": f"Invalid parameter value: {val_err}",
            }, status=400)
        except Exception as exc:
            traceback.print_exc()
            self._send_json({
                "success": False,
                "error": f"Internal server error: {exc}",
            }, status=500)


def run_server(host: str = "127.0.0.1", port: int = 8765) -> None:
    server = ThreadingHTTPServer((host, port), CalculatorRequestHandler)
    print(f"================================================================================")
    print(f"Omni-Channel Social Media ROI & GEO Calculation Workbench Running!")
    print(f"全平台社媒推广影响力、电商回搜、GEO与ROI综合测算工作台已启动: http://{host}:{port}")
    print(f"Default Crawler: Marvis (agent-browser TCP Daemon & CDP Bridge)")
    print(f"================================================================================")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    port_arg = int(os.environ.get("PORT", "8765"))
    if len(sys.argv) > 1:
        try:
            port_arg = int(sys.argv[1])
        except ValueError:
            pass
    run_server(port=port_arg)
