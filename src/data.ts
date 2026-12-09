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

export interface CategorySummary {
  name: string
  cnName: string
  slug: string
  count: number
}

export interface Summary {
  total: number
  categories: CategorySummary[]
  latest: ResourceRow[]
}

export function sectionCount(section: CategorySection): number {
  return (
    section.resources.length +
    section.subcategories.reduce((n, s) => n + s.resources.length, 0) +
    section.extraSubcategories.reduce((n, s) => n + s.resources.length, 0)
  )
}
