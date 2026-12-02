import { createServer } from 'node:http'

const products = [
  { id: 'work-gloves', name: 'Work gloves' },
  { id: 'safety-glasses', name: 'Safety glasses' },
]

createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json')
  if (request.method === 'GET' && request.url === '/health') {
    return response.end(JSON.stringify({ ok: true }))
  }
  if (request.method === 'GET' && request.url === '/') {
    return response.end(JSON.stringify({ stage: process.env.DEPLOY_STAGE, products }))
  }
  response.statusCode = 404
  return response.end(JSON.stringify({ error: 'Not found' }))
}).listen(Number(process.env.PORT ?? 8080))
