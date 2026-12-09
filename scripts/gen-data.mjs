// Build-time data generation: parse upstream CSV + config + zh.json once,
// emit small JSON files the pages import. Landing only needs the summary;
// docs needs every section. Run automatically as part of `pnpm run build`.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const CN_CATEGORY = {
  'Start Here': '从这里开始',
  'From Anthropic': '来自 Anthropic',
  'Documentation, Knowledge & Learning': '文档、知识与学习',
  'Open Source Contribution & Maintenance': '开源贡献与维护',
  'Research & Scientific Inquiry': '研究与科学探究',
  'Providers, Runtime & Integration Infrastructure': '提供商、运行时与集成基础设施',
  'Remote Control, Notifications & Voice I/O': '远程控制、通知与语音输入输出',
  'Alternative Clients': '替代客户端',
  'Status Lines': '状态栏',
  Mods: '改造与定制',
  'Design & UI/UX': '设计与 UI/UX',
  'Writing & Prose Quality': '写作与文笔质量',
  'Creative Media': '创意媒体',
  'Infrastructure & DevOps': '基础设施与 DevOps',
  Security: '安全',
  'Agent Orchestration': '智能体编排',
  Skills: '技能',
  'Memory & Context Persistence': '记忆与上下文持久化',
  'Observability & Monitoring': '可观测性与监控',
  Configuration: '配置',
  Testing: '测试',
  Linting: '代码检查',
  'Multi-Purpose': '多用途',
  'Lists & Collections': '列表与合集',
}
const CN_SUBCATEGORY = {
  Obsidian: 'Obsidian',
  'Data Visualization': '数据可视化',
  'Ralph Wiggum': 'Ralph Wiggum',
  'Dynamic Workflows': '动态工作流',
  SDLC: 'SDLC',
  'Session Monitors': '会话监控',
  'Usage & Cost': '用量与成本',
  Observability: '可观测性',
}

const slugify = (name) =>
  name.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-')

// Only allow web-safe URL schemes from upstream data.
const safeUrl = (u) => (/^(https?:\/\/|mailto:)/i.test(u ?? '') ? u : '')

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === ',') { row.push(field); field = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(field); field = ''; rows.push(row); row = []
    } else field += ch
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row) }
  const clean = rows.filter((r) => r.some((c) => c.trim() !== ''))
  if (clean.length === 0) return []
  const header = clean[0].map((h) => h.trim())
  return clean.slice(1).map((r) => {
    const obj = {}
    header.forEach((h, idx) => { obj[h] = (r[idx] ?? '').trim() })
    return obj
  })
}

function parseConfig(text) {
  const categories = []
  let current = null
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*-\s*name:\s*"?(.*?)"?\s*$/)
    if (/^\s{2}-\s*name:/.test(line)) {
      current = { name: (m?.[1] ?? '').trim(), subcategories: [] }
      categories.push(current)
      continue
    }
    if (/^\s{6}-\s*name:/.test(line) && current) current.subcategories.push((m?.[1] ?? '').trim())
  }
  return categories.filter((c) => c.name)
}

const csvText = readFileSync(new URL('../data/THE_RESOURCES_TABLE_NEW.csv', import.meta.url), 'utf8')
const configText = readFileSync(new URL('../data/config.yaml', import.meta.url), 'utf8')
const zhMap = JSON.parse(readFileSync(new URL('../data/zh.json', import.meta.url), 'utf8'))

const rows = parseCsv(csvText)
  .filter((r) => (r['Active'] ?? '').toUpperCase() === 'TRUE')
  .map((r) => {
    const id = r['ID'] ?? ''
    return {
      id,
      name: r['Display Name'] ?? '',
      category: r['Category'] ?? '',
      categoryCn: CN_CATEGORY[r['Category'] ?? ''] ?? (r['Category'] ?? ''),
      subcategory: r['Sub-Category'] ?? '',
      subcategoryCn: CN_SUBCATEGORY[r['Sub-Category'] ?? ''] ?? (r['Sub-Category'] ?? ''),
      link: safeUrl(r['Link'] ?? ''),
      authorName: r['Author Name'] ?? '',
      authorLink: safeUrl(r['Author Link'] ?? ''),
      active: true,
      dateAdded: r['Date Added'] ?? '',
      description: zhMap[id]?.trim() || (r['Description'] ?? ''),
    }
  })

const config = parseConfig(configText)
const byCategory = new Map()
for (const r of rows) {
  const list = byCategory.get(r.category) ?? []
  list.push(r)
  byCategory.set(r.category, list)
}
const orderedNames = config.map((c) => c.name)
for (const name of byCategory.keys()) if (!orderedNames.includes(name)) orderedNames.push(name)

const countOf = (s) =>
  s.resources.length +
  s.subcategories.reduce((n, x) => n + x.resources.length, 0) +
  s.extraSubcategories.reduce((n, x) => n + x.resources.length, 0)

const sections = orderedNames
  .filter((name) => (byCategory.get(name) ?? []).length > 0)
  .map((name) => {
    const declared = config.find((c) => c.name === name)?.subcategories ?? []
    const all = (byCategory.get(name) ?? []).slice().sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
    const mk = (subName) => ({
      name: subName,
      cnName: CN_SUBCATEGORY[subName] ?? subName,
      resources: all.filter((r) => r.subcategory === subName),
    })
    const declaredSet = new Set(declared)
    const extraNames = [...new Set(all.map((r) => r.subcategory).filter((s) => s && !declaredSet.has(s)))]
    return {
      name,
      cnName: CN_CATEGORY[name] ?? name,
      slug: slugify(name),
      resources: all.filter((r) => !r.subcategory),
      subcategories: declared.map(mk),
      extraSubcategories: extraNames.map(mk),
    }
  })
  .filter((s) => s.resources.length > 0 || s.subcategories.some((x) => x.resources.length > 0) || s.extraSubcategories.length > 0)

const latest = rows
  .filter((r) => r.dateAdded)
  .slice()
  .sort((a, b) => {
    const byDate = b.dateAdded.localeCompare(a.dateAdded)
    return byDate !== 0 ? byDate : b.name.toLowerCase().localeCompare(a.name.toLowerCase())
  })
  .slice(0, 6)

mkdirSync(new URL('./generated', import.meta.url).pathname.replace('/scripts/generated', '/src/generated'), { recursive: true })
const outDir = new URL('../src/generated/', import.meta.url)
writeFileSync(new URL('resources.json', outDir), JSON.stringify({ sections }))
writeFileSync(
  new URL('summary.json', outDir),
  JSON.stringify({
    total: rows.length,
    categories: sections.map((s) => ({ name: s.name, cnName: s.cnName, slug: s.slug, count: countOf(s) })),
    latest,
  }),
)
console.log(`gen-data: ${rows.length} rows, ${sections.length} categories, latest ${latest.length}`)
