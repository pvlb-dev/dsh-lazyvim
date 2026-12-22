/** Host half: bundled runtime, authenticated routes, and the editor tools. */
import { fileURLToPath } from 'node:url'
import { editorPaths } from './paths.js'
import { registerRoutes } from './routes.js'
import { registerTools } from './tools.js'

export const PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url))

/**
 * @param {any} ctx - Host plugin context.
 */
export function apply(ctx) {
  const paths = editorPaths(process.env)

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], (scope) => {
      registerRoutes(scope, { packageRoot: PACKAGE_ROOT, env: process.env, paths })
    })
    ctx.inject(['tools', 'systemPrompt', 'workingDirectory'], (scope) => {
      registerTools(scope, { paths })
    })
  } else {
    if (ctx.webServer !== undefined) {
      registerRoutes(ctx, { packageRoot: PACKAGE_ROOT, env: process.env, paths })
    }
    if (ctx.tools !== undefined && ctx.systemPrompt !== undefined && ctx.workingDirectory !== undefined) {
      registerTools(ctx, { paths })
    }
  }
}
