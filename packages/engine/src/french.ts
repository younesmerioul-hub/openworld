// French, the third language (a fork's addition): a table from the English of a text to its French, set once by the
// page and by the worker (each holds its own copy). A text with no row stays in English.

import type { Text } from './types.ts'

let table: Record<string, string> = {}

/** Hand the French rows over (`locales/fr.json`: English → French). */
export function useFrench(rows: Record<string, string>): void {
  table = rows
}

/** Whether a French table has been handed over. */
export function hasFrench(): boolean {
  for (const _ in table) return true
  return false
}

/** The French of an English string, if the table has it (the string itself, trimmed, is the key). */
export function frenchOf(en: string): string | undefined {
  const own = table[en]
  if (own !== undefined) return own
  const trimmed = en.trim()
  return trimmed !== en ? table[trimmed] : undefined
}

/** The French source of a text: its own `fr`, else the table's row for its English. */
export function frSource(t: Text | undefined): string | undefined {
  if (t === undefined) return undefined
  if (typeof t === 'string') return frenchOf(t)
  return t.fr?.trim() ? t.fr : frenchOf(t.en)
}
