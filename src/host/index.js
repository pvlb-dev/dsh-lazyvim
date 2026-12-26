/** Host half: bundled runtime, authenticated routes, and the editor tools. */
import { fileURLToPath } from 'node:url'
import { editorPaths } from './paths.js'
import { apply as applyLazygit } from './lazygit/index.js'
import { registerRoutes } from './routes.js'
import { createStarter } from './starter.js'
import { registerTools } from './tools.js'

export const PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url))

/**
 * @param {any} ctx - Host plugin context.
 */
export function apply(ctx) {
  const paths = editorPaths(process.env)
  const starter = createStarter({ packageRoot: PACKAGE_ROOT, env: process.env, paths })

  applyLazygit(ctx, { packageRoot: PACKAGE_ROOT })

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer', 'agents', 'workingDirectory'], (scope) => {
      registerRoutes(scope, {
        packageRoot: PACKAGE_ROOT,
        env: process.env,
        paths,
        starter,
        workspaceFor: (sessionId) => {
          const agent = scope.agents.get(sessionId)
          return agent === undefined ? undefined : scope.workingDirectory.get(agent.session)
        },
      })
    })
    ctx.inject(['tools', 'systemPrompt', 'workingDirectory', 'terminalController', 'typertGateway'], (scope) => {
      registerTools(scope, { paths, starter, packageRoot: PACKAGE_ROOT })
    })
  } else {
    if (ctx.webServer !== undefined) {
      registerRoutes(ctx, {
        packageRoot: PACKAGE_ROOT,
        env: process.env,
        paths,
        starter,
        workspaceFor: (sessionId) => {
          const agent = ctx.agents?.get?.(sessionId)
          return agent === undefined ? undefined : ctx.workingDirectory?.get?.(agent.session)
        },
      })
    }
    if (ctx.tools !== undefined && ctx.systemPrompt !== undefined && ctx.workingDirectory !== undefined) {
      registerTools(ctx, { paths, starter, packageRoot: PACKAGE_ROOT })
    }
  }
}
