# Security

## Reporting a problem
Please don't open a public issue. Write to TAFANO LTD at the registered office
shown on https://www.tafano.co.uk/legal-notice/ (a security email will be
listed here once set up).

## Baseline (9 December 2026)
- Base: official Astro blog example, `withastro/astro` tag `astro@7.4.14`,
  commit `72edcee46b4744ede01eedc016d3ac933a4d94ed`.
- Static output only: no SSR adapter, server islands, actions or sessions.
- Markdown only (`.md`, no MDX); rendered through `rehype-sanitize`.
- No inline scripts or styles; CSP in `public/_headers` is `script-src 'self'`.
- CMS (Sveltia) is a separate site on `cms.tafano.co.uk`, self-hosted from npm.

## Minimum safe versions
| Package | Minimum | Pinned |
|---|---|---|
| astro | 7.4.5 (and never below 7.3.3) | 7.4.14 |
| @sveltia/cms | latest 7-day-old release | 5.1.0 |
| Node.js | current LTS | 22.23.5 |

## Supply-chain policy
- pnpm only, lockfile committed, `--frozen-lockfile` in CI.
- `minimumReleaseAge` 7 days; dependency install scripts blocked.
- Actions pinned to full commit SHAs; downloaded binaries checksum-verified.
- Dependabot proposes updates as PRs (7-day cooldown); a human merges.
- Re-check advisories before every dependency change (Section 13.10).
