# sinutre-back

Backend do **SiNutre — Sistema de Ingestão de Macronutrientes**.

Stack: **TypeScript + Express 4 + Prisma 5 + PostgreSQL (Supabase)**.

## Links do Projeto

- **API em produção (Railway):** https://sinutre-backend-production-83a1f60a.up.railway.app
- **Healthcheck:** https://sinutre-backend-production-83a1f60a.up.railway.app/health
- **Frontend em produção (Vercel):** https://sinutre-frontend-gamma.vercel.app
- **Repositório do Backend:** https://github.com/andersonmarcoss/sinutre-backend
- **Repositório do Frontend:** https://github.com/andersonmarcoss/sinutre-frontend

## Estrutura

```text
src/
├── config/       # validação e leitura das variáveis de ambiente (env.ts)
├── constants/    # enums e constantes de domínio (MEAL_CHOICES, LEVEL_CHOICES, etc.)
├── controllers/  # camada HTTP (auth, food, meals, metrics, profile)
├── dto/          # tipagens de entrada e saída (foodDTO, mealDTO, mealSummaryDTO, profileDTO)
├── middlewares/  # autenticação JWT (auth.middleware) e erros globais (error.middleware)
├── routes/       # definição das rotas da API (auth, food, meals, metrics, profile)
├── services/     # regras de negócio e acesso ao Prisma (auth, food, meal, metrics, profile)
├── utils/        # helpers reutilizáveis (parseId)
├── validation/   # validação de entrada campo a campo (food, meal, profile)
├── app.ts        # configuração do Express, CORS, rotas e errorHandler
├── index.ts      # inicialização do servidor
└── prisma.ts     # instância do PrismaClient
```

## Setup

```bash
npm install
cp .env.example .env          # preencha DATABASE_URL, GITHUB_CLIENT_ID/SECRET, JWT_SECRET e URLs
npx prisma migrate dev        # aplica as migrations no banco PostgreSQL
npm run dev
```

Em produção (Railway):
- Build: `npm run build` (`prisma generate && tsc`)
- Start: `npm start` (`prisma migrate deploy && node dist/index.js`)

---

## Requisitos Complementares Implementados (12 / 12)

> **Documentação detalhada (Notion):** Para acompanhar o detalhamento técnico da implementação dos 12 requisitos, acesse: [Novas funcionalidades (Requisitos 1 - 12)](https://app.notion.com/p/Novas-funcionalidades-423c373854db8027abc6ea211bb45e7a?source=copy_link).

| Ref. | Requisito | Onde ver na tela / API | Pts |
| :--- | :--- | :--- | :---: |
| **01** | Alterar um alimento cadastrado | `/foods` (botão de editar em cada card → `PUT /foods/:id`) | 0,75 |
| **02** | Excluir um alimento cadastrado | `/foods` (botão de lixeira + `ConfirmModal` → `DELETE /foods/:id`) | 0,50 |
| **03** | Validação de dados no cadastro/alteração de alimento | Modal de alimento em `/foods` (`POST` e `PUT /foods`) | 0,50 |
| **04** | Cadastrar dados do perfil (meta, altura, peso) com validação | `/profile` (`GET` e `POST /profile`) | 1,00 |
| **05** | Alterar os dados complementares do perfil | `/profile` com botão *Desfazer* (`PUT /profile`) | 0,50 |
| **06** | Exibir a meta calórica real no dashboard | `/` no card *Calorias / Meta Diária* (ou convite p/ `/profile`) | 0,50 |
| **07** | Sinalizar quando a meta diária for ultrapassada | `/` com alerta vermelho acima dos cards + card em `bg-error` | 0,50 |
| **08** | Criar página de métricas no menu com dois componentes | `/metrics` no menu lateral (`BmiCard` + `WeeklyCaloriesCard`) | 0,50 |
| **09** | Exibir o IMC do usuário e sinalizar a faixa | `/metrics` (`BmiCard` com valor, selo OMS e régua proporcional) | 0,75 |
| **10** | Média calórica dos últimos 7 dias e relação com a meta | `/metrics` (`WeeklyCaloriesCard` com média, selo e gráfico) | 1,00 |
| **11** | Permitir que o usuário faça logout | Botão *Sair* no rodapé da `Sidebar` (com confirmação) | 0,50 |
| **12** | Mudar as cores da interface | Seletor de temas na `Sidebar` (`Claro`, `Escuro`, `Oceano`) | 0,50 |

---

## Decisões Técnicas Tomadas

- **Unidade da altura (`cm`):** Adotada altura em centímetros (faixa validada de `50` a `272` cm), convertida para metros no cálculo do IMC (`GET /metrics`).
- **Exclusão de alimento em uso (`409 Conflict`):** Ao tentar excluir um alimento já vinculado a alguma refeição em `MealFood`, a API bloqueia com status `409` informando em quantas refeições ele é usado, preservando o histórico nutricional das refeições passadas.
- **Histórico do perfil (`HealthData` e `WeightLog`):** Na atualização do perfil (`PUT /profile`), quando meta ou nível de atividade mudam, o `HealthData` anterior é encerrado (`isActive = false`, `closedAt = now()`) e um novo registro ativo é criado; quando altura ou peso mudam, um novo `WeightLog` é registrado.
- **Média calórica dos últimos 7 dias e fuso horário:**
  - *Janela:* hoje + os 6 dias anteriores (7 dias no total).
  - *Divisor:* total dividido pelo **número de dias com refeição registrada** (evita distorcer a média com `0 kcal` em dias sem registro; quando não há registros, retorna `averageCalories: null` sem dividir por zero).
  - *Classificação da meta:* tolerância de `±10%` (`< 90%` Abaixo da meta; `90%–110%` Dentro da meta; `> 110%` Acima da meta).
  - *Fuso horário:* o frontend envia `new Date().getTimezoneOffset()` para `GET /metrics?tzOffset=...`, e o backend ajusta cada `eatTime` para o relógio local do usuário antes de agrupar por dia.

---

## Melhorias e Correções no Código Base (Frontend e Backend)

Antes da implementação das novas funcionalidades do Projeto Final, foi realizada uma refatoração completa no código-base dos dois repositórios (`sinutre-frontend` e `sinutre-backend`) para melhorar a organização, eliminar código morto e corrigir defeitos pré-existentes:

> **Documentação detalhada (Notion):** Para mais detalhes técnicos (Melhorias 1 a 5), acesse o registro completo no Notion: [Ver detalhamento das melhorias](https://app.notion.com/p/Melhorias-no-c-digo-existente-Sinutre-realizadas-antes-das-adi-es-41bc373854db809b9883f0757dd4b96c?source=copy_link).

### 1. Limpeza de arquivos duplicados, código morto e consolidação de rotas (Frontend)
- **Problema:** O frontend possuía pastas/arquivos duplicados sem uso (`src/contexts/AuthContext.tsx` e `src/routes/ProtectedRoute.tsx`), dados mockados obsoletos (`src/data/mockData.ts`), uma função `apiFetch` não utilizada em `src/lib/api.ts`, comentários de código morto e dois blocos idênticos de `<ProtectedRoute><AppLayout /></ProtectedRoute>` em `src/routes/index.tsx`.
- **O que foi feito:**
  - Removidos os arquivos/pastas não utilizados (`src/contexts/`, `src/routes/ProtectedRoute.tsx` e `src/data/mockData.ts`).
  - Removida a função redundante `apiFetch` em `src/lib/api.ts`, padronizando todas as chamadas HTTP no cliente `axios` (`api`).
  - Removidos comentários mortos e props sem uso (`onSave` em `AddMealModal` e `DashboardPage`, comentários em `Sidebar.tsx` e `mealCategories.ts`).
  - Unificadas as rotas autenticadas (`/`, `/foods`, posteriormente `/metrics` e `/profile`) sob um único bloco `<ProtectedRoute><AppLayout /></ProtectedRoute>` em `src/routes/index.tsx`.

### 2. Correção das regras de Hooks (`B3`), padronização de serviços e unificação de tipos (Frontend)
- **Problema:** `DashboardPage.tsx` e `AddMealModal.tsx` possuíam um `return` condicional antes das chamadas de Hooks (`useState`, `useEffect`, `useMemo`, `useMealModal`), gerando 9 erros no ESLint (`react-hooks/rules-of-hooks`) e risco de quebra em runtime. Além disso, `DashboardPage.tsx` chamava `api.get('/meals')` diretamente em vez de usar `mealService.ts`, e havia tipos duplicados entre `src/types/meal.ts` e `src/types/mealSummary.ts`.
- **O que foi feito:**
  - Movidos todos os Hooks para o topo de `DashboardPage.tsx` e `AddMealModal.tsx`.
  - Adicionado reset/sincronização de estado via `useEffect` em `AddMealModal.tsx` e transformados os inputs de `MealMetadataForm.tsx` em controlados (`value=...`), evitando dados residuais ao alternar categorias de refeição.
  - Centralizada a busca de refeições em `getMeals()` dentro de `src/services/mealService.ts`.
  - Unificadas as interfaces `Meal`, `MealItem` e `CreateMealPayload` em `src/types/meal.ts`, removendo a duplicata `src/types/mealSummary.ts`.

### 3. Modularização em camadas (`Routes → Controllers → Services`) e tratamento global de erros (`B1`) (Backend)
- **Problema:** No Express 4, erros lançados em rotas `async` (como o `throw` ao cadastrar refeição com alimento inexistente ou falhas do Prisma) não eram capturados e derrubavam o servidor. Além disso, `food.routes.ts` misturava rota e queries Prisma sem controller/service, `auth.me.ts` estava isolado em um arquivo separado de `auth.controller.ts` e os arquivos em `src/dto/` não estavam sendo utilizados.
- **O que foi feito:**
  - Criado `src/middlewares/error.middleware.ts` com `HttpError` (com suporte opcional a `fields`), `asyncHandler` e `errorHandler` registrado ao final de `src/app.ts`.
  - Criada a camada `src/services/` (`food.service.ts`, `meal.service.ts`, `auth.service.ts`, e posteriormente `profile.service.ts` e `metrics.service.ts`) separando regras de negócio e queries Prisma da camada HTTP.
  - Criado `src/controllers/food.controller.ts` e enxugado `src/routes/food.routes.ts`.
  - Consolidada a função `me` em `src/controllers/auth.controller.ts`, removendo `src/controllers/auth.me.ts`.
  - Ativados e alinhados os DTOs em `src/dto/` (`foodDTO.ts`, `mealDTO.ts`, `mealSummaryDTO.ts`) e envolvidas todas as rotas assíncronas com `asyncHandler`.

### 4. Correções de consultas (`B4`, `B5`), preservação de histórico (`B6`) e integridade em refeições (Backend)
- **Problema:** `GET /foods` aplicava `take: 10` fixo mesmo sem busca (ocultando alimentos após o 10º); no PostgreSQL, a busca diferenciava maiúsculas de minúsculas; `GET /meals` recalculava os totais nutricionais a partir da tabela `Food` atual em vez de usar os valores históricos gravados em `MealFood`; `createMeal` não validava categoria, data, itens vazios ou gramas inválidas e falhava quando o mesmo `foodId` era enviado mais de uma vez.
- **O que foi feito:**
  - Em `src/services/food.service.ts`, aplicado o filtro por nome e o limite `take: 10` apenas quando há termo de busca não vazio (`B4`), e ativado `mode: 'insensitive'` para busca case-insensitive no PostgreSQL (`B5`).
  - Em `src/services/meal.service.ts`, corrigido `listMeals` para somar diretamente `foodG`, `calories`, `carbs`, `protein` e `fat` armazenados em `MealFood` (`B6`), preservando o histórico nutricional das refeições antigas.
  - Em `createMeal`, adicionadas validações explícitas com `HttpError(400, ...)` para `type` (`MEAL_CHOICES`), `eatTime`, lista `items` não vazia e `grams > 0`, além da consolidação de `foodId` duplicados antes da transação.

### 5. Correções de data (`B2`), tema (`B7`), arredondamento (`B8`) e tratamento de erros na interface (Frontend)
- **Problema:** O cálculo de calorias do dia em `DashboardPage.tsx` comparava `getDay()` (dia da semana, 0–6) em vez de `getDate()`; `MacroStat.tsx` e `DashboardPage.tsx` usavam cores fixas (`bg-red-700`, `text-gray-500`) que não acompanhavam temas; `MacroStatsBar.tsx` sinalizava erro com `<` (pintando de vermelho quando igual à meta); cálculos em ponto flutuante exibiam dízimas na tela (ex.: `5.800000000000001 g`); e os modais não exibiam mensagens de erro retornadas pela API.
- **O que foi feito:**
  - Criados os helpers `isSameLocalDay` e `isSameLocalMonth` em `src/utils/date.ts` e corrigido o filtro diário em `DashboardPage.tsx` (`B2`).
  - Substituídas as cores fixas por tokens semânticos do tema daisyUI (`bg-error`, `text-error-content`, `text-base-content/60`) em `MacroStat.tsx` e `DashboardPage.tsx` (`B7`), e ajustada a condição de meta ultrapassada para `>` em `MacroStatsBar.tsx`.
  - Criado o helper `formatNumber` em `src/utils/number.ts` e aplicado em `MacroStat`, `MealMacrosSummary`, `MealItemsTable`, `MealsTableRow` e `MealListItem` (`B8`).
  - Implementado `getApiError` em `src/lib/api.ts` e adicionado tratamento de erro com feedback visual (`alert alert-error`) e estado de carregamento em `AddMealModal.tsx` e `AddFoodModal.tsx`.

---

## Funcionalidades e Melhorias Extras Implementadas

> **Documentação detalhada (Notion):** Para mais detalhes sobre todas as melhorias extras abaixo, acesse: [Funcionalidades extras](https://app.notion.com/p/Funcionalidades-extras-426c373854db804eafeadebff978831b?source=copy_link).

1. **Tema escuro customizado (`sinutre-escuro`) e tema oceano (`sinutre-oceano`):**
   - Além de cumprir a troca de cores da interface (Requisito 12), foi implementado um modo escuro completo respeitado por todos os componentes internos, cards, gráficos e modais, inicializado antes da renderização do React (`initTheme` em `main.tsx`) para evitar *flash* visual ao recarregar.
2. **Modal de confirmação reutilizável (`ConfirmModal` via `createPortal`):**
   - Substitui `window.confirm()` por um modal estilizado do daisyUI renderizado em `document.body` (evitando limitações de CSS de containers pais como a `Sidebar`), reutilizado no logout, na exclusão de alimentos e na exclusão de refeições, com estado de `loading` durante a requisição.
3. **Data atual pré-carregada no modal de criação de refeição:**
   - Separação do campo em `date` + `time` (`MealMetadataForm.tsx`), preenchendo automaticamente a data local atual ao abrir o modal de criação e mantendo o horário em branco (`--:--`) até ser informado.
4. **Edição de refeições + validação campo a campo (`PUT /meals/:id`):**
   - Implementada a rota `PUT /meals/:id` com checagem de dono, atualização dos dados e substituição transacional dos itens em `MealFood`.
   - Criada validação completa no backend (`src/validation/meal.validation.ts`) e no frontend (`src/validation/mealValidation.ts` + validação inline em `MealItemForm.tsx`), permitindo inclusive alterar a categoria durante a edição e convertendo corretamente os horários UTC para o fuso local (`toLocalDateTimeInput`).
5. **Exclusão de refeições (`DELETE /meals/:id`):**
   - Implementada a exclusão segura de refeições removendo primeiro os registros vinculados em `MealFood` dentro de uma transação Prisma (`findOwnedMeal`) e atualizando os totais do dashboard e das métricas.
6. **Ações diretas nas linhas de refeição (`MealRowActions`):**
   - Substituído o botão genérico de reticências (`...`) em `MealsTableRow` (desktop) e `MealListItem` (mobile) pelo componente compartilhado `MealRowActions`, exibindo botões dedicados de **Editar** e **Excluir**.
7. **Segurança no fluxo OAuth — *One-Time Auth Code Exchange* (sem JWT na URL):**
   - No código original, o callback do GitHub redirecionava para o frontend com `?token=<JWT>` na URL, expondo o token em logs HTTP, histórico do navegador e cabeçalho `Referer`.
   - O fluxo foi aprimorado para gerar um código aleatório criptográfico de uso único (`crypto.randomBytes(32)`, TTL de 60 segundos) enviado em `/?code=...`, que o frontend (`ProtectRoute` + `authService` com deduplicação contra `React.StrictMode`) troca pelo JWT no corpo de um `POST /auth/exchange`, invalidando o código imediatamente após o uso.