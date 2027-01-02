# web

Frontend web application for the **Dataset Provenance & Licensing Platform**.

It provides the interfaces for the three roles:

- **Dataset owners** — register datasets and metadata, set license and use conditions, and approve or reject access requests.
- **Researchers** — search the catalogue, review licenses, submit access requests describing the intended research use, and train an installed model or one that they design themselves.
- **Administrators** — manage users and monitor platform activity.

Researchers and owners interact **only through the platform, under pseudonyms**, so neither side sees the other's identity. The catalogue shows a pseudonymous owner reference rather than a real identity.

## Tech stack

- Next.js, React, TypeScript
- TanStack Query, React Hook Form with zod, Tailwind CSS, Radix UI
- three.js for the first page
- Talks to the backend over REST (see [api](https://github.com/dataset-provenance-platform/api))

## Getting started

You need Node.js 22.13 or newer and a running API. The easiest way to start everything is
`python3 deploy/setup.py` in the [api](https://github.com/dataset-provenance-platform/api) repository.

```bash
npm ci
cp .env.example .env     # API_URL: the address of the backend
npm run dev
```

| Check | Command |
|---|---|
| Types, lint, unit tests | `npm run typecheck && npm run lint && npm test` |
| Format all files | `npm run format` |
| Production build | `npm run build` |
| End-to-end tests | see below |

`src/lib/api/schema.d.ts` is generated from `openapi.json`. Do not edit it: export the document from
the API and run `npm run generate-api`.

### End-to-end tests

They use the browser against the whole platform and run real training on three nodes. Start it with
`python3 deploy/setup.py` in `api`, then:

```bash
npx playwright install chromium     # or E2E_BROWSER=chrome with an installed Chrome, or firefox
npm run e2e
```

These same tests run on GitHub for every pull request, on Chrome, and on Firefox and Microsoft Edge
once a week; see [`.github/workflows/e2e.yml`](.github/workflows/e2e.yml). The workflow clones `api`,
`contracts` and `federated-learning` beside `web`, starts the platform with generated data, and runs
`npm run e2e`. To repeat a failed run on your own computer, use the same data source and the browser
the run used, then read the report that the run kept as an artifact:

```bash
python3 deploy/setup.py --source synthetic   # in api; the generated data the workflow uses
E2E_BROWSER=chrome npm run e2e               # chrome, firefox or msedge, whichever run failed
npx playwright show-report                    # the report; or open the run's playwright-<browser> artifact
```

## Structure

| Folder | Content |
|---|---|
| `src/app` | Routes. Each page only sets its title and renders one feature component |
| `src/features/<feature>` | Screens, queries and rules of one feature |
| `src/features/landing` | The public first page with its 3D scene |
| `src/components/ui` | Shared parts: forms, tables, dialogs, state labels |
| `src/lib` | API client, field rules, formatting |
| `src/proxy.ts` | Passes `/api` on to the backend, so the browser uses one address only |

TanStack Query holds everything that comes from the backend. Filters and page numbers live in the
address. The menu hides pages of other roles, but only the backend decides what is permitted.

---

Part of the [Dataset Provenance & Licensing Platform](https://github.com/dataset-provenance-platform).
Team: Abel Guta, Derartu Nigatu, Eden Zewdu, Henok Asaye, Hermela Andargie, Lensa Yadesa · Advisor: Dr. Elfelious Getachew · School of Information and Technology Engineering, Addis Ababa University.
