import { mountWindow } from './components/index.ts'
// The dresser's panel (docs/looks.md §5): the character creator over the traveller's own look, opened by a rule's
// `panel: 'restyle'` (the dresser asked, a hand on her mirror). It says her price (the world's `params.restyle`: coin
// and things carried) and whether one has it; kept, the look goes to the worker, which takes the price and makes the
// look one's own. The look edited is one's own, not what is seen: what is worn goes over it as before.

import type { Frame, Look } from '@openworld/engine'
import { game, ontology } from '../game.ts'
import { Creator } from './creator.ts'
import { esc, locale, tx, say3 } from './common.ts'
import type { GamePanel, PanelContext, PanelFactory } from './panels.ts'

class RestylePanel implements GamePanel {
  private creator?: Creator
  private look?: Look
  private sig = ''

  constructor(private ctx: PanelContext) {}

  hide(): void {
    this.creator?.dispose()
    this.creator = undefined
  }

  /** Her price: the coin and the things, each with its name. */
  private price(): { type: string; count: number }[] {
    const p = ontology().params?.restyle
    return [...(p?.coin ? [{ type: game().items.coin, count: p.coin }] : []), ...(p?.needs ?? [])]
  }

  show(f: Frame | undefined): void | false {
    const own = f?.player.look
    if (!f || !own || typeof own !== 'object') return false
    this.creator?.dispose()
    this.look = structuredClone(own)
    this.sig = ''
    this.ctx.host.innerHTML = `<div class="sheet paper rs-sheet">
      <div class="rs-head"><b>${say3('A new look', '改换样子')}</b><span class="rs-price" id="rsPrice"></span><button class="x" id="rsClose">✕</button></div>
      <div id="rsCreator"></div>
      <div class="rs-foot"><span class="rs-note">${say3('What you wear still goes over it.', '穿戴的装备照旧盖在上面。')}</span><button class="cv-btn" id="rsCancel">${say3('Never mind', '算了')}</button><button class="cv-btn primary" id="rsKeep">${say3('Keep this look', '就这样')}</button></div>
    </div>`
    mountWindow(this.ctx.host.querySelector<HTMLElement>('.sheet')!, { size: 'lg', onClose: () => { this.creator?.dispose(); this.ctx.close() } })
    this.creator = new Creator(this.ctx.host.querySelector('#rsCreator')!, this.look, (look) => (this.look = look))
    const close = () => {
      this.creator?.dispose()
      this.creator = undefined
      this.ctx.close()
    }
    this.ctx.host.querySelector<HTMLButtonElement>('#rsClose')!.onclick = close
    this.ctx.host.querySelector<HTMLButtonElement>('#rsCancel')!.onclick = close
    this.ctx.host.querySelector<HTMLButtonElement>('#rsKeep')!.onclick = () => {
      if (this.look) this.ctx.send.restyle(this.look)
      close()
    }
    this.render(f)
  }

  render(f: Frame): void {
    const have = (type: string) => f.player.inventory.filter((s) => s.type === type).reduce((n, s) => n + s.count, 0)
    const price = this.price()
    const sig = `${locale.value}|${price.map((n) => `${n.type}:${have(n.type)}`).join(',')}`
    if (sig === this.sig) return
    this.sig = sig
    const parts = price.map((n) => {
      const got = have(n.type)
      return `<span class="${got >= n.count ? 'ok' : 'short'}">${n.count} ${esc(tx(ontology().types[n.type]?.name) || n.type)}${got >= n.count ? '' : ` (${say3('have', '有')} ${got})`}</span>`
    })
    const el = this.ctx.host.querySelector('#rsPrice')
    if (el) el.innerHTML = price.length ? `${say3('Price: ', '价钱：')}${parts.join(' · ')}` : say3('No charge', '不收钱')
    const keep = this.ctx.host.querySelector<HTMLButtonElement>('#rsKeep')
    if (keep) keep.disabled = price.some((n) => have(n.type) < n.count)
  }
}

export const restylePanel: PanelFactory = (ctx) => new RestylePanel(ctx)
