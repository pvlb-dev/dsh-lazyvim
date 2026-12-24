// Release health gate: inspect the live LazyVim profile with the same filtered
// LazyHealth report as the agent tool. Run it before a release while a LazyVim
// editor for this Session is live (DSH_SESSION_ID is set).
import { healthReport } from '../src/host/health.js'
import { editorPaths, sessionSocketPath } from '../src/host/paths.js'
import { isSocketLive } from '../src/host/rpc.js'

const PACKAGE_ROOT = new URL('../', import.meta.url).pathname
const session = process.env.DSH_SESSION_ID
if (session === undefined || session === '') {
  console.error('health gate needs a live Session editor: DSH_SESSION_ID is not set')
  process.exit(1)
}
const paths = editorPaths(process.env)
const socket = sessionSocketPath(session, paths)
if (!(await isSocketLive(socket))) {
  console.error(`health gate needs a live editor at ${socket}; start LazyVim first`)
  process.exit(1)
}
const report = await healthReport({ socket, packageRoot: PACKAGE_ROOT, env: process.env })
console.log(JSON.stringify({
  editor: report.editor,
  complete: report.complete,
  core: report.core,
  summary: report.summary,
  sections: report.sections,
  notable: report.notable,
}, null, 2))
if (!report.core.ok) {
  console.error('health gate FAILED: core LazyVim health or required readiness is not green')
  process.exit(1)
}
console.log('health gate passed: core LazyVim health and required readiness are green')
