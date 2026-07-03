# School Management System (MVP scaffold)

This repository contains an initial scaffold for an enterprise School Management System.

Quick start (requires Docker and Java 17 for the backend):

```powershell
docker-compose up -d
cd backend
./gradlew bootJar
docker build -t schoolms-backend:local .
docker run --rm -p 8080:8080 --env SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5432/schoolms schoolms-backend:local
```

The backend exposes a health endpoint at `/api/health` on port 8080.

> Note: The backend includes Gradle wrapper files in `backend/`.
> Install a Java 17 JDK and make sure `java` is on your PATH before running `./gradlew`.

Next steps: scaffold frontend, create OpenAPI spec, seed data, and CI.

Developer scripts:

- Start dev environment (Docker Postgres, build backend, serve frontend):

```powershell
.
\scripts\start-dev.ps1
```

CI:

- A GitHub Actions workflow is included at `.github/workflows/ci.yml` which builds the backend and frontend on push and PR.

Final local setup (generate Gradle wrapper)

If you do not have the Gradle wrapper files in `backend/`, run the helper which will generate them for you (it will download Gradle if needed):

```powershell
.
\scripts\setup-local.ps1
```

Environment variables

1. Copy `.env.example` to `.env` and set a secure `JWT_SECRET` before running in production.

Upload to GitHub

```powershell
git init
git add .
git commit -m "Initial schoolms scaffold"
gh repo create <your-org-or-username>/schoolms --public --source=. --remote=origin
git push -u origin main
```

Replace `<your-org-or-username>` with your GitHub username or org. Alternatively create the repository through the GitHub web UI and push.
# School Digital Operations Suite

A practical school-focused web application that demonstrates student operations, ICT maintenance, finance integration flow, secure identity, and performance planning.

## What this project includes

This web app contains:

- Student Management registry search and filtering
- ICT asset operations tracking (UPS, printers, scanners, servers)
- Service desk incident logging for hardware/software support
- SMS to Dynamics 365 Business Central finance sync simulation
- REST API catalog section for integration documentation
- SSO provider view (OAuth2/OIDC and SAML)
- Registration peak-load simulation with cache toggle (Redis/Memcached concept)
- Node.js backend API for runtime state and workflow actions
- Offline-capable frontend shell through service worker caching

## Why this project is useful for schools

Schools commonly struggle with disconnected systems across admissions, ICT support, finance, and identity management. This project shows one consistent operational view so ICT teams and administrators can monitor and coordinate critical workflows from one place.

## Competency coverage

This project maps directly to your target outcomes. See full mapping in `PROJECT_EXPLANATION.md`.

- Software design, development, configuration, maintenance
- Software upgrade and lifecycle support
- Hardware and ICT equipment operations
- Secure web application workflow (Laravel-ready architecture)
- Mobile-ready UX pattern (Flutter/React Native extension path)
- ERP integration model with 365BC
- SQL/NoSQL-ready data model strategy
- REST API design and documentation practice
- Automated testing and Git workflow foundation
- SSO design with OAuth2/SAML
- Performance optimization and caching strategy

## Project structure

```text
.
|-- server.js
|-- index.html
|-- styles.css
|-- app.js
|-- package.json
|-- service-worker.js
|-- manifest.webmanifest
|-- PROJECT_EXPLANATION.md
|-- data/
|   `-- resources.json
|   `-- runtime-state.json
|-- assets/
|   |-- icon-192.svg
|   `-- icon-512.svg
|-- staticwebapp.config.json
`-- scripts/
    |-- deploy.ps1
    `-- cost-guardrails.md
```

## Run locally

Start the Node web app server:

```powershell
npm start
```

Or:

```powershell
node server.js
```

Open `http://127.0.0.1:8080`.

## Chrome Extension

This repo now includes a Chrome extension wrapper in `chrome-extension`.

Load it in Chrome:

1. Open `chrome://extensions`.
2. Enable `Developer mode`.
3. Click `Load unpacked`.
4. Select the folder: `C:\Users\Administrator\New folder\chrome-extension`.
5. Pin and open the `School Ops Launcher` extension.

What it does:

- Opens your web app in a new tab.
- Checks `/api/health` and displays online/offline state.
- Shows quick KPIs from `/api/kpis`.
- Allows setting a custom backend URL in extension settings.

## API endpoints

- `GET /api/bootstrap`
- `GET /api/kpis`
- `GET /api/students?search=&grade=`
- `GET /api/assets`
- `GET /api/tickets`
- `POST /api/tickets`
- `PATCH /api/tickets/{id}/status`
- `GET /api/finance/queue`
- `GET /api/finance/logs`
- `POST /api/finance/sync`
- `GET /api/catalog`
- `GET /api/sso`
- `GET /api/health`

API documentation (Swagger UI):

- `http://localhost:8080/swagger-ui.html` (or `/swagger-ui/index.html`)

## Deploy on Azure Static Web Apps

This project now includes a Node backend. For full functionality, deploy it on a Node-capable host (for example Azure App Service, container hosting, or a VM).

If you deploy as static-only hosting, dashboard visuals load but API actions (tickets/sync) will not run.
