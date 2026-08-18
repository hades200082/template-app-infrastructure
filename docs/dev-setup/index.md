# Developer Setup

This repo uses an [Aspire](https://aspire.dev) TypeScript AppHost to run local development. See
[Running local development with Aspire](./aspire.md) for the full guide — the short version is:

```bash
aspire start
```

This single command starts the local infrastructure (Cosmos DB emulator, Azurite, RabbitMQ) and the API,
Worker, and client apps together, with all local environment variables injected by the AppHost.

1. [Running local development with Aspire](./aspire.md)
2. [Running the API](./api.md)
3. [Running the Worker](./worker.md)
4. [Running the front-end web-app](./client.md)

## Infrastructure Components

A number of the features of this template are controlled via class libraries `Infrastructure.*`.

See [Infrastructure Components](./infrastructure/index.md) for more info

## Troubleshooting

See [Troubleshooting](./aspire.md#troubleshooting) in the Aspire dev-setup guide.
