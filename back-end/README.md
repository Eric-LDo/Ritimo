# Ritmo — API

API das metas semanais do Ritmo, em Bun + Elysia, com Postgres e Drizzle.

## Como rodar

```bash
bun install
cp .env.example .env        # troque o JWT_SECRET por um texto aleatório
bun run db:up               # sobe o Postgres no Docker, porta 5440
bun run db:migrate          # aplica as migrations
bun run dev                 # API em http://localhost:3333
```

Testes e checagem de tipos:

```bash
bun test
bun run typecheck
```

## Variáveis de ambiente

| Variável | Padrão | Para que serve |
| --- | --- | --- |
| `DATABASE_URL` | obrigatória | Conexão com o Postgres |
| `JWT_SECRET` | obrigatória | Assinatura dos tokens |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL` | `15m` / `7d` | Validade do access e do refresh token |
| `PORT` | `3333` | Porta da API |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Origens do front, separadas por vírgula |
| `FRONTEND_URL` | primeira origem do CORS | Base dos links de recuperação de senha e do retorno do Google |
| `APP_TIME_ZONE` | `America/Sao_Paulo` | Fuso usado para saber o dia de hoje e a semana |
| `PASSWORD_RESET_TTL` | `30m` | Validade do link de recuperação |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | vazias | Login com Google; sem elas o login volta para o front com `?google=failed` |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn` ou `error` |

## Rotas

Erros sempre no formato `{ code, message, details }`.

**Autenticação**
- `POST /register` · `POST /login` · `POST /refresh-token`: devolvem `{ token, refreshToken, ttl }` e gravam o refresh token num cookie httpOnly
- `GET /auth/google` · `GET /auth/google/callback`: login com Google
- `POST /forgot-password` `{ email }`: sempre 200; em desenvolvimento o link aparece no log da API
- `POST /reset-password/validate` `{ token }` → `{ email }`, 401 `token_invalid` ou 410 `token_expired`
- `POST /reset-password` `{ token, password }`: troca a senha e derruba as sessões abertas

**Usuário** (com `Authorization: Bearer <token>`)
- `GET /users/me`

**Metas** (com `Authorization: Bearer <token>`)
- `GET /goals/week` → `{ start, end, today, goals, completions }`
- `POST /goals` `{ name, target }`: 409 `goal_name_taken` para nome repetido
- `PATCH /goals/:id` `{ name?, target? }`
- `DELETE /goals/:id`: apaga também as marcações
- `POST /goals/:id/completions`: 409 `goal_already_done_today` ou `goal_already_done`
- `DELETE /completions/:id`

## Regras da semana

- A semana vai de domingo a sábado, no fuso de `APP_TIME_ZONE`.
- Cada meta pode ser marcada uma vez por dia, até o número de vezes da semana.
- Diminuir a quantidade abaixo do que já foi marcado é permitido: a meta só fica fechada até domingo.

## Organização

```
src/
  config/        variáveis de ambiente
  database/      schema do Drizzle, conexão e migrations
  modules/       auth, users e goals: controller → service → repository (interface + Drizzle)
  shared/        erros, logger, relógio, calendário e e-mail
tests/           testes com repositórios em memória, sem precisar de banco
```
