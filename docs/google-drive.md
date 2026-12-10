# Google Drive content workflow

Writers and editors work in a Google Drive folder that mirrors the website.
Claude reads it, turns finished articles into site content, and opens a pull
request. CI checks it, Ahmed approves the merge and the deploy, exactly as for
any other change. Nothing on Drive reaches the live site without that review.

```
Google Drive  ──(Claude reads, via the Google Drive connector)──▶  pull request  ──▶  CI  ──▶  Ahmed approves  ──▶  tafano.co.uk
```

## Folder layout

Print the current layout with `pnpm run drive:layout` (or `--json` for a
machine-readable version). It is generated from `src/data/divisions.ts`, so a
new division added there gets its Drive folders too. Nothing in this workflow
counts divisions.

```
Tafano Website/
├── 00 Start here/          this guide
├── Inbox/                  drop anything; Claude files it
├── Templates/              article and creator templates
├── Divisions/
│   ├── Health & Medical (health)/
│   │   ├── Articles/
│   │   │   ├── 1 Drafts/              one folder per article
│   │   │   ├── 2 Ready to publish/    move it here when finished
│   │   │   └── 3 Published/           Claude moves it here after merge
│   │   ├── Division page/  banner and gallery photos, page text
│   │   └── Videos/         video masters, never copied to Git
│   ├── Tech (tech)/
│   │   └── … same as above
│   └── … one folder per division
├── Creators/               one folder per creator: profile + photo
└── Brand assets/           logos, colours, fonts
```

The bit in brackets, such as `(tech)`, is the division key from
`src/data/divisions.ts`. Keep it when renaming a division folder; the importer
reads it.

### Adding a division

1. Add it to `src/data/divisions.ts` (and its page in `src/content/divisions/`)
   in a pull request, as usual.
2. Ask Claude to "create the Drive folders for the new division". It runs
   `pnpm run drive:layout --json` and creates whatever is missing.

## One article = one folder

Name the folder `YYYY-MM-DD short-title`, for example
`2026-12-10 best budget microphones`. The date prefix is dropped; the rest
becomes the web address (`/tafano-tech/best-budget-microphones/`).

Inside the folder:

- **One article document**: a Google Doc (or a `.md`/`.txt` file).
- **Its images**: JPG, PNG or WebP, under 8 MB each. Name the banner `hero.jpg`
  (or say which one in the header). Images pasted into the Google Doc work too.
- **Videos** may sit here or in the division's `Videos/` folder, but they are
  never copied into Git (it would bloat the repository and slow every build).
  Upload to YouTube, or share the Drive file, and put the link in the article.

### Article header

Start the document with these lines, then a line of three dashes, then the
article:

```
Title: Best budget microphones for new podcasters
Summary: Five microphones under £100, tested side by side. (max 200 characters)
Type: review
Author: Jane Doe
Publish date: 2026-12-10
Tags: audio, podcasting
Hero image: hero.jpg
Hero image description: A small microphone on a wooden desk
Draft: no
---

The article starts here. Use the Google Docs heading styles for headings.

To place an image from the folder, paste it into the doc, or write
![Description of the photo](photo name.jpg)
```

| Field | Required | Notes |
|---|---|---|
| Title | yes | |
| Summary | yes | Max 200 characters. Shown on cards and in search results. |
| Division | no | Taken from the folder. Only needed if the article sits elsewhere. |
| Type | no | article (default), guide, review, interview, book, film, game, video |
| Author | no | Must match a creator profile in `Creators/`. |
| Publish date | no | YYYY-MM-DD or DD/MM/YYYY. Defaults to the import day. |
| Tags | no | Comma separated. |
| Hero image | no | File name in the folder. Defaults to `hero.*`. |
| Hero image description | recommended | Alt text for screen readers. |
| Draft | no | `yes` keeps it off the site. |

## How Claude publishes (the routine)

When asked to "publish what's ready" (or on a schedule, if one is set up):

1. List every `Divisions/*/Articles/2 Ready to publish/*` folder.
2. For each, copy the folder into a scratch directory: export the Google Doc
   as Markdown, download its images, skip videos.
3. Run `pnpm run import:drive -- "<scratch>/<division folder>/Articles/2 Ready to publish/<article folder>"`
   (add `--update` when re-publishing an edited article). The importer only
   writes to `src/content/publications/`, validates the header, renames images
   to `<slug>-<name>.<ext>` and prints a JSON report.
4. Run `pnpm run check` and `pnpm run build`, then open one pull request
   listing each article, its warnings and any videos that need a link.
5. Once Ahmed merges the pull request and approves the deploy, move each
   article folder to `3 Published/`.

Problems (missing summary, unknown author, image too large) are reported back
in the thread rather than guessed.

Edits after publishing: edit the doc in `3 Published/`, move the folder back
to `2 Ready to publish/`, and Claude re-imports it with `--update` (the
original publish date is kept and "updated" is set).

Articles can still be written or tweaked in the CMS (cms.tafano.co.uk). The
importer uses the same file layout as the CMS, so both stay in step. Drive is
the source for new work; if an article was edited in the CMS afterwards,
copy that change back to the Drive doc before re-importing, or it will be
overwritten.

## Security

- Claude reaches Drive through the Google Drive connector, signed in by Ahmed
  in claude.ai. No Google keys or tokens are stored in this repository or in
  GitHub secrets.
- Share the `Tafano Website` folder only with people who should write for the
  site. Anything in `2 Ready to publish/` is a publishing request, not a
  publish: every change still goes through a pull request, CI and Ahmed's
  approval.
- The importer has no dependencies and no network access, refuses symlinks,
  and writes only inside `src/content/publications/`. Markdown is sanitised at
  build time (`rehype-sanitize`), so HTML pasted into a doc cannot inject
  scripts.

### Later option: fully automatic sync

A scheduled GitHub Action could pull from Drive without Claude, using keyless
Workload Identity Federation (GitHub OIDC to a Google service account with
read-only access to the folder). It needs a Google Cloud project and a GitHub
App token so its pull requests trigger CI. Worth it only if the volume of
articles makes asking Claude a chore.
