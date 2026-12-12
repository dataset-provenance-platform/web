# web

Frontend web application for the **Dataset Provenance & Licensing Platform**.

It provides the interfaces for the three roles:

- **Dataset owners** — register datasets and metadata, set license and use conditions, and approve or reject access requests.
- **Researchers** — search the catalogue, review licenses, and submit access requests describing the intended research use.
- **Administrators** — manage users and monitor platform activity.

Researchers and owners interact **only through the platform, under pseudonyms**, so neither side sees the other's identity. The catalogue shows a pseudonymous owner reference rather than a real identity.

## Tech stack

- React / Next.js
- Talks to the backend over REST (see [api](https://github.com/dataset-provenance-platform/api))

## Getting started (planned)

Implementation is in progress. Intended steps:

```bash
npm install
npm run dev
```

A `.env.example` will document the backend API URL and other settings.

---

Part of the [Dataset Provenance & Licensing Platform](https://github.com/dataset-provenance-platform).
Team: Abel Guta, Derartu Nigatu, Eden Zewdu, Henok Asaye, Hermela Andargie, Lensa Yadesa · Advisor: Dr. Elfelious Getachew · School of Information and Technology Engineering, Addis Ababa University.
