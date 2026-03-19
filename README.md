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

## Deploy on Azure Static Web Apps

This project now includes a Node backend. For full functionality, deploy it on a Node-capable host (for example Azure App Service, container hosting, or a VM).

If you deploy as static-only hosting, dashboard visuals load but API actions (tickets/sync) will not run.
