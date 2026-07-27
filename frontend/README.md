# PMS — Frontend

Angular 22 (standalone, zoneless, signals) with the Butter/Green theme.

## Run

```bash
npm install
npm start        # http://localhost:4200  (talks to API at http://localhost:3000/api)
```

The backend must be running first. API base URL is configured in `src/environments/environment.ts`.

## Structure

- `core/` — `AuthService`, `ApiService`, HTTP `authInterceptor`, `authGuard`, `ToastService`, models.
- `layout/shell/` — sidebar + topbar shell around the authenticated routes.
- `pages/login` — JWT login (demo creds prefilled).
- `pages/dashboard` — counts + recent products + top categories.
- `pages/products` — server-side pagination, price sort (click the Price header to cycle asc/desc/off), search by name, filter by category, create/edit with image upload, **bulk upload** and **report** modals with live job-progress polling.
- `pages/categories`, `pages/users` — CRUD tables.

## Theme

Defined as CSS variables in `src/styles.scss` — `--butter: #ffefb3`, `--green: #013e37`, plus shared button / card / table / modal / toast styles.
