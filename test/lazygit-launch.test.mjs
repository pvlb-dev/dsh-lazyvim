import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { MISSING_BINARY_EXIT, buildLaunchCommand, shQuote } from '../src/client/lazygit/launch.js'

function executable(path, body) {
  writeFileSync(path, body)
  chmodSync(path, 0o755)
}

/** A PATH containing a POSIX sh and optionally a fake lazygit. */
function shPath(dir, { lazygit = false } = {}) {
  const bin = join(dir, 'bin')
  mkdirSync(bin)
  symlinkSync('/bin/sh', join(bin, 'sh'))
  if (lazygit) {
    executable(join(bin, 'lazygit'), '#!/bin/sh\nprintf "fallback\\n"\n')
  }
  return bin
}

function run(command, path) {
  return spawnSync('/bin/sh', ['-c', command], {
    encoding: 'utf8',
    env: { PATH: path, HOME: path },
  })
}

test('shQuote protects single quotes and spaces', () => {
  assert.equal(shQuote("a b'c"), "'a b'\\''c'")
})

test('the launch command prefers a bundled binary with spaces and apostrophes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-lazygit-launch-'))
  try {
    const awkward = join(dir, "lazy git's dir")
    mkdirSync(awkward)
    const binary = join(awkward, 'lazygit')
    executable(binary, '#!/bin/sh\nprintf "bundled\\n"\n')
    const path = shPath(dir)
    const result = run(buildLaunchCommand(binary), path)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout, 'bundled\n')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the bundled launch passes the pinned override config', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-lazygit-launch-'))
  try {
    const packageDir = join(dir, "pkg's dir")
    const platformDir = join(packageDir, 'bin', 'lazygit', '0.69.0', 'linux-x64')
    mkdirSync(platformDir, { recursive: true })
    const binary = join(platformDir, 'lazygit')
    executable(binary, '#!/bin/sh\nprintf "%s\\n" "$@"\n')
    const path = shPath(dir)
    const result = run(buildLaunchCommand(binary), path)
    assert.equal(result.status, 0, result.stderr)
    const args = result.stdout.split('\n').filter(Boolean)
    assert.equal(args.length, 2)
    assert.equal(args[0], '--override-config-file')
    assert.equal(resolve(args[1]), resolve(packageDir, 'bin', 'lazygit', 'lazygit-override.yml'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the pinned override disables lazygit update checks and its update key', () => {
  const config = readFileSync(new URL('../bin/lazygit/lazygit-override.yml', import.meta.url), 'utf8')
  assert.match(config, /^update:\n  method: never\n  days: 0$/mu)
  assert.match(config, /^keybinding:\n  status:\n    checkForUpdate: \[\]$/mu)
})

test('the launch command falls back to lazygit on PATH', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-lazygit-launch-'))
  try {
    const path = shPath(dir, { lazygit: true })
    const result = run(buildLaunchCommand(null), path)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout, 'fallback\n')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('both missing sources end with the reserved exit code', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-lazygit-launch-'))
  try {
    const path = shPath(dir)
    const result = run(buildLaunchCommand(''), path)
    assert.equal(result.status, MISSING_BINARY_EXIT)
    assert.match(result.stderr, /lazygit not found/u)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a distro hint is printed as data when no binary is available', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-lazygit-launch-'))
  try {
    const path = shPath(dir)
    const hint = "Install with 'sudo pacman -S lazygit'"
    const result = run(buildLaunchCommand(null, hint), path)
    assert.equal(result.status, MISSING_BINARY_EXIT)
    assert.match(result.stderr, /sudo pacman -S lazygit/u)
    assert.doesNotMatch(result.stdout, /bundled|fallback/u)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
