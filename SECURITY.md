# Security policy

## Reporting a vulnerability

Report security problems privately to the repository owner:

- GitHub: open a private security advisory ("Security" -> "Report a vulnerability") on
  <https://github.com/adelnomsan-cyber/lernsprint-pwa>, or
- e-mail: adelnomsan@gmail.com

Please do not open a public issue for a vulnerability. Include what you did, what happened, what you
expected, and the browser and version. An initial answer should arrive within a week.

## Scope

LernSprint is a static, local-first PWA. Relevant classes of problems:

- script injection through card text or imported JSON,
- validation bypass in the import path (size, schema, references),
- partial writes that leave the database inconsistent,
- service worker behaviour that serves stale or unexpected content,
- data leakage through the app's own network requests (there should be none).

Out of scope: problems that need an already compromised browser profile or a modified build, and the
absence of encryption at rest, which is documented in `docs/threat-model.md`.

## Supported versions

The `main` branch is supported. There are no long-term release branches.
