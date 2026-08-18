# Running the front-end web-app

The client is normally started as part of the Aspire AppHost — see
[Running local development with Aspire](./aspire.md). `aspire start` brings up the API, Worker, and client
together, with `API_BASE_URL` and all Auth0/NextAuth environment variables injected by the AppHost instead
of a `client/.env.local` file.

To run the client on its own instead (e.g. for `npm run lint` or `npm run build-storybook`):

1. Open the `client` folder in your terminal/CLI and ensure that all dependencies are installed using
   `npm install`
2. Start the NextJS application using `npm run dev`

Note that running it this way won't have the AppHost-injected environment variables — you'll need a
`client/.env.local` (see `client/.env.example`) for anything that talks to the API or Auth0.
