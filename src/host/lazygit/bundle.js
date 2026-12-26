import { createHash } from 'node:crypto'
import { accessSync, constants, lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Lazygit version pinned by this package. */
export const PINNED_VERSION = '0.69.0'

/**
 * Translate Node's platform/arch pair into the shipped directory name.
 * @param {string} platform - `process.platform` value.
 * @param {string} arch - `process.arch` value.
 * @returns {string | undefined} binary key, or undefined when not bundled.
 */
export function platformKey(platform, arch) {
  if (platform === 'linux' && arch === 'x64') return 'linux-x64'
  if (platform === 'linux' && arch === 'arm64') return 'linux-arm64'
  return undefined
}

/**
 * Read and validate the pinned binary manifest.
 * @param {string} packageRoot - absolute package checkout directory.
 * @returns {{ version: string, assets: Record<string, { sha256: string }> }}
 */
export function readManifest(packageRoot) {
  const path = join(packageRoot, 'bin', 'lazygit', 'manifest.json')
  const manifest = JSON.parse(readFileSync(path, 'utf8'))
  if (manifest?.schemaVersion !== 1 || manifest.name !== 'lazygit') {
    throw new Error('unexpected lazygit manifest')
  }
  if (typeof manifest.version !== 'string' || manifest.version !== PINNED_VERSION) {
    throw new Error('unexpected lazygit manifest version')
  }
  if (manifest.assets === null || typeof manifest.assets !== 'object') {
    throw new Error('lazygit manifest has no assets')
  }
  return manifest
}

/**
 * Resolve and integrity-check the bundled lazygit binary for this host.
 * Nothing is downloaded, and nothing is executed while checking it.
 * @param {{ packageRoot: string, platform?: string, arch?: string }} options
 * @returns {{
 *   available: boolean,
 *   platform: string,
 *   arch: string,
 *   version: string | null,
 *   path?: string,
 *   reason?: string
 * }}
 */
export function resolveBundledBinary({
  packageRoot,
  platform = process.platform,
  arch = process.arch,
}) {
  let manifest
  try {
    manifest = readManifest(packageRoot)
  } catch (error) {
    return {
      available: false,
      platform,
      arch,
      version: null,
      reason: error?.code === 'ENOENT' ? 'manifest-missing' : 'manifest-invalid',
    }
  }

  const version = manifest.version
  const key = platformKey(platform, arch)
  if (key === undefined) {
    return { available: false, platform, arch, version, reason: 'unsupported-platform' }
  }

  const asset = manifest.assets[key]
  if (asset === undefined || typeof asset.sha256 !== 'string' || !/^[0-9a-f]{64}$/iu.test(asset.sha256)) {
    return { available: false, platform, arch, version, reason: 'not-bundled' }
  }

  const path = join(packageRoot, 'bin', 'lazygit', version, key, 'lazygit')
  try {
    const stat = lstatSync(path)
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return { available: false, platform, arch, version, reason: 'not-a-file' }
    }
    accessSync(path, constants.X_OK)
  } catch {
    return { available: false, platform, arch, version, reason: 'not-executable' }
  }

  let actual
  try {
    actual = createHash('sha256').update(readFileSync(path)).digest('hex')
  } catch {
    return { available: false, platform, arch, version, reason: 'unreadable' }
  }
  if (actual.toLowerCase() !== asset.sha256.toLowerCase()) {
    return { available: false, platform, arch, version, reason: 'checksum-mismatch' }
  }

  return { available: true, platform, arch, version, path }
}

/**
 * Last-resort filesystem shape for a binary that failed resolution.
 * @param {string} packageRoot - absolute package checkout directory.
 * @param {string} platform - host platform.
 * @param {string} arch - host architecture.
 * @returns {string} path the package expects, for diagnostics only.
 */
export function expectedBinaryPath(packageRoot, platform, arch) {
  const key = platformKey(platform, arch)
  return key === undefined
    ? join(packageRoot, 'bin', 'lazygit', PINNED_VERSION)
    : join(packageRoot, 'bin', 'lazygit', PINNED_VERSION, key, 'lazygit')
}
