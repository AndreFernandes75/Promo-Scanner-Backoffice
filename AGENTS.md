# AGENTS.md — Promo-Scanner Backoffice

> Contrato operacional para **qualquer agente de IA** (Claude, Codex, Copilot, Cursor…) e para humanos que trabalhem neste repositório.
> Lê este ficheiro **inteiro** antes de alterar o que quer que seja. Em caso de conflito, a ordem de precedência é:
> **instrução explícita do responsável humano › este AGENTS.md › README.md › convenções inferidas do código.**

---

## 0. Regras de ouro (não negociáveis)

1. **Nunca** escrever segredos reais (passwords, access keys, tokens, client secrets) em ficheiros versionados, commits, PRs, logs, issues ou mensagens de chat.
2. **Nunca** executar nada contra **PROD (`165.227.173.57`)**. Este repositório só faz deploy para **DEV (`159.173.143.87`)**.
3. **Nunca** fazer `git push --force`, reescrever histórico de `main`/`develop`, nem apagar branches remotos sem autorização explícita.
4. **Toda a alteração tem rasto**: branch dedicado → commits Conventional Commits → entrada no `CHANGELOG.md` → PR com o template preenchido. Sem exceções, incluindo alterações "pequenas".
5. **Não inventar comandos, endpoints ou variáveis.** Se algo não está neste ficheiro nem no código, pergunta ou verifica antes de assumir.
6. Antes de dar uma tarefa por concluída, correr a **checklist da secção 9**.

---

## 1. Contexto do produto

O **Promo-Scanner** recolhe e analisa preços/promoções da concorrência por insígnia (cliente: Pingo Doce). O ecossistema tem três partes:

| Componente | Repositório | Tecnologia | Papel |
|---|---|---|---|
| **Backoffice** (este repo) | `Promo-Scanner-Backoffice` | Angular 22 + Keycloak + MinIO | Gestão CRUD das tabelas e Drive de ficheiros |
| **Backend / API** | repo separado (container `spring_pingodoce`, branch `develop`) | Spring Boot | API REST `/api/*`, valida JWT Keycloak, acede ao PostgreSQL e ao MinIO |
| **App móvel** | repo separado | Expo / React Native | Recolha de preços em loja |

> ⚠️ **O código do backend Spring Boot NÃO está neste repositório.** Este repo só fornece a **infra de suporte** (Keycloak, MinIO) e o **frontend**. Alterações à API exigem um PR no repo do backend; aqui documenta-se apenas o **contrato** (secção 5).

### Tabelas geridas (domínio)
- `cabaz_recolha` — recolhas de preços por loja/artigo
- `cabaz_semanal` — cabaz semanal de referência
- `artigos_concorrencia` — artigos da concorrência e correspondências
- `lojas_insignias` — lojas por insígnia (restrito a `admin`/`operator`)

---

## 2. Arquitetura e estrutura

```
Promo-Scanner-Backoffice/
├── AGENTS.md                     # este ficheiro
├── CHANGELOG.md                  # registo de alterações (obrigatório atualizar)
├── .env.example                  # inventário de variáveis — SEM valores reais
├── docs/adr/                     # Architecture Decision Records
├── .github/pull_request_template.md
├── docker-compose.yml            # stack LOCAL (Keycloak + MinIO)
├── docker-compose.dev.yml        # stack DEV (Keycloak + MinIO + Frontend nginx)
├── deploy/deploy-dev.sh          # deploy na máquina DEV (infra | all)
├── start-*.ps1                   # arranque nativo Windows (D:\tools\promoscanner-runtime)
├── keycloak/
│   ├── realm-export.json         # realm 'promoscanner', client público PKCE, roles, users de teste
│   └── themes/promoscanner/      # tema de login personalizado (PT/EN)
├── minio/Dockerfile              # MinIO a partir da release oficial (versão fixada)
└── frontend/                     # Angular 22 standalone + Tailwind + ngx-translate + oidc-client-ts
    ├── Dockerfile                # build Node 24 → nginx:alpine (porta 8080)
    ├── nginx.conf                # SPA fallback
    └── src/
        ├── config/config.json        # config RUNTIME local
        ├── config/config.dev.json    # config RUNTIME DEV (montada no container)
        ├── environments/*.ts         # só flags de build (production/envName) — sem URLs nem segredos
        ├── assets/i18n/{pt,en}.json  # traduções (pt é fallback)
        └── app/
            ├── core/     # callbacks OIDC, configs, guards, interceptors, models, services, utils
            ├── shared/   # pipes e componentes reutilizáveis
            └── pages/    # dashboard | operations (CRUD) | drive (MinIO)
```

### Fluxo de configuração
- A configuração é carregada em **runtime** a partir de `config/config.json` por `AppConfigurationService` (`provideAppInitializer`). **Não** colocar URLs nem flags de ambiente em `environments/*.ts`.
- Em DEV, `docker-compose.dev.yml` monta `config.dev.json` por cima de `/usr/share/nginx/html/config/config.json`. **A mesma imagem serve qualquer ambiente**; muda apenas o ficheiro montado.
- ⚠️ `config.json` é **servido publicamente ao browser**. Tudo o que lá estiver é visível a qualquer utilizador. Ver secção 7.

### Autenticação e autorização
- OIDC Authorization Code + **PKCE** com `oidc-client-ts`, client **público** `promoscanner-backoffice` (sem client secret — correto para SPA).
- `authInterceptor` anexa `Authorization: Bearer <access_token>` **apenas** a pedidos cujo URL começa por `apiUrl`. Não alargar este filtro (evita fuga de tokens para terceiros).
- Roles de realm: `admin`, `operator`, `viewer`. O mapeamento role → funcionalidade está em `config.json > roleMapping` e é aplicado por `RoleMappingService` + `roleAuthorizationGuard`.
- **A autorização no frontend é só cosmética.** O backend tem de validar roles em cada endpoint. Qualquer nova permissão exige o controlo equivalente no backend.
- `enableDevDemoLogin` permite login "Demo" sem Keycloak (sessão em `localStorage`). **Tem de estar `false` em DEV/PROD.**

---

## 3. Ambientes

| Ambiente | Onde | Frontend | Keycloak | MinIO API / Consola | API Spring |
|---|---|---|---|---|---|
| **Local** | máquina do dev | `http://localhost:4200` (`ng serve`) | `:8085` | `:9000` / `:9001` | mock (`useMockData: true`) ou DEV |
| **DEV** | `159.173.143.87` | `https://backoffice.levelsourcelda.com` (`:4200`) / `https://relatorios.levelsourcelda.com` | `https://auth-dev.levelsourcelda.com` (`:8085`) | `:9000` / `:9001` | `https://api-dev.levelsourcelda.com/api` (`:8080/api`) |
| **PROD** | `165.227.173.57` | — | — | — | **fora do âmbito deste repo. Não tocar.** |

### 3.1 Estado persistente do Keycloak em DEV (`promoscanner_keycloak` — NÃO APAGAR VOLUME)
A instância `promoscanner_keycloak` em DEV (`159.173.143.87`) guarda dados reais na BD H2 do volume Docker `promo-scanner-backoffice_keycloak_data` (como `--import-realm` ignora realms já existentes, estas configurações vivem no volume persistente):
- **Utilizadores `admin` reais configurados (2026-12-17)**:
  - `andre.fernandes@levelsource.pt` (`andre.fernandes`)
  - `dev@levelsource.pt` (`dev`)
  - `rosa.mendes@jeronimo-martins.com` (`rosa.mendes`)
  - `florbela.monteiro.baptista@jeronimo-martins.com` (`florbela.monteiro.baptista`)
  - `gabriella.carpinteira@jeronimo-martins.com` (`gabriella.carpinteira`)
  - `joao.antunes@jeronimo-martins.com` (`joao.antunes`)
  - Todos possuem roles de realm `admin`, `operator`, `viewer` (e `realm-admin` em `realm-management`) e foram criados com palavra-passe temporária (`requiredActions: ["UPDATE_PASSWORD"]` no 1.º login). **Nenhuma password real está ou deve estar em ficheiros Git.**
- **SMTP e recuperação de password ("Esqueceu-se da palavra-passe?")**:
  - Configurado em `realms/promoscanner > smtpServer`: `smtp.gmail.com:587` (`STARTTLS`, `auth: true`), remetente `"Promo-Scanner Backoffice" <promoscannersupport@gmail.com>` (reutilizando o canal SMTP da aplicação; segredo guardado apenas na BD do Keycloak). As contas do Keycloak são 100% independentes da tabela `users` da app móvel no PostgreSQL.
- **Logout OIDC HTTPS**:
  - O client `promoscanner-backoffice` tem `https://backoffice.levelsourcelda.com` e `https://relatorios.levelsourcelda.com` (com e sem `/*`) autorizados tanto em `redirectUris` como em `attributes["post.logout.redirect.uris"]` (sincronizado também em `keycloak/realm-export.json`).
- ⚠️ **Regra crítica para qualquer agente**: **NUNCA** executar `docker compose down -v` nem apagar `promo-scanner-backoffice_keycloak_data` em DEV. Qualquer ajuste ao realm vivo em DEV deve ser feito de forma cirúrgica via `/opt/keycloak/bin/kcadm.sh` dentro de `promoscanner_keycloak`.

---

## 4. Operacionalização (comandos verificados)

### 4.1 Pré-requisitos
- Node **24** (o mesmo do `frontend/Dockerfile`) e npm
- Docker + Docker Compose v2 (opções B/C)
- Windows nativo (opção A): runtime em `D:\tools\promoscanner-runtime\{jdk,keycloak,minio}`

### 4.2 Frontend
```bash
cd frontend
npm ci                      # usar ci (respeita package-lock.json); npm install só para alterar deps
npm start                   # ng serve, config development → http://localhost:4200
npm run start:develop       # ng serve --configuration=develop
npm run build:develop       # build DEV
npm run build:production    # build usado no Dockerfile → dist/promoscanner-backoffice/browser
npm test                    # ng test (ver nota abaixo)
```
> ℹ️ À data, **não existem ficheiros `*.spec.ts`** nem linter configurado. Um agente que adicione testes ou lint deve registá-lo num ADR e atualizar esta secção.

**Validação mínima obrigatória após alterar o frontend:** `npm run build:production` tem de passar sem erros e sem exceder os budgets de `angular.json`.

### 4.3 Infra local (Keycloak + MinIO)
```bash
cp .env.example .env        # preencher valores locais
docker compose up -d        # Keycloak :8085 + MinIO :9000/:9001
docker compose ps
docker compose logs -f keycloak
docker compose down         # parar (acrescentar -v só se quiseres APAGAR dados do MinIO)
```
Windows nativo: `.\start-keycloak.ps1`, `.\start-minio.ps1`, `.\start-frontend.ps1`.
> ⚠️ `start-keycloak.ps1` **apaga a BD H2 local** em cada arranque para reimportar o realm. Utilizadores/alterações feitas na consola perdem-se.

### 4.4 Deploy DEV (`159.173.143.87`)
```bash
git pull
cp .env.example .env && chmod 600 .env   # na 1.ª vez; preencher com segredos de DEV
./deploy/deploy-dev.sh infra   # só Keycloak + MinIO
./deploy/deploy-dev.sh all     # Keycloak + MinIO + Frontend (:4200)
# Deploy APENAS do frontend (OBRIGATÓRIO em atualizações de UI — não reinicia Keycloak nem MinIO):
docker compose -f docker-compose.dev.yml up -d --build --no-deps backoffice-frontend
docker compose -f docker-compose.dev.yml ps
```
- **Regra crítica de deploy em DEV**: usar **sempre** `-f docker-compose.dev.yml` (nunca `docker-compose.yml` sem `-f` em DEV, pois recria `promoscanner_keycloak` com configuração local/errada e provoca erros `403` no backend). Para alterações só de frontend, usar **sempre** `--no-deps backoffice-frontend`.
- Se `spring_pingodoce` for recriado em DEV, confirmar que mantém `KEYCLOAK_ISSUER_URI=http://159.173.143.87:8085/realms/promoscanner` e está ligado às redes `app_default` **e** `promo-scanner-backoffice_default`.
- O script abre portas no `ufw`, corrige permissões do volume Keycloak (UID 1000) e faz `up -d --build`.
- **Antes** de qualquer deploy: confirmar com `hostname -I` que estás em `159.173.143.87`.
- Registar cada deploy no `CHANGELOG.md` (secção *Deploys*) com data, commit (`git rev-parse --short HEAD`) e modo.

### 4.5 Smoke tests pós-deploy
```bash
curl -fsS http://159.173.143.87:8085/realms/promoscanner/.well-known/openid-configuration >/dev/null && echo KC_OK
curl -fsS http://159.173.143.87:9000/minio/health/live && echo MINIO_OK
curl -fsS http://159.173.143.87:4200/config/config.json | grep -q '"enableDevDemoLogin": false' && echo CFG_OK
```
Depois: login real no browser, abrir cada tabela em *Operations*, listar o Drive.

### 4.6 Rollback
```bash
git checkout <commit-anterior-estável>
./deploy/deploy-dev.sh all
```
Registar o rollback no `CHANGELOG.md` com o motivo.

---

## 5. Contrato com o backend Spring Boot

Base: `apiUrl` (DEV: `http://159.173.143.87:8080/api`). Todos os pedidos levam `Bearer` JWT emitido pelo realm `promoscanner`.

| Recurso | Endpoints |
|---|---|
| Cabaz recolha | `GET/POST {apiUrl}/cabaz-recolha`, `PUT/DELETE {apiUrl}/cabaz-recolha/{id}` |
| Cabaz semanal | `GET/POST {apiUrl}/cabaz-semanal`, `PUT/DELETE {apiUrl}/cabaz-semanal/{id}` |
| Artigos concorrência | `GET/POST {apiUrl}/artigos-concorrencia`, `PUT/DELETE {apiUrl}/artigos-concorrencia/{id}` |
| Lojas/insígnias | `GET/POST {apiUrl}/lojas-insignias`, `PUT/DELETE {apiUrl}/lojas-insignias/{id}` |
| Artigos novos | `GET {apiUrl}/backoffice/artigos-novos`; aprovação por mapeamento: `GET {apiUrl}/backoffice/artigos-novos/cabaz-atual?insignia=`, `POST {apiUrl}/backoffice/artigos-novos/{id}/mapear` (relação EAN levantado → artigo do cabaz atual, só para a insígnia levantada, válida na semana seguinte) |
| Drive (modo `backend`) | `GET {apiUrl}/drive/list`, `POST {apiUrl}/drive/folder`, `POST {apiUrl}/drive/upload` (multipart), `GET {apiUrl}/drive/download`, `DELETE {apiUrl}/drive/object` |
| Relatório Web (Portal) | `GET {apiUrl}/backoffice/relatorio-web/semanas`, `GET {apiUrl}/backoffice/relatorio-web/dados`, `POST {apiUrl}/backoffice/relatorio-web/publicar` (isolado do Power BI) |
| Power BI (Publicação) | `POST {apiUrl}/relatorio/publicar`, `GET {apiUrl}/relatorio/estado`, `GET {apiUrl}/relatorio/versoes`, `POST {apiUrl}/relatorio/repor` (gera 3 abas via Python `openpyxl`) |

Os modelos TypeScript em `frontend/src/app/core/models/` são a **fonte de verdade do lado do frontend**. Alterar um modelo = alterar o DTO no backend no mesmo ciclo, com os PRs referenciados entre si.

Variáveis que o backend (`spring_pingodoce`) precisa: `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET`, `KEYCLOAK_ISSUER_URI`, `KEYCLOAK_JWKS_URI` — os valores vêm do gestor de segredos/`.env` do servidor, **nunca** deste repositório.

---

## 6. Traceabilidade

### 6.1 Branches
`<tipo>/<id-ticket>-<descricao-curta>` a partir de `develop`. Ex.: `feat/PS-42-export-cabaz-csv`, `fix/PS-57-drive-upload-timeout`.
Sem ticket: usar `NOTICKET` e explicar no PR.

### 6.2 Commits — Conventional Commits (em PT, como o histórico existente)
```
<tipo>(<âmbito>): <resumo imperativo, ≤72 chars>

<porquê da alteração, não só o quê>

Refs: PS-42
```
- Tipos: `feat`, `fix`, `chore`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `security`.
- Âmbitos usados: `auth`, `drive`, `operations`, `dashboard`, `keycloak`, `minio`, `docker`, `deploy`, `config`, `i18n`, `shared`, `core`.
- Um commit = uma alteração lógica. Não misturar refactor com feature.
- Commits feitos por um agente de IA terminam com um trailer `Co-Authored-By:` que identifica o agente.

### 6.3 CHANGELOG.md
Formato *Keep a Changelog*. Todo o PR acrescenta uma linha em `## [Unreleased]` na categoria certa (`Added`, `Changed`, `Fixed`, `Security`, `Removed`), com referência ao ticket/PR. Deploys registam-se em `## Deploys`.

### 6.4 Pull Requests
Usar `.github/pull_request_template.md`. Obrigatório: contexto, alterações, impacto em config/env, impacto no backend, como foi testado e o rollback.

### 6.5 Architecture Decision Records
Criar `docs/adr/NNNN-titulo.md` (copiar `0000-template.md`) quando a alteração:
- muda autenticação/autorização, realm Keycloak ou roles;
- muda o modo do Drive (`minio-direct` ↔ `backend`) ou a forma de guardar ficheiros;
- adiciona/remove dependências relevantes, frameworks, testes ou lint;
- muda a estratégia de deploy, as portas ou a topologia da infra.

### 6.6 Alterações a ficheiros sensíveis
Exigem menção explícita no PR e revisão humana:
`keycloak/realm-export.json`, `docker-compose*.yml`, `deploy/*`, `frontend/src/config/*.json`, `core/interceptors/*`, `core/guards/*`, `core/services/auth/*`, `.gitignore`, `.env.example`.

---

## 7. Variáveis de ambiente e segredos

### 7.1 Princípios
- Segredos vivem **apenas** em `.env` (não versionado, `chmod 600`) ou no gestor de segredos do servidor. O inventário, sem valores, vive em `.env.example`.
- Os `docker-compose*.yml` leem `${VAR}`. **Não** adicionar defaults com valores de password (`${VAR:-password}`); usar `${VAR:?mensagem}` para falhar se faltar.
- **`config*.json` é público** (é servido pelo nginx/ng serve ao browser). Nunca pôr lá credenciais. Em DEV/PROD o Drive tem de usar `"mode": "backend"` com `accessKeyId`/`secretAccessKey` vazios — o backend é quem fala com o MinIO.
- O modo `minio-direct` (credenciais no browser) é **exclusivo** do ambiente local com MinIO local descartável.
- Nunca fazer `console.log` de tokens, do objeto `user` do OIDC ou do `config` completo.
- `realm-export.json` contém utilizadores de teste com passwords fracas: aceitável **só** em local/DEV. Um realm de PROD nunca deve ser gerado a partir deste ficheiro sem remover `users[].credentials`, impor `sslRequired: external` e remover `http://` dos `redirectUris`.

### 7.2 Inventário

| Variável | Usada em | Sensível | Notas |
|---|---|---|---|
| `KEYCLOAK_ADMIN` | compose (local e DEV) | médio | utilizador admin da consola Keycloak |
| `KEYCLOAK_ADMIN_PASSWORD` | compose | **sim** | ≥16 chars em DEV |
| `MINIO_ROOT_USER` | compose | médio | |
| `MINIO_ROOT_PASSWORD` | compose | **sim** | ≥16 chars em DEV |
| `MINIO_ENDPOINT` / `MINIO_BUCKET` | backend Spring | não | |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | backend Spring | **sim** | usar um utilizador MinIO de serviço com policy só sobre `promoscanner-drive`, não o root |
| `KEYCLOAK_ISSUER_URI` / `KEYCLOAK_JWKS_URI` | backend Spring | não | |

### 7.3 Antes de cada commit
```bash
git diff --cached | grep -nEi 'password|secret|access_?key|token|BEGIN (RSA|OPENSSH|PRIVATE)' \
  && echo "⚠️ REVER: possível segredo no diff" || echo "OK"
git status --porcelain | grep -E '(^|/)\.env($|\.)' | grep -v '.env.example' && echo "⚠️ .env staged!"
```
Recomendado: instalar `gitleaks` e correr `gitleaks protect --staged`.

### 7.4 Se um segredo for exposto
1. **Rodar o segredo imediatamente** (o histórico do git é público para quem tiver acesso ao repo — remover o ficheiro não chega).
2. Avisar o responsável humano.
3. Registar em `CHANGELOG.md > Security` (sem o valor).
4. Só reescrever histórico com autorização explícita.

### 7.5 Dívida de segurança conhecida (a resolver)
| # | Problema | Onde | Ação recomendada |
|---|---|---|---|
| S1 | Credenciais default `minioadmin`/`minioadmin123` e `admin`/`admin` documentadas e versionadas | `README.md`, `deploy/deploy-dev.sh`, `docker-compose*.yml`, `start-*.ps1` | Rodar em DEV; remover valores dos ficheiros; ler de `.env` |
| S2 | Fallback com credenciais MinIO hardcoded | `core/services/drive/drive.service.ts` (`minioConfig` getter) | Remover fallback de credenciais; falhar se não houver config |
| S3 | Credenciais MinIO no `config.json` local servido ao browser | `frontend/src/config/config.json` | Aceitável só em local; nunca replicar em `config.dev.json` |
| S4 | `sslRequired: none` e tudo em HTTP em DEV (tokens em claro na rede) | realm, compose DEV | Pôr reverse proxy com TLS (Caddy/Traefik) à frente de 4200/8085/9000 |
| S5 | Portas de MinIO Consola (9001) e Keycloak admin abertas publicamente | `deploy-dev.sh` (ufw) | Restringir por IP ou via VPN/SSH tunnel |
| S6 | `webOrigins` contém `+` além das origens explícitas | `realm-export.json` | Ok (`+` = redirectUris); validar ao adicionar novos URIs |
| S7 | Backend usa root MinIO em vez de utilizador de serviço | env do `spring_pingodoce` | Criar utilizador + policy restrita ao bucket |

Um agente **não deve** corrigir S1–S7 por iniciativa própria sem um ticket; deve sinalizá-los quando tocar nos ficheiros envolvidos.

---

## 8. Convenções de código (frontend)

- Angular **standalone components**, `inject()` em vez de constructor DI, **signals** para estado.
- Imports por alias (`core/...`, `shared/...`) e barrels `index.ts` — ao criar um ficheiro, exportá-lo no `index.ts` respetivo.
- Novo recurso CRUD: modelo em `core/models` → serviço em `core/services/<recurso>` (com suporte a `useMockData`) → componente em `pages/operations/features/<recurso>` → rota em `operations.routes.ts` → entrada em `sidebar.config.ts` → chave em `roleMapping` (config.json **e** config.dev.json) → traduções em **pt.json e en.json**.
- Todo o texto visível passa por `ngx-translate`; nunca strings hardcoded no template.
- Estilos: Tailwind; SCSS só quando Tailwind não chega.
- Erros HTTP: mostrar via `SnackbarService`; nunca engolir silenciosamente.
- Não adicionar dependências sem necessidade; se adicionares, `npm install <pkg>` (atualiza o lock) e justifica no PR.

### 8.1 Funcionalidades protegidas (não podem regredir)
Qualquer alteração ao portal tem de preservar integralmente:
1. **Menu lateral esquerdo fixo (`w-56`)**: sem botão de recolher, exibindo sempre todas as opções (Painel Geral, Recolhas, Cabaz Semanal, Concorrência, Lojas & Insígnias, Artigos Novos, Ficheiros & Relatórios e Relatório Web) em todas as páginas.
2. **Drive (`Ficheiros & Relatórios`)**: zona de drag & drop sempre **por baixo** das pastas e ficheiros; diálogos de confirmação obrigatórios em upload, eliminação, publicação e reposição; botões separados **Portal Web** e **Power BI** em ficheiros `.xlsx`.
3. **Relatório Web**: ecrã inicial por cartões de semana (`ATUAL`), legenda e cores do gráfico alinhadas (`Total #93c5fd` → `MDD #60a5fa` → `MDF #2563eb` → `Perecíveis #1e3a8a`), cálculos com precisão numérica total (sem arredondamento intermédio), filtros persistentes entre abas, exportação `.xls` fiel ao Power BI e checkboxes na cor verde do tema (`#5FA52E`).
4. **Branding e i18n**: logos Levelsource e Pingo Doce equilibrados no login, traduções PT/EN completas (incluindo `snackbar.keycloakError.*`), sem expor termos técnicos internos (`Keycloak OIDC`) ao utilizador final.

---

## 9. Checklist "Definition of Done" (para agentes e humanos)

- [ ] **Git verificado antes e depois**: correr `git fetch --all --prune`, `git status` e `git log --oneline -5`, confirmar que o branch local está atualizado face ao remoto (sem commits em atraso), branch conforme 6.1, commits conforme 6.2 (nunca fazer deploy de alterações não comitadas)
- [ ] **Build de produção limpo**: `cd frontend && npm ci && npm run build:production` passa sem erros nem alertas de budget
- [ ] **Testes unitários**: correr `npm test` (se existirem `*.spec.ts`) e adicionar testes unitários sempre que se introduza lógica nova de cálculo/transformação em serviços
- [ ] **Regressão das funcionalidades protegidas (8.1)** verificada
- [ ] Se mudou config: `config.json` **e** `config.dev.json` coerentes; `enableDevDemoLogin: false` em DEV
- [ ] Se mudou roles/rotas: `roleMapping`, guard, sidebar e backend alinhados
- [ ] Se mudou modelos/endpoints: secção 5 atualizada e PR no backend referenciado
- [ ] Se mudou compose/deploy/variáveis: `.env.example` e tabela 7.2 atualizados
- [ ] Verificação de segredos 7.3 limpa
- [ ] Traduções PT e EN atualizadas (sem chaves em falta no browser)
- [ ] **Smoke test pós-deploy em DEV**: `4.5` + confirmar `200 OK` autenticado em `/api/drive/list` e `/api/backoffice/relatorio-web/semanas`
- [ ] `CHANGELOG.md` atualizado; ADR criado se aplicável (6.5)
- [ ] PR com template preenchido, incluindo rollback
- [ ] Este `AGENTS.md` atualizado se algum comando, estrutura ou convenção mudou

---

## 10. O que um agente pode / não pode fazer

| Pode sem pedir | Tem de pedir primeiro | Nunca |
|---|---|---|
| Ler o código, correr build e testes localmente | Alterar `realm-export.json`, roles ou client OIDC | Tocar em PROD |
| Criar branches e commits locais | Correr `deploy-dev.sh` ou mexer na máquina DEV | Commitar `.env` ou segredos |
| Editar código do frontend dentro do âmbito da tarefa | Adicionar/remover dependências | `push --force` / reescrever histórico |
| Atualizar docs, CHANGELOG, ADRs | `docker compose down -v` (apaga dados) | Desativar autenticação/guards para "testar" |
| Abrir PR | Alterar portas, firewall ou topologia | Pôr credenciais em `config*.json` de DEV |

---

*Mantido por: equipa Promo-Scanner. Última revisão: 2026-12-17.*

---

## 11. Estado atual (handoff entre agentes — atualizar no fim de cada sessão)

### 2026-12-18 — Tabelas Cabaz Semanal e Artigos Concorrência sem paginação
- **Branch:** `feat/NOTICKET-tabelas-sem-paginacao` (criado a partir de `feat/relatorio-powerbi-ui` @ `5b73b78`, já sincronizado com `origin`). Commit `c104190`. **Sem push** (aguarda autorização do utilizador; remote `origin`).
- **O quê:** `app-table` (`frontend/src/app/pages/operations/components/table/`) ganhou o input `paginated` (default `true`). Em `false` mostra todos os `filteredItems()` e esconde os botões Anterior/Seguinte. Aplicado com `[paginated]="false"` em `cabaz-semanal.component.ts` e `artigos-concorrencia.component.ts`. Cabaz Recolha e Lojas/Insígnias mantêm paginação.
- **Filtros:** a pesquisa global e por coluna já atuava sobre a lista completa devolvida pela API (`GET /backoffice/cabaz-semanal` e `/backoffice/artigos-concorrencia` — backend Spring no repo `Promo-Scanner`, não aqui). A paginação era só de apresentação.
- **Validação feita:** `npx tsc -p tsconfig.app.json --noEmit` OK.
- **Validação em falta (obrigatória, secção 4.2):** `npm run build:production`. Não correu porque a máquina local só tem Node 20.20.2 / 22.11 (nvm) e o Angular CLI exige `>= 22.22.3` ou `24.15`; Docker Desktop estava desligado. Opções: instalar Node 24 (`nvm install 24`), usar `docker run node:24-alpine`, ou build no deploy DEV (`--no-deps backoffice-frontend`).
- **Risco conhecido:** sem paginação, o DOM renderiza ~6.400 linhas (concorrência) e ~2.000 (cabaz). Se ficar lento, considerar `@angular/cdk/scrolling` (virtual scroll) mantendo todos os registos pesquisáveis.
- **Próximos passos:** build de produção → teste manual nas duas tabelas (pesquisa por código/descrição de qualquer artigo, export CSV, editar/apagar) → deploy DEV só do frontend → registar deploy no CHANGELOG → push/PR mediante autorização.
- **2026-12-18 (título Recolhas):** alterado `operations.recolha.title` em `frontend/src/assets/i18n/pt.json` de `Tabela: cabaz_recolha` para `Tabela: recolhas`.
