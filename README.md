# FerramentariaPlataforma_Neon_Vercel

Sistema web para gestão de estoque, EPIs, patrimônio, equipamentos, certificados,
documentos e usuários.

## Rodar localmente

Pré-requisitos: Node.js 20+

1. Instale dependências:
   `npm install`
2. Configure variáveis locais com base em `.env.example`.
3. Rode em desenvolvimento:
   `npm run dev`

## Environment Variables

Local (`.env.local`):

1. `NODE_ENV=development`
2. `API_PORT=3001`
3. `DATABASE_URL_POOLER=<sua string do Neon pooler>`
4. `DATABASE_URL=<sua string do Neon direta>`
5. `DATABASE_POOL_MAX=10`
6. `DATABASE_POOL_IDLE_TIMEOUT=30000`
7. `DATABASE_CONNECTION_TIMEOUT=10000`
8. `GEMINI_API_KEY=<sua chave>`

Vercel (Project Settings -> Environment Variables):

1. `NODE_ENV=production`
2. `DATABASE_URL_POOLER=<sua string do Neon pooler>`
3. `DATABASE_URL=<sua string do Neon direta>`
4. `DATABASE_POOL_MAX=10`
5. `DATABASE_POOL_IDLE_TIMEOUT=30000`
6. `DATABASE_CONNECTION_TIMEOUT=10000`
7. `GEMINI_API_KEY=<sua chave>`
8. `BLOB_READ_WRITE_TOKEN=<token do Vercel Blob>` (somente quando ativar uploads via Blob)

## Deploy

- Frontend: Vercel
- Banco de dados: Neon (PostgreSQL)
