// via54SocialROIPro v4.0.0 — Module 2: Single-Account Content 6-Dim Audit & Revision Studio

import { apiFetch } from "../api/client.js";
import { state } from "../state/store.js";
import {
  downloadTextFile,
  el,
  escapeHtml,
  flashElement,
  fmtNum,
  getVal,
  setVal,
  showToast,
} from "../utils/dom.js";
import { parseCustomPostsText } from "../utils/normalize.js";
import { updateGlobalProvenanceBanner } from "./provenance.js";

const DIM_ITEMS = [
  ["hook_and_title", "1. 标题与前3秒钩子", "Hook & Title"],
  ["structure_and_depth", "2. 正文结构与深度", "Structure"],
  ["engagement_and_stability", "3. 互动粘性与稳定性", "Engagement"],
  ["conversion_and_fit", "4. 转化锚点与契合", "Conversion"],
  ["compliance_safety", "5. 广告法合规安全", "Compliance"],
  ["geo_readiness", "6. AI 引擎 GEO 潜力", "GEO Ready"],
];

function scoreToneClass(score) {
  if (score >= 82) return "text-emerald";
  if (score >= 70) return "text-blue";
  if (score >= 58) return "text-amber";
  return "text-crimson";
}

function priorityBadgeClass(prio) {
  if (prio === "P0") return "badge-rose";
  if (prio === "P1") return "badge-amber";
  return "badge-teal";
}

export function syncAccountAuditFromDomestic(force = false) {
  if (!force && state.accountAuditInitialized) return;
  state.accountAuditInitialized = true;

  if (state.activeView === "global-dtc") {
    setVal("auditAccountUrl", getVal("globalAccountUrl", ""));
    setVal("auditPlatform", getVal("globalPlatformSelect", "tiktok"));
    setVal("auditProductName", getVal("globalProductName", ""));
    setVal("auditBrandName", state.globalPresetBrand || "");
    setVal("auditDraftScript", getVal("globalScriptContent", ""));
    return;
  }

  setVal("auditAccountUrl", getVal("accountUrl", "xhs_medical_skincare_kol"));
  const plat = getVal("platformSelect", "xiaohongshu");
  if (plat && el("auditPlatform")) setVal("auditPlatform", plat);
  setVal("auditProductName", getVal("productName", ""));
  const brand = String(getVal("brandName", "") || "").replace(/\s*\(.*?\)\s*/g, "").trim();
  setVal("auditBrandName", brand);
  setVal("auditDraftTitle", getVal("campaignTheme", ""));
  setVal("auditDraftScript", getVal("scriptContent", ""));
}

function renderAuditSummary(res) {
  const host = el("auditSummaryHost");
  if (!host) return;
  const acct = res.account_summary || {};
  const sc = res.scorecard || {};
  const overall = Number(res.overall_score_100 || 0);
  const fit = res.product_fit;

  const dimsHtml = DIM_ITEMS.map(([k, cn, en]) => {
    const val = Number(sc[k] || 0);
    const pct = Math.min(100, Math.max(0, Math.round(val)));
    return `
      <div class="bar-row">
        <div class="bar-label"><strong>${escapeHtml(cn)}</strong> <span class="text-xs text-muted">${escapeHtml(en)}</span></div>
        <div class="bar-track">
          <svg width="100%" height="14" preserveAspectRatio="none"><rect x="0" y="0" width="${pct}%" height="14" fill="${val >= 75 ? "#10b981" : val >= 62 ? "#f59e0b" : "#f43f5e"}" rx="3"/></svg>
        </div>
        <div class="bar-val ${scoreToneClass(val)}">${val.toFixed(1)} / 100</div>
      </div>
    `;
  }).join("");

  const strengthsHtml = (res.strengths || []).map((s) => `<li class="text-emerald-soft">${escapeHtml(s)}</li>`).join("");
  const weakHtml = (res.weaknesses || []).map((w) => `<li class="text-amber">${escapeHtml(w)}</li>`).join("");

  host.innerHTML = `
    <div class="card border-l-blue">
      <div class="flex-between mb-10">
        <div>
          <span class="stage-badge">${escapeHtml(acct.platform_cn || acct.platform || "")}</span>
          <strong class="text-lg ml-8">${escapeHtml(acct.account_name || "单一账号")}</strong>
          <span class="text-xs text-muted ml-8">粉丝 ${fmtNum(acct.followers)} · 均播 ${fmtNum(acct.avg_views)} · 样本 ${fmtNum(acct.posts_analyzed_count)} 篇</span>
        </div>
        <div class="text-right">
          <span class="stage-badge stage2-badge">${escapeHtml(res.grade || "")}</span>
          <strong class="text-xl ml-8 ${scoreToneClass(overall)}">${overall.toFixed(1)} / 100</strong>
        </div>
      </div>
      <div class="text-sm text-sub mb-10">${escapeHtml(res.verdict_cn || "")}${fit ? ` · 人货契合: <strong>${escapeHtml(fit.fit_grade || "")}</strong>` : ""}</div>
      <div class="mb-10">${dimsHtml}</div>
      <div class="grid-2">
        <div class="surface-inset"><strong class="text-emerald text-sm">✅ 核心优势 / Strengths</strong><ul class="text-sm mt-4">${strengthsHtml}</ul></div>
        <div class="surface-inset"><strong class="text-amber text-sm">⚠️ 优先短板 / Gaps</strong><ul class="text-sm mt-4">${weakHtml}</ul></div>
      </div>
    </div>
  `;
}

function renderAuditRevisions(res) {
  const host = el("auditRevisionsHost");
  if (!host) return;
  const items = res.revision_suggestions || [];
  if (!items.length) {
    host.innerHTML = "";
    return;
  }
  const cardsHtml = items
    .map(
      (r) => `
      <div class="agent-card">
        <div class="flex-between mb-6">
          <div><span class="stage-badge ${priorityBadgeClass(r.priority)}">${escapeHtml(r.priority)}</span> <strong class="ml-8">${escapeHtml(r.dimension_cn)}</strong> <span class="text-xs text-muted">${escapeHtml(r.dimension_en)}</span></div>
          <span class="text-xs text-emerald-soft">${escapeHtml(r.expected_impact_cn)}</span>
        </div>
        <div class="text-sm text-sub mb-4"><strong>诊断:</strong> ${escapeHtml(r.issue_cn)}</div>
        <div class="text-sm text-main mb-6"><strong>修改动作:</strong> ${escapeHtml(r.action_cn)}</div>
        <div class="grid-2">
          <div class="surface-inset text-xs"><strong class="text-rose">改前 Before:</strong> ${escapeHtml(r.before_example)}</div>
          <div class="surface-inset text-xs"><strong class="text-emerald-soft">改后 After:</strong> ${escapeHtml(r.after_example)}</div>
        </div>
      </div>
    `
    )
    .join("");

  host.innerHTML = `
    <div class="card border-l-amber">
      <div class="card-header"><h2>🛠️ 优先级内容修改建议 (P0 红线清零 → P1 钩子/转化 → P2 稳定/GEO)</h2></div>
      ${cardsHtml}
    </div>
  `;
}

function renderRevisedPackage(res) {
  const host = el("auditRevisedPkgHost");
  if (!host) return;
  const pkg = res.revised_content_package;
  if (!pkg) {
    host.innerHTML = "";
    return;
  }
  const sb = pkg.score_before || {};
  const sa = pkg.score_after || {};
  const sd = pkg.score_delta || {};
  const deltaSign = Number(sd.overall || 0) >= 0 ? `+${sd.overall || 0}` : `${sd.overall}`;

  const titlesHtml = (pkg.revised_title_options || [])
    .map((t, idx) => `<li class="text-sm text-sub"><strong>标题 ${idx + 1}:</strong> ${escapeHtml(t)}</li>`)
    .join("");
  const topicsHtml = (pkg.recommended_topics || [])
    .map((t) => `<span class="hint-tag">${escapeHtml(t)}</span>`)
    .join(" ");
  const logHtml = (pkg.change_log || []).map((c) => `<li class="text-xs text-muted">${escapeHtml(c)}</li>`).join("");

  host.innerHTML = `
    <div class="card border-l-emerald">
      <div class="card-header">
        <h2>✨ 自动改写对比与可发布终稿 (${escapeHtml(pkg.target_label_cn || "")})</h2>
        <span class="stage-badge badge-emerald">总分 ${sb.overall ?? 0} → ${sa.overall ?? 0} (${escapeHtml(deltaSign)}) · 违规 ${sb.violations ?? 0} → ${sa.violations ?? 0}</span>
      </div>
      <div class="kpi-grid mb-10">
        <div class="kpi-box"><div class="kpi-title">钩子/标题 (Hook)</div><div class="kpi-val">${sb.hook_title ?? 0} → ${sa.hook_title ?? 0}</div><div class="kpi-sub">Δ ${sd.hook_title ?? 0}</div></div>
        <div class="kpi-box"><div class="kpi-title">结构深度 (Depth)</div><div class="kpi-val">${sb.structure_depth ?? 0} → ${sa.structure_depth ?? 0}</div><div class="kpi-sub">Δ ${sd.structure_depth ?? 0}</div></div>
        <div class="kpi-box"><div class="kpi-title">转化锚点 (CTA)</div><div class="kpi-val">${sb.conversion_anchor ?? 0} → ${sa.conversion_anchor ?? 0}</div><div class="kpi-sub">Δ ${sd.conversion_anchor ?? 0}</div></div>
        <div class="kpi-box"><div class="kpi-title">合规安全 (Safety)</div><div class="kpi-val">${sb.compliance_safety ?? 0} → ${sa.compliance_safety ?? 0}</div><div class="kpi-sub">Δ ${sd.compliance_safety ?? 0}</div></div>
        <div class="kpi-box"><div class="kpi-title">GEO 引用 (GEO)</div><div class="kpi-val">${sb.geo_readiness ?? 0} → ${sa.geo_readiness ?? 0}</div><div class="kpi-sub">Δ ${sd.geo_readiness ?? 0}</div></div>
      </div>
      <div class="grid-2 mb-10">
        <div class="surface-inset">
          <strong class="text-blue-soft text-sm">📌 A/B 备选高点击标题与推荐话题</strong>
          <ul class="mt-4">${titlesHtml}</ul>
          <div class="mt-6">${topicsHtml}</div>
        </div>
        <div class="surface-inset">
          <strong class="text-teal text-sm">📝 本次修改清单 (Change Log)</strong>
          <ul class="mt-4">${logHtml}</ul>
        </div>
      </div>
      <div class="grid-2">
        <div>
          <strong class="text-xs text-rose">原稿 / Original Text</strong>
          <pre class="report-pre mt-4">${escapeHtml(pkg.original_script || "")}</pre>
        </div>
        <div>
          <strong class="text-xs text-emerald-soft">改写终稿 / Ready-to-Publish Revised Script</strong>
          <pre class="report-pre mt-4">${escapeHtml(pkg.revised_script || "")}</pre>
        </div>
      </div>
    </div>
  `;
}

function renderPostAuditTable(res) {
  const host = el("auditPostTableHost");
  if (!host) return;
  const rows = res.post_audits || [];
  if (!rows.length) {
    host.innerHTML = "";
    return;
  }
  host.innerHTML = `
    <div class="card border-l-teal">
      <div class="card-header"><h2>📚 逐篇作品/草稿明细测评与单篇改写建议</h2></div>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>时间/类型</th>
              <th>标题</th>
              <th>总分</th>
              <th>钩子/结构/转化/合规/GEO</th>
              <th>互动率 / 藏赞比</th>
              <th>核心修改建议 &amp; 备选标题</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((p) => {
                const d = p.dimension_scores || {};
                const metrics = p.views > 0
                  ? `${p.engagement_rate_pct ?? "-"}% / ${p.save_to_like_ratio ?? "-"}x (曝光 ${fmtNum(p.views)})`
                  : "待发草稿";
                const sug = (p.post_revision_suggestions || []).slice(0, 2).join("；") || "表现良好，可保留模板";
                const altTitle = (p.rewritten_title_options || [])[0] || "";
                return `
                  <tr>
                    <td><span class="stage-badge">${escapeHtml(p.publish_date)}</span></td>
                    <td><strong>${escapeHtml(p.title)}</strong></td>
                    <td class="font-bold ${scoreToneClass(Number(p.overall_score || 0))}">${p.overall_score}</td>
                    <td class="text-xs">${d.hook_title} / ${d.structure_depth} / ${d.conversion_anchor} / ${d.compliance_safety} / ${d.geo_readiness}</td>
                    <td class="text-xs">${escapeHtml(metrics)}</td>
                    <td class="text-xs">${escapeHtml(sug)}${altTitle ? `<br/><span class="text-emerald-soft">建议标题: ${escapeHtml(altTitle)}</span>` : ""}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export async function runAccountContentAudit() {
  const account_url = String(getVal("auditAccountUrl", "xhs_medical_skincare_kol") || "").trim();
  const platform_override = getVal("auditPlatform", "") || undefined;
  const product_name = String(getVal("auditProductName", "") || "").trim();
  const brand_name = String(getVal("auditBrandName", "") || "").trim();
  const compliance_track = getVal("auditComplianceTrack", "official_compliant");
  const use_marvis_live = Boolean(el("auditUseMarvisLive")?.checked);
  const draft_title = String(getVal("auditDraftTitle", "") || "").trim();
  const draft_script = String(getVal("auditDraftScript", "") || "").trim();
  const custom_posts = parseCustomPostsText(getVal("auditCustomPosts", ""));

  const data = await apiFetch("/api/content/account/evaluate", {
    method: "POST",
    body: JSON.stringify({
      account_url,
      platform_override,
      product_name,
      brand_name,
      compliance_track,
      use_marvis_live,
      draft_title,
      draft_script,
      custom_posts: custom_posts.length ? custom_posts : undefined,
    }),
  });
  state.lastAccountContentAudit = data;
  updateGlobalProvenanceBanner(data.data_provenance);
  renderAuditSummary(data);
  renderAuditRevisions(data);
  renderRevisedPackage(data);
  renderPostAuditTable(data);
  showToast("✅ 模块二：单一账号内容六维测评与改写建议已生成", "ok", 3000);
}

export function applyRevisedDraftToDomestic(switchViewFn) {
  const pkg = state.lastAccountContentAudit && state.lastAccountContentAudit.revised_content_package;
  if (!pkg || !pkg.revised_script) {
    showToast("请先执行一次账号内容测评", "warn");
    return;
  }
  setVal("scriptContent", pkg.revised_script);
  if (Array.isArray(pkg.revised_title_options) && pkg.revised_title_options[0]) {
    setVal("campaignTheme", pkg.revised_title_options[0]);
  }
  if (Array.isArray(pkg.recommended_topics) && pkg.recommended_topics.length) {
    setVal("topicsInput", pkg.recommended_topics.join(" "));
  }
  if (typeof switchViewFn === "function") switchViewFn("domestic-seeding");
  flashElement("scriptContent");
  showToast("✅ 已将改写定稿同步回国内工作台，可直接点击「Stage 2 重算」验证 ROI 提升", "ok", 3500);
}

export function sendRevisedDraftToGeo(switchViewFn) {
  const res = state.lastAccountContentAudit || {};
  const pkg = res.revised_content_package || {};
  const text = pkg.revised_script || String(getVal("auditDraftScript", "") || "").trim();
  if (!text) {
    showToast("暂无可送入 GEO 诊断的内容", "warn");
    return;
  }
  const brand = String(getVal("auditBrandName", "科复佳") || "");
  const prod = String(getVal("auditProductName", "科复佳医用修复贴") || "");
  setVal("geoStandaloneContent", text);
  setVal("geoStandaloneBrand", brand);
  setVal("geoStandaloneProduct", prod);
  setVal("geoLabContent", text);
  setVal("geoLabBrand", brand);
  setVal("geoLabProduct", prod);
  if (typeof switchViewFn === "function") switchViewFn("ai-geo-hub");
  showToast("已将改写定稿送入模块三（GEO 4阶段诊断 + Schema 实验室）", "ok", 3000);
}

export function exportAccountAuditMarkdown() {
  const md = state.lastAccountContentAudit && state.lastAccountContentAudit.markdown_report;
  if (!md) {
    showToast("请先运行一次单一账号内容测评", "warn");
    return;
  }
  downloadTextFile("via54SocialROI_Account_Content_Audit.md", md, "text/markdown;charset=utf-8");
}
