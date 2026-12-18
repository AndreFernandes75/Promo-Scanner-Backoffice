# Changelog — Promo-Scanner Backoffice

## [Unreleased]

### Changed
- Configurado `Cache-Control: no-cache, must-revalidate` em `frontend/nginx.conf` para `/index.html`, `/assets/i18n/*.json` e `/config/*.json`, evitando traduções ou configs antigas em cache após deploy.
- Título da tabela de recolhas em português alterado de `Tabela: cabaz_recolha` para `Tabela: recolhas` (`frontend/src/assets/i18n/pt.json`) para evitar confusão com o nome técnico da tabela.
- Tabelas **Cabaz Semanal** e **Artigos Concorrência** deixam de ter paginação: mostram todos os registos e os filtros (pesquisa global e por coluna) aplicam-se a todo o conjunto. Nova propriedade `paginated` no `app-table` (por defeito `true`; Cabaz Recolha e Lojas/Insígnias mantêm paginação).

### Added
- Componente reutilizável `app-date-range-filter` (UI melhorado com ícone de calendário, inputs agrupados e botão *Limpar*) aplicado nas tabelas **Recolhas** (filtra por `diaRecolha`/`dataRecolha`) e **Cabaz Semanal** (filtra por interseção da semana ISO `YYYYWW` com o intervalo de datas).
- Colunas **Data** (`dataRecolha`) e **Qtd. Líq.** (`conteudoLiquido` + `umv`, sem duplicar unidade) adicionadas à tabela **Recolhas** (e campo `conteudoLiquido` no modal de edição/criação).
- **Artigos Novos — aprovar por mapeamento** (NOTICKET): o botão *Aprovar* abre a tabela do cabaz semanal atual para relacionar o EAN levantado com um artigo existente, só para a insígnia levantada. A relação entra em vigor na semana seguinte; são geradas novas versões dos ficheiros de EANs e de Relações de Insígnias. Disponível para todos os perfis (`roleMapping.artigos-novos-mapear` em `config.json` e `config.dev.json`). Requer backend `feat/mapeamento-artigos-novos` (`GET /api/backoffice/artigos-novos/cabaz-atual`, `POST /api/backoffice/artigos-novos/{id}/mapear`). Substitui o fluxo anterior de adicionar o artigo como novo no cabaz 230.
- Configuração de SMTP (`smtp.gmail.com:587` / `promoscannersupport@gmail.com`, sem segredos em Git) no realm `promoscanner` em DEV, ativando o fluxo *"Esqueceu-se da palavra-passe?"*.
- Criação das 6 contas `admin` reais (`levelsource.pt` e `jeronimo-martins.com`) com alteração obrigatória de palavra-passe no 1.º login (`UPDATE_PASSWORD`) no Keycloak de DEV, documentadas em `AGENTS.md` (secção 3.1).
- Rota standalone `/ver` (sem navbar nem sidebar) com autenticação SSO JWT HS256 só-leitura para integração com o portal cPanel (`reports.levelsource.pt/relatorio_web.php`).
- Templates de integração cPanel em `docs/cpanel-sso/` (sem segredos).
- Cloudflare Tunnel HTTPS para DEV: `relatorios.levelsourcelda.com`, `backoffice.levelsourcelda.com`, `api-dev.levelsourcelda.com` e `auth-dev.levelsourcelda.com`.
- Secção de funcionalidades protegidas e checklist reforçada (Git fetch, testes, deploy isolado `--no-deps`) em `AGENTS.md`.

### Fixed
- Evitada duplicação da unidade na coluna **Qtd. Líq.** da tabela **Cabaz Semanal** (ex.: `1 UN UN` → `1 UN` quando `quantidadeLiquida` já termina com `umv`).
- Erro `LOGOUT_ERROR` (`invalid_redirect_uri` para `https://backoffice.levelsourcelda.com`) no Keycloak de DEV corrigido ao incluir os domínios HTTPS (com e sem `/*`) em `redirectUris` e `post.logout.redirect.uris` (aplicado via `kcadm.sh` e sincronizado em `keycloak/realm-export.json`).
- Precisão numérica IEEE 754 completa no leitor SAX do Relatório Web (`styles=null` no backend `Promo-Scanner`).
- Legenda do gráfico de barras azuis alinhada 1-a-1 com as fatias (`Total` → `MDD` → `MDF` → `Perecíveis`).
- Menu lateral esquerdo fixo (`w-56`) com todas as opções sempre visíveis em todas as páginas.
- Zona de drag & drop no Drive movida para baixo das pastas e ficheiros.
- Checkboxes globais na cor verde do tema (`#5FA52E`).
- Traduções PT/EN para `snackbar.keycloakError.*` sem termos técnicos expostos.

## Deploys
- **2026-12-18** — DEV (`159.173.143.87`) — Frontend `72f3d6e` (`feat/NOTICKET-tabelas-sem-paginacao`, modo `--no-deps backoffice-frontend`): tabelas Cabaz Semanal e Artigos Concorrência sem paginação + título `Tabela: recolhas` + merge de `4251d1b` (mapeamento artigos novos).
- **2026-12-17** — DEV (`159.173.143.87`) — Keycloak `promoscanner` atualizado em direto via `kcadm.sh` (URIs de logout HTTPS, SMTP Gmail para reset de password e 6 contas `admin` com `UPDATE_PASSWORD` no 1.º login, sem reinício de contentores).
- **2026-12-10** — DEV (`159.173.143.87`) — Frontend `7b9e2d4` (`feat/relatorio-powerbi-ui`) + Backend `c0365e36` (`feat/relatorio-powerbi-api`) — HTTPS Cloudflare Tunnel + SSO cPanel validados ponta-a-ponta.
