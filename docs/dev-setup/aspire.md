# Running local development with Aspire

This repo uses an [Aspire](https://aspire.dev) TypeScript AppHost (`server/AppHost/apphost.mts`) to orchestrate
local development. `aspire start` brings up the local infrastructure containers *and* the API, Worker, and client
apps together, with all local environment variables injected by the AppHost — there's no `docker compose up`,
separate `dotnet run`/`npm run dev` steps, or `.env.local` file to manage.

## Requirements

- [Aspire CLI](https://aspire.dev/get-started/prerequisites/)
- .NET SDK
- Node.js (see `server/AppHost/package.json` for the supported version range)
- Docker (or another container runtime Aspire can use)

## Running everything

From the repository root:

```bash
aspire start
```

This starts:

- `cosmos-db` — Azure Cosmos DB Emulator
- `storage-account` / `storage` — Azurite (Azure Storage emulator)
- `messaging` — RabbitMQ (with the management plugin)
- `api` — Api.Host
- `worker` — Worker.Host
- `client` — the Next.js app

The Aspire dashboard URL (including its login token) is printed when the AppHost starts. Use it to see each
resource's state, logs, and injected environment variables/connection strings.

### First run: secret parameters

A few values have no safe default and are stored as Aspire parameters (via `aspire secret set` /
user-secrets) rather than hardcoded — Aspire will prompt for these the first time `aspire start` runs, or you
can set them ahead of time:

```bash
aspire secret set Parameters:auth-client-id "<value>"
aspire secret set Parameters:auth-client-secret "<value>"
aspire secret set Parameters:auth-token-expiration-seconds "<value>"
aspire secret set Parameters:auth-token-update-at-seconds "<value>"
aspire secret set Parameters:nextauth-secret "<value>"
```

These correspond to the Auth0/NextAuth values that used to live in the gitignored `client/.env.local`.

## Stopping / restarting

```bash
aspire stop      # stop everything
aspire start      # (re)start — also picks up apphost.mts changes
```

## Inspecting resources

```bash
aspire describe            # list all resources, their state, and injected env vars
aspire logs <resource>     # e.g. aspire logs api, aspire logs cosmos-db
```

## Troubleshooting

### Cosmos DB Emulator: evaluation period expired

The Cosmos DB emulator image has a built-in evaluation period after which the emulator container will fail to
start (`Error: The evaluation period has expired.`, see
[Azure/azure-cosmos-db-emulator-docker#60](https://github.com/Azure/azure-cosmos-db-emulator-docker/issues/60)).

To fix it, remove the container so Aspire recreates it with a fresh image on the next `aspire start`:

```bash
docker rm -f <cosmos-db container name>   # find the name via `docker ps -a` or `aspire describe`
aspire start
```

### Cosmos DB Emulator: slow to become healthy

The emulator can take one to a few minutes to finish starting all of its partitions on first boot — check
`aspire logs cosmos-db` for progress (`Started N/11 partitions`) before assuming something is wrong.

### Cosmos DB Emulator: data doesn't persist across restarts

The emulator's data volume is intentionally not enabled in `apphost.mts` on some hosts — a Docker
Desktop/WSL2 volume-permission mismatch (`chown: Operation not permitted`) can prevent the emulator container
from starting when a data volume is attached. If your environment doesn't hit this, feel free to add
`.withDataVolume()` back in the `cosmos-db` emulator configuration.

### `api` or `worker` crash on startup with "The SSL connection could not be established"

This is a known Cosmos DB Emulator + Docker networking issue, not specific to Aspire — the emulator
advertises replica addresses (via `AZURE_COSMOS_EMULATOR_IP_ADDRESS_OVERRIDE`) that can intermittently
land on a port Docker hasn't actually published on this host, especially right when the emulator has just
reported healthy. If `api`/`worker` show `Finished` shortly after starting:

```bash
aspire start
```

Restarting (especially once `cosmos-db` has been up and stable for a minute or two) typically resolves it.
If it recurs consistently, check `aspire logs cosmos-db` to confirm all 11 partitions finished starting
(`Started 11/11 partitions`) before `api`/`worker` began.
