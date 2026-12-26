# Twiggy architecture

~~~mermaid
flowchart LR
  Browser --> Next[Next.js API and chat]
  Next --> SDK[Official TypeScript MCP client]
  SDK --> HTTP[Streamable HTTP /mcp]
  External[Independent clients] --> HTTP
  HTTP --> Service[Commerce policy and transactions]
  Service --> PG[(PostgreSQL)]
  Next --> Auth[Sessions and chat history]
  Auth --> PG
  Next -->|optional structured intent| Provider[Groq or OpenAI]
  Next -->|order events| Browser
~~~

## Storage and trust boundaries

The Supabase session pooler path separates one-time initialization from application startup. The setup script uses the administrator credential in memory to provision only a new Twiggy schema and role. The runtime connects over verified TLS as twiggy_app with prepared statements disabled, reads the existing catalogue, and performs no DDL. The grants in db/runtime.sql exclude direct schema usage by anon and authenticated. This is service-level access. Per-account checks remain in the application. The app binds serialized JSON as text before casting to JSONB so the driver preserves arrays and objects. [Restart verification](docs/codex-evidence/test-results/supabase-persistence.json) checks state across two independent server processes. Generic PostgreSQL and local PGlite use the original bootstrap path.

The initial migration in db/001.sql uses a private schema. Restaurants and dishes preserve original IDs with a menu foreign key. Accounts store one profile, one current cart and one pending preview as JSONB. Tokens reference account owners by UUID. Messages reference owner and thread. Each order has an immutable item and delivery snapshot, owner, unique confirmation digest, placement timestamp and cancellation flag. Order state derives from elapsed time and ETA. Catalogue data is cached on connection. Restart after catalogue updates.

This local release uses parameterized SQL instead of an ORM and a compact JSONB account aggregate instead of the planned separate address, cart, preview and event tables. Row locks serialize mutations and simplify atomic preview invalidation. The trade-offs are contention per account and no historical cart revisions. Database RLS and managed identity are outstanding. Use an isolated database role with no public API access.

Opaque credentials are stored as digests. Owner checks derive from the session, including order lookup and cancellation. Web and MCP credentials have different scopes. The browser and agent both call MCP over HTTP. Menu descriptions are preserved in storage and excluded from tool responses. The optional model extracts intent from messages. The server chooses allowed tools, validates inputs and renders facts from their results. The model cannot issue its own placement action.

## Commerce decisions

The PostgreSQL bootstrap takes a transaction-scoped advisory lock before creating tables and seeding. Both server routes explicitly trace the migration and catalogue JSON. Failed initialization clears the cached connection promise. Managed PostgreSQL and concurrent hosted startup remain untested. The embedded fallback requires a single writer and persistent disk.

Profile changes advance the cart version even when empty, invalidating old suggestions. Genie keeps the latest pending confirmation in its server-side conversation record, strips the ID from browser chat replies and excludes previews and pending choices from history responses. The next turn in that thread removes the previous preview. The MCP preview contract still returns a confirmation ID to its authenticated client. Abandoned threads require a retention policy.

Official integer prices are maintained in rupees. Budget inputs allow paise precision. No extra charges. One restaurant per cart. No matching dish means no substitution. Veg excludes egg, Jain requires the explicit flag and veg, eggetarian permits veg and egg. Unsupported declared allergens block ordering. Listed allergens are incomplete evidence of food safety.

Travel minutes are the ceiling of Haversine distance in km times 60 divided by 25. Preparation is the maximum of item preparation times. City centres are documented in src/commerce.ts for evaluation users without coordinates. is_open is authoritative. Orders progress at 5%, 20%, 70% and 100% of ETA. Cancellation is permitted before PREPARING. SSE publishes changes for the selected live order.

Only the latest preview can be consumed. The account lock, fingerprint of cart and profile, one-use digest, expiration and unique order constraint prevent replay. Above ₹2,000 a separate pending approval stage is required. An independent MCP client can simulate human approval, so external consent cannot be attested by this protocol alone.

## Supabase request costs

Creating an account and issuing its token use one data-modifying common table expression. A duplicate account yields no token. Chat retrieves the authenticated owner and that owner's recent messages for the requested thread in one query. A left join preserves a valid session with no history. MCP initialization can run alongside intent extraction. Removing previous previews and inserting a new message share one atomic statement.

The stateless MCP endpoint obtains a fresh account snapshot for each HTTP POST. A single cart view, restaurant search or menu request can use that snapshot. No snapshot is shared across requests. A mutation rechecks the token while locking the account row inside a transaction. Account credentials, messages and cart contents are never cached across requests.

## Private Vercel preview

The staged build requires the restricted Supabase connection and packages only its public CA. In the hosted build the MCP client dispatches authenticated HTTP requests to the same handler inside the function. This avoids forwarding an outer Vercel session or storing a protection exception in Twiggy. The local build continues to use loopback HTTP. See the [ship record](docs/codex-evidence/07-ship.md).
