# Brújula 29N

Political affinity test for the Spanish general election of **29 November 2026**.
Answer 35 statements across 14 policy areas and get your ideological compass, your affinity with
every party whose programme was analysed, and the lists that are on the ballot in your province.

**Live site:** https://de-carrasco.github.io/votaciones-29n/

Everything runs in the browser: answers are stored only in your own browser (and in the share link if you copy it).

## Data

The "database" is plain JSON in `src/data/`, validated by `scripts/validate.mjs` before every build:

| File | Content |
|---|---|
| `partidos/<slug>.json` | One file per party: programme summary by area, coded position (-2..2, `null` = unknown) on each question, confidence level, sources |
| `preguntas.json` | Questions, areas and axes (economy, society, territory) |
| `candidaturas.json` | Congress lists in each of the 52 constituencies (BOE, 3 Nov 2026) |
| `eleccion.json` | Election metadata and general sources |

Positions were coded from the 2026 programmes and press comparisons (see `/metodologia/` on the site).
It is a simplification: read the programmes and vote with your own judgement.

## Development

```bash
npm ci
npm run dev       # http://localhost:4321/votaciones-29n/
npm run build     # validates data, outputs dist/
```

`BASE_PATH` and `SITE_URL` override the base path and site URL (defaults: `/votaciones-29n`, `https://de-carrasco.github.io`).
Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.
