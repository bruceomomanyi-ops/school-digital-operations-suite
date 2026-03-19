# Cost Guardrails (Azure Free Account)

Use this checklist before adding any cloud feature.

## 1) Keep the account spend guard on

- Confirm your free-account spending limit remains enabled.
- Do not remove the spending limit unless you are intentionally moving to paid usage.

## 2) Use only free-friendly services for this project

- Azure Static Web Apps: Free plan
- GitHub Actions minutes on free allowance
- No always-on compute
- No managed database unless you intentionally choose one with explicit monthly limits

## 3) Create a monthly budget alert

In Azure Portal:

1. Cost Management + Billing
2. Budgets
3. Add budget for subscription
4. Set low threshold alerts (for example 50%, 80%, and 100% of a small cap)

This helps catch unexpected changes early.

## 4) Avoid common accidental charges

- Do not create Premium/Standard service plans by accident.
- Do not enable paid add-ons unless required.
- Remove test resources immediately after experiments.
- Validate SKU in CLI commands before running them.

## 5) Diligent deployment workflow

- Deploy from source control for traceability.
- Review every infrastructure command in pull requests.
- Keep this project static-first whenever possible.

## 6) Operational discipline

- Check Azure Cost Analysis at least once per week.
- Pin an owner for cost reviews if collaborating with others.
