import resourcesData from './generated/resources.json'
import type { CategorySection } from './data'

const allSections = (resourcesData as { sections: CategorySection[] }).sections

export function getSections(): CategorySection[] {
  return allSections
}
