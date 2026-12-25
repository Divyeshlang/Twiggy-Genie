# Supabase PostgreSQL for local testing

Use a dedicated, empty Supabase project. This procedure creates a database role, six tables, indexes and the supplied catalogue in the private twiggy schema. The web server stays on loopback. The procedure leaves local accounts and order history in PGlite. Use disposable test accounts in the new database.

## First connection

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
