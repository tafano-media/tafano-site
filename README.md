# tafano-site

The Tafano website (www.tafano.co.uk), rebuilt from IONOS onto a free, secure
static stack: Astro 7 + Markdown content + Sveltia CMS + GitHub + Cloudflare Pages.
Plan: Section 13 (v3) of `Tafano_Cowork_Build_Instructions.md`.

## Commands
```
pnpm install --frozen-lockfile   # never run with tokens in the environment
pnpm run dev                     # local preview at http://localhost:4321
pnpm run check                   # type and content checks
pnpm run build                   # builds dist/ (site) and dist-cms/ (CMS)
node scripts/check-dist.mjs      # security + accessibility rules on dist/
pnpm run test                    # unit tests for the Drive importer
pnpm run drive:layout            # print the Google Drive folder layout
```

## Where things live
| What | Where |
|---|---|
| Division names, colours, URLs | `src/data/divisions.ts` |
| Division page text (CMS-editable) | `src/content/divisions/*.md` |
| Articles (CMS-editable) | `src/content/publications/*.md` |
| Creators (CMS-editable) | `src/content/creators/*.md` |
| Company details, contact email | `src/consts.ts` |
| Security headers | `public/_headers` (site), `cms/public/_headers` (CMS) |
| CMS configuration | `cms/public/config.yml` |
| Google Drive workflow (folder layout, article format, import) | `docs/google-drive.md` |

Division pages list publications by their `division` field only. Never
hardcode article lists.

All IONOS URLs (`/tafano-health-and-medical/` etc.) are kept unchanged, so no
redirects are needed at cutover.
