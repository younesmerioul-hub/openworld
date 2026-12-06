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
  return (trimmed !== en ? table[trimmed] : undefined) ?? composedFrench(trimmed) ?? dashedFrench(trimmed)
}

/** A place's name in parts ("Holy City — Market — A Shop"): each part from the table, kept in order. */
function dashedFrench(en: string): string | undefined {
  if (!en.includes(' — ')) return undefined
  const parts = en.split(' — ')
  const fr = parts.map((p) => frenchOf(p) ?? p) // a part with no row (a village's own name) is kept as it is
  return fr.some((p, i) => p !== parts[i]) ? fr.join(' — ') : undefined
}

/** The French source of a text: its own `fr`, else the table's row for its English. */
export function frSource(t: Text | undefined): string | undefined {
  if (t === undefined) return undefined
  if (typeof t === 'string') return frenchOf(t)
  return t.fr?.trim() ? t.fr : frenchOf(t.en)
}

// ---------------------------------------------------------------- made things' names
// A made thing's English name is put together (content items.ts, engine recipes.ts `madeOf`): a quality, a material,
// a region's line, the kind, an element ("Fine Steel Sword of Storms"). French puts the kind first and the rest after it
// ("Épée en acier de belle facture des Tempêtes"), each part from the table or these words.

const QUALITY_FR: Record<string, string> = { Crude: 'de facture grossière', Fine: 'de belle facture', Masterwork: 'de maître', Vowbound: 'du serment', Stigmatic: 'stigmatique' }
const MATERIAL_FR: Record<string, string> = {
  Bone: 'en os', Bronze: 'en bronze', Clay: 'en terre cuite', Cloth: 'en tissu', Crystal: 'en cristal', Glass: 'en verre', Golden: 'en or', Iron: 'en fer', Leather: 'en cuir',
  Mithril: 'en mithril', Obsidian: 'en obsidienne', Ringsteel: 'en acier annelé', Silk: 'en soie', Silver: 'en argent', Steel: 'en acier', Stone: 'en pierre', Wooden: 'en bois',
}
const LINE_FR: Record<string, string> = { Frostfang: 'de Crocgivre', Redmarch: 'de Marcherouge', Vale: 'du Val', Fenland: 'des Marais', Highland: 'des Hautes-Terres', Hallowed: 'de la Cité sainte' }
const ELEMENT_EN = ['of Embers', 'of Tides', 'of Frost', 'of Storms', 'of Gales', 'of Stone']

/** The French of a made thing's put-together name, if every part of it is known. */
export function composedFrench(en: string, lookup: (s: string) => string | undefined = (s) => table[s]): string | undefined {
  let rest = en.trim()
  const parts: string[] = []
  let element: string | undefined
  const el = ELEMENT_EN.find((e) => rest.endsWith(` ${e}`))
  if (el) {
    element = lookup(el)
    if (!element) return undefined
    rest = rest.slice(0, -el.length - 1)
  }
  const first = (words: Record<string, string>) => {
    const w = rest.split(' ')[0]
    if (rest.includes(' ') && words[w]) {
      rest = rest.slice(w.length + 1)
      return words[w]
    }
    return undefined
  }
  const quality = first(QUALITY_FR)
  const material = first(MATERIAL_FR)
  const line = first(LINE_FR)
  if (!quality && !material && !line && !element) return undefined
  const base = lookup(rest)
  if (!base) return undefined
  parts.push(base)
  for (const p of [material, line, quality, element]) if (p) parts.push(p)
  return parts.join(' ')
}
