#!/usr/bin/env node
import { createServer } from 'vite'

const server = await createServer({
  middlewareMode: false,
})

await server.listen()
