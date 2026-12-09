#!/usr/bin/env python3
"""Sync upstream (hesreallyhim/awesome-claude-code) into this CN repo.

README.md is a Chinese translation of the upstream README.md.
This script does not add its own text to README.md. It keeps the
upstream structure, links, images, and badges. It translates only:
  - the two intro paragraphs at the top,
  - headings and table-of-contents labels (anchors follow the headings),
  - entry descriptions, taken from data/zh.json by CSV ID.

Other sync steps (data/, assets/, README_ALTERNATIVES/, LICENSE,
README_UPSTREAM.md) are unchanged from before.
"""

from __future__ import annotations

import csv
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

HEADINGS = {
    "The Claude Code Ticker - A Sample of Claude Code Projects Around GitHub": "Claude Code 跑马灯 - GitHub 上 Claude Code 项目示例",
    "Recently Added": "最新添加",
    "Table of Contents": "目录",
    "Start Here": "从这里开始",
    "From Anthropic": "来自 Anthropic",
    "Documentation, Knowledge & Learning": "文档、知识与学习",
    "Obsidian": "Obsidian",
    "Data Visualization": "数据可视化",
    "Open Source Contribution & Maintenance": "开源贡献与维护",
    "Research & Scientific Inquiry": "研究与科学探究",
    "Providers, Runtime & Integration Infrastructure": "提供商、运行时与集成基础设施",
    "Remote Control, Notifications & Voice I/O": "远程控制、通知与语音输入输出",
    "Alternative Clients": "替代客户端",
    "Status Lines": "状态栏",
    "Mods": "改造与定制",
    "Design & UI/UX": "设计与 UI/UX",
    "Writing & Prose Quality": "写作与文笔质量",
    "Creative Media": "创意媒体",
    "Infrastructure & DevOps": "基础设施与 DevOps",
    "Security": "安全",
    "Agent Orchestration": "智能体编排",
    "Ralph Wiggum": "Ralph Wiggum",
    "Dynamic Workflows": "动态工作流",
    "SDLC": "SDLC",
    "Skills": "技能",
    "Memory & Context Persistence": "记忆与上下文持久化",
    "Observability & Monitoring": "可观测性与监控",
    "Session Monitors": "会话监控",
    "Usage & Cost": "用量与成本",
    "Observability": "可观测性",
    "Configuration": "配置",
    "Testing": "测试",
    "Linting": "代码检查",
    "Multi-Purpose": "多用途",
    "Lists & Collections": "列表与合集",
}

INTRO = {
    "_A hand-picked collection of the finest of resources for the most awesome of agents, [Claude Code](https://code.claude.com/docs/), the undisputed champion of coding companions, from the unstoppable team at [Anthropic PBC](https://github.com/anthropics/claude-code). A delectable showcase of top tier skills, ambidextrous agents, scintillating status lines, top notch developer tooling, and also we have plugins. Suitable for beginners and veterans, with an emphasis on code quality, security, and originality._": "_精选最顶级资源的合集，献给最厉害的智能体 [Claude Code](https://code.claude.com/docs/)，它来自 [Anthropic PBC](https://github.com/anthropics/claude-code) 这个势不可挡的团队，是无可争议的编码伙伴冠军。这里有顶级技能、双手灵活的智能体、闪亮的状态栏、一流的开发者工具，还有插件。适合初学者也适合老手，强调代码质量、安全与原创性。_",
    'The current iteration of the list, such as you see it today, was launched with the express intent to highlight resources that were _not_ on the last iteration, and in particular to make selections from the list of recommendations. However, this is only temporary - resources will continue to be added over the coming weeks, and "legacy" resources will be migrated to the new format. So, if you had been featured on the list before, and you don\'t see your project now, that\'s the reason why - "legacy" resources that are still maintained and awesome will be added back in soon - _and_, in the meantime, they are also preserved (but will not be updated) in the [README_ALTERNATIVES](README_ALTERNATIVES/) directory.': '本期列表的推出目的很明确：突出上一期没有的资源，尤其从推荐列表中做挑选。不过这只是暂时的，未来几周还会继续添加资源，「遗留」资源会迁到新格式。所以如果你以前上过榜、现在没看到你的项目，原因就在这里：仍在维护且优秀的「遗留」资源很快会加回来，并且在此期间也会保存在 [README_ALTERNATIVES](README_ALTERNATIVES/) 目录中（但不再更新）。',
}

# Upstream README escapes some characters in these descriptions.
EXTRA_DESC = {
    "A mirror of the Anthropic&copy; PBC documentation site for Claude/Code, but with bonus features like full-text search and query-time updates - up-to-the-minute, fully-indexed information so that Claude Code can read about itself.": "Anthropic&copy; PBC 文档站（Claude/Code）的镜像，但加了全文搜索和查询时更新等额外功能：信息最新且完全索引，让 Claude Code 能读关于自己的资料。",
    "A plugin that makes Claude a persistent D&D 5e Dungeon Master: real-RNG dice, combat and condition tracking, 2014/2024 rulesets, PDF module import with enforced story beats, campaign state that survives context compaction, and an optional TV/phone display companion for in-person play.": "让 Claude 成为持久 D&D 5e 地城主的插件：真实 RNG 掷骰、战斗和状态追踪、2014/2024 规则集、PDF 模组导入并强制剧情节拍、战役状态在上下文压缩后保留，并可选电视/手机显示伴侣供线下游玩。",
    "Ultra-fast token &amp; cost tracker for LLM Token Usage (e.g. Claude Code)": "超快的 LLM Token 用量追踪器（例如 Claude Code）工具。",
    "A mature MCP server (plus a 33-endpoint REST API) that drives Google NotebookLM for citation-backed Q&amp;A and full Studio generation (audio, video, infographics, reports), with multi-account TOTP re-auth. Notably well-maintained and security-attentive — batch-tested on overnight 1,000-question runs, with a documented changelog that includes patching a transitive XSS advisory.": "成熟的 MCP 服务器（另有 33 个端点的 REST API），驱动 Google NotebookLM 做带引用的问答和完整 Studio 生成（音频、视频、信息图、报告），支持多账号 TOTP 重新登录。维护良好且重视安全：有隔夜 1000 问批量测试，更新日志还记录了传递性 XSS 漏洞的修补。",
    "A Claude Code development harness that enables reliable high-quality development through an autonomous Plan -&gt; Work -&gt; Review cycle. Well documented and includes an Output Style.": "Claude Code 开发框架，通过自主的计划→工作→审查循环实现可靠高质量开发。文档完善，包含 Output Style。",
    "One local, searchable index of your AI coding-agent history Claude Code, Codex, Cursor, Gemini &amp; more. Keyword + semantic search, MCP server, CLI &amp; VS Code extension.": "本地可搜索的 AI 编程智能体历史索引：Claude Code、Codex、Cursor、Gemini 等。关键词加语义搜索，MCP 服务器、CLI 和 VS Code 扩展。",
    "Open-source unified usage dashboard for Claude — track tokens, quota, costs across Claude Code, claude.ai &amp; API in one panel. 开源 Claude 全平台用量监控面板，聚合 Claude Code / claude.ai / API 数据，适用于 Pro/Max 订阅用户与开发者。https://dyp23yngrtumg.ok.kimi.link": "开源统一用量仪表盘（Claude）：在一个面板追踪 Claude Code、claude.ai 与 API 的 token、配额、成本。开源 Claude 全平台用量监控面板，聚合 Claude Code / claude.ai / API 数据，适用于 Pro/Max 订阅用户与开发者。https://dyp23yngrtumg.ok.kimi.link",
    "The prettiest statusline for Claude Code — pure bash, never blocks your prompt. Usage quota, context window, git status &amp; more.": "Claude Code 最有颜值的状态栏：纯 bash，永不阻塞提示符。含用量配额、上下文窗口、git 状态等。",
}


def slugify(name: str) -> str:
    s = name.lower()
    s = re.sub(r"[^\w\s-]", "", s, flags=re.UNICODE)
    return re.sub(r"\s+", "-", s.strip())


def translate_readme(upstream_text: str, desc_map: dict[str, str]) -> str:
    out: list[str] = []
    for line in upstream_text.splitlines():
        if line in INTRO:
            out.append(INTRO[line])
            continue
        m = re.match(r"^(#{1,6})\s+(.*?)\s*$", line)
        if m and m.group(2) in HEADINGS:
            out.append(f"{m.group(1)} {HEADINGS[m.group(2)]}")
            continue
        m = re.match(r"^(\s*- \[)(.+?)\]\(#.+?\)\s*$", line)
        if m and m.group(2) in HEADINGS:
            cn = HEADINGS[m.group(2)]
            out.append(f"{m.group(1)}{cn}](#{slugify(cn)})")
            continue
        if line.startswith("- ["):
            mb = re.search(r" by \[[^\]]+\]\([^)]*\) - ", line)
            if mb:
                desc = line[mb.end():]
                trail = "  " if desc.endswith("  ") else ""
                core = desc.rstrip()
                if core in EXTRA_DESC:
                    out.append(line[: mb.end()] + EXTRA_DESC[core] + trail)
                    continue
                if core in desc_map:
                    out.append(line[: mb.end()] + desc_map[core] + trail)
                    continue
            else:
                m2 = re.match(r"^(- \[[^\]]+\]\([^)]+\) - )(.*?)$", line)
                if m2:
                    desc, trail = m2.group(2), ""
                    core = desc.rstrip()
                    if desc.endswith("  "):
                        trail, core = "  ", core
                    if core in EXTRA_DESC:
                        out.append(m2.group(1) + EXTRA_DESC[core] + trail)
                        continue
                    if core in desc_map:
                        out.append(m2.group(1) + desc_map[core] + trail)
                        continue
        out.append(line)
    return "\n".join(out) + "\n"


def main() -> int:
    upstream = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/up/repo")
    if not (upstream / "THE_RESOURCES_TABLE_NEW.csv").exists():
        print(f"upstream not found at {upstream}; pass path or run scripts/sync-upstream.sh", file=sys.stderr)
        return 1

    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "README_ALTERNATIVES").mkdir(exist_ok=True)
    (ROOT / "assets").mkdir(exist_ok=True)
    (ROOT / "public" / "assets").mkdir(parents=True, exist_ok=True)

    shutil.copy2(upstream / "THE_RESOURCES_TABLE_NEW.csv", ROOT / "data" / "THE_RESOURCES_TABLE_NEW.csv")
    shutil.copy2(upstream / "config.yaml", ROOT / "data" / "config.yaml")
    shutil.copy2(upstream / "README.md", ROOT / "README_UPSTREAM.md")
    shutil.copy2(upstream / "LICENSE", ROOT / "LICENSE")
    for f in (upstream / "README_ALTERNATIVES").glob("*.md"):
        shutil.copy2(f, ROOT / "README_ALTERNATIVES" / f.name)
    for name in ("repo-ticker.svg", "recently-added.svg", "recently-added-light.svg", "awesome-claude-code-banner.png"):
        src = upstream / "assets" / name
        if src.exists():
            shutil.copy2(src, ROOT / "assets" / name)
            if name.endswith(".svg"):
                shutil.copy2(src, ROOT / "public" / "assets" / name)

    with open(ROOT / "data" / "THE_RESOURCES_TABLE_NEW.csv", encoding="utf-8", newline="") as fh:
        rows = [r for r in csv.DictReader(fh) if (r.get("Active") or "").strip().upper() == "TRUE"]
    zh_path = ROOT / "data" / "zh.json"
    zh = json.loads(zh_path.read_text(encoding="utf-8")) if zh_path.exists() else {}
    missing = [r.get("ID") for r in rows if (r.get("ID") or "").strip() not in zh]
    if missing:
        print(f"WARNING: {len(missing)} entries have no Chinese translation in data/zh.json: {missing[:10]}", file=sys.stderr)
    desc_map = {(r.get("Description") or "").strip(): zh[r["ID"]] for r in rows if (r.get("Description") or "").strip() and r.get("ID") in zh}

    upstream_text = (upstream / "README.md").read_text(encoding="utf-8")
    (ROOT / "README.md").write_text(translate_readme(upstream_text, desc_map), encoding="utf-8")
    print(f"translated upstream README ({len(desc_map)} descriptions) -> README.md")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
