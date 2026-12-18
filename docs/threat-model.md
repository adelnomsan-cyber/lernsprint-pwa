# Threat model

Scope: the static PWA in this repository. There is no server, no account and no third-party script.

## Assets

| Asset | Where | Why it matters |
| --- | --- | --- |
| Deck and card content | IndexedDB, exported JSON files | Personal study material, may contain notes about the user's job search |
| Review history | IndexedDB | Reveals what the user studied and when |
| Settings | IndexedDB | Minor, but part of the profile |
| Integrity of the review history | IndexedDB | A wrong interval silently breaks the learning plan |

## Trust boundaries

1. **Imported JSON files** are untrusted input: they may come from another device, another person or
   a corrupted export.
2. **Card text** typed by the user is untrusted markup-like text.
3. **The static host** (GitHub Pages) serves the code; a compromised host is out of scope beyond
   HTTPS and a Content Security Policy.
4. **The browser profile** is trusted for the data it holds: anyone with access to the unlocked
   profile can read the database. Storage is not encrypted and the app says so.

## Threats and mitigations

| Threat | Mitigation | Evidence |
| --- | --- | --- |
| Script injection through card text or an imported file | React escapes all text; no `dangerouslySetInnerHTML`, no `eval`, no HTML parsing; imported text is validated with zod | `tests/xss.test.tsx`, LS-A4 |
| Malicious or corrupted import file (huge file, wrong schema, dangling ids, absurd values) | 5 MB size limit before reading, schema version check, zod schema with record limits, id reference check, ISO timestamp check, text and tag length limits, duplicate id detection; merge preview before writing | `tests/schema.test.ts`, `e2e/import.spec.ts` |
| Partial write leaving the database inconsistent | Every write is a single IndexedDB transaction; the import re-checks references inside the transaction and aborts on failure | `tests/storage.test.ts` ("rolls back the whole import") |
| Double submission of a grade | Rating buttons disabled while writing; one transaction per grade | `tests/review-flow.test.tsx` |
| Silent overwrite of local data on import | Conflicts require an explicit per-item decision; "keep local" leaves the record untouched | `e2e/import.spec.ts` |
| Data loss through browser eviction | Documented risk, export is one click, `docs/demo.md` includes the backup step | README section 9 |
| Supply chain in the build | Dependencies pinned with a lockfile, Dependabot configured, CI runs lint/typecheck/tests/build | `.github/dependabot.yml`, `.github/workflows/ci.yml` |
| Clickjacking / mixed content | Static host over HTTPS; no iframes, no third-party origins | – |

## Accepted risks and exceptions

- **No CSP meta tag or headers in the repository.** GitHub Pages does not let the repository set
  response headers. A `Content-Security-Policy` meta tag was considered and left out because it
  cannot express `frame-ancestors` and would give a false sense of protection; the app loads no
  third-party resources at all. A host with header control should add
  `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'`.
- **GitHub Actions pinned to major tags** (`actions/checkout@v4`, `actions/setup-node@v4`,
  `actions/upload-artifact@v4`) instead of commit SHAs. The blueprint prefers SHA pinning; the
  trade-off here is that the workflow is readable and updatable through Dependabot. Follow-up:
  pin to SHAs once Dependabot is configured for `github-actions` (it is, see the config), review the
  resolved commits and replace the tags.
- **No dependency vulnerability scan is claimed.** `npm audit` results depend on the registry state
  at build time; no "zero vulnerabilities" statement is made anywhere.
- **Service worker scope.** A compromised build would be cached and could persist; the update prompt
  limits the blast radius (the user decides when to activate a new build) but does not remove the
  risk. HTTPS and repository access control are the real boundary.
- **No encryption at rest.** Anyone with the browser profile can read the data. This is stated in
  the UI (`settings`, `progress`) and in the README.

## Reporting

See `SECURITY.md`. Please do not open a public issue for a security problem.
