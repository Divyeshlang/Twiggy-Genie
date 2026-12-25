2026-12-24 • Authored .github/workflows/checks.yml with pinned dataset checksum, type checks, tests, production build, HTTP SDK test and guided runner. Local equivalents were exercised. GitHub Actions has not run. Validate upstream dataset access and CI environment after repository eligibility is established.

2026-12-25 • tests/inspector.mjs runs a local Inspector regression suite with two synthetic profiles. The --web option launches a fresh interactive profile. No CI changes.

2026-12-25 • The local Inspector suite now checks all three discovery methods beyond tools/list and rejects portability warnings even when CLI exit status is zero.

2026-12-25 • e46b757 adds release checks and a per-ID guided regression comparison to the workflow with full checkout history. Local checks passed. Remote CI remains pending.
