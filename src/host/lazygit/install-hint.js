import { readFileSync } from 'node:fs'

/**
 * Parse the handful of fields we need from os-release.
 * @param {string} text - `/etc/os-release` content.
 * @returns {{ id: string, idLike: string }}
 */
export function parseOsRelease(text) {
  const values = new Map()
  for (const line of text.split(/\r?\n/u)) {
    const match = /^([A-Z_]+)=(.*)$/u.exec(line)
    if (match === null) continue
    values.set(match[1], match[2].replace(/^"|"$/gu, ''))
  }
  return {
    id: (values.get('ID') ?? '').toLowerCase(),
    idLike: (values.get('ID_LIKE') ?? '').toLowerCase(),
  }
}

/**
 * A copyable install command for the host distribution, when it is known.
 * The plugin never runs these commands itself. The Client owns the localized
 * fallback when no package manager is recognized.
 * @param {{ platform?: string, osRelease?: string | null }} [options]
 * @returns {string | null}
 */
export function installHint({ platform = process.platform, osRelease } = {}) {
  if (platform !== 'linux') return null
  let release = osRelease
  if (release === undefined) {
    try {
      release = readFileSync('/etc/os-release', 'utf8')
    } catch {
      release = null
    }
  }
  const { id, idLike } = release === null ? { id: '', idLike: '' } : parseOsRelease(release)
  const ids = new Set([id, ...idLike.split(/\s+/u)].filter(Boolean))
  if (ids.has('arch') || ids.has('manjaro')) return 'sudo pacman -S lazygit'
  if (ids.has('debian') || ids.has('ubuntu')) return 'sudo apt-get install lazygit'
  if (ids.has('fedora') || ids.has('rhel') || ids.has('centos')) return 'sudo dnf install lazygit'
  if (ids.has('opensuse') || ids.has('suse')) return 'sudo zypper install lazygit'
  if (ids.has('alpine')) return 'sudo apk add lazygit'
  return null
}
