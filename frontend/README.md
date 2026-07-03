# Frontend scaffold

This folder contains a minimal placeholder frontend and instructions to create a full Angular app.

Quick placeholder (already included):

- `index.html` — simple SPA that calls the backend health endpoint.

To create a full Angular app (recommended):

```powershell
npx @angular/cli@latest new frontend --directory frontend --routing=true --style=css
cd frontend
npm install
ng serve --host 0.0.0.0
```

After generating the Angular app, replace the placeholder `index.html` with the Angular `dist` build or run `ng serve` during development.
