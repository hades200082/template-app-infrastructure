using Azure.Storage;
using Azure.Storage.Blobs;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Shared.Core;

namespace Infrastructure.Storage;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddStorage(
        this IServiceCollection services,
        IConfigurationSection configuration,
        IHostEnvironment environment
    )
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);
        ArgumentNullException.ThrowIfNull(environment);

        if (!environment.IsLocal())
        {
            services.AddOptions<StorageOptions>()
                .Bind(configuration)
                .ValidateDataAnnotations()
                .ValidateOnStart();

            services.AddSingleton<BlobServiceClient>(serviceProvider =>
            {
                var options = serviceProvider.GetRequiredService<IOptions<StorageOptions>>().Value;
                return new BlobServiceClient(
                    new Uri($"https://{options.AccountName}.blob.core.windows.net"),
                    new StorageSharedKeyCredential(options.AccountName, options.AccountKey)
                );
            });
        }
        else
        {
            // The Azurite emulator connection string is supplied by the Aspire AppHost
            // (see server/AppHost/apphost.mts) via the ConnectionStrings__storage env var.
            services.AddSingleton<BlobServiceClient>(_ =>
                new BlobServiceClient(
                    Environment.GetEnvironmentVariable("ConnectionStrings__storage")
                        ?? throw new EnvironmentConfigurationException("Storage connection string not found. Ensure the Aspire AppHost is running.")
                )
            );
        }


        return services;
    }
}
