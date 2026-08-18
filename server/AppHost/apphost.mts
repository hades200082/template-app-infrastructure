// Aspire AppHost — local dev orchestration for template-app-infrastructure.
// Replaces docker-compose.yml + per-project appsettings.Local.json / client/.env.local.
// Run with `aspire start` from the repo root.

import { createBuilder } from "./.aspire/modules/aspire.mjs";

const builder = await createBuilder();

// --- Infrastructure (replaces docker-compose.yml) ---

const cosmos = await builder.addAzureCosmosDB("cosmos-db");
await cosmos.withAccessKeyAuthentication();
// NOTE: The Linux-based preview emulator (runAsPreviewEmulator, matching the
// mcr.microsoft.com/cosmosdb/linux/azure-cosmos-emulator image docker-compose.yml used) was tried
// first, but it's marked [Experimental] and its Aspire health probe never reported healthy on this
// host even though the emulator itself was reachable and functioning. Falling back to the stable,
// non-experimental Windows-based emulator instead.
await cosmos.runAsEmulator({
	configureContainer: async emulator => {
		// NOTE: withDataVolume() is intentionally omitted here — on this host, the emulator
		// container fails to chown its data volume (Docker Desktop/WSL2 permission mismatch),
		// so the emulator never becomes healthy. Data resets each time the container recreates.
		// Override the emulator's self-advertised address — without this, the emulator reports
		// its internal Docker network IP for gateway-mode requests, which isn't reachable from
		// the host. Matches the AZURE_COSMOS_EMULATOR_IP_ADDRESS_OVERRIDE docker-compose.yml set.
		await emulator.withEnvironment("AZURE_COSMOS_EMULATOR_IP_ADDRESS_OVERRIDE", "127.0.0.1");
		// NOTE: Deliberately NOT calling withGatewayPort() to pin a fixed port. On this host it's
		// actively harmful: Aspire injects ConnectionStrings__cosmos-db using the *requested*
		// gateway port rather than the real dynamic port Docker ends up binding (confirmed via
		// `aspire describe --format Json` vs `docker ps` — they disagreed every time this was
		// tried, with three different port choices, including one verified free via
		// `netsh interface ipv4 show excludedportrange`). Leaving this dynamic means the initial
		// connection at least uses the correct real endpoint. See
		// docs/dev-setup/aspire.md#troubleshooting for the separate, still-open issue this doesn't
		// fix: the emulator's own internal replica-address responses hardcode port 8081
		// regardless of AZURE_COSMOS_EMULATOR_IP_ADDRESS_OVERRIDE, which is itself unreachable on
		// this host because Windows excludes it from binding entirely.
	}
});

const storageAccount = await builder.addAzureStorage("storage-account");
await storageAccount.runAsEmulator({
	configureContainer: async emulator => {
		await emulator.withDataVolume();
	}
});
// Named "storage" so it lines up with Infrastructure.Storage's
// `configuration.GetConnectionString("storage")` call.
const storage = await storageAccount.addBlobs("storage");

const messaging = await builder.addRabbitMQ("messaging");
await messaging.withDataVolume();
await messaging.withManagementPlugin();

// --- Auth0 configuration (was appsettings.Local.json / client/.env.local) ---
// Defaults below match the values already committed in server/Api.Host/appsettings.Local.json
// for the shared dev tenant. Secrets have no default — Aspire will prompt for them on first run
// and store them via user-secrets.

const auth0Domain = await builder.addParameter("auth0-domain", { value: "leec-distinction-dev.eu.auth0.com" });
const auth0Audience = await builder.addParameter("auth0-audience", { value: "https://leec-distinction.dev" });
const auth0NameClaimType = await builder.addParameter("auth0-name-claim-type", { value: "name" });

const authClientId = await builder.addParameter("auth-client-id");
const authClientSecret = await builder.addParameter("auth-client-secret", { secret: true });
const authIssuer = await builder.addParameter("auth-issuer", { value: "https://leec-distinction-dev.eu.auth0.com/" });
const authTokenRefreshUri = await builder.addParameter("auth-token-refresh-uri", { value: "https://leec-distinction-dev.eu.auth0.com/oauth/token" });
const authTokenExpirationSeconds = await builder.addParameter("auth-token-expiration-seconds");
const authTokenUpdateAtSeconds = await builder.addParameter("auth-token-update-at-seconds");
const nextAuthSecret = await builder.addParameter("nextauth-secret", { secret: true });
const nodeTlsRejectUnauthorized = await builder.addParameter("node-tls-reject-unauthorized", { value: "0" });

// --- .NET hosts ---

const api = await builder.addProject("api", "../Api.Host/Api.Host.csproj");
await api.withReference(cosmos);
await api.waitFor(cosmos);
await api.withReference(storage);
await api.waitFor(storage);
await api.withReference(messaging);
await api.waitFor(messaging);
await api.withEnvironment("DOTNET_ENVIRONMENT", "Local");
await api.withEnvironment("ASPNETCORE_ENVIRONMENT", "Local");
await api.withEnvironment("Auth0Options__Domain", auth0Domain);
await api.withEnvironment("Auth0Options__ValidAudiences__0", auth0Audience);
await api.withEnvironment("Auth0Options__NameClaimType", auth0NameClaimType);

const worker = await builder.addProject("worker", "../Worker.Host/Worker.Host.csproj");
await worker.withReference(cosmos);
await worker.waitFor(cosmos);
await worker.withReference(messaging);
await worker.waitFor(messaging);
await worker.withEnvironment("DOTNET_ENVIRONMENT", "Local");
await worker.withEnvironment("ASPNETCORE_ENVIRONMENT", "Local");

const apiEndpoint = await api.getEndpoint("https");

// --- Client (Next.js) ---

const client = await builder.addNextJsApp("client", "../../client");
await client.withReference(api);
await client.waitFor(api);
await client.withEnvironment("API_BASE_URL", apiEndpoint);
await client.withEnvironment("AUTH_CLIENT_ID", authClientId);
await client.withEnvironment("AUTH_CLIENT_SECRET", authClientSecret);
await client.withEnvironment("AUTH_ISSUER", authIssuer);
await client.withEnvironment("AUTH_AUDIENCE", auth0Audience);
await client.withEnvironment("AUTH_TOKEN_REFRESH_URI", authTokenRefreshUri);
await client.withEnvironment("AUTH_TOKEN_EXPIRATION_SECONDS", authTokenExpirationSeconds);
await client.withEnvironment("AUTH_TOKEN_UPDATE_AT_SECONDS", authTokenUpdateAtSeconds);
await client.withEnvironment("NEXTAUTH_SECRET", nextAuthSecret);
await client.withEnvironment("NODE_TLS_REJECT_UNAUTHORIZED", nodeTlsRejectUnauthorized);
await client.withExternalHttpEndpoints();

const clientEndpoint = await client.getEndpoint("http");
await client.withEnvironment("NEXTAUTH_URL", clientEndpoint);

// CORS on the API needs the client's actual (Aspire-assigned) origin.
await api.withEnvironment("CorsDomains__0", clientEndpoint);

await builder.build().run();
