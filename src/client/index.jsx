/** Register the LazyVim tab and the combined LazyVim | Lazygit guide card. */
import { de, en } from './locales.js'
import { EditorSelectionControl } from './EditorSelectionControl.jsx'
import { EditorTerminalOpener } from './EditorTerminalOpener.jsx'
import { LazyVimMark } from './icons.jsx'
import { needsOwnGuideEntry } from './guide-seat.js'
import { LazyLine } from './LazyLine.jsx'
import { LazyVimSettings } from './LazySettings.jsx'
import { LazyVimStarting } from './Starting.jsx'
import { launchInTerminal } from './launcher.js'
import { loadLaunchPlan } from './plan.js'

const PLUGIN_ID = 'dsh-lazyvim'
const TAB_KIND = 'lazyvim'
const SETTINGS_ID = 'dsh-lazyvim-settings'
const SETTINGS_KIND = 'lazyvim-settings'
const LOCALE_NS = 'lazyvim'

/** Services the Client half needs; the DSH manifest also orders their packages. */
export const inject = ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'webTerminals']

const CSS_TEXT = __DSH_LAZYVIM_CSS__

/**
 * @param {any} ctx - Client plugin context.
 */
export function apply(ctx) {
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.plugin = PLUGIN_ID
    style.textContent = CSS_TEXT
    document.head.append(style)
    return () => { style.remove() }
  }, 'dsh-lazyvim: styles')

  ctx.effect(() => ctx.locale.register(LOCALE_NS, { en, de }), 'dsh-lazyvim: locales')

  const t = ctx.locale.bind(LOCALE_NS)

  ctx.effect(() => {
    let disposeTab
    let withOwnGuide = null
    let reconciling = false
    const reconcile = () => {
      if (reconciling) return
      const entries = ctx.sidebarRightTabs.guide?.() ?? []
      const ownGuide = needsOwnGuideEntry(entries)
      if (disposeTab !== undefined && ownGuide === withOwnGuide) return
      reconciling = true
      try {
        disposeTab?.()
        disposeTab = ctx.sidebarRightTabs.register({
          id: PLUGIN_ID,
          kind: TAB_KIND,
          multiple: true,
          title: () => t('title'),
          ...(ownGuide ? {
            guide: [{
              id: 'open',
              order: 70,
              title: () => t('lazyvim'),
              description: () => t('nvimIde'),
              icon: LazyVimMark,
            }],
          } : {}),
        })
        withOwnGuide = ownGuide
      } finally {
        reconciling = false
      }
    }
    reconcile()
    const unsubscribe = ctx.sidebarRightTabs.subscribe?.(reconcile) ?? (() => {})
    return () => {
      unsubscribe()
      disposeTab?.()
    }
  }, 'dsh-lazyvim: tab type')

  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: SETTINGS_ID,
    kind: SETTINGS_KIND,
    multiple: false,
    title: () => t('settings'),
  }), 'dsh-lazyvim: settings tab type')

  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.guide.entry', () => ctx.slots.register({
    name: 'sidebar.right.tab.guide.entry',
    key: 'dsh-lazygit',
    locale: LOCALE_NS,
    inject: () => ({
      combined: true,
      getGuideIcon: (entryKind) => ctx.sidebarRightTabs.guide?.().find((entry) => entry.kind === entryKind)?.icon,
    }),
  }, LazyLine)), 'dsh-lazyvim: lazy line')

  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.guide.entry', () => ctx.slots.register({
    name: 'sidebar.right.tab.guide.entry',
    key: PLUGIN_ID,
    locale: LOCALE_NS,
  }, LazyLine)), 'dsh-lazyvim: standalone lazy line')

  const watches = new Map()
  const opening = new Set()
  const openEditorTerminal = async (sessionId, info) => {
    const { plan } = await loadLaunchPlan(sessionId, { terminalId: info.id })
    if (plan.state !== 'ready' || typeof plan.command !== 'string') return
    if (ctx.webTerminals.isRepresented(sessionId, info.id)) return
    const before = new Set(ctx.sidebarRight.tabsIn(sessionId)
      .filter((tab) => tab.kind === 'terminal')
      .map((tab) => tab.id))
    try {
      ctx.sidebarRight.openTabIn(sessionId, 'terminal', { params: { terminalId: info.id } })
    } catch {
      return
    }
    const opened = ctx.sidebarRight.tabsIn(sessionId)
      .find((tab) => tab.kind === 'terminal' && !before.has(tab.id))
    if (opened === undefined) return
    ctx.webTerminals.bind(sessionId, opened.contentId, info.id)
    await launchInTerminal({
      sessionId,
      before,
      sidebarRight: ctx.sidebarRight,
      webTerminals: ctx.webTerminals,
      title: t('title'),
      command: plan.command,
    })
  }
  const watchEditorTerminals = (sessionId) => ctx.webTerminals.watch(sessionId, (terminals) => {
    for (const info of terminals) {
      if (info.origin !== 'user' || info.state !== 'running' || !info.id.startsWith('lazyvim-')) continue
      if (opening.has(info.id) || ctx.webTerminals.isRepresented(sessionId, info.id)) continue
      opening.add(info.id)
      void openEditorTerminal(sessionId, info).catch(() => {}).finally(() => { opening.delete(info.id) })
    }
  })
  ctx.effect(() => ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({
    name: 'conversation.session.header.actions',
    id: 'dsh-lazyvim-editor-open',
    locale: LOCALE_NS,
    inject: (sessionId) => {
      let watch = watches.get(sessionId)
      if (watch === undefined) {
        watch = { watchEditorTerminals: () => watchEditorTerminals(sessionId) }
        watches.set(sessionId, watch)
      }
      return watch
    },
  }, EditorTerminalOpener)), 'dsh-lazyvim: editor terminal watcher')

  ctx.effect(() => ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
    name: 'conversation.input.right',
    id: 'dsh-lazyvim-selection',
    order: 4,
    locale: LOCALE_NS,
  }, EditorSelectionControl)), 'dsh-lazyvim: editor selection link')

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: SETTINGS_ID,
    locale: LOCALE_NS,
    inject: () => ({
      hasLazygitInfo: () => ctx.sidebarRightTabs.get?.('lazygit-info') !== undefined,
    }),
  }, LazyVimSettings)), 'dsh-lazyvim: settings body')

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: PLUGIN_ID,
    locale: LOCALE_NS,
    inject: (sessionId) => {
      const started = new Set()
      return {
        start: async (facadeId, openTerminal) => {
          if (started.has(facadeId)) return
          started.add(facadeId)
          const { plan } = await loadLaunchPlan(sessionId)
          if (plan.state === 'live') return { message: t('alreadyOpen') }
          if (plan.state === 'starting') return { message: t('startingAgain') }
          if (plan.state === 'error') return { message: t('failed') }
          if (typeof plan.command !== 'string') {
            started.delete(facadeId)
            return { message: t('failed') }
          }

          const before = new Set(ctx.sidebarRight.tabsIn(sessionId)
            .filter((tab) => tab.kind === 'terminal')
            .map((tab) => tab.id))
          try {
            openTerminal('terminal', { replaceTab: true })
          } catch {
            started.delete(facadeId)
            return { message: t('failed') }
          }
          void launchInTerminal({
            sessionId,
            before,
            sidebarRight: ctx.sidebarRight,
            webTerminals: ctx.webTerminals,
            title: t('title'),
            command: plan.command,
          }).catch(() => {})
          return { kind: 'opened' }
        },
      }
    },
  }, LazyVimStarting)), 'dsh-lazyvim: launcher body')
}
