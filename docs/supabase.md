# Supabase PostgreSQL for local testing

## Verified test setup · 25 December 2026 UTC

This project is already provisioned. Skip setup on this machine. Run `npm.cmd run db:verify` to check the existing connection, catalogue and grants. The private schema contains restaurants, dishes, accounts, tokens, messages and orders. The server uses the restricted login and a verified session pooler connection on port 5432. Keep the generated credential and CA path in the ignored local environment. Use a fresh browser session and a new MCP token because PGlite accounts and tokens stay in the old database.

To repeat the restart test after building, leave loopback port 3210 free and run the following from the project root.

~~~powershell
node --use-system-ca --env-file-if-exists=.env.local --import tsx tests/supabase-persistence.ts
~~~

The test runs two successive Next processes. It leaves a synthetic account with a cleared cart and a cancelled simulated order in the dedicated test database. The [verification](codex-evidence/test-results/supabase-verified.json) uses rollback for its writes. The [restart test](codex-evidence/test-results/supabase-persistence.json) deliberately commits writes to test durability.

## Setting up a new project

Use a dedicated, empty Supabase project. This procedure creates a database role, six tables, indexes and the supplied catalogue in the private twiggy schema. The web server stays on loopback. The procedure leaves local accounts and order history in PGlite. Use disposable test accounts in the new database.

## First connection

### Read-only test before setup

For a password-only check, pass the Session pooler template in the temporary process environment variable `TWIGGY_POOLER_TEMPLATE`. Use the placeholder in the URI. Never include a real password in the template. Launch `node --use-system-ca --import tsx db/test-connection.ts` in a private interactive terminal. Enter the password at the hidden prompt. The script verifies the server certificate and runs a read-only transaction to check the database name, transaction mode and a constant query. It closes the connection and records only a sanitized result in `.local/supabase-connection.json`. A waiting or connecting status is incomplete.

This check does not initialize the schema, seed data, create a login or change the app connection. Those operations require the separate provisioning step below.

The Windows test used Supabase's [public root certificate](https://supabase-downloads.s3.amazonaws.com/prod/ssl/prod-ca-2021.crt) in the Git-ignored file `.local/supabase-root-2021.crt`. For this machine, set `$env:SUPABASE_CA_FILE='.local/supabase-root-2021.crt'` in the terminal running the check. The driver verifies the certificate chain and the pooler hostname. No system trust settings are changed. When using another project or after certificate rotation, get the current certificate from that project's database settings.

### Provisioning

For a local format check only, run `node --import tsx db/setup.ts --check-uri`. Paste the Session pooler URI with the literal `[YOUR-DATABASE-PASSWORD]` placeholder. The hidden prompt accepts encoded brackets and quoted URI templates. It never requests the actual password, connects to the database or saves configuration in this mode. A successful format check does not verify credentials or connectivity.

If PowerShell cannot find pnpm, the existing installation also supports `npm.cmd run db:setup` and `npm.cmd run db:verify`. Use only one setup window at a time. If npm is missing from PATH, use the installed Node executable directly from the project directory.

~~~powershell
& 'C:\Program Files\nodejs\node.exe' --use-system-ca --env-file-if-exists=.env.local --import tsx db/setup.ts
~~~

1. In the [Supabase dashboard](https://supabase.com/dashboard) open the intended project and select **Connect**. Choose **Session pooler** and **URI**. Check that the hostname ends in `.pooler.supabase.com` and the port is 5432. Leave the password placeholder unchanged. The [Supabase connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres) explains pooler modes and certificate verification.
2. Use the open setup window or run `pnpm db:setup` once from the project directory in a private terminal. Paste the URI into the first hidden prompt. Enter the database password at the second prompt. Press Enter after each entry. Never paste either value into a shell command, chat, logs or a screenshot.
3. The helper validates the session endpoint, verifies TLS, checks for existing Twiggy objects and creates a restricted login with a generated password. The administrator password stays in memory. A pending credential is temporarily stored in the ignored .local directory. After the restricted connection reads both expected counts, the helper appends DATABASE_URL to the ignored .env.local and removes the pending file. Protect both files as local plaintext secrets.
4. Run `pnpm db:verify`. It requires Supabase, verifies catalogue counts and grants, exercises account, token, message and order operations in a transaction, rolls back and checks the test account is absent. The message sequence can advance. Success writes a sanitized summary under .local. Never commit private configuration or raw errors.
5. Once verified, stop the old local Next process. Run `pnpm build`, set `$env:APP_ORIGIN='http://127.0.0.1:3200'` and run `pnpm start -H 127.0.0.1 -p 3200`. Open a fresh private browser session. Local PGlite sessions and Inspector tokens belong to the previous database. Generate a fresh Inspector session after switching.
6. Use `node --import tsx tests/mcp-smoke.ts` in another terminal with the same APP_ORIGIN for a disposable end-to-end test. This test creates simulated accounts and a cancelled order. Guided evaluations and Vitest stay isolated even when DATABASE_URL is configured.

## Troubleshooting

- If the setup detects an existing DATABASE_URL, stop and inspect its intended use privately. The helper will not replace it. Remove a blank placeholder line if copied from an old example.
- If the role or schema already exists, stop and verify the selected project. No existing schema is dropped. If the pending file exists after a pooler delay, repeating the setup retries the restricted login.
- If certificate verification fails, use the server root certificate from the project's Database settings when appropriate. Save it as `.local/supabase-ca.crt` and set SUPABASE_CA_FILE to that path in .env.local. Keep certificate and hostname verification enabled.
- Use the database password, distinct from the Supabase account password and API keys. Avoid resetting it on a project used by other services.
- To return to PGlite, securely retain the app credential outside Git, remove the DATABASE_URL entry from the local environment, and restart Next. This leaves hosted data intact.

The runtime login can read the catalogue and manage application records within its grants. The server enforces ownership. Do not expose the twiggy schema through the Data API. Review [PostgreSQL roles](https://supabase.com/docs/guides/database/postgres/roles), retention and backups before any public use.

## Live Groq evaluation on the dedicated test database

Use the restricted login, verified CA and server-side Groq key already configured locally. Build and start the app as above. Run the following in a second PowerShell session from the project root. These commands send test prompts to Groq and commit synthetic data to the dedicated project. They can consume provider quota. The first command sets the local app address.

~~~powershell
$env:APP_ORIGIN='http://127.0.0.1:3200'
node --use-system-ca --env-file-if-exists=.env.local --import tsx evals/run.ts --live --supabase
node --use-system-ca --env-file-if-exists=.env.local --import tsx tests/supabase-guardrails.ts
~~~

Keep the server running throughout. The full runner checks saved replies, modes and order counts using a separate connection. It writes an incomplete checkpoint after each case under .local and marks the report complete only at the end. The supplemental tests use a different account. Preserve the baseline when reviewing a new run.

Run `node --import tsx evals/compare.ts --supabase` for the archived comparison. Append the new report path to compare a fresh full run with the same archived controls. The ordinary eval:live command runs against isolated PGlite.

## Reproducing the latency comparison

Run the full live command above against a freshly started production build on port 3200. Keep other database tests idle until the report is complete. Compare the stored runs with `node --import tsx evals/compare.ts --latency` or append the path to a new completed report. The baseline is groq-supabase.json. The optimized report includes accountMs and turnsMs for each intent. The first account request includes server initialization. The runner excludes deliberate provider pacing and its independent database verification from active case times. These are end-to-end measurements on a single machine and connection.
