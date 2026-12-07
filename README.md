# Promo-Scanner Backoffice

Backoffice web em **Angular 22** com autenticação **Keycloak (OIDC / PKCE)** para gestão das tabelas da base de dados do **Promo-Scanner** (`cabaz_recolha`, `cabaz_semanal`, `artigos_concorrencia`, `lojas_insignias`), seguindo a arquitetura modular `core / shared / pages` com `config/config.json` em runtime.

---

## Estrutura do Projeto

```
Promo-Scanner-Backoffice/
├── docker-compose.yml              # Keycloak 26 com import automático do realm
├── keycloak/
│   └── realm-export.json           # Realm 'promoscanner', client 'promoscanner-backoffice', roles e users
└── frontend/                       # Aplicação Angular (TailwindCSS + FontAwesome + ngx-translate + oidc-client-ts)
    └── src/
        ├── config/config.json      # Configuração runtime (apiUrl, useMockData, keycloak, roleMapping)
        ├── assets/i18n/            # Traduções PT e EN
        └── app/
            ├── core/               # Callbacks OIDC, configs, guards, interceptors, models, services, utils
            ├── shared/             # Pipes e componentes reutilizáveis (navbar, sidebar, footer, dialog, snackbar, button...)
            └── pages/
                ├── dashboard/      # Painel inicial com métricas e atalhos
                └── operations/     # Gestão CRUD das tabelas da base de dados
                    ├── operations-layout/
                    ├── components/
                    │   ├── table/
                    │   └── record-form-modal/
                    └── features/
                        ├── cabaz-recolha/
                        ├── cabaz-semanal/
                        ├── artigos-concorrencia/
                        └── lojas-insignias/
```

---

## 1. Arrancar o Frontend Angular (modo local / mock)

```powershell
cd D:\Projetos\Promo-Scanner-Backoffice\frontend
npm install
npm start
```

A aplicação fica disponível em: **http://localhost:4200**

- Enquanto não arrancares o Keycloak, podes usar o botão **"Demo Admin"** no topo direito para explorar todas as tabelas com dados realistas do Promo-Scanner (persistidos em `localStorage`).
- Quando ligares o Keycloak, usa o botão **"Entrar (Keycloak)"** (e podes desativar o modo demo definindo `"enableDevDemoLogin": false` em `frontend/src/config/config.json`).

---

## 2. Arrancar o Keycloak

### Opção A — Localmente no disco `D:` (sem Docker, já instalado)
```powershell
cd D:\Projetos\Promo-Scanner-Backoffice
.\start-keycloak.ps1   # Keycloak 26 (porta 8085)
.\start-minio.ps1      # MinIO S3 (porta 9000) + Consola Web (porta 9001)
.\start-frontend.ps1   # Backoffice Angular (porta 4200)
```

### MinIO (Drive de Ficheiros S3)
- **API S3:** http://localhost:9000
- **Consola Web:** http://localhost:9001 (`minioadmin` / `minioadmin123`)
- **Bucket:** `promoscanner-drive` (pastas iniciais: `Cabazes/`, `Relatorios-Oficiais/`, `Relacoes-Insignias/`, `Uploads-Cliente/`)
- Para encaminhar o Drive pela API Spring Boot de DEV quando os endpoints `/api/drive/*` estiverem publicados, basta mudar `"mode": "backend"` em `frontend/src/config/config.json`.

### Opção B — Via Docker Compose (Local)
```powershell
cd D:\Projetos\Promo-Scanner-Backoffice
docker compose up -d
```

### Opção C — Deploy na Máquina de DEV (`159.173.143.87`)
```bash
git clone https://github.com/AndreFernandes75/Promo-Scanner-Backoffice.git
cd Promo-Scanner-Backoffice
chmod +x deploy/deploy-dev.sh

# Só Keycloak + MinIO:
./deploy/deploy-dev.sh infra

# Ou Keycloak + MinIO + Frontend Backoffice Angular (:4200):
./deploy/deploy-dev.sh all
```
Configurar no container `spring_pingodoce` em DEV (branch `develop`):
- `MINIO_ENDPOINT=http://159.173.143.87:9000`
- `MINIO_ACCESS_KEY=minioadmin`
- `MINIO_SECRET_KEY=minioadmin123`
- `MINIO_BUCKET=promoscanner-drive`
- `KEYCLOAK_ISSUER_URI=http://159.173.143.87:8085/realms/promoscanner`
- `KEYCLOAK_JWKS_URI=http://159.173.143.87:8085/realms/promoscanner/protocol/openid-connect/certs`

- **Consola Keycloak:** http://localhost:8085 (admin / admin)
- **Realm importado automaticamente:** `promoscanner`
- **Client Angular (PKCE):** `promoscanner-backoffice`

### Utilizadores pré-configurados no Realm `promoscanner`
| Utilizador | Password | Roles | Acesso |
|---|---|---|---|
| `admin` | `admin123` | `admin`, `operator`, `viewer` | Acesso total (criar, editar, eliminar em todas as tabelas) |
| `cliente` | `cliente123` | `operator`, `viewer` | Gestão operacional de recolhas, cabazes e concorrência |
| `viewer` | `viewer123` | `viewer` | Apenas consulta |

---

## 3. Ligar ao Backend Spring Boot (próximo passo)

Os serviços em `frontend/src/app/core/services/` (`CabazRecolhaService`, `CabazSemanalService`, `ArtigoConcorrenciaService`, `LojaInsigniaService`) já suportam alternância via `frontend/src/config/config.json`:

```json
{
  "apiUrl": "http://159.173.143.87:8080/api/backoffice",
  "useMockData": false,
  "enableDevDemoLogin": false
}
```

O `authInterceptor` anexa automaticamente o header `Authorization: Bearer <access_token>` do Keycloak a todas as chamadas para `apiUrl`.
