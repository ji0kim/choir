import { serve } from '@hono/node-server'
import { handleApi } from './handler.ts'
import { getSpreadsheet } from './sheets.ts'

const port = Number(process.env.PORT ?? 8787)

serve(
  {
    port,
    fetch: (request) =>
      handleApi(request, {
        googleClientId: process.env.GOOGLE_CLIENT_ID,
        sessionSecret: process.env.SESSION_SECRET,
        getSpreadsheet,
      }),
  },
  () => {
    console.log(`API listening on http://localhost:${port}/api`)
  },
)
