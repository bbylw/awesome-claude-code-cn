import csvText from '../data/THE_RESOURCES_TABLE_NEW.csv?raw'
import configText from '../data/config.yaml?raw'

export interface ResourceRow {
  id: string
  name: string
  category: string
  subcategory: string
  link: string
  authorName: string
  authorLink: string
  active: boolean
  dateAdded: string
  description: string
}

export interface Subcategory {
  name: string
  resources: ResourceRow[]
}

export interface CategorySection {
  name: string
  slug: string
  resources: ResourceRow[]
  subcategories: Subcategory[]
  extraSubcategories: Subcategory[]
}

function slugify(name: string): string {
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
  let inSub = false
  for (const line of text.split(/\r?\n/)) {
    const catMatch = line.match(/^\s*-\s*name:\s*"?(.*?)"?\s*$/)
    if (/^\s{2}-\s*name:/.test(line)) {
      // category entry
      current = { name: (catMatch?.[1] ?? '').trim(), subcategories: [] }
      categories.push(current)
      inSub = false
      continue
    }
    if (/^\s{6}-\s*name:/.test(line) && current) {
      current.subcategories.push((catMatch?.[1] ?? '').trim())
      inSub = true
      continue
    }
    if (/^\s*subcategories:/.test(line)) inSub = true
    void inSub
  }
  return categories.filter((c) => c.name)
}

function loadRows(): ResourceRow[] {
  return parseCsv(csvText)
    .filter((r) => (r['Active'] ?? '').toUpperCase() === 'TRUE')
    .map((r) => ({
      id: r['ID'] ?? '',
      name: r['Display Name'] ?? '',
      category: r['Category'] ?? '',
      subcategory: r['Sub-Category'] ?? '',
      link: r['Link'] ?? '',
      authorName: r['Author Name'] ?? '',
      authorLink: r['Author Link'] ?? '',
      active: true,
      dateAdded: r['Date Added'] ?? '',
      description: r['Description'] ?? '',
    }))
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
  // Categories in config order; any category present in CSV but missing from
  // config is appended (upstream fail-closed would reject it; we stay lenient).
  const orderedNames = config.map((c) => c.name)
  for (const name of byCategory.keys()) {
    if (!orderedNames.includes(name)) orderedNames.push(name)
  }
  const byName = new Map(rows.map((r) => [r.name, r]))
  void byName
  return orderedNames
    .filter((name) => (byCategory.get(name) ?? []).length > 0 || config.some((c) => c.name === name))
    .map((name) => {
      const declared = config.find((c) => c.name === name)?.subcategories ?? []
      const all = (byCategory.get(name) ?? []).slice().sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
      )
      const direct = all.filter((r) => !r.subcategory)
      const subcategories: Subcategory[] = declared.map((subName) => ({
        name: subName,
        resources: all.filter((r) => r.subcategory === subName),
      }))
      const declaredSet = new Set(declared)
      const extraNames = [...new Set(all.map((r) => r.subcategory).filter((s) => s && !declaredSet.has(s)))]
      const extraSubcategories: Subcategory[] = extraNames.map((subName) => ({
        name: subName,
        resources: all.filter((r) => r.subcategory === subName),
      }))
      return {
        name,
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
