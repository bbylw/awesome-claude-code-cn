import csvText from '../data/THE_RESOURCES_TABLE_NEW.csv?raw'
import configText from '../data/config.yaml?raw'
import zhDescriptions from '../data/zh.json'

export interface ResourceRow {
  id: string
  name: string
  category: string
  categoryCn: string
  subcategory: string
  subcategoryCn: string
  link: string
  authorName: string
  authorLink: string
  active: boolean
  dateAdded: string
  description: string
}

export interface Subcategory {
  name: string
  cnName: string
  resources: ResourceRow[]
}

export interface CategorySection {
  name: string
  cnName: string
  slug: string
  resources: ResourceRow[]
  subcategories: Subcategory[]
  extraSubcategories: Subcategory[]
}

/** Chinese headings, same wording as the translated README.md. */
export const CN_CATEGORY: Record<string, string> = {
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

export const CN_SUBCATEGORY: Record<string, string> = {
  Obsidian: 'Obsidian',
  'Data Visualization': '数据可视化',
  'Ralph Wiggum': 'Ralph Wiggum',
  'Dynamic Workflows': '动态工作流',
  SDLC: 'SDLC',
  'Session Monitors': '会话监控',
  'Usage & Cost': '用量与成本',
  Observability: '可观测性',
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
}

/** Minimal CSV parser: handles quoted fields, "" escapes, commas and newlines inside quotes. */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(field)
      field = ''
      rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  const clean = rows.filter((r) => r.some((c) => c.trim() !== ''))
  if (clean.length === 0) return []
  const header = clean[0].map((h) => h.trim())
  return clean.slice(1).map((r) => {
    const obj: Record<string, string> = {}
    header.forEach((h, idx) => {
      obj[h] = (r[idx] ?? '').trim()
    })
    return obj
  })
}

interface ConfigCategory {
  name: string
  subcategories: string[]
}

/** Minimal parser for upstream data/config.yaml category order (name + subcategories only). */
function parseConfig(text: string): ConfigCategory[] {
  const categories: ConfigCategory[] = []
  let current: ConfigCategory | null = null
  for (const line of text.split(/\r?\n/)) {
    const catMatch = line.match(/^\s*-\s*name:\s*"?(.*?)"?\s*$/)
    if (/^\s{2}-\s*name:/.test(line)) {
      current = { name: (catMatch?.[1] ?? '').trim(), subcategories: [] }
      categories.push(current)
      continue
    }
    if (/^\s{6}-\s*name:/.test(line) && current) {
      current.subcategories.push((catMatch?.[1] ?? '').trim())
    }
  }
  return categories.filter((c) => c.name)
}

const zhMap = zhDescriptions as Record<string, string>

let cachedRows: ResourceRow[] | null = null

function loadRows(): ResourceRow[] {
  if (cachedRows) return cachedRows
  cachedRows = parseCsv(csvText)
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
        link: r['Link'] ?? '',
        authorName: r['Author Name'] ?? '',
        authorLink: r['Author Link'] ?? '',
        active: true,
        dateAdded: r['Date Added'] ?? '',
        // 中文描述优先（与中文 README 同源 data/zh.json），缺译时回退英文原文。
        description: zhMap[id]?.trim() || (r['Description'] ?? ''),
      }
    })
  return cachedRows
}

export function buildSections(): CategorySection[] {
  const rows = loadRows()
  const config = parseConfig(configText)
  const byCategory = new Map<string, ResourceRow[]>()
  for (const r of rows) {
    const list = byCategory.get(r.category) ?? []
    list.push(r)
    byCategory.set(r.category, list)
  }
  const orderedNames = config.map((c) => c.name)
  for (const name of byCategory.keys()) {
    if (!orderedNames.includes(name)) orderedNames.push(name)
  }
  return orderedNames
    .filter((name) => (byCategory.get(name) ?? []).length > 0)
    .map((name) => {
      const declared = config.find((c) => c.name === name)?.subcategories ?? []
      const all = (byCategory.get(name) ?? []).slice().sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
      )
      const direct = all.filter((r) => !r.subcategory)
      const subcategories: Subcategory[] = declared.map((subName) => ({
        name: subName,
        cnName: CN_SUBCATEGORY[subName] ?? subName,
        resources: all.filter((r) => r.subcategory === subName),
      }))
      const declaredSet = new Set(declared)
      const extraNames = [...new Set(all.map((r) => r.subcategory).filter((s) => s && !declaredSet.has(s)))]
      const extraSubcategories: Subcategory[] = extraNames.map((subName) => ({
        name: subName,
        cnName: CN_SUBCATEGORY[subName] ?? subName,
        resources: all.filter((r) => r.subcategory === subName),
      }))
      return {
        name,
        cnName: CN_CATEGORY[name] ?? name,
        slug: slugify(name),
        resources: direct,
        subcategories,
        extraSubcategories,
      }
    })
    .filter((s) => s.resources.length > 0 || s.subcategories.some((x) => x.resources.length > 0) || s.extraSubcategories.length > 0)
}

export function buildLatest(count = 6): ResourceRow[] {
  const rows = loadRows().filter((r) => r.dateAdded)
  // Same rule as upstream ticker/generate_recently_added_svg.py:
  // sort by (Date Added, Display Name casefold) descending.
  return rows
    .slice()
    .sort((a, b) => {
      const byDate = b.dateAdded.localeCompare(a.dateAdded)
      if (byDate !== 0) return byDate
      return b.name.toLowerCase().localeCompare(a.name.toLowerCase())
    })
    .slice(0, count)
}

export function totalActive(): number {
  return loadRows().length
}

export function sectionCount(section: CategorySection): number {
  return (
    section.resources.length +
    section.subcategories.reduce((n, s) => n + s.resources.length, 0) +
    section.extraSubcategories.reduce((n, s) => n + s.resources.length, 0)
  )
}
