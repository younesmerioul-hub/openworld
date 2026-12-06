// The death screen (after Minecraft's): when the one at the keys falls, the world stops and says so —
// who felled them, and what may follow, by the game's difficulty:
// - easy: get up where one fell, keeping what one carried;
// - normal: rise again at home (the bed last slept in, the waypoint last woken), what one carried
//   left where one fell to go back for;
// - hardcore: one life — the world has ended; its slot is kept as it ended and cannot be played on.
// On easy and normal one may instead load a save (the slot is not saved while one lies fallen, so
// its save is from before the fall) or go back to the title.

import { mountWindow } from './components/index.ts'
import type { Frame } from '@openworld/engine'
import { esc, locale, tx, say3 } from './common.ts'

export interface DeathHandlers {
  /** Rise again: where one fell (easy), or at home (normal). */
  rise(home: boolean): void
  /** Load a save (the cover's load panel). */
  load(): void
  /** Back to the title. */
  title(): void
}

export class DeathScreen {
  private el: HTMLDivElement
  private shownFor?: string

  constructor(private on: DeathHandlers) {
    this.el = document.createElement('div')
    this.el.id = 'death'
    this.el.className = 'death hidden'
    document.getElementById('app')!.appendChild(this.el)
  }

  get open(): boolean {
    return !this.el.classList.contains('hidden')
  }

  /** Shown while the frame says the one at the keys has fallen; gone when they stand again. */
  onFrame(f: Frame): void {
    const fallen = f.fallen
    if (!fallen) {
      if (this.open) this.hide()
      return
    }
    const sig = `${fallen.difficulty}|${tx(fallen.by ?? '')}|${locale.value}`
    if (this.open && sig === this.shownFor) return
    this.shownFor = sig
    this.render(fallen)
    this.el.classList.remove('hidden')
  }

  hide(): void {
    this.el.classList.add('hidden')
    this.shownFor = undefined
  }

  private render(fallen: NonNullable<Frame['fallen']>): void {
    const zh = locale.value === 'zh'
    const by = fallen.by && tx(fallen.by)
    const cause = by ? (zh ? `被${by}打倒了` : locale.value === 'fr' ? `Abattu par ${by}` : `Felled by ${by}`) : say3('You fell', '你倒下了')
    const hard = fallen.difficulty === 'hardcore'
    const rise =
      fallen.difficulty === 'easy'
        ? `<button class="cv-btn primary" data-act="here">${say3('Get up', '原地起身')}<small>${say3('with what you carry', '带着身上的东西')}</small></button>`
        : fallen.difficulty === 'normal'
          ? `<button class="cv-btn primary" data-act="home">${say3('Respawn', '复活')}<small>${say3('at home (a bed, a woken statue); what you carried stays where you fell', '在你的落脚处（床、唤醒的雕像）；身上的东西留在倒下的地方')}</small></button>`
          : ''
    this.el.innerHTML = `
      <div class="death-box">
        <h1 class="death-title">${say3('You died!', '你死了！')}</h1>
        <div class="death-cause">${esc(cause)}</div>
        ${hard ? `<div class="death-note">${say3('Hardcore has one life: this world has ended.', '极限模式只有一条命：这个世界到此结束了。')}</div>` : ''}
        <div class="death-acts">
          ${rise}
          ${hard ? '' : `<button class="cv-btn" data-act="load">${say3('Load a save', '读档')}<small>${say3('from before the fall', '回到倒下之前')}</small></button>`}
          <button class="cv-btn" data-act="title">${say3('Title screen', '回到标题')}</button>
        </div>
      </div>`
    mountWindow(this.el.querySelector<HTMLElement>('.death-box')!, { title: say3('You fell', '你倒下了'), dismissible: false })
    this.el.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) => {
      b.onclick = () => {
        const act = b.dataset.act
        if (act === 'here') this.on.rise(false)
        else if (act === 'home') this.on.rise(true)
        else if (act === 'load') (this.hide(), this.on.load())
        else (this.hide(), this.on.title())
      }
    })
  }
}
