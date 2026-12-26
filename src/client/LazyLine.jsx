/** The single Start-guide capsule that owns LazyVim and Lazygit. */
import { LazyVimMark, LazygitIcon, SettingsIcon } from './icons.jsx'

/**
 * @param {{
 *   t: (key: string) => string,
 *   kind: string,
 *   title?: string,
 *   description?: string,
 *   useTabInfo: Function,
 *   getGuideIcon?: (kind: string) => Function | undefined,
 *   combined?: boolean
 * }} props
 */
export function LazyLine({ t, kind, title, description, useTabInfo, getGuideIcon, combined = false }) {
  const { tab } = useTabInfo()
  const open = (provider) => tab.actions.openTab(provider, { replaceTab: true })
  const openSettings = () => tab.actions.openTab('lazyvim-settings')
  const gitTitle = title ?? t('lazygit')
  const gitDescription = description ?? t('gitTui')
  const GuideLazygitMark = getGuideIcon?.('lazygit')

  return (
    <div className="dsh-lazyvim-line" data-sidebar-right-guide-entry={kind}>
      <button
        type="button"
        className="dsh-lazyvim-segment"
        aria-label={`${t('lazyvim')} — ${t('nvimIde')}`}
        onClick={() => open('lazyvim')}
      >
        <span className="dsh-lazyvim-icon"><LazyVimMark /></span>
        <span className="dsh-lazyvim-text">
          <span className="dsh-lazyvim-title">{t('lazyvim')}</span>
          <span className="dsh-lazyvim-desc">{t('nvimIde')}</span>
        </span>
      </button>
      {combined && (
        <button
          type="button"
          className="dsh-lazyvim-segment"
          aria-label={`${gitTitle} — ${gitDescription}`}
          onClick={() => open('lazygit')}
        >
          <span className="dsh-lazyvim-icon">
            {GuideLazygitMark === undefined ? <LazygitIcon /> : <GuideLazygitMark size={24} />}
          </span>
          <span className="dsh-lazyvim-text">
            <span className="dsh-lazyvim-title">{gitTitle}</span>
            <span className="dsh-lazyvim-desc">{gitDescription}</span>
          </span>
        </button>
      )}
      <button
        type="button"
        className="dsh-lazyvim-gear"
        aria-label={t('settings')}
        title={t('settings')}
        onClick={openSettings}
      >
        <SettingsIcon />
      </button>
    </div>
  )
}
