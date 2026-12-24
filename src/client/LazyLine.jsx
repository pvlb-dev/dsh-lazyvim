/** The single Start-guide capsule that owns LazyVim and Lazygit. */
import { LazyVimIcon, LazygitIcon, SettingsIcon } from './icons.jsx'

/**
 * @param {{
 *   t: (key: string) => string,
 *   kind: string,
 *   useTabInfo: Function
 * }} props
 */
export function LazyLine({ t, kind, useTabInfo }) {
  const { tab } = useTabInfo()
  const open = (provider) => tab.actions.openTab(provider, { replaceTab: true })
  const openSettings = () => tab.actions.openTab('lazyvim-settings')

  return (
    <div className="dsh-lazyvim-line" data-sidebar-right-guide-entry={kind}>
      <button
        type="button"
        className="dsh-lazyvim-segment"
        aria-label={`${t('lazyvim')} — ${t('nvimIde')}`}
        onClick={() => open('lazyvim')}
      >
        <span className="dsh-lazyvim-icon"><LazyVimIcon /></span>
        <span className="dsh-lazyvim-text">
          <span className="dsh-lazyvim-title">{t('lazyvim')}</span>
          <span className="dsh-lazyvim-desc">{t('nvimIde')}</span>
        </span>
      </button>
      <button
        type="button"
        className="dsh-lazyvim-segment"
        aria-label={`${t('lazygit')} — ${t('gitTui')}`}
        onClick={() => open('lazygit')}
      >
        <span className="dsh-lazyvim-icon"><LazygitIcon /></span>
        <span className="dsh-lazyvim-text">
          <span className="dsh-lazyvim-title">{t('lazygit')}</span>
          <span className="dsh-lazyvim-desc">{t('gitTui')}</span>
        </span>
      </button>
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
