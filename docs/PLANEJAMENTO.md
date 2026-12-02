# Planejamento do Projeto — Lumi

> Aplicativo web progressivo (**PWA Mobile-First**) de diário de leitura, estante pessoal, avaliações e desafios do clube do livro, hospedado na **Vercel** com backend e banco de dados no **Supabase**.

---

## 1. Visão Geral do Produto

O **Lumi** é um aplicativo pessoal de acompanhamento de leituras desenvolvido sob medida para a cliente (**Angélica Hebertz Dewes**), combinando os melhores elementos visuais e funcionais das referências enviadas (Skoob, Kindle e Cabeceira), com foco em:

- **Simplicidade e carinho visual**: fundo claro suave com cards, ícones e detalhes em **tons pastéis**.
- **Experiência de app nativo no iPhone (PWA)**: instalável na tela inicial do iOS com ícone personalizado, tela cheia (sem barra do navegador) e respeito às *safe areas* (Dynamic Island / barra inferior).
- **Autonomia nos cadastros**: a própria cliente cadastra livros (com upload de capa e número de páginas) e autores, podendo manter livros apenas cadastrados na estante e marcá-los como **Lido** ou **Abandonado** quando quiser.
- **Arquitetura flexível para revisão**: como a cliente já antecipou que fará uma revisão detalhada e pedirá ajustes após a primeira versão, o projeto será estruturado de forma altamente modular (design tokens centralizados, desafios dinâmicos no banco e *Preview Deployments* automáticos na Vercel).

---

## 2. Identidade Visual e Referências Salvas

Todas as imagens de referência enviadas pela cliente foram organizadas em `./referencias/`:

| Referência | Arquivo | O que aproveitar no Lumi |
| :--- | :--- | :--- |
| **Menu** | [`01-referencia-menu.jpg`](./referencias/01-referencia-menu.jpg) | Cards arredondados para **Cadastrar livro**, **Cadastrar autor**, **Desafios** e **Sair do aplicativo**. |
| **Estante** | [`02-referencia-estante.jpg`](./referencias/02-referencia-estante.jpg) | Grade de 3 colunas com capas dos livros cadastrados, contagem de itens e barra de filtros no topo. |
| **Selo "Lido"** | [`03-referencia-selo-lido-kindle.jpg`](./referencias/03-referencia-selo-lido-kindle.jpg) | Faixa/etiqueta diagonal no canto superior da capa escrita **"Lido"** (adaptada para **verde** no estilo post-it/faixa). |
| **Perfil, Cores e Ícone de Metas** | [`04-referencia-perfil-cores-icone-metas.jpg`](./referencias/04-referencia-perfil-cores-icone-metas.jpg) | Layout de estatísticas em cards coloridos, paleta clara com tons pastéis e **ícone da bandeirinha sobre o livro** para a aba **Desafios**. |
| **Ícone — Opção 1** | [`05-icone-opcao-gato-livro.jpg`](./referencias/05-icone-opcao-gato-livro.jpg) | Gato preto minimalista com livro aberto e xícara quente. |
| **Ícone — Opção 2** | [`06-icone-opcao-varinha-lumi.jpg`](./referencias/06-icone-opcao-varinha-lumi.jpg) | Varinha mágica iluminada com estrelas (conecta diretamente com o nome **"Lumi"**). |

### Paleta de Cores Sugerida (Design Tokens)

Baseada na referência do perfil com fundo claro e elementos em tons pastéis:

| Token | Cor (Hex) | Uso |
| :--- | :--- | :--- |
| `--bg-app` | `#F5F6FB` | Fundo principal do aplicativo (lavanda clarinho) |
| `--bg-surface` | `#FFFFFF` | Cards do menu, formulários, modais e barra inferior |
| `--text-primary` | `#223060` | Títulos e textos principais (azul marinho suave, sem preto duro) |
| `--text-secondary` | `#6F7896` | Subtítulos, autores e labels |
| `--pastel-indigo` | `#5B67A2` | Card "Livros lidos no ano" |
| `--pastel-peach` | `#F4B66D` | Card "Páginas lidas no ano" |
| `--pastel-coral` | `#F49B8E` | Card "Média das avaliações" / destaques e aba ativa |
| `--pastel-navy` | `#1F2D5C` | Card secundário / contraste suave |
| `--badge-read` | `#34B37E` | Faixa/Post-it verde **"Lido"** na capa do livro |
| `--badge-abandoned` | `#8E95AB` | Tag/estado para livros em **Abandonados** |
| `--star-gold` | `#F5B942` | Estrelas de avaliação abaixo da capa |

---

## 3. Arquitetura e Stack Tecnológica

```mermaid
flowchart LR
    User["Cliente no iPhone / Web (PWA Lumi)"] --> Vercel["Vercel (Next.js App Router + Tailwind)"]
    Vercel --> SupaAuth["Supabase Auth (Sessao JWT + Login por username)"]
    Vercel --> SupaDB["Supabase PostgreSQL (Tabelas + RLS + Views)"]
    Vercel --> SupaStorage["Supabase Storage (Capas de Livros e Avatares)"]
```

### Stack Escolhida

- **Frontend / Fullstack**: **Next.js (App Router) + TypeScript**
  - Deploy nativo e instantâneo na **Vercel** com *Preview URLs* a cada commit/PR para a cliente testar direto no celular.
  - Suporte nativo a **PWA** (`app/manifest.ts`, `apple-touch-icon`, metadados iOS).
- **Estilização e Componentes**: **Tailwind CSS + shadcn/ui + Lucide Icons**
  - SVGs customizados para o **ícone do app** (varinha/gato) e o **ícone da bandeirinha no livro** da aba Desafios.
- **Backend e Banco de Dados**: **Supabase**
  - **PostgreSQL** com **Row Level Security (RLS)** em todas as tabelas.
  - **Supabase Auth**: autenticação com sessão persistente (a cliente não precisa logar toda vez que abrir o app).
  - **Supabase Storage**: armazenamento das fotos de capa dos livros (com compressão no cliente para WebP/JPEG antes do envio, garantindo carregamento rápido no celular e economia de espaço).
- **Validação e Formulários**: **React Hook Form + Zod** (mensagens claras em português).

---

## 4. Requisitos Funcionais por Tela / Módulo

### 4.1. Navegação Principal (Bottom Bar Mobile-First)

Para manter a interface leve no celular (espelhando o equilíbrio da tela de referência), a barra inferior terá **4 abas principais**:

1. **Estante** — Tela inicial após o login (todos os livros cadastrados + aba de Abandonados).
2. **Desafios** — Com o **ícone da bandeirinha em cima do livro** (diário de leitura / clube do livro).
3. **Perfil** — Estatísticas anuais em cards pastéis + dados do perfil.
4. **Menu** — Cadastrar livro, Cadastrar autor, atalhos rápidos e Sair do aplicativo.

---

### 4.2. Autenticação (Login com Usuário e Senha)

- **Tela de Login**: visual limpo em fundo claro com o ícone do **Lumi**, campos **Usuário** e **Senha** e botão **Entrar**.
- **Como funciona o login por username no Supabase**:
  - O Supabase Auth usa email internamente. Para que a cliente digite apenas o usuário (`angedws`) e a senha, o backend/client traduzirá `username` para um email interno determinístico ou consultará via função RPC segura (ex.: `angedws@lumi.app`) antes de chamar `signInWithPassword`.
  - **Segurança**: a senha inicial solicitada pela cliente será configurada diretamente via seed/painel do Supabase Auth (armazenada com hash bcrypt seguro), **nunca** escrita em texto puro no código-fonte ou no repositório Git.
- **Cadastro fechado (Single-Tenant inicial)**: não haverá botão público de "Criar conta", mantendo o aplicativo privado para ela (mas já estruturado com `user_id` + RLS caso um dia queira liberar para o clube do livro).

---

### 4.3. Estante e Aba "Abandonados"

- **Grade de livros (3 colunas no celular)** exibindo as capas cadastradas em proporção vertical (`2:3`), com cantos arredondados e sombra suave.
- **Filtros / Abas no topo da Estante**:
  - `Todos` — livros cadastrados (não lidos, lendo e lidos).
  - `Lidos` — somente livros marcados como lidos.
  - `Não lidos` — livros que ela cadastrou para deixar guardados e ainda não leu.
  - `Abandonados` — aba dedicada para onde ela move livros abandonados.
- **Busca rápida e ordenação**: busca por título ou autor; ordenação por mais recentes, título (A-Z) ou maior nota.
- **Visual do Card na Estante**:
  - **Capa do livro** (com placeholder elegante em tom pastel caso ainda não tenha imagem).
  - **Post-it / Faixa diagonal verde escrita "Lido"** no canto superior direito da capa (inspirado no print do Kindle), exibido **apenas** quando o status for `read`.
  - **Avaliação em estrelas logo abaixo da capa** (1 a 5 estrelas), permitindo visualizar de imediato a nota dada e ajustar facilmente ao tocar no livro.
- **Detalhes do Livro (Drawer / Página do Livro)**:
  - Capa em destaque, título, autor(a), total de páginas e status atual.
  - Botão de destaque **"Marcar como Lido"** (preenche a data de conclusão automaticamente com o dia atual, editável caso ela queira registrar uma leitura de data anterior).
  - Botão **"Mover para Abandonados"** (ou restaurar para a Estante caso mude de ideia).
  - **Seletor interativo de estrelas** para dar ou alterar a avaliação.
  - Campo opcional de **Anotações / Resenha** (útil para discutir no clube do livro).
  - Seção **"Desafios cumpridos com este livro"** (permite vincular o livro a um ou mais desafios).
  - Ações de **Editar livro** e **Excluir livro** (com confirmação).

---

### 4.4. Menu — Cadastrar Livro e Cadastrar Autor

Seguindo a referência do print do Menu (cards arredondados em grade 2 colunas), adaptado à paleta pastel:

- **Cabeçalho**: Avatar + nome (`Angélica Hebertz Dewes`).
- **Ações principais**:
  - **Cadastrar livro**:
    - Upload da **imagem da capa** (galeria ou câmera do iPhone, com pré-visualização imediata e compressão automática no navegador).
    - **Título** (obrigatório).
    - **Autor(a)** (seletor com busca entre os autores cadastrados + atalho **"+ Cadastrar novo autor"** dentro do próprio formulário para não interromper o fluxo).
    - **Número de páginas** (numérico, obrigatório para a soma automática no Perfil).
    - **Status inicial**: padrão **Não lido** (*"posso cadastrar o livro e não ler, só deixar cadastrado"*), podendo já marcar como **Lido** ou **Abandonado**.
    - Se já cadastrado como **Lido**: libera na hora a **avaliação em estrelas** e a **data de conclusão**.
  - **Cadastrar autor**:
    - Formulário rápido com **Nome do(a) autor(a)** e campo opcional de notas/nacionalidade.
    - Lista de autores cadastrados abaixo, com busca, contagem de livros de cada autor, edição e exclusão.
  - **Desafios** (atalho rápido).
  - **Abandonados** (atalho rápido direto para a aba de abandonados).
  - **Configurações da conta** (trocar foto de perfil, editar nome, alterar senha).
  - **Sair do aplicativo**.

---

### 4.5. Desafios (Diário de Leitura / Clube do Livro)

- **Ícone**: bandeirinha sobre livro fechado (conforme referência de "Metas").
- **Estrutura dinâmica no banco de dados**:
  - Permite importar facilmente a lista completa de desafios que a cliente enviar (via seed inicial) **e** também adicionar, editar, reordenar ou remover desafios diretamente pelo app.
  - Agrupamento por **Ano** (ex.: `2026`).
- **Experiência na tela**:
  - **Card resumo no topo** com barra de progresso em tom pastel (ex.: `6 de 24 desafios concluídos — 25%`).
  - Lista de cards de desafio (checkbox/status, título do desafio, descrição opcional).
  - Ao concluir um desafio, a cliente pode **vincular qual livro da estante cumpriu aquele desafio**, exibindo a miniatura da capa do livro no card do desafio.
  - Filtros rápidos: `Todos`, `Pendentes`, `Concluídos`.

---

### 4.6. Perfil e Estatísticas Anuais

Layout fiel ao estilo de cards pastéis da referência enviada:

- **Topo**: Foto circular da usuária (editável via upload para Supabase Storage) + nome **Angélica Hebertz Dewes**.
- **Seletor de Ano**: padrão no ano atual (ex.: `2026`), permitindo consultar anos anteriores no futuro.
- **Grid de Estatísticas (calculadas em tempo real pelo banco)**:
  1. **Livros lidos no ano** *(card azul índigo pastel)* — total de livros com `status = 'read'` concluídos no ano selecionado.
  2. **Páginas lidas no ano** *(card pêssego/laranja pastel)* — soma automática de `page_count` de todos os livros lidos no ano selecionado.
  3. **Média das avaliações** *(card coral/salmão pastel)* — média aritmética das estrelas dos livros lidos e avaliados no ano (ex.: `4,5 ★`), indicando também quantos livros foram avaliados.
  4. **Desafios concluídos** *(card azul marinho suave — completa o grid 2x2)* — progresso dos desafios do clube no ano (ex.: `8 / 20`).

---

## 5. Modelagem do Banco de Dados (Supabase / PostgreSQL)

```mermaid
erDiagram
    PROFILES ||--o{ AUTHORS : "cadastra"
    PROFILES ||--o{ BOOKS : "possui"
    PROFILES ||--o{ CHALLENGES : "cria"
    AUTHORS ||--o{ BOOKS : "escreve"
    BOOKS ||--o{ CHALLENGES : "cumpre"

    PROFILES {
        uuid id PK "FK auth.users.id"
        text username UK "ex: angedws"
        text full_name "ex: Angelica Hebertz Dewes"
        text avatar_url
        timestamptz created_at
        timestamptz updated_at
    }

    AUTHORS {
        uuid id PK
        uuid user_id FK
        text name
        text notes
        timestamptz created_at
    }

    BOOKS {
        uuid id PK
        uuid user_id FK
        uuid author_id FK
        text title
        text cover_url
        int page_count
        text status "unread | reading | read | abandoned"
        numeric rating "0.5 a 5.0"
        text review
        date finished_at
        date abandoned_at
        timestamptz created_at
        timestamptz updated_at
    }

    CHALLENGES {
        uuid id PK
        uuid user_id FK
        int year
        text title
        text description
        boolean completed
        uuid book_id FK
        int sort_order
        timestamptz completed_at
        timestamptz created_at
    }
```

### Regras de Negócio e Segurança no Banco

- **Row Level Security (RLS)**: habilitado em `profiles`, `authors`, `books` e `challenges`. Cada operação exige `auth.uid() = user_id` (ou `auth.uid() = id` em `profiles`).
- **Storage Buckets**:
  - `book-covers`: arquivos organizados em `{user_id}/{book_id}.webp`, com política RLS restringindo upload/exclusão apenas ao próprio usuário.
  - `avatars`: `{user_id}/avatar.webp`.
- **Cálculo de Estatísticas (SQL View / RPC `get_yearly_stats(p_year int)`)**:
  - `books_read`: `COUNT(*)` onde `status = 'read'` e `EXTRACT(YEAR FROM finished_at) = p_year`.
  - `pages_read`: `COALESCE(SUM(page_count), 0)` para os mesmos livros.
  - `average_rating`: `ROUND(AVG(rating), 1)` onde `status = 'read'`, `rating IS NOT NULL` e `EXTRACT(YEAR FROM finished_at) = p_year`.
  - `challenges_completed` / `challenges_total`: contagem da tabela `challenges` para `year = p_year`.
- **Migrations versionadas**: todas as alterações de banco ficarão em `supabase/migrations/` para evoluir o schema na fase de revisão da cliente sem risco de perda de dados.

---

## 6. Estrutura de Pastas Proposta (Next.js)

Organização orientada a *features* para facilitar manutenção e alterações rápidas após a revisão da cliente:

```text
lumi-app/
├── public/
│   ├── icons/                   # Ícones PWA (192, 512, apple-touch-icon)
│   └── brand/                   # SVGs da varinha / gato / bandeirinha-livro
├── supabase/
│   ├── migrations/              # Scripts SQL versionados (schema + RLS + RPCs)
│   └── seed.sql                 # Seed inicial da conta e dos desafios do clube
├── src/
│   ├── app/
│   │   ├── manifest.ts          # Configuração PWA (nome "Lumi", cores, ícones)
│   │   ├── layout.tsx           # Fontes, viewport iOS, tema claro pastel
│   │   ├── login/               # Tela de autenticação
│   │   └── (app)/               # Grupo autenticado com BottomNav
│   │       ├── layout.tsx       # Shell com barra inferior + verificação de sessão
│   │       ├── estante/         # Biblioteca principal + filtro/aba Abandonados
│   │       ├── desafios/        # Desafios do clube do livro
│   │       ├── perfil/          # Estatísticas anuais e perfil
│   │       └── menu/            # Hub + rotas /menu/novo-livro e /menu/autores
│   ├── features/
│   │   ├── auth/                # Ações e helpers de login por username
│   │   ├── books/               # Cards, selo "Lido", estrelas, upload de capa, formulário
│   │   ├── authors/             # CRUD de autores e combobox de seleção
│   │   ├── challenges/          # Lista, progresso e vínculo com livros
│   │   └── profile/             # Cards de estatísticas pastéis e edição de avatar
│   ├── components/
│   │   ├── ui/                  # Componentes base (shadcn/ui customizados)
│   │   ├── icons/               # Ícones customizados (BandeirinhaLivro, Estrela, LumiLogo)
│   │   └── layout/              # BottomNav, PageHeader, EmptyState
│   └── lib/
│       ├── supabase/            # client.ts, server.ts, middleware.ts
│       └── image-compression.ts # Redimensionamento/compressão de capas antes do upload
└── docs/
    ├── PLANEJAMENTO.md
    └── referencias/             # Prints e ícones enviados pela cliente
```

---

## 7. Roadmap de Implementação

### Fase 1 — Fundação, Auth e Deploy (Vercel + Supabase)
- [ ] Inicializar projeto Next.js (App Router + TypeScript + Tailwind + shadcn/ui).
- [ ] Configurar projeto no Supabase (tabelas, RLS, buckets `book-covers` e `avatars`, função de estatísticas).
- [ ] Implementar autenticação por usuário e senha (`angedws`) com sessão persistente e middleware de proteção de rotas.
- [ ] Configurar PWA (`manifest.ts`, ícones iOS/Android, *safe areas*) e conectar deploy automático na **Vercel**.

### Fase 2 — Menu, Cadastro de Autores e Cadastro de Livros
- [ ] Criar tela **Menu** com cards pastéis e navegação limpa.
- [ ] Implementar CRUD completo de **Autores**.
- [ ] Implementar formulário **Cadastrar livro** com upload + compressão de capa, seleção/criação rápida de autor, número de páginas e status inicial (`Não lido` por padrão).

### Fase 3 — Estante, Selo Verde "Lido", Estrelas e Aba Abandonados
- [ ] Construir grade 3 colunas da **Estante** com busca e filtros (`Todos`, `Lidos`, `Não lidos`, `Abandonados`).
- [ ] Implementar a faixa diagonal verde **"Lido"** no canto da capa (estilo Kindle) apenas para livros lidos.
- [ ] Exibir **estrelas de avaliação** abaixo de cada capa e permitir avaliar/alterar nota no detalhe do livro.
- [ ] Criar tela/drawer de detalhes do livro com ações rápidas: **Marcar como Lido**, **Mover para Abandonados**, **Editar** e **Excluir**.

### Fase 4 — Perfil e Estatísticas Anuais
- [ ] Construir tela **Perfil** inspirada na referência em tons pastéis.
- [ ] Exibir **Livros lidos no ano**, **Páginas lidas no ano** (soma automática) e **Média das avaliações** (+ card de progresso dos desafios).
- [ ] Permitir editar foto de perfil, nome e alternar o ano das estatísticas.

### Fase 5 — Desafios do Clube do Livro
- [ ] Criar tela **Desafios** usando o ícone de **bandeirinha no livro**.
- [ ] Implementar progresso visual, marcação de conclusão, vínculo com livro da estante e CRUD de desafios.
- [ ] Carregar a lista oficial de desafios assim que a cliente enviar.

### Fase 6 — Polimento iOS/PWA e Rodada de Revisão da Cliente
- [ ] Testar instalação na tela inicial do iPhone (Safari → Compartilhar → Adicionar à Tela de Início).
- [ ] Validar uploads de capa pela câmera/galeria do iPhone e tempos de carregamento.
- [ ] Coletar lista de revisões da cliente e aplicar ajustes iterativos via Preview Deployments na Vercel.

---

## 8. Pontos em Aberto para Alinhar com a Cliente

Antes (ou logo no início) do desenvolvimento, vale confirmar estes 5 detalhes com ela:

1. **Ícone oficial do app**: prefere usar a **varinha mágica** (combinando com *Lumi*) ou o **gato preto com livro e xícara** como ícone da tela inicial? *(Sugestão: usar um como ícone do app e o outro como mascote na tela de login e estados vazios!)*
2. **Lista dos desafios**: quando ela puder mandar os desafios do diário de leitura do clube do livro, já deixamos todos cadastrados no primeiro acesso.
3. **Meias-estrelas nas avaliações**: as estrelas abaixo da capa devem ser apenas inteiras (`1` a `5`) ou permitir meias-estrelas (ex.: `4,5 ★`)?
4. **Comportamento da aba "Abandonados"**: ao mover um livro para **Abandonados**, ele deve sair da aba principal **Todos** (ficando separado só em Abandonados) ou continuar aparecendo em Todos? *(Recomendação: sair de "Todos" para manter a estante limpa, aparecendo na aba "Abandonados".)*
5. **Livros lidos de outros anos**: ao marcar um livro como lido, o app usará a data de hoje automaticamente (contando para o ano atual), mas vale deixar a data editável caso ela queira cadastrar livros que leu antes — confirmar se ela prefere assim.
