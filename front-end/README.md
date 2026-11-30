# Ritmo — Front-end

Next.js 16 (App Router), React 19, TypeScript e Tailwind CSS v4.

## Como rodar

```bash
npm install
cp .env.example .env.local
npm run dev                 # http://localhost:3000
```

A API precisa estar rodando (veja o [README do back-end](../back-end/README.md)).

| Variável | Padrão | Para que serve |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | — | Endereço da API, por exemplo `http://localhost:3333` |
| `NEXT_PUBLIC_GOALS_SOURCE` | `api` | `demo` usa dados de exemplo nas telas de metas, sem precisar do back de metas |

No modo `demo`, dá para ver cada estado do Figma pela URL: `/home?demo=loading`, `error`, `empty`, `nothing`, `completed`, `single`, `many`, `offline`, `save-error`, `delete-error` ou `complete-error`.

## Scripts

```bash
npm run dev       # servidor de desenvolvimento
npm run build     # build de produção
npm run lint      # ESLint
npm test          # testes das regras (node --test)
```

## Rotas

| Rota | Tela |
| --- | --- |
| `/` | Entrar |
| `/create` | Criar conta |
| `/forget` · `/link-sent` · `/link-expired` · `/new-password` | Recuperação de senha |
| `/auth/google` | Retorno do login com Google |
| `/home` | Semana |
| `/goals` | Suas metas |

`/home` e `/goals` exigem sessão; `/`, `/create` e `/forget` mandam para `/home` quem já está logado.

## Organização

```
app/
  (pages)/          telas por rota
  components/       componentes do design system (Button, Field, Chip, Drawer, Dialog, Stepper, Toast…)
  lib/              regras puras (auth-helpers, week) e hooks (useOnline, useToast, useCountdown)
  services/         API, sessão, autenticação e metas (GoalsGateway + store da semana)
  types/            contratos com a API
  globals.css       tokens do Figma no @theme do Tailwind
tests/              testes das regras de autenticação e da semana
```
