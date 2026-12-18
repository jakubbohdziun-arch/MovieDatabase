import { buildApp } from './app.js'
import { env } from './config/env.js'

const app = buildApp()

app.listen({ port: env.PORT, host: '0.0.0.0' })
  .then(() => console.log(`API działa na http://localhost:${env.PORT}`))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
