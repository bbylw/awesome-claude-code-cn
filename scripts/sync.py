#!/usr/bin/env python3
"""Sync upstream (hesreallyhim/awesome-claude-code) into this CN repo.

Source of truth in upstream:
  - THE_RESOURCES_TABLE_NEW.csv  (rows, Active=TRUE only)
  - config.yaml                  (category / sub-category order)
  - README.md                    (template header/footer we keep, English)

This script:
  1. Copies upstream README.md verbatim to README_UPSTREAM.md (reference).
  2. Copies the CSV + config.yaml to data/ (the site reads these at build time).
  3. Copies assets/*.svg ticker images to assets/ and public/assets/.
  4. Copies README_ALTERNATIVES/*.md (archival snapshots) verbatim.
  5. Copies upstream LICENSE (CC BY-NC-ND 4.0) to LICENSE.
  6. Regenerates the Chinese README.md from the *same* CSV+config,
     with Chinese section headings / blurbs and shields.io badges
     (same logic as upstream's awesome-list-entry-formatter.py).

Run after `bash scripts/sync-upstream.sh` (or with a local clone at /tmp/up/repo),
or standalone with UPSTREAM_DIR env var / --upstream <path>.
"""

from __future__ import annotations

import csv
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# CN headings / labels. Keys are upstream English category names.
CN_CATEGORY = {
    "Start Here": "从这里开始",
    "From Anthropic": "来自 Anthropic",
    "Documentation, Knowledge & Learning": "文档、知识与学习",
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
    "Agent Orchestration": "代理编排",
    "Skills": "技能",
    "Memory & Context Persistence": "记忆与上下文持久化",
    "Observability & Monitoring": "可观测性与监控",
    "Configuration": "配置",
    "Testing": "测试",
    "Linting": "代码检查",
    "Multi-Purpose": "多用途",
    "Lists & Collections": "列表与合集",
}
CN_SUBCATEGORY = {
    "Obsidian": "Obsidian",
    "Data Visualization": "数据可视化",
    "Ralph Wiggum": "Ralph Wiggum",
    "Dynamic Workflows": "动态工作流",
    "SDLC": "软件开发生命周期（SDLC）",
    "Session Monitors": "会话监控",
    "Usage & Cost": "用量与成本",
    "Observability": "可观测性",
}
ATTR_LABEL = "归属"


def slugify(name: str) -> str:
    # GitHub anchor: lowercase, drop punctuation (incl. CJK punctuation), spaces -> hyphens, keep unicode letters.
    s = name.lower()
    s = re.sub(r"[^\w\s-]", "", s, flags=re.UNICODE)
    return re.sub(r"\s+", "-", s.strip())


def parse_github(link: str):
    m = re.match(r"https?://(?:www\.)?github\.com/([^/]+)/([^/]+?)(?:\.git)?(?:[/?#].*)?$", (link or "").strip())
    if not m:
        return None
    owner, repo = m.group(1), m.group(2)
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", owner) or not re.fullmatch(r"[A-Za-z0-9_.-]+", repo):
        return None
    return owner, repo


BADGE_STYLE = "style=flat-square&labelColor=2b2b2b&color=6b6b6b"
BADGE_SPECS = [
    ("created", "https://img.shields.io/github/created-at/{o}/{r}"),
    ("last-commit", "https://img.shields.io/github/last-commit/{o}/{r}"),
    ("license", "https://img.shields.io/github/license/{o}/{r}"),
    ("stars", "https://img.shields.io/github/stars/{o}/{r}"),
]


def badges(owner: str, repo: str) -> str:
    parts = [f'<img src="{tmpl.format(o=owner, r=repo)}?{BADGE_STYLE}" alt="{alt}">' for alt, tmpl in BADGE_SPECS]
    return "&nbsp;&nbsp;".join(parts)


def md_text(s: str) -> str:
    return (s or "").replace("<", "&lt;").replace(">", "&gt;")


ZH: dict[str, str] = {}


def load_translations() -> None:
    global ZH
    p = ROOT / "data" / "zh.json"
    if p.exists():
        ZH = json.loads(p.read_text(encoding="utf-8"))


def format_entry(row: dict) -> str:
    name = md_text((row.get("Display Name") or "").strip())
    link = ((row.get("Link") or "").strip()).replace("<", "%3C").replace(">", "%3E")
    desc = md_text((row.get("Description") or "").strip())
    zh = ZH.get((row.get("ID") or "").strip(), "")
    if zh:
        desc = zh
    author_name = md_text((row.get("Author Name") or "").strip())
    author_link = ((row.get("Author Link") or "").strip()).replace("<", "%3C").replace(">", "%3E")
    author = f"[{author_name}]({author_link})" if author_name and author_link else author_name
    by = f" by {author}" if author else ""
    dash = f" - {desc}" if desc else ""
    bullet = f"- [{name}]({link}){by}{dash}"
    parsed = parse_github(link)
    if not parsed:
        return bullet
    return f"{bullet}  \n{badges(*parsed)}"


def load_config(path: Path):
    try:
        import yaml  # type: ignore
    except ImportError:
        yaml = None
    if yaml is not None:
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        cats = []
        for raw in data.get("categories") or []:
            subs = []
            for s in raw.get("subcategories") or []:
                subs.append(s if isinstance(s, str) else s.get("name", ""))
            cats.append({"name": raw.get("name", "") if isinstance(raw, dict) else raw, "subcategories": subs})
        return cats
    # Fallback: tiny parser for the exact upstream shape.
    cats, cur = [], None
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r'\s{2}-\s*name:\s*"?([^"]+)"?\s*$', line)
        if m:
            cur = {"name": m.group(1).strip(), "subcategories": []}
            cats.append(cur)
            continue
        m2 = re.match(r'\s{6}-\s*name:\s*"?([^"]+)"?\s*$', line)
        if m2 and cur is not None:
            cur["subcategories"].append(m2.group(1).strip())
    return cats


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
    load_translations()
    missing_zh = [r.get("ID") for r in rows if (r.get("ID") or "").strip() not in ZH]
    if missing_zh:
        print(f"WARNING: {len(missing_zh)} entries have no Chinese translation in data/zh.json: {missing_zh[:10]}", file=sys.stderr)
    config = load_config(ROOT / "data" / "config.yaml")
    cats = {c["name"]: c for c in config}
    # fail-closed like upstream: unknown category aborts
    unknown = sorted({r["Category"] for r in rows if r["Category"] not in cats})
    if unknown:
        print(f"ERROR: categories not in config.yaml: {unknown}", file=sys.stderr)
        return 1

    by_cat: dict[str, list[dict]] = {}
    for r in rows:
        by_cat.setdefault(r["Category"], []).append(r)
    for lst in by_cat.values():
        lst.sort(key=lambda r: (r.get("Display Name") or "").lower())

    total = len(rows)
    lines: list[str] = []
    lines += [
        "<!-- GENERATED FILE: do not edit directly. Run: pnpm run sync -->",
        "",
        '<h3 align="center">选择您喜欢的风格:</h3>',
        '<p align="center">',
        '<a href="README_ALTERNATIVES/README_AWESOME.md"><img src="https://raw.githubusercontent.com/hesreallyhim/awesome-claude-code/main/assets/badge-style-awesome.svg" alt="Awesome" height="28"></a>',
        '<a href="README_ALTERNATIVES/README_EXTRA.md"><img src="https://raw.githubusercontent.com/hesreallyhim/awesome-claude-code/main/assets/badge-style-extra.svg" alt="Extra" height="28"></a>',
        '<a href="README_ALTERNATIVES/README_CLASSIC.md"><img src="https://raw.githubusercontent.com/hesreallyhim/awesome-claude-code/main/assets/badge-style-classic.svg" alt="Classic" height="28"></a>',
        '<a href="README_ALTERNATIVES/README_FLAT_ALL_AZ.md"><img src="https://raw.githubusercontent.com/hesreallyhim/awesome-claude-code/main/assets/badge-style-flat.svg" alt="Flat" height="28"></a>',
        "</p>",
        "",
        '<p align="center"><picture><img src="https://raw.githubusercontent.com/hesreallyhim/awesome-claude-code/main/assets/awesome-claude-code-banner.png" alt="Awesome Claude Code" width="600"></picture></p>',
        "",
        "# Awesome Claude Code",
        "",
        "[![Awesome](https://awesome.re/badge.svg)](https://awesome.re)",
        "",
        "> 一个精心策划的技能、代理、插件、钩子和其他令人惊叹的工具列表，用于增强您的 [Claude Code](https://code.claude.com/docs/) 工作流程。",
        "",
        f"> 数据同步自上游 [hesreallyhim/awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code)：`THE_RESOURCES_TABLE_NEW.csv` + `config.yaml` 中 {total} 个活跃条目。英文原文见 [README_UPSTREAM.md](README_UPSTREAM.md)。",
        "",
        "## 目录",
        "",
    ]
    ordered = [c["name"] for c in config if c["name"] in by_cat]
    for name in ordered:
        cn = CN_CATEGORY.get(name, name)
        lines.append(f"- [{cn}](#{slugify(cn)})")
        for sub in cats[name]["subcategories"]:
            if any(r.get("Sub-Category") == sub for r in by_cat[name]):
                lines.append(f"  - [{CN_SUBCATEGORY.get(sub, sub)}](#{slugify(CN_SUBCATEGORY.get(sub, sub))})")
        extra = sorted({r.get("Sub-Category") for r in by_cat[name] if r.get("Sub-Category") and r.get("Sub-Category") not in cats[name]["subcategories"]})
        for sub in extra:
            lines.append(f"  - [{CN_SUBCATEGORY.get(sub, sub)}](#{slugify(CN_SUBCATEGORY.get(sub, sub))})")
    lines += ["", "## 最新添加", ""]
    latest = sorted([r for r in rows if (r.get("Date Added") or "").strip()], key=lambda r: ((r.get("Date Added") or ""), (r.get("Display Name") or "").casefold()), reverse=True)[:6]
    for r in latest:
        lines.append(format_entry(r))
        lines.append("")
    for name in ordered:
        cn = CN_CATEGORY.get(name, name)
        lines += [f"## {cn}", "", f"<small>{ATTR_LABEL}：{name}（共 {len(by_cat[name])} 项）</small>", ""]
        direct = [r for r in by_cat[name] if not (r.get("Sub-Category") or "").strip()]
        for r in direct:
            lines.append(format_entry(r)); lines.append("")
        for sub in cats[name]["subcategories"]:
            sub_rows = [r for r in by_cat[name] if r.get("Sub-Category") == sub]
            if not sub_rows:
                continue
            lines += [f"### {CN_SUBCATEGORY.get(sub, sub)}", "", f"<small>{ATTR_LABEL}：{sub}（{name}）</small>", ""]
            for r in sub_rows:
                lines.append(format_entry(r)); lines.append("")
        extra = sorted({r.get("Sub-Category") for r in by_cat[name] if r.get("Sub-Category") and r.get("Sub-Category") not in cats[name]["subcategories"]})
        for sub in extra:
            sub_rows = [r for r in by_cat[name] if r.get("Sub-Category") == sub]
            lines += [f"### {CN_SUBCATEGORY.get(sub, sub)}", "", f"<small>{ATTR_LABEL}：{sub}（{name}）</small>", ""]
            for r in sub_rows:
                lines.append(format_entry(r)); lines.append("")
        lines.append("<br>")
        lines.append("")
    lines += [
        "---",
        "",
        "## 许可",
        "",
        "上游列表采用 Creative Commons CC BY-NC-ND 4.0 许可，见 [LICENSE](LICENSE)。各条目归其各自作者所有。",
        "",
    ]
    (ROOT / "README.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"synced {total} active rows, {len(ordered)} categories -> README.md")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
