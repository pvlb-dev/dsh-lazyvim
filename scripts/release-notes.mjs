#!/usr/bin/env node
/**
 * Build the Forgejo release payload for one version from CHANGELOG.md.
 *
 *   node scripts/release-notes.mjs 0.1.0          # JSON for POST /releases
 *   node scripts/release-notes.mjs 0.1.0 --body   # notes only (dry run)
 *
 * The release name is `v<version> — <first ### heading>` and the body is the
 * changelog section plus an install snippet and the home/npm links, so a release
 * page is readable without opening the repository. A version without a
 * changelog section still produces a valid release: the notes fall back to a
 * one-liner instead of failing the workflow.
 *
 * @module dsh-lazyvim/scripts/release-notes
 */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Repository home page. */
export const HOME_URL = 'https://git.pvlb.dev/dsh-plugins/dsh-lazyvim'
/** npm package page. */
export const NPM_URL = 'https://www.npmjs.com/package/dsh-lazyvim'
/** Published package name. */
export const PACKAGE_NAME = 'dsh-lazyvim'

const here = dirname(fileURLToPath(import.meta.url))
const root = dirname(here)

/**
 * @param {string} value - literal text.
 * @returns {string} regular-expression-safe text.
 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Pull one changelog section out of a Markdown changelog.
 *
 * Accepts the house formats `## [0.1.0] - 2026-11-11`,
 * `## 0.1.0 — 2026-11-11`, and `## 0.1.0 - 2026-11-11`.
 *
 * @param {string} markdown - CHANGELOG.md contents.
 * @param {string} version - version to extract.
 * @returns {{version: string, date: string|null, title: string|null, body: string, found: true}|null} section.
 */
export function extractRelease(markdown, version) {
  if (typeof markdown !== 'string' || typeof version !== 'string' || version === '') return null
  const lines = markdown.split(/\r?\n/)
  const heading = new RegExp(
    `^## \\[?${escapeRegExp(version)}\\]?(?:\\s*[-–—]\\s*(\\d{4}-\\d{2}-\\d{2}))?\\s*$`,
  )
  const sectionStart = lines.findIndex((line) => heading.test(line))
  if (sectionStart === -1) return null

  const date = lines[sectionStart].match(heading)?.[1] ?? null
  let sectionEnd = lines.length
  for (let index = sectionStart + 1; index < lines.length; index += 1) {
    if (/^##\s/.test(lines[index])) {
      sectionEnd = index
      break
    }
  }

  const section = lines.slice(sectionStart + 1, sectionEnd).join('\n').trim()
  let title = null
  let body = section
  const firstHeading = section.match(/^###\s+(.+)$/m)
  if (firstHeading) {
    title = firstHeading[1].trim()
    body = section.replace(/^###\s+(.+)\s*\n?/m, '').replace(/^\n+/, '').trim()
  }

  return { version, date, title, body, found: true }
}

/**
 * @param {string} version - package version.
 * @returns {string} install instructions block.
 */
function installSection(version) {
  return [
    '### Install',
    '',
    '```bash',
    `dsh plugin --profile web add --registry https://git.pvlb.dev/api/packages/dsh-plugins/npm/ ${PACKAGE_NAME}@${version}`,
    '```',
    '',
    `Forge registry: ${HOME_URL}`,
    `npm: ${NPM_URL}`,
  ].join('\n')
}

/**
 * Turn a changelog into the JSON body `POST /repos/{owner}/{repo}/releases`
 * expects. `prerelease` follows the semver pre-release marker.
 *
 * @param {string} changelog - CHANGELOG.md contents.
 * @param {string} version - version to release.
 * @returns {object} release payload.
 */
export function buildRelease(changelog, version) {
  const parsed = extractRelease(changelog, version)
  const notes = parsed?.body?.trim()
    ? parsed.body.trim()
    : `Release of ${PACKAGE_NAME} ${version}. See CHANGELOG.md for the details.`
  const title = parsed?.title ? `${version} — ${parsed.title}` : version

  return {
    tag_name: `v${version}`,
    name: `v${title}`,
    body: `${notes}\n\n${installSection(version)}\n`,
    draft: false,
    prerelease: version.includes('-'),
  }
}

/**
 * @param {string[]} argv - command-line arguments.
 * @returns {number} process exit code.
 */
function main(argv) {
  const version = argv.find((arg) => !arg.startsWith('--'))
  const bodyOnly = argv.includes('--body')
  if (!version) {
    console.error('usage: node scripts/release-notes.mjs <version> [--body]')
    return 2
  }
  const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8')
  const release = buildRelease(changelog, version)
  process.stdout.write(bodyOnly ? `${release.body}` : `${JSON.stringify(release, null, 2)}\n`)
  return 0
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2))
}
