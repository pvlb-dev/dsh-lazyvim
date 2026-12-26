/** Lazygit info tab: project links, non-affiliation notice and licenses. */
const PLUGIN_VERSION = __DSH_LAZYGIT_VERSION__
const BUNDLED_LAZYGIT_VERSION = __DSH_LAZYGIT_BUNDLED_VERSION__

export function LazygitInfo({ t }) {
  return (
    <section className="dsh-lazygit-info">
      <h2 className="dsh-lazygit-info-title">{t('info')}</h2>
      <div className="dsh-lazygit-about">
        <h3>{t('aboutTitle')}</h3>
        <p>{t('aboutWhat')}</p>
        <p>{t('aboutTerminal')}</p>
        <p>{t('aboutNotAffiliated')}</p>
        <p className="dsh-lazygit-versions">
          {t('versions')}{' '}
          <span>dsh-lazygit {PLUGIN_VERSION}</span>
          {' · '}
          <span>lazygit {BUNDLED_LAZYGIT_VERSION}</span>
        </p>
        <p>{t('aboutUpdate')}</p>
        <ul>
          <li>
            <a href="https://github.com/jesseduffield/lazygit" target="_blank" rel="noreferrer">Lazygit</a>
            {' '}— {t('aboutLazygit')}
          </li>
          <li>
            <a href="https://git.pvlb.dev/dsh-plugins/dsh-lazygit" target="_blank" rel="noreferrer">dsh-lazygit</a>
            {' '}— {t('aboutProject')}
          </li>
        </ul>
        <p>
          {t('aboutLicenses')}{' '}
          <a href="https://git.pvlb.dev/dsh-plugins/dsh-lazygit/src/branch/master/LICENSE" target="_blank" rel="noreferrer">Plugin</a>
          {' · '}
          <a href={`https://github.com/jesseduffield/lazygit/blob/v${BUNDLED_LAZYGIT_VERSION}/LICENSE`} target="_blank" rel="noreferrer">Lazygit</a>
        </p>
      </div>
    </section>
  )
}
