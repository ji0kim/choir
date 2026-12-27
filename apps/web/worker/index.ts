import { handleApi } from '../../api/src/handler.ts'
import type { WorkerEnv } from './auth.ts'
import { getSpreadsheet } from './sheets.ts'

export default {
  async fetch(request: Request, env: WorkerEnv) {
    const { pathname } = new URL(request.url)
    if (pathname !== '/api' && !pathname.startsWith('/api/')) return env.ASSETS.fetch(request)

    return handleApi(request, {
      googleClientId: env.GOOGLE_CLIENT_ID,
      sessionSecret: env.SESSION_SECRET,
      getSpreadsheet: (options) => getSpreadsheet(env, options),
    })
  },
}
