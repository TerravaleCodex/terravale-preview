# Repository working guide

Start with [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md). Read only the additional document relevant to the current task:

- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — visual and interaction conventions.
- [DEVELOPMENT.md](DEVELOPMENT.md) — implementation, testing, release and safety.
- [CHANGELOG.md](CHANGELOG.md) — recent changes and release baseline.
- [BACKLOG.md](BACKLOG.md) — open work and known verification gaps.

Inspect the current source before editing. Use Git history for deeper historical detail. If documentation conflicts with current implementation or approved requirements, investigate and correct the affected documentation.

Complete the authorised task through implementation, proportionate tests and deployment where applicable. Batch related operations; avoid unnecessary whole-repository scans, repeated unchanged reads and deployment polling. Ask only when a consequential decision, access or permission is missing. Preserve data, access boundaries and established behaviour. Do not invent test or deployment results.

Update only the relevant documents in the same commit when decisions, paths, release history or outstanding work materially change. Keep these files concise. Do not commit credentials or personal records to this public repository.
