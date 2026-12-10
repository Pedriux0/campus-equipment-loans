# Campus AV & Equipment Loans

Next.js (App Router) + TypeScript + SQLite web app that replaces the manual
spreadsheet process for borrowing AV gear, laptop carts and other equipment at
Mohawk College. Mohawk College, Project #2.

## Setup

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local   # then set AUTH_SECRET
npm run setup-db             # creates data/loans.db with tables + seed data
npm run dev                  # http://localhost:3000
```

`npm run setup-db` is safe to re-run (no duplicates). To wipe and re-seed:
`npm run setup-db -- --reset`.

### Test accounts

| Role        | Username      | Password         |
|-------------|---------------|------------------|
| Coordinator | `coordinator` | `coordinator123` |
| Depot Staff | `depot`       | `depot123`       |

_The full walkthrough is added in a later milestone._
