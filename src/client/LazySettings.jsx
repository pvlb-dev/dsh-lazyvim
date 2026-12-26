/** LazyVim settings tab: config archive, dotfile repository and project info. */
import { useEffect, useRef, useState } from 'react'

const SETTINGS_PATH = '/dsh-lazyvim/settings'
const EXPORT_PATH = '/dsh-lazyvim/config/export'
const IMPORT_PATH = '/dsh-lazyvim/config/import'
const DOTFILES_BACKUP_PATH = '/dsh-lazyvim/dotfiles/backup'
const DOTFILES_RESTORE_PATH = '/dsh-lazyvim/dotfiles/restore'

async function readJson(response) {
  try { return await response.json() } catch { return {} }
}

export function LazyVimSettings({ t, useTabInfo, hasLazygitInfo }) {
  const { tab } = useTabInfo()
  const showLazygitInfo = hasLazygitInfo?.() === true
  const [repo, setRepo] = useState('')
  const [branch, setBranch] = useState('main')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const fileInput = useRef(null)

  const load = async () => {
    const response = await fetch(SETTINGS_PATH, { credentials: 'same-origin', cache: 'no-store' })
    if (!response.ok) { setMessage(t('settingsUnavailable')); return }
    const value = await readJson(response)
    setRepo(typeof value.dotfilesRepo === 'string' ? value.dotfilesRepo : '')
    setBranch(typeof value.dotfilesBranch === 'string' ? value.dotfilesBranch : 'main')
  }
  useEffect(() => { void load() }, [])

  const save = async (patch, success) => {
    setBusy(true); setMessage('')
    try {
      const response = await fetch(SETTINGS_PATH, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) })
      const value = await readJson(response)
      if (!response.ok) { setMessage(typeof value.message === 'string' ? value.message : t('settingsFailed')); return }
      setMessage(success)
    } catch { setMessage(t('settingsFailed')) } finally { setBusy(false) }
  }

  const exportConfig = async () => {
    setBusy(true); setMessage('')
    try {
      const response = await fetch(EXPORT_PATH, { credentials: 'same-origin', cache: 'no-store' })
      if (!response.ok) { setMessage(t('exportFailed')); return }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = 'dsh-lazyvim-config.tar.gz'; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage(t('exported'))
    } catch { setMessage(t('exportFailed')) } finally { setBusy(false) }
  }

  const importConfig = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    setBusy(true); setMessage('')
    try {
      const response = await fetch(IMPORT_PATH, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/gzip' }, body: await file.arrayBuffer() })
      const value = await readJson(response)
      if (!response.ok) { setMessage(typeof value.message === 'string' ? value.message : t('importFailed')); return }
      setMessage(t('imported'))
    } catch { setMessage(t('importFailed')) } finally { setBusy(false) }
  }

  const dotfiles = async (path, success) => {
    setBusy(true); setMessage('')
    try {
      const response = await fetch(path, { method: 'POST', credentials: 'same-origin' })
      const value = await readJson(response)
      if (!response.ok) { setMessage(typeof value.message === 'string' ? value.message : t('dotfilesFailed')); return }
      if (value.changed === false) setMessage(t('dotfilesUnchanged'))
      else setMessage(success)
    } catch { setMessage(t('dotfilesFailed')) } finally { setBusy(false) }
  }

  const saveRepo = () => { void save({ dotfilesRepo: repo, dotfilesBranch: branch }, t('settingsSaved')) }

  return (
    <section className="dsh-lazyvim-settings" aria-busy={busy}>
      <h2 className="dsh-lazyvim-settings-title">{t('settings')}</h2>
      <div className="dsh-lazyvim-settings-card">
        <h3>{t('configTitle')}</h3>
        <p className="dsh-lazyvim-settings-hint">{t('configHint')}</p>
        <div className="dsh-lazyvim-settings-row">
          <button type="button" disabled={busy} onClick={() => void exportConfig()}>{t('exportConfig')}</button>
          <button type="button" disabled={busy} onClick={() => fileInput.current?.click()}>{t('importConfig')}</button>
          <input ref={fileInput} type="file" accept=".tar.gz,.tgz,application/gzip" hidden onChange={(event) => void importConfig(event)} />
        </div>
        <p className="dsh-lazyvim-settings-warning">{t('importWarning')}</p>
      </div>
      <div className="dsh-lazyvim-settings-card">
        <h3>{t('dotfilesTitle')}</h3>
        <p className="dsh-lazyvim-settings-hint">{t('dotfilesHint')}</p>
        <label className="dsh-lazyvim-field"><span>{t('repo')}</span><input type="text" value={repo} disabled={busy} placeholder="git@… or https://…" onChange={(event) => setRepo(event.target.value)} /></label>
        <label className="dsh-lazyvim-field"><span>{t('branch')}</span><input type="text" value={branch} disabled={busy} onChange={(event) => setBranch(event.target.value)} /></label>
        <div className="dsh-lazyvim-settings-row">
          <button type="button" disabled={busy} onClick={saveRepo}>{t('saveRepo')}</button>
          <button type="button" disabled={busy} onClick={() => void dotfiles(DOTFILES_BACKUP_PATH, t('backedUp'))}>{t('backup')}</button>
          <button type="button" disabled={busy} onClick={() => void dotfiles(DOTFILES_RESTORE_PATH, t('restored'))}>{t('restore')}</button>
        </div>
      </div>
      <div className="dsh-lazyvim-settings-card dsh-lazyvim-about">
        <h3>{t('aboutTitle')}</h3>
        <p>{t('aboutWhat')}</p>
        <p>{t('aboutTools')}</p>
        <p>{t('aboutNotAffiliated')}</p>
        <ul>
          <li><a href="https://www.lazyvim.org" target="_blank" rel="noreferrer">LazyVim</a> — {t('aboutLazyVim')}</li>
          <li><a href="https://neovim.io" target="_blank" rel="noreferrer">Neovim</a> — {t('aboutNeovim')}</li>
          <li><a href="https://git.pvlb.dev/dsh-plugins/dsh-lazyvim" target="_blank" rel="noreferrer">dsh-lazyvim</a> — {t('aboutProject')}</li>
        </ul>
        <p>{t('aboutLicenses')}{' '}
          <a href="https://git.pvlb.dev/dsh-plugins/dsh-lazyvim/src/branch/master/LICENSE" target="_blank" rel="noreferrer">Plugin</a> ·{' '}
          <a href="https://github.com/LazyVim/LazyVim/blob/main/LICENSE" target="_blank" rel="noreferrer">LazyVim</a> ·{' '}
          <a href="https://github.com/neovim/neovim/blob/master/LICENSE.txt" target="_blank" rel="noreferrer">Neovim</a>
        </p>
        {showLazygitInfo && <>
          <p>{t('lazygitAbout')}</p>
          <div className="dsh-lazyvim-settings-row">
            <button type="button" onClick={() => tab.actions.openTab('lazygit-info')}>{t('lazygitInfo')}</button>
          </div>
        </>}
      </div>
      {message !== '' && <p className="dsh-lazyvim-settings-message" role="status">{message}</p>}
    </section>
  )
}
