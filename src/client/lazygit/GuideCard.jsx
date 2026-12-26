/** The standalone Lazygit Start-guide capsule with an info segment. */
import { InfoIcon, LazygitMark } from './icons.jsx'
import { INFO_KIND, TAB_KIND } from './ids.js'

/**
 * @param {{
 *   t: (key: string) => string,
 *   kind: string,
 *   useTabInfo: Function
 * }} props
 */
export function LazygitGuide({ t, kind, useTabInfo }) {
  const { tab } = useTabInfo()

  return (
    <div className="dsh-lazygit-line" data-sidebar-right-guide-entry={kind}>
      <button
        type="button"
        className="dsh-lazygit-segment"
        aria-label={`${t('title')} — ${t('description')}`}
        onClick={() => tab.actions.openTab(TAB_KIND, { replaceTab: true })}
      >
        <span className="dsh-lazygit-icon"><LazygitMark size={24} /></span>
        <span className="dsh-lazygit-text">
          <span className="dsh-lazygit-title">{t('title')}</span>
          <span className="dsh-lazygit-desc">{t('description')}</span>
        </span>
      </button>
      <button
        type="button"
        className="dsh-lazygit-info-button"
        aria-label={t('info')}
        title={t('info')}
        onClick={() => tab.actions.openTab(INFO_KIND)}
      >
        <InfoIcon />
      </button>
    </div>
  )
}
