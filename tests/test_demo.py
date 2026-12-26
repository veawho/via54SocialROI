# -*- coding: utf-8 -*-
"""
via54SocialROI — Public Open-Core Architecture & MCP / CLI Test Suite
验证开源架构演示引擎 (Open-Core Demo)、CLI 命令行、以及 MCP Server 工具协议
"""

from __future__ import annotations

import os
import subprocess
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from core.demo_engine import (
    DemoAgentHub,
    DemoHourlyMonitor,
    DemoMultiModalIngestor,
    DemoPromotionEngine,
    DemoSocialCrawler,
    generate_bilingual_markdown_report,
    generate_smart_stage2_from_product,
    compute_geo_bench_9_strategies,
    compute_adstock_decay_curve,
    compute_sensitivity_matrix,
)
from core.schemas import ProductInput, Stage2ContentInput
from mcp_server import MCP_TOOLS, handle_tool_call


class TestVia54SocialROIOpenCoreDemo(unittest.TestCase):
    def setUp(self) -> None:
        self.crawler = DemoSocialCrawler()
        self.engine = DemoPromotionEngine()
        self.ingestor = DemoMultiModalIngestor(self.crawler)
        self.agent_hub = DemoAgentHub(self.crawler)
        self.monitor = DemoHourlyMonitor(self.crawler, self.engine)

    def test_01_demo_crawler_and_profiles(self) -> None:
        prof = self.crawler.fetch_account_profile("xhs_medical_skincare_kol")
        self.assertEqual(prof.platform, "xiaohongshu")
        self.assertGreater(prof.followers, 10000)
        self.assertGreaterEqual(len(prof.recent_posts), 3)

    def test_02_stage1_and_stage2_monotonic_lift(self) -> None:
        prof = self.crawler.fetch_account_profile("xhs_medical_skincare_kol")
        prod = ProductInput(
            product_name="科复佳医用透明质酸钠修复贴 (Demo)",
            brand_name="科复佳",
            category="医疗器械/医用敷料",
            selling_price_rmb=118.0,
            campaign_budget_rmb=18500.0,
            core_selling_points=["国家二类医疗器械认证", "大小分子透明质酸复配"],
        )
        s1 = self.engine.compute_stage1_baseline(prof, prod)
        gen = generate_smart_stage2_from_product(prof, prod)
        s2_in = Stage2ContentInput(
            topics_hashtags=gen["topics"],
            campaign_theme=gen["campaign_theme"],
            script_content=gen["script_content"],
        )
        s2 = self.engine.compute_stage2_enhanced(prof, prod, s2_in)

        self.assertGreater(
            s2["enhanced_influence_effect"]["expected_views"],
            s1["influence_effect"]["expected_views"],
        )
        self.assertGreater(
            s2["enhanced_ecommerce_search_lift_effect"]["total_cross_platform_search_uv"],
            s1["ecommerce_search_lift_effect"]["total_cross_platform_search_uv"],
        )
        self.assertEqual(len(s2["geo_effect"]["ai_engines_breakdown"]), 8)
        md = generate_bilingual_markdown_report(s2)
        self.assertIn("via54SocialROI", md)

    def test_03_multi_account_matrix_portfolio(self) -> None:
        accounts = [
            self.crawler.fetch_account_profile("xhs_medical_skincare_kol"),
            self.crawler.fetch_account_profile("douyin_health_otc_kol"),
            self.crawler.fetch_account_profile("bili_hardcore_tech_review"),
            self.crawler.fetch_account_profile("channels_family_wellness_kol"),
        ]
        prod = ProductInput(
            product_name="科复佳医用透明质酸钠修复贴 (Demo)",
            brand_name="科复佳",
            category="医疗器械/医用敷料",
            selling_price_rmb=118.0,
            campaign_budget_rmb=18500.0,
        )
        s2_in = Stage2ContentInput(topics_hashtags=["#医用敷料"], campaign_theme="Demo", script_content="Demo")
        matrix = self.engine.compute_multi_account_matrix(accounts, prod, s2_in, matrix_total_budget_rmb=95000.0)
        self.assertTrue(matrix["success"])
        self.assertEqual(matrix["portfolio_summary"]["account_count"], 4)
        self.assertEqual(matrix["portfolio_summary"]["platform_count"], 4)
        self.assertGreater(matrix["portfolio_summary"]["cross_platform_synergy_multiplier"], 1.1)

    def test_04_mcp_server_tools_protocol(self) -> None:
        self.assertEqual(len(MCP_TOOLS), 4)
        presets = handle_tool_call("social_roi_list_presets", {})
        self.assertIn("presets", presets)

        single = handle_tool_call(
            "social_roi_evaluate_single",
            {"product_name": "科复佳医用透明质酸钠修复贴", "selling_price_rmb": 118.0},
        )
        self.assertGreater(single["expected_views"], 0)
        self.assertGreater(single["omni_gmv_rmb"], 0)

        mat = handle_tool_call(
            "social_roi_evaluate_matrix",
            {"product_name": "科复佳医用透明质酸钠修复贴", "matrix_total_budget_rmb": 95000.0},
        )
        self.assertEqual(mat["portfolio_summary"]["account_count"], 4)

    def test_05_cli_execution_in_forced_open_core_demo_mode(self) -> None:
        env = dict(os.environ)
        env["VIA54_FORCE_DEMO_MODE"] = "1"
        proc = subprocess.run(
            [sys.executable, str(REPO_ROOT / "cli.py"), "--info"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            env=env,
            check=True,
        )
        self.assertIn("OPEN_CORE_DEMO", proc.stdout)
        self.assertIn("腾讯 Marvis", proc.stdout)

    def test_06_skill_and_plugin_morphology_and_no_proprietary_leak(self) -> None:
        import json

        # 1. Verify zero proprietary core files exist in public Trial repo
        forbidden = [
            "private_core",
            "models_core.py",
            "marvis_crawler.py",
            "multimodal_ingest.py",
            "agent_hub.py",
            "hourly_monitor.py",
            "report_generator.py",
        ]
        for fname in forbidden:
            self.assertFalse(
                (REPO_ROOT / fname).exists(),
                f"Proprietary file/folder '{fname}' must not exist in public Trial repository",
            )

        # 2. Verify Skill & Plugin manifests exist and parse cleanly
        self.assertTrue((REPO_ROOT / "skills" / "via54-socialroi" / "SKILL.md").exists())
        self.assertTrue((REPO_ROOT / "skills" / "via54socialroi" / "SKILL.md").exists())
        self.assertTrue((REPO_ROOT / "plugin" / "index.js").exists())
        self.assertTrue((REPO_ROOT / "plugin" / "index.d.ts").exists())

        pkg = json.loads((REPO_ROOT / "package.json").read_text(encoding="utf-8"))
        self.assertEqual(pkg["name"], "@via54/plugin-social-roi")

        plugin_meta = json.loads((REPO_ROOT / "plugin.json").read_text(encoding="utf-8"))
        self.assertIn("mcpServers", plugin_meta)

    def test_07_v26_input_sanitization_and_booking_feasibility(self) -> None:
        prof = self.crawler.fetch_account_profile("xhs_medical_skincare_kol")
        prod_bad = ProductInput(
            product_name="无品牌测试单品",
            brand_name="",
            selling_price_rmb=-25.0,
            campaign_budget_rmb=1.0,
        )
        smart = generate_smart_stage2_from_product(prof, prod_bad)
        s2_in = Stage2ContentInput(
            topics_hashtags=smart["topics"],
            campaign_theme=smart["campaign_theme"],
            script_content=smart["script_content"],
        )
        s2 = self.engine.compute_stage2_enhanced(prof, prod_bad, s2_in)
        self.assertGreater(s2["roi_and_unit_economics"]["omni_channel_gmv_attribution"]["omni_total_gmv_rmb"], 0)
        self.assertLess(s2["roi_and_unit_economics"]["roi_and_profitability"]["omni_channel_roas"], 50.0)
        self.assertTrue(s2["model_diagnostics"]["input_warnings"])

    def test_08_agent_era_5_assets_and_11day_half_life(self) -> None:
        prof = self.crawler.fetch_account_profile("xhs_medical_skincare_kol")
        prod = ProductInput(
            product_name="科复佳医用透明质酸钠修复贴 (Demo)",
            brand_name="科复佳",
            category="医疗器械/医用敷料",
            selling_price_rmb=118.0,
            campaign_budget_rmb=18500.0,
        )
        s2_in = Stage2ContentInput(topics_hashtags=["#医用敷料"], campaign_theme="Demo", script_content="Demo")
        s2 = self.engine.compute_stage2_enhanced(prof, prod, s2_in)
        geo = s2["geo_effect"]
        self.assertIn("agent_era_5_assets", geo)
        self.assertIn("ai_citation_half_life_dynamics", geo)
        self.assertEqual(geo["ai_citation_half_life_dynamics"]["median_half_life_days"], 11.0)
        self.assertEqual(geo["agent_era_5_assets"]["composite_asset_score_100"], 85.0)

    def test_09_brand_stature_and_schulte_confidence_intervals(self) -> None:
        from core.demo_engine import classify_brand_stature, BrandStatureTier
        t1 = classify_brand_stature("欧莱雅复颜抗皱紧致日霜", "护肤")
        t2 = classify_brand_stature("科复佳医用透明质酸钠修复贴", "医疗器械")
        t3 = classify_brand_stature("普通无名测试白牌产品", "日化")

        self.assertEqual(t1["tier"], BrandStatureTier.TIER1_HOUSEHOLD.value)
        self.assertEqual(t1["baseline_ai_presence_rate"], 0.73)
        self.assertEqual(t2["tier"], BrandStatureTier.TIER2_ESTABLISHED.value)
        self.assertEqual(t2["baseline_ai_presence_rate"], 0.44)
        self.assertEqual(t3["tier"], BrandStatureTier.TIER3_NICHE_EMERGING.value)
        self.assertEqual(t3["baseline_ai_presence_rate"], 0.11)

        prof = self.crawler.fetch_account_profile("xhs_medical_skincare_kol")
        prod = ProductInput(
            product_name="科复佳医用透明质酸钠修复贴 (Demo)",
            brand_name="科复佳",
            category="医疗器械/医用敷料",
            selling_price_rmb=118.0,
            campaign_budget_rmb=18500.0,
        )
        s2_in = Stage2ContentInput(topics_hashtags=["#医用敷料"], campaign_theme="Demo", script_content="Demo")
        s2 = self.engine.compute_stage2_enhanced(prof, prod, s2_in)
        geo = s2["geo_effect"]
        self.assertIn("brand_stature_prior", geo)
        self.assertEqual(geo["brand_stature_prior"]["tier"], BrandStatureTier.TIER2_ESTABLISHED.value)

        engs = geo["ai_engines_breakdown"]
        self.assertEqual(len(engs), 8)
        for e in engs:
            self.assertIn("som_p10_pct", e)
            self.assertIn("som_p50_pct", e)
            self.assertIn("som_p90_pct", e)
            self.assertLessEqual(e["som_p10_pct"], e["som_p50_pct"])
            self.assertLessEqual(e["som_p50_pct"], e["som_p90_pct"])

    def test_10_mckinsey_cdj_and_pocket_price_waterfall(self) -> None:
        prof = self.crawler.fetch_account_profile("xhs_medical_skincare_kol")
        prod = ProductInput(
            product_name="科复佳医用透明质酸钠修复贴 (Demo)",
            brand_name="科复佳",
            category="医疗器械/医用敷料",
            selling_price_rmb=118.0,
            campaign_budget_rmb=18500.0,
        )
        s2_in = Stage2ContentInput(topics_hashtags=["#医用敷料"], campaign_theme="Demo", script_content="Demo")
        s2 = self.engine.compute_stage2_enhanced(prof, prod, s2_in)

        self.assertIn("consumer_decision_journey", s2)
        cdj = s2["consumer_decision_journey"]["stages"]
        self.assertIn("1_initial_consideration", cdj)
        self.assertIn("2_active_evaluation", cdj)
        self.assertIn("3_moment_of_purchase", cdj)
        self.assertIn("4_postpurchase_loyalty_loop", cdj)

        self.assertIn("mckinsey_pocket_price_waterfall", s2)
        ppw = s2["mckinsey_pocket_price_waterfall"]
        self.assertIn("mckinsey_1pct_pricing_leverage", ppw)
        self.assertGreater(ppw["mckinsey_1pct_pricing_leverage"]["operating_profit_lift_from_1pct_price_increase_pct"], 0)

    def test_11_kdd2024_geo_bench_9_strategies_and_meridian_adstock(self) -> None:
        script = "【核心结论】根据《中华皮肤科杂志》临床指南，科复佳医用修复贴（国械注准2023214XXXX）连续敷用72小时泛红面积下降42.6%，TEWL降低35.8%。"
        b9 = compute_geo_bench_9_strategies(script, brand_name="科复佳", product_name="修复贴")
        self.assertEqual(len(b9["strategies"]), 9)
        self.assertGreater(b9["composite_geo_bench_score"], 0)
        self.assertIn("framework", b9)

        curve = compute_adstock_decay_curve(peak_lift=50000.0, half_life_days=11.0, duration_days=30)
        self.assertEqual(curve["duration_days"], 30)
        self.assertEqual(len(curve["timeseries"]), 30)
        self.assertAlmostEqual(curve["timeseries"][10]["retention_pct"], 50.0, delta=2.0)

    def test_12_interactive_sensitivity_and_csv_export(self) -> None:
        prof = self.crawler.fetch_account_profile("xhs_medical_skincare_kol")
        prod = ProductInput(product_name="科复佳", brand_name="科复佳", category="皮肤", selling_price_rmb=118.0)
        s2_in = Stage2ContentInput(topics_hashtags=["#医用敷料"], campaign_theme="Demo", script_content="Demo")
        s2 = self.engine.compute_stage2_enhanced(prof, prod, s2_in)

        sim = compute_sensitivity_matrix(s2, budget_delta_pct=25.0, price_delta_pct=10.0, repeat_delta_pct=5.0)
        self.assertIn("simulated_financials", sim)
        fin = sim["simulated_financials"]
        self.assertGreater(fin["simulated_orders"], 0)
        self.assertGreater(fin["total_lifetime_gmv_rmb"], fin["simulated_gmv_rmb"])

        from server import generate_csv_from_data
        csv_text = generate_csv_from_data("stage2", {"result": s2, "timestamp": "2026-11-04"})
        self.assertTrue(csv_text.startswith("\ufeff"))
        self.assertIn("via54SocialROI", csv_text)
        self.assertIn("麦肯锡口袋价格瀑布", csv_text)

    def test_13_global_social_platforms_and_url_detectors(self) -> None:
        from core.demo_engine import detect_platform_from_url, GLOBAL_PLATFORMS
        self.assertEqual(detect_platform_from_url("https://www.tiktok.com/@sarahglows"), "tiktok")
        self.assertEqual(detect_platform_from_url("https://www.youtube.com/@davetechedc"), "youtube")
        self.assertEqual(detect_platform_from_url("https://www.instagram.com/drelena"), "instagram")
        self.assertEqual(detect_platform_from_url("https://www.facebook.com/wellness_demo"), "facebook")
        self.assertEqual(detect_platform_from_url("https://x.com/alexchen_tech"), "x_twitter")
        self.assertEqual(detect_platform_from_url("https://twitter.com/alexchen_tech"), "x_twitter")
        self.assertEqual(len(GLOBAL_PLATFORMS), 5)

    def test_14_cross_border_dtc_waterfall_and_global_geo(self) -> None:
        from core.demo_engine import (
            calculate_3pl_shipping_usd,
            compute_cross_border_dtc_waterfall,
            compute_global_geo_and_schema_readiness,
        )
        self.assertEqual(calculate_3pl_shipping_usd(250.0), 6.50)
        self.assertEqual(calculate_3pl_shipping_usd(500.0), 9.00)
        self.assertEqual(calculate_3pl_shipping_usd(850.0), 13.20)

        dtc = compute_cross_border_dtc_waterfall(orders=350, aov_usd=29.99, cogs_usd=5.40, ad_spend_usd=3500.0)
        self.assertIn("metrics_usd", dtc)
        self.assertIn("metrics_rmb_equivalent", dtc)
        self.assertGreater(dtc["metrics_usd"]["gross_gmv_usd"], 10000.0)
        self.assertGreater(dtc["metrics_usd"]["ltv_to_cac_ratio"], 1.0)

        script = (
            "Kefujia Cica Barrier Serum ($29.99) is FDA registered for post-procedure recovery. "
            "How to use? Apply 3 drops daily. According to clinical consensus and Reddit community reviews, it reduces redness."
        )
        geo = compute_global_geo_and_schema_readiness(script, "Kefujia", "Cica Serum")
        self.assertIn("schema_org_readiness", geo)
        self.assertIn("global_4_ai_som_projection", geo)
        self.assertGreater(geo["composite_global_geo_score"], 60.0)

    def test_15_global_presets_and_matrix(self) -> None:
        from server import PRESET_SCENARIOS
        self.assertIn("tiktok_kefujia_global", PRESET_SCENARIOS)
        self.assertIn("youtube_anker_global", PRESET_SCENARIOS)

        tt_scenario = PRESET_SCENARIOS["tiktok_kefujia_global"]
        prof = self.crawler.fetch_account_profile(tt_scenario["account_url"])
        self.assertEqual(prof.platform, "tiktok")
        prod = ProductInput(**tt_scenario["product"])
        s1 = self.engine.compute_stage1_baseline(prof, prod)
        self.assertIn("google_trends", s1["index_lift_effect"]["platforms"])
        self.assertIn("shopify_dtc", s1["ecommerce_search_lift_effect"]["channels"])

        s2_in = Stage2ContentInput(**tt_scenario["stage2"])
        s2 = self.engine.compute_stage2_enhanced(prof, prod, s2_in)
        self.assertIn("cross_border_dtc_waterfall", s2)
        self.assertIn("global_geo_and_schema", s2)

    def test_16_subpath_relative_api_and_health_endpoint(self) -> None:
        import http.client
        import json
        import re
        import threading
        from http.server import ThreadingHTTPServer
        from server import CalculatorRequestHandler

        static_dir = REPO_ROOT / "static"
        html = (static_dir / "index.html").read_text(encoding="utf-8")
        bad_abs = re.findall(r"fetch\(\s*['\"`]/api/", html)
        self.assertEqual(bad_abs, [], f"Found non-subpath-safe root-relative fetch calls: {bad_abs}")
        bad_static = re.findall(r"['\"`]/static/", html)
        self.assertEqual(bad_static, [], f"Found non-subpath-safe /static/ links: {bad_static}")

        js_files = list((static_dir / "js").rglob("*.js"))
        self.assertEqual(len(js_files), 18)

        srv = ThreadingHTTPServer(("127.0.0.1", 0), CalculatorRequestHandler)
        port = srv.server_port
        t = threading.Thread(target=srv.serve_forever, daemon=True)
        t.start()
        try:
            conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
            conn.request("HEAD", "/")
            resp_head = conn.getresponse()
            resp_head.read()
            self.assertEqual(resp_head.status, 200)
            self.assertIn("text/html", resp_head.getheader("Content-Type", ""))

            for asset_path, expected_mime in (
                ("/static/css/tokens.css", "text/css"),
                ("/static/js/app.js", "application/javascript"),
            ):
                conn.request("GET", asset_path)
                resp_asset = conn.getresponse()
                resp_asset.read()
                self.assertEqual(resp_asset.status, 200)
                self.assertIn(expected_mime, resp_asset.getheader("Content-Type", ""))

            for health_path in ("/health", "/api/health"):
                conn.request("GET", health_path)
                resp_health = conn.getresponse()
                body = resp_health.read().decode("utf-8")
                self.assertEqual(resp_health.status, 200)
                parsed = json.loads(body)
                self.assertEqual(parsed.get("status"), "ok")
                self.assertEqual(parsed.get("version"), "4.0.0")
            conn.close()
        finally:
            srv.shutdown()
            srv.server_close()

    def test_17_v4_modular_sandbox_endpoints(self) -> None:
        import http.client
        import json
        import threading
        from http.server import ThreadingHTTPServer
        from server import CalculatorRequestHandler

        srv = ThreadingHTTPServer(("127.0.0.1", 0), CalculatorRequestHandler)
        port = srv.server_port
        t = threading.Thread(target=srv.serve_forever, daemon=True)
        t.start()
        try:
            conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)

            def req_json(method: str, path: str, body_obj: Any = None) -> tuple[int, dict]:
                headers = {}
                body = None
                if body_obj is not None:
                    headers["Content-Type"] = "application/json"
                    body = json.dumps(body_obj)
                conn.request(method, path, body=body, headers=headers)
                resp = conn.getresponse()
                raw = resp.read().decode("utf-8")
                return resp.status, json.loads(raw)

            st, mods = req_json("GET", "/api/modules")
            self.assertEqual(st, 200)
            self.assertEqual(mods.get("enabled_modules"), ["roi_monitor", "content_studio", "geo_suite"])

            for get_ep in ("/api/config", "/api/crawler/audit", "/api/backtest/summary", "/api/geo/eo_taxonomy"):
                gst, gdata = req_json("GET", get_ep)
                self.assertEqual(gst, 200, f"GET {get_ep} failed")
                self.assertTrue(gdata.get("success", True))

            st, fc = req_json("POST", "/api/backtest/forecast", {
                "channel": "xiaohongshu",
                "product_name": "DemoTest",
                "budget_rmb": 10000,
                "predicted_orders": 100,
                "predicted_gmv_rmb": 30000,
            })
            self.assertEqual(st, 200)
            fid = fc["forecast"]["forecast_id"]

            st, act = req_json("POST", "/api/backtest/actual", {
                "forecast_id": fid,
                "actual_orders": 95,
                "actual_gmv_rmb": 28500,
            })
            self.assertEqual(st, 200)
            self.assertEqual(act["record"]["actual_orders"], 95)

            st, comp = req_json("POST", "/api/content/compliance/audit", {
                "script_text": "100%有效 根治敏感肌",
                "brand_name": "科复佳",
                "product_name": "修复贴",
            })
            self.assertEqual(st, 200)
            self.assertGreaterEqual(len(comp["compliance"]["detected_violations"]), 1)

            st, acct = req_json("POST", "/api/content/account/evaluate", {
                "account_url": "xhs_medical_skincare_kol",
                "brand_name": "科复佳",
                "product_name": "科复佳医用修复贴",
                "draft_script": "100%有效 根治",
            })
            self.assertEqual(st, 200)
            self.assertIn("scorecard", acct)
            self.assertIn("revised_content_package", acct)

            st, gpkg = req_json("POST", "/api/geo/standalone", {
                "brand_name": "科复佳",
                "product_name": "医用修复贴",
                "content_text": "临床观察72小时泛红下降42.6%",
            })
            self.assertEqual(st, 200)
            self.assertEqual(len(gpkg["stage1_diagnosis"]["engines"]), 8)

            st, hist = req_json("GET", "/api/geo/history?limit=5")
            self.assertEqual(st, 200)
            self.assertGreaterEqual(len(hist["history"]), 1)

            st, sch = req_json("POST", "/api/geo/schema_check", {
                "brand_name": "Kefujia",
                "product_name": "Cica Serum",
                "content_text": "FAQ: $29.99 clinical study",
            })
            self.assertEqual(st, 200)
            self.assertIn("global_geo_readiness", sch)

            st, eo = req_json("POST", "/api/geo/eo_full", {
                "brand_name": "科复佳",
                "product_name": "医用修复贴",
                "industry": "healthcare_medical",
                "aov_usd": 75.0,
                "content_text": "【核心结论】临床测试72小时舒缓泛红，适用敏肌术后护理，不适用开放性创面。",
            })
            self.assertEqual(st, 200)
            self.assertIsNone(eo["layers"]["gmo"]["checks"]["autonomous_purchase_willingness_pct"])

            st_bad1, _ = req_json("POST", "/api/geo/eo_full", {"industry": "unknown_xyz"})
            self.assertEqual(st_bad1, 422)
            st_bad2, _ = req_json("POST", "/api/geo/eo_full", {"industry": "healthcare_medical", "aov_usd": "NaN"})
            self.assertEqual(st_bad2, 422)

            st_add, add_res = req_json("POST", "/api/monitor/add", {
                "account_url": "xhs_medical_skincare_kol",
                "product_name": "DeleteTest",
                "use_marvis_live": False,
            })
            self.assertEqual(st_add, 200)
            del_id = add_res["monitoring"]["targets"][-1]["target"]["target_id"]
            st_del, _ = req_json("DELETE", f"/api/monitor/target/{del_id}")
            self.assertEqual(st_del, 200)

            conn.close()
        finally:
            srv.shutdown()
            srv.server_close()

    def test_18_2026_geo_crawlers_indexnow_and_ghost_citation(self) -> None:
        from core.demo_engine import compute_global_geo_and_schema_readiness
        from core.demo_v4_modules import evaluate_all_eo_sandbox

        script = "Kefujia Cica Serum ($29.99) clinical study shows 42% redness reduction. FAQ: safe for sensitive skin?"
        gg = compute_global_geo_and_schema_readiness(script, "Kefujia", "Cica Serum")
        self.assertIn("ai_crawler_policy_2026", gg)
        pol = gg["ai_crawler_policy_2026"]
        self.assertIn("Claude-SearchBot", pol["ai_search"])
        self.assertIn("Claude-User", pol["ai_user_agent"])
        self.assertIn("Perplexity-User", pol["ai_user_agent"])
        self.assertIn("ghost_citation_guard", gg)
        self.assertTrue(gg["ghost_citation_guard"]["brand_anchored_in_lead"])
        self.assertEqual(gg["ghost_citation_guard"]["status"], "ANCHORED")

        b9 = compute_geo_bench_9_strategies(script, "Kefujia", "Cica Serum")
        self.assertIn("ghost_citation_audit", b9)
        self.assertTrue(b9["ghost_citation_audit"]["brand_anchored_in_lead"])

        eo_ok = evaluate_all_eo_sandbox({
            "brand_name": "Kefujia",
            "product_name": "Cica Serum",
            "industry": "healthcare_medical",
            "content_text": script,
        })
        self.assertIn("checks", eo_ok["layers"]["seo"])
        self.assertIn("ghost_citation_guard", eo_ok["layers"]["geo"])
        self.assertEqual(eo_ok["layers"]["geo"]["ghost_citation_guard"]["status"], "ANCHORED")

        eo_pen = evaluate_all_eo_sandbox({
            "brand_name": "Kefujia",
            "product_name": "Cica Serum",
            "industry": "healthcare_medical",
            "content_text": "Clinical study shows redness reduction without brand in opening.",
            "has_indexnow": False,
            "has_clean_i18n_subdir": False,
            "og_image_is_raster": False,
        })
        self.assertLess(eo_pen["layers"]["seo"]["score_100"], eo_ok["layers"]["seo"]["score_100"])
        self.assertEqual(eo_pen["layers"]["geo"]["ghost_citation_guard"]["status"], "GHOST_RISK")


if __name__ == "__main__":
    unittest.main(verbosity=2)
