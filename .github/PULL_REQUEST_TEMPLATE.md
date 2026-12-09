## What changed and why

## Pre-publish verification (Section 13.6)

| Check | Result |
|---|---|
| Fresh-eyes diff review (scope, no secrets/PII, no new third-party scripts, no CSP weakening, no hardcoded content lists) | |
| `pnpm install --frozen-lockfile` (no tokens in env) | |
| `pnpm run check` | |
| `pnpm run build` + `scripts/check-dist.mjs` | |
| `pnpm audit --audit-level=high` | |
| gitleaks | |
| Unicode scan | |
| lychee link check | |
| New dependencies reviewed (age > 7 days, maintainer, licence, install scripts, advisories) | n/a |
| Rendered check (mobile + desktop) | |
| Content check (front-matter, division, links) | |

Any failure or check that couldn't run: keep this PR in draft.
