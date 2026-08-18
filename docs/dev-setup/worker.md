# Running the worker

The Worker.Host project is designed for use with the CosmosDB change feed 
and to handle incoming messages from the AMQP message queues.

## Requirements

Before attempting to run the worker project, there a few requirements.

### 1 - Ensure the local services are running

The worker is normally started as part of the Aspire AppHost — see
[Running local development with Aspire](./aspire.md). `aspire start` brings up Cosmos DB, RabbitMQ, and
the worker together with the required environment variables already injected.

### 2 - Set your local appSettings

The appSettings.Local.json file should be configured with the general project 
appSettings as needed for local development and committed to the git repo.

Any per-developer appSettings should be configured by the individual developer 
using user secrets, or as an [Aspire parameter](./aspire.md#first-run-secret-parameters) in the AppHost.

## Starting the worker

Normally you start the worker as part of `aspire start` (see [Aspire dev setup](./aspire.md)).

To run/debug the worker on its own instead, open the `server` solution in Visual Studio or JetBrains Rider
and run the "Worker.Host" runtime configuration — but note it will fall back to whatever local service
configuration `appsettings.Local.json` provides rather than the AppHost-injected values.

