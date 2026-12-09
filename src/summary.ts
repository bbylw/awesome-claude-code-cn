import summaryData from './generated/summary.json'
import type { Summary, ResourceRow } from './data'

const summary = summaryData as unknown as Summary

export function getSummary(): Summary {
  return summary
}

export function buildLatest(count = 6): ResourceRow[] {
  return summary.latest.slice(0, count)
}
