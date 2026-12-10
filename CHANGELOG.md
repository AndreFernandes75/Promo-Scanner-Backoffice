# Changelog — Promo-Scanner Backoffice

## [Unreleased]

### Added
- Rota standalone `/ver` (sem navbar nem sidebar) com autenticação SSO JWT HS256 só-leitura para integração com o portal cPanel (`reports.levelsource.pt/relatorio_web.php`).
- Templates de integração cPanel em `docs/cpanel-sso/` (sem segredos).
- Cloudflare Tunnel HTTPS para DEV: `relatorios.levelsourcelda.com`, `backoffice.levelsourcelda.com`, `api-dev.levelsourcelda.com` e `auth-dev.levelsourcelda.com`.
- Secção de funcionalidades protegidas e checklist reforçada (Git fetch, testes, deploy isolado `--no-deps`) em `AGENTS.md`.

### Fixed
- Precisão numérica IEEE 754 completa no leitor SAX do Relatório Web (`styles=null` no backend `Promo-Scanner`).
- Legenda do gráfico de barras azuis alinhada 1-a-1 com as fatias (`Total` → `MDD` → `MDF` → `Perecíveis`).
- Menu lateral esquerdo fixo (`w-56`) com todas as opções sempre visíveis em todas as páginas.
- Zona de drag & drop no Drive movida para baixo das pastas e ficheiros.
- Checkboxes globais na cor verde do tema (`#5FA52E`).
- Traduções PT/EN para `snackbar.keycloakError.*` sem termos técnicos expostos.

## Deploys
- **2026-12-10** — DEV (`159.173.143.87`) — Frontend `7b9e2d4` (`feat/relatorio-powerbi-ui`) + Backend `c0365e36` (`feat/relatorio-powerbi-api`) — HTTPS Cloudflare Tunnel + SSO cPanel validados ponta-a-ponta.
