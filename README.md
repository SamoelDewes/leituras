# Lumi — Diário de Leitura (PWA)

Aplicativo web progressivo (**PWA Mobile-First**) para estante de livros, avaliações com estrelas, estatísticas anuais de leitura e desafios do clube do livro — feito com **Next.js (App Router)**, **Tailwind CSS**, **Supabase** e pronto para deploy na **Vercel**.

Documentação completa do planejamento em [`docs/PLANEJAMENTO.md`](./docs/PLANEJAMENTO.md).

---

## Como configurar (Supabase + Local + Vercel)

### 1. Criar o banco e Storage no Supabase
1. Crie um projeto no [Supabase](https://supabase.com/).
2. Abra o **SQL Editor** e execute o arquivo [`supabase/migrations/20261201000001_initial_schema.sql`](./supabase/migrations/20261201000001_initial_schema.sql).
   - Isso cria as tabelas (`profiles`, `authors`, `books`, `challenges`), RLS, função de estatísticas e buckets (`book-covers` e `avatars`).

### 2. Configurar variáveis de ambiente
Copie `.env.example` para `.env.local` e preencha:

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua-publishable-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
NEXT_PUBLIC_LUMI_AUTH_DOMAIN=lumi.app
```

> Na **Vercel**, adicione apenas `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_LUMI_AUTH_DOMAIN`. Nunca coloque `SUPABASE_SERVICE_ROLE_KEY` em variáveis públicas.

### 3. Criar o usuário inicial (`angedws`)
No PowerShell, na raiz do projeto:

```powershell
$env:SEED_USERNAME="angedws"
$env:SEED_PASSWORD="SUA_SENHA_DA_CLIENTE"
$env:SEED_FULL_NAME="Angélica Hebertz Dewes"
npm run seed:user
```

Depois disso, basta entrar em `/login` digitando apenas `angedws` e a senha definida.

### 4. Rodar localmente

```powershell
npm install
npm run dev
```

### 5. Instalar no iPhone (PWA)
Abra a URL da **Vercel** no **Safari** → toque em **Compartilhar** → **Adicionar à Tela de Início**. O ícone do **Lumi** aparecerá como aplicativo nativo.
