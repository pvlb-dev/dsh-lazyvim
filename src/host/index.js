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
    ctx.inject(['webServer', 'agents', 'workingDirectory'], (scope) => {
      registerRoutes(scope, {
        packageRoot: PACKAGE_ROOT,
        env: process.env,
        paths,
        workspaceFor: (sessionId) => {
          const agent = scope.agents.get(sessionId)
          return agent === undefined ? undefined : scope.workingDirectory.get(agent.session)
        },
      })
    })
    ctx.inject(['tools', 'systemPrompt', 'workingDirectory'], (scope) => {
      registerTools(scope, { paths })
    })
  } else {
    if (ctx.webServer !== undefined) {
      registerRoutes(ctx, {
        packageRoot: PACKAGE_ROOT,
        env: process.env,
        paths,
        workspaceFor: (sessionId) => {
          const agent = ctx.agents?.get?.(sessionId)
          return agent === undefined ? undefined : ctx.workingDirectory?.get?.(agent.session)
        },
      })
    }
    if (ctx.tools !== undefined && ctx.systemPrompt !== undefined && ctx.workingDirectory !== undefined) {
      registerTools(ctx, { paths })
    }
  }
}
