# Ritmo — Metas semanais

App para cadastrar atividades que fazem bem e acompanhar quantas vezes por semana cada uma foi feita.

Teste técnico para a vaga de Desenvolvedor Full Stack da Segurali / Startali.

- **Design (Figma):** [Ritmo — Metas semanais](https://www.figma.com/design/pYxjORuGG52K8AMrjQEtIA)
- **Front-end:** Next.js 16, React 19, TypeScript e Tailwind CSS v4 (`front-end/`)
- **Back-end:** Bun, Elysia, Drizzle ORM e PostgreSQL (`back-end/`)

## Como rodar

Pré-requisitos: [Bun](https://bun.sh) 1.3+, Node.js 20+ e Docker.

### 1. Banco e API

```bash
cd back-end
bun install
cp .env.example .env        # troque o JWT_SECRET por um texto aleatório com 32+ caracteres
bun run db:up               # Postgres 17 no Docker, porta 5440
bun run db:migrate          # cria as tabelas
bun run dev                 # API em http://localhost:3333
```

### 2. Front-end

```bash
cd front-end
npm install
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:3333
npm run dev                 # http://localhost:3000
```

Abra http://localhost:3000, crie uma conta e cadastre as metas.

### Testes e checagens

```bash
cd back-end && bun test && bun run typecheck
cd front-end && npm test && npm run lint && npx tsc --noEmit
```

## O que tem

**Autenticação (telas 1.1 a 1.4)**
- Entrar, criar conta, esqueci a senha, link enviado, link expirado e nova senha
- Login com Google (OAuth), que funciona depois de preencher `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no `.env` do back
- Telas logadas redirecionam para o Entrar sem sessão; Entrar e Criar conta redirecionam para a semana quando já existe sessão

**Metas (telas 2.1 a 2.4)**
- **Semana:** barra de progresso, uma chip por meta para marcar o dia, histórico agrupado por dia com Desfazer
- **Cadastrar e editar meta:** drawer no desktop e bottom sheet no mobile, com validação de nome repetido e de 1 a 7 vezes por semana
- **Suas metas:** lista com editar e excluir, confirmação antes de excluir
- Estados do Figma: carregando, erro, sem conexão, vazio, nada feito, semana fechada, salvando, erro ao salvar e toasts com Desfazer

## Regras de negócio

- A semana vai de **domingo a sábado**, no fuso de `APP_TIME_ZONE` (padrão `America/Sao_Paulo`). O dia de hoje vem do servidor.
- Cada meta pode ser marcada **uma vez por dia**, até o número de vezes da semana. As duas regras são validadas na API e garantidas no banco.
- Nome de meta não se repete para o mesmo usuário, sem diferenciar maiúsculas e acentos.
- Diminuir a quantidade abaixo do que já foi marcado é permitido: a meta só fica fechada até domingo.
- Excluir uma meta apaga também as marcações dela.

## Decisões técnicas

**Back-end**
- Camadas com dependência por interface (SOLID): controller → service → repositório. As implementações concretas (Drizzle, JWT, hash, Google, e-mail, relógio) só são criadas no `src/index.ts`, por isso os testes rodam com repositórios em memória, sem banco.
- JWT com access token de 15 minutos e refresh token de 7 dias, também em cookie httpOnly. O `token_version` do usuário invalida todas as sessões quando a senha muda.
- Senhas com `Bun.password` (argon2id). Recuperação de senha com token de uso único, válido por 30 minutos, guardado só como hash.
- Erros sempre no formato `{ code, message, details }`, que o front traduz para as mensagens das telas.
- Migrations versionadas com Drizzle Kit em `back-end/drizzle/`.

**Front-end**
- Access token só em memória. Ao recarregar a página, a sessão volta pelo refresh token do cookie; um 401 renova o token uma vez e repete a chamada.
- Componentes próprios a partir do Figma (Button, Field, Chip, Progress, Drawer, Dialog, Stepper, Toast…) e tokens de cor, tipografia e espaçamento no `@theme` do Tailwind.
- Store da semana compartilhado entre as telas, com atualização otimista ao marcar e desfazer, e cache no aparelho para o estado sem conexão.
- Os dados vêm por um `GoalsGateway`: a implementação da API é a padrão. Com `NEXT_PUBLIC_GOALS_SOURCE=demo`, o front usa dados de exemplo e aceita `?demo=` na URL para ver cada estado do Figma (`loading`, `error`, `empty`, `nothing`, `completed`, `single`, `many`, `offline`, `save-error`, `delete-error`, `complete-error`).

## Estrutura

```
back-end/
  src/config/        variáveis de ambiente validadas
  src/database/      schema, conexão e migrations
  src/modules/       auth (senha, Google, recuperação), users e goals
  src/shared/        erros, logger, guard de autenticação, relógio, calendário e e-mail
  tests/             testes com repositórios em memória
front-end/
  app/               páginas (App Router), componentes, lib e services
  tests/             testes das regras de autenticação e da semana
```

Mais detalhes da API, variáveis de ambiente e rotas em [`back-end/README.md`](back-end/README.md).

## Pendências conhecidas

- O e-mail de recuperação ainda não é enviado de verdade: em desenvolvimento, o link aparece no log da API. Basta implementar a interface `Mailer` com um provedor (Resend, SMTP…).
- O fuso horário é um só para a aplicação inteira.
- Não há limite de tentativas em `/login` e `/forgot-password`.
