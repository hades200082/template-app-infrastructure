# Running the API

## Requirements

Before attempting to run the API there a few requirements.

### 1 - Ensure the local services are running

The API is normally started as part of the Aspire AppHost — see
[Running local development with Aspire](./aspire.md). `aspire start` brings up Cosmos DB, Azurite,
RabbitMQ, and the API together with the required environment variables already injected.

### 2 - Set your local appSettings

The appSettings.Local.json file should be configured with the general project appSettings as 
needed for local development and committed to the git repo.

Any per-developer appSettings should be configured by the individual developer using user secrets,
or as an [Aspire parameter](./aspire.md#first-run-secret-parameters) in the AppHost.

## Starting the API

Normally you start the API as part of `aspire start` (see [Aspire dev setup](./aspire.md)).

To run/debug the API on its own instead, open the `server` solution in Visual Studio or JetBrains Rider
and run the "Api.Host: https" runtime configuration — but note it will fall back to whatever local
service configuration `appsettings.Local.json` provides rather than the AppHost-injected values.

> ***Note:** Swagger is configured in the `API.Host` project to provide ReDoc documentation.*
>
> - *ReDoc: https://localhost:7155/api-docs/*
> 
> This URL will open by default when you run the API.Host project.

## Testing the API

I recommend using a [Postman](https://www.postman.com/) project to document and test your API.

You can import the OpenAPI JSON definition from the ReDoc interface into Postman if required.
