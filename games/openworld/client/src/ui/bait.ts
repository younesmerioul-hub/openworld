import { mountWindow } from '@openworld/runtime/src/ui/components/index.ts'
/// <reference types="vite/client" />

import type { Frame, ItemInfo } from '@openworld/engine'
import { stackKey } from '@openworld/engine'
import { esc, locale, tx, say3 } from '@openworld/runtime/src/ui/common.ts'
import type { GamePanel, PanelContext } from '@openworld/runtime/src/ui/panels.ts'
import css from './bait.css?inline'
import { useStyle } from './style.ts'

const BAIT = 'item/misc/bait'

type Choice = { item: ItemInfo; count: number; key: string; casts: number }

class BaitPanel implements GamePanel {
  private rod?: string
  private selected = ''
  private sig = ''
  private pending = false

  constructor(private ctx: PanelContext) {
    useStyle('bait', css)
  }

  show(f: Frame | undefined, opened: { by?: string }): void | false {
    const rod = f?.player.held
    if (!rod || !opened.by || rod.id !== opened.by || !rod.tags.includes('tool:fishing')) return false
    this.rod = rod.id
    this.pending = false
    this.selected = ''
    this.sig = ''
    this.render(f!)
  }

  render(f: Frame): void {
    const rod = f.player.held
    if (!rod || rod.id !== this.rod || !rod.tags.includes('tool:fishing')) return this.ctx.close()
    const choices = new Map<string, Choice>()
    for (const slot of f.player.slots) {
      if (!slot || !slot.item.tags.includes('bait')) continue
      const key = slot.item.stackKey ?? stackKey(slot.item)
      const choice = choices.get(key)
      if (choice) choice.count += slot.count
      else choices.set(key, { item: slot.item, count: slot.count, key, casts: Math.max(0, Math.floor(Number(slot.item.props.casts) || 0)) })
    }
    const options = [...choices.values()]
    if (this.selected && !options.some((c) => c.item.id === this.selected)) this.selected = ''
    if (options.length === 1 && !this.selected) this.selected = options[0].item.id
    const remaining = Math.max(0, Math.floor(Number(rod.props.bait) || 0))
    const loadedKey = typeof rod.props.baitKey === 'string' ? rod.props.baitKey : remaining > 0 ? stackKey({ type: BAIT }) : ''
    const sig = JSON.stringify([locale.value, this.rod, remaining, loadedKey, this.pending, this.selected, options.map((c) => [c.item.id, c.key, c.count, c.casts, c.item.name, c.item.tags])])
    if (sig === this.sig) return
    this.sig = sig
    const zh = locale.value === 'zh'
    const rows = options.map((c) => {
      const locked = remaining > 0 && c.key !== loadedKey
      const selected = c.item.id === this.selected
      return `<button class="bait-choice${selected ? ' selected' : ''}${locked ? ' locked' : ''}" data-bait="${esc(c.item.id)}" ${locked ? 'disabled' : ''} aria-pressed="${selected}">
        <span class="icon" data-icon="${esc(c.item.id)}"></span><span class="bait-copy"><b>${esc(tx(c.item.name))}</b><small>+${c.casts} ${zh ? '次抛竿' : say3('casts')} · ${say3('carried', '持有')} ${c.count}</small>${locked ? `<small>${zh ? `先用完当前鱼饵（还剩 ${remaining} 次）` : locale.value === 'fr' ? `Utilisez d’abord l’appât actuel (encore ${remaining} lancers)` : `Use the current bait first (${remaining} casts left)`}</small>` : ''}</span>
      </button>`
    }).join('')
    this.ctx.host.innerHTML = `<section class="sheet wood bait-sheet" role="dialog" aria-modal="true" aria-labelledby="bait-title">
      <header><b id="bait-title">${say3('Choose bait', '选择鱼饵')}</b><button class="x" data-close aria-label="${say3('Close', '关闭')}">✕</button></header>
      <p class="bait-intro">${remaining ? (zh ? `鱼竿还可挂饵抛竿 ${remaining} 次；用完后才能换其他鱼饵。` : locale.value === 'fr' ? `Il reste ${remaining} lancers appâtés sur cette canne. Épuisez-les avant de changer d’appât.` : `This rod has ${remaining} baited casts left. Spend them before changing bait.`) : (say3('Choose bait for the rod in your hand. Confirming spends one and adds the casts shown for that bait.', '选一份鱼饵挂到手里的鱼竿上。确认后会消耗一份，并增加该鱼饵标注的抛竿次数。'))}</p>
      <div class="bait-options">${rows || `<p class="bait-empty">${say3('There is no bait in your pack.', '行囊里没有鱼饵。')}</p>`}</div>
      <footer><button class="bait-cancel" data-close>${say3('Cancel', '取消')}</button><button class="bait-confirm primary" data-confirm ${!this.selected || this.pending || !options.some((c) => c.item.id === this.selected && !(remaining > 0 && c.key !== loadedKey)) ? 'disabled' : ''}>${say3('Confirm bait', '确认装饵')}</button></footer>
    </section>`
    mountWindow(this.ctx.host.querySelector<HTMLElement>('.sheet')!, { onClose: () => this.ctx.close() })
    this.ctx.paint(options.map((c) => c.item))
    this.ctx.host.querySelectorAll<HTMLElement>('[data-bait]').forEach((button) => {
      button.onclick = () => {
        this.selected = button.dataset.bait ?? ''
        this.sig = ''
        this.render(f)
      }
    })
    this.ctx.host.querySelectorAll<HTMLElement>('[data-close]').forEach((button) => (button.onclick = () => this.ctx.close()))
    this.ctx.host.querySelector<HTMLElement>('[data-confirm]')?.addEventListener('click', () => {
      const choice = options.find((c) => c.item.id === this.selected)
      if (!choice || this.pending || (remaining > 0 && choice.key !== loadedKey) || !this.rod) return
      this.pending = true
      this.ctx.send.useItemOnHeldItem(choice.item.id, this.rod)
      this.ctx.close()
    })
  }
}

export const baitPanel = (ctx: PanelContext): GamePanel => new BaitPanel(ctx)
