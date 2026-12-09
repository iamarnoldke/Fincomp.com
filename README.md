# Fincom

**Compare Ugandan bank products in one place.** Fincom is a bank product comparison platform for Uganda. Browse and compare loans, savings and current accounts, and insurance policies from 17 banks, check an illustrative credit score, and keep an eye on Bank of Uganda (BoU) published rates, all priced in UGX.

It works like an aggregator (think MoneySuperMarket): a central team maintains the product data, and consumers compare it.

- **Frontend:** https://fincomp-4kcn.vercel.app
- **API:** https://fincom-backend.onrender.com (interactive docs at `/docs`)

---

## Features

| Area | What it does |
| --- | --- |
| **Dashboard** | Public landing view with loan rates across banks, popular loans and insurance, and the latest Bank of Uganda rates. Open to guests. |
| **Compare loans** | Enter an amount and term; products whose limits cover your request are returned with monthly payment, total repayable and total cost, calculated on the server using reducing-balance amortization. The cheapest is flagged as recommended. |
| **Accounts** | Savings and other account products ranked by a value score (interest earned vs. fees and minimum balances), with the best one flagged. |
| **Compare insurance** | Policies filtered by cover amount and type (or free-text search), sorted by annual premium, with the saving against the most expensive option. |
| **Credit score** | A simulated score on a 300–850 scale, built from account age and activity on the platform, with eligible loans shown alongside. |
| **Accounts & sessions** | Email sign-up and login, password reset by email, and persistent sessions (JWT, 30 days by default) so people don't sign in on every visit. |
| **Weekly BoU refresh** | A scheduled GitHub Action imports new Bank of Uganda interest-rate PDFs into the database. |

> **About the credit score:** it is a simulation. There is no credit bureau integration. Connecting a real provider would replace the engine in `credit_score_engine.py` rather than extend it.

Access rules in the frontend: the dashboard is public. Compare loans, accounts, insurance and credit score require an account, and guests are redirected to sign up.

---

## Architecture

```
┌──────────────────────┐      HTTPS       ┌─────────────────────┐      asyncpg      ┌────────────┐
│  Angular 22 (SSR)    │ ───────────────▶ │  FastAPI            │ ────────────────▶ │ PostgreSQL │
│  fincom-frontend/    │  /api rewrites   │  fincom-backend/    │   SQLAlchemy 2    │            │
│  hosted on Vercel    │                  │  hosted on Render   │                   │            │
└──────────────────────┘                  └─────────────────────┘                   └────────────┘
                                                    ▲
                                  POST /internal/bou-refresh (X-Cron-Secret)
                                                    │
                                    GitHub Actions weekly job (scripts/bou_refresh.py)
```

The data model uses text primary keys (bank slugs such as `equity` and `dfcu`) that match the identifiers the frontend uses, so no ID translation layer is needed. Business logic (loan amortization, account ranking, insurance premiums, credit score) lives in `app/services/`, separate from the routers, so it can be tested on its own.

### Tech stack

- **Frontend:** Angular 22 (standalone components, signals, lazy-loaded routes), TypeScript, RxJS, server-side rendering with Express, Vitest
- **Backend:** FastAPI, SQLAlchemy 2 (async), asyncpg, Pydantic v2, PyJWT, bcrypt, pdfplumber (for BoU PDF parsing)
- **Database:** PostgreSQL
- **Hosting and automation:** Vercel (frontend), Render (API), GitHub Actions (weekly BoU import)

---

## Repository layout

```
.
├── fincom-frontend/          Angular application
│   └── src/app/
│       ├── dashboard/        Public dashboard and BoU rates panel
│       ├── loans/            Compare loans
│       ├── accounts/         Accounts
│       ├── insurance/        Compare insurance
│       ├── credit-score/     Credit score
│       ├── core/             API config, auth interceptor, error handling, bank logos
│       ├── layout/           Shell layout for signed-in pages
│       └── ...               login, signup, forgot/reset password pages, auth guard
├── fincom-backend/           FastAPI application
│   ├── app/
│   │   ├── core/             Settings, JWT/password security, dependencies
│   │   ├── db/               Async engine, session, declarative base
│   │   ├── models/           ORM models (map to db/schema.sql)
│   │   ├── schemas/          Pydantic request/response models
│   │   ├── services/         Calculators, ranking, credit score engine, BoU parser/store, mailer
│   │   └── routers/          One router per resource
│   └── db/
│       ├── schema.sql        Full database schema
│       └── migrations/       Incremental SQL migrations (004, 005)
├── api/index.py              Vercel Python entry point that exposes the FastAPI app
├── scripts/
│   ├── bou_refresh.py        Weekly BoU import job
│   └── bou_pdfs.txt          List of BoU rate PDFs to import
├── .github/workflows/
│   └── bou-refresh.yml       Runs the import every Monday at 05:17 UTC
├── requirements.txt          Python dependencies for the root (Vercel) deployment
└── vercel.json
```

---

## Getting started

### Prerequisites

- Node.js (a current LTS) and npm
- Python 3.11 or newer
- PostgreSQL

### 1. Database

Create a database and load the schema:

```bash
createdb fincom_dev
psql -d fincom_dev -f fincom-backend/db/schema.sql
```

`schema.sql` creates the tables only. Product data (banks, loan, account and insurance products) is not included in this repository, so load your own data before the comparison pages return results.

The files in `db/migrations/` are for databases created before those tables existed. A fresh database built from `schema.sql` already includes them.

### 2. Backend

```bash
cd fincom-backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `fincom-backend/`:

```env
DATABASE_URL=postgresql+asyncpg://USER:PASSWORD@localhost:5432/fincom_dev
JWT_SECRET_KEY=replace-with-a-long-random-string
```

Start the API:

```bash
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs for the Swagger UI, or check http://localhost:8000/health.

#### Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | none | Async Postgres URL (`postgresql+asyncpg://...`) |
| `JWT_SECRET_KEY` | Yes in production | `change-me-in-.env` | Secret used to sign tokens |
| `JWT_ALGORITHM` | No | `HS256` | JWT signing algorithm |
| `JWT_EXPIRE_MINUTES` | No | `43200` (30 days) | Token lifetime |
| `CORS_ORIGINS` | No | `http://localhost:4200,https://fincom-five.vercel.app` | Comma-separated list of allowed origins |
| `FRONTEND_URL` | No | `http://localhost:4200` | Base URL used in password reset links |
| `RESET_TOKEN_MINUTES` | No | `30` | Password reset token lifetime |
| `BREVO_API_KEY` | For email | empty | Brevo API key used to send reset emails |
| `MAIL_FROM_EMAIL` | For email | empty | Sender address |
| `MAIL_FROM_NAME` | No | `Fincomp` | Sender name |
| `CRON_SECRET` | For BoU import | empty | Shared secret for `/internal/bou-refresh`. Leave empty to disable the endpoint. |

### 3. Frontend

```bash
cd fincom-frontend
npm install
npm start
```

Open http://localhost:4200.

By default the frontend calls the deployed API. To use your local backend, set `apiUrl` to `http://localhost:8000` in `fincom-frontend/src/enviroments/enviroment.ts`. The backend allows `http://localhost:4200` by default.

#### Frontend scripts

| Command | Description |
| --- | --- |
| `npm start` | Dev server on port 4200 |
| `npm run build` | Production build into `dist/` |
| `npm run watch` | Development build in watch mode |
| `npm test` | Unit tests with Vitest |
| `npm run serve:ssr:fincom-app` | Serve the built SSR bundle with Node |

---

## API reference

All routes are listed with their query parameters. Full request and response schemas are in the Swagger UI at `/docs`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `POST` | `/auth/register` | Create an account and receive a token |
| `POST` | `/auth/login` | Log in and receive a token |
| `POST` | `/auth/refresh` | Issue a fresh token |
| `GET` | `/auth/me` | Current user |
| `POST` | `/auth/forgot-password` | Send a password reset email |
| `POST` | `/auth/reset-password` | Complete a password reset |
| `GET` | `/banks` | List banks |
| `GET` | `/loans/compare` | Compare loans. Params: `amount`, `term_months`, optional `category`, `search` |
| `GET` | `/accounts` | Accounts ranked by value score. Optional `account_type` |
| `GET` | `/insurance/compare` | Compare policies. Params: `cover`, plus `insurance_type` or `search` |
| `GET` | `/credit-score/me` | Current user's credit score profile |
| `POST` | `/credit-score/refresh` | Recalculate the score |
| `GET` | `/dashboard/summary` | Dashboard summary |
| `GET` | `/bou/summary` | Latest Bank of Uganda rates |
| `POST` | `/internal/bou-refresh` | Import a BoU rates PDF. Requires the `X-Cron-Secret` header. Used by the weekly job. |

Example:

```bash
curl "http://localhost:8000/loans/compare?amount=20000000&term_months=24&category=education"
```

---

## Bank of Uganda rates import

The weekly workflow (`.github/workflows/bou-refresh.yml`) runs `scripts/bou_refresh.py`, which posts each PDF URL listed in `scripts/bou_pdfs.txt` to the API. The API downloads the PDF, parses it, and stores the rates. Re-importing an edition that already exists replaces it with the same figures, so repeated runs are safe.

To use it:

1. Set `CRON_SECRET` in the backend's environment.
2. Add the same value as a `CRON_SECRET` secret in the GitHub repository settings.
3. Add the URLs of new BoU rate PDFs to `scripts/bou_pdfs.txt`.

You can also trigger the job manually from the repository's **Actions** tab.

---

## Deployment

- **Frontend:** deployed on Vercel from `fincom-frontend/`. Its `vercel.json` rewrites `/api/*` to the backend on Render.
- **Backend:** runs on Render. The repository root also contains a `vercel.json` and `api/index.py` that expose the FastAPI app as a Vercel Python function, with `requirements.txt` at the root for that build.

---

## Contributing

1. Fork the repository and create a feature branch.
2. Make your changes with tests where relevant (`npm test` for the frontend).
3. Open a pull request describing what changed and why.

## License

No license file is included yet. Add one (for example MIT) before accepting outside contributions or reuse.
