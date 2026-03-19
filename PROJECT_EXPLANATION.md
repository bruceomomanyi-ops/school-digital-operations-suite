# Project Explanation: School Digital Operations Suite

## 1. Project Summary

School Digital Operations Suite is a unified ICT operations and student-services web application designed for schools and universities. It centralizes:

- Student registry operations
- ICT hardware and maintenance tracking
- Incident/ticket workflow for support teams
- Finance synchronization flow between SMS and Dynamics 365 Business Central
- API documentation and secure SSO visibility
- Registration performance simulation with cache strategy

The current implementation includes a Node.js backend API and a PWA frontend. It is lightweight enough for fast demonstration while still showing true web app behavior with server-side workflow endpoints.

## 2. Main Functional Modules

1. Student Registry (SMS View)
- Search and filter student records by grade and text criteria.
- Shows enrollment state and fee balance indicators.

2. ICT Asset Maintenance
- Tracks device type, location, service history, and next service date.
- Highlights warning/critical asset conditions.

3. ICT Service Desk
- Creates and tracks support incidents.
- Allows status progression from Open to In Progress to Closed.
- Persists ticket history in backend runtime state for demo continuity.

4. SMS to 365BC Finance Sync
- Simulates pending invoice queue.
- Runs batch sync attempts and logs success/failure outcomes.
- Demonstrates integration job lifecycle and retry behavior.

5. API and Security Catalog
- Lists representative REST endpoints used for SMS, ticketing, assets, and finance sync.
- Displays SSO providers and protocol details (OAuth2/OIDC and SAML).

6. Registration Performance Simulator
- Simulates high-traffic registration periods.
- Compares estimated latency and risk with cache ON vs OFF.
- Models why Redis/Memcached caching is operationally important.

## 3. Competency Mapping

1. Assisting design, development, installation, configuration, and maintenance of software
- Demonstrated by end-to-end project structure, modular UI, data model, and PWA deployment readiness.

2. Maintaining and upgrading software
- Demonstrated by versioned architecture, local persistence strategy, and modular code separation (`index.html`, `styles.css`, `app.js`, data file).

3. Organizing operation and maintenance of ICT hardware and equipment
- Demonstrated by ICT Asset Maintenance module and service scheduling indicators.

4. Developing secure, scalable web applications using Laravel/Symfony
- Prototype behavior maps directly to Laravel controllers/services/jobs:
  - StudentController
  - TicketController
  - FinanceSyncJob
  - AssetMaintenanceService

5. Designing high-fidelity mobile UI/UX and deploying Flutter/React Native apps
- The interface is mobile responsive and can be mirrored in Flutter screens:
  - DashboardScreen
  - StudentRegistryScreen
  - TicketScreen
  - SyncStatusScreen

6. ERP customization with Dynamics 365 Business Central (AL)
- Finance sync queue and logs represent the integration contract that AL extensions can consume and publish to.

7. Administering relational and NoSQL databases
- Production mapping:
  - Relational (MS SQL/MariaDB/Oracle): students, tickets, invoices, assets
  - NoSQL (Cassandra): high-volume audit logs, telemetry, activity streams

8. RESTful API development and documentation for SMS and 365BC exchange
- API catalog section provides baseline endpoint definitions for seamless data exchange.

9. Automated testing and version control
- Project layout is ready for Git-based workflow and can be extended with:
  - Unit tests for business logic
  - API integration tests
  - UI regression checks
  - CI pipeline for quality gates

10. Secure SSO using OAuth2 or SAML
- SSO provider module formalizes the identity requirement and protocol coverage for university-developed apps.

11. Performance optimization with Redis/Memcached
- Registration simulator demonstrates operational impact and rationale for introducing caching under peak load.

## 4. Recommended Production Upgrade Path

1. Backend
- Implement Laravel API and job queues.
- Add role-based access control and audit logging.

2. Database
- Use MS SQL or MariaDB for transactional data.
- Add Cassandra for large event streams and operational telemetry.

3. Integration
- Build AL extension in 365BC for controlled invoice push/pull workflows.
- Add retry queues and dead-letter handling.

4. Mobile
- Build Flutter client for students and ICT officers.
- Add push notifications for ticket updates and fee reminders.

5. Security
- Integrate Entra ID/Google SSO, token validation middleware, and key-rotation policy.

6. Reliability
- Add Redis cache for hot read paths and registration session acceleration.
- Add monitoring dashboards and SLA alerts.

## 5. Conclusion

This project provides a realistic, school-relevant operational platform and a strong technical foundation to demonstrate nearly all target competencies in one coherent system.
