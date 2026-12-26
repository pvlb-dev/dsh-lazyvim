/** Register the Lazygit guide card that opens the core terminal. */
import { de, en } from './locales.js'
import { LazygitGuide } from './GuideCard.jsx'
import { LazygitInfo } from './Info.jsx'
import { LazygitMark } from './icons.jsx'
import { GUIDE_CARD_PRIORITY, INFO_ID, INFO_KIND, LOCALE_NS, PLUGIN_ID, TAB_KIND } from './ids.js'
import { LazygitStarting } from './Starting.jsx'
import { buildLaunchCommand } from './launch.js'
import { launchLazygit } from './launcher.js'
import { loadStatus } from './status.js'

/** Services the Client half needs; the DSH client manifest also names their packages. */
export const inject = ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'webTerminals']

/** Build-time CSS text. */
const CSS_TEXT = __DSH_LAZYGIT_CSS__

/**
 * Register the Lazygit card and its terminal-launching body.
 * @param {any} ctx - client plugin context.
 */
export function apply(ctx) {
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.plugin = PLUGIN_ID
    style.textContent = CSS_TEXT
    document.head.append(style)
    return () => { style.remove() }
  }, 'dsh-lazygit: styles')

  ctx.effect(() => ctx.locale.register(LOCALE_NS, { en, de }), 'dsh-lazygit: locales')

  const t = ctx.locale.bind(LOCALE_NS)
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: PLUGIN_ID,
    kind: TAB_KIND,
    multiple: true,
    title: () => t('title'),
    guide: [{
      id: 'open',
      order: 70,
      title: () => t('title'),
      description: () => t('description'),
      icon: LazygitMark,
    }],
  }), 'dsh-lazygit: tab type')

  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: INFO_ID,
    kind: INFO_KIND,
    multiple: false,
    title: () => t('info'),
  }), 'dsh-lazygit: info tab type')

  // Priority 1 keeps this standalone card as a fallback: a combined suite card
  // may register the same guide key at the default priority 0 and shadow it.
  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.guide.entry', () => ctx.slots.register({
    name: 'sidebar.right.tab.guide.entry',
    key: PLUGIN_ID,
    priority: GUIDE_CARD_PRIORITY,
    locale: LOCALE_NS,
  }, LazygitGuide)), 'dsh-lazygit: guide card')

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: INFO_ID,
    locale: LOCALE_NS,
  }, LazygitInfo)), 'dsh-lazygit: info body')

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: PLUGIN_ID,
    locale: LOCALE_NS,
    inject: (sessionId) => {
      const started = new Set()
      return {
        start: (facadeId, openTerminal) => {
          if (started.has(facadeId)) return
          started.add(facadeId)
          const before = new Set(ctx.sidebarRight.tabsIn(sessionId)
            .filter(tab => tab.kind === 'terminal')
            .map(tab => tab.id))
          openTerminal('terminal', { replaceTab: true })
          void launchLazygit({
            sessionId,
            before,
            sidebarRight: ctx.sidebarRight,
            webTerminals: ctx.webTerminals,
            title: t('title'),
            loadStatus,
            buildCommand: buildLaunchCommand,
          }).catch(() => {})
        },
      }
    },
  }, LazygitStarting)), 'dsh-lazygit: launcher body')
}
