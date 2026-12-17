# Cloudflare Pages

The [public demo](https://sunaar-khata-growth.pages.dev/) builds from the root of
`kgsharma7417/sunaar-khata-growth`. Pushes to `main` deploy automatically.
GitHub Actions requests a build using the project-specific deploy hook in the
`GROWTH_PAGES_DEPLOY_HOOK` repository secret. The workflow needs no checkout
or Cloudflare account token. Check the build result in Cloudflare Pages.
Preview deployments for other branches are disabled.

The Pages build uses Node 24, runs `node cloudflare/build.mjs` and publishes
`dist`. To check it locally, run the build command after `npm ci`.

The public demo includes the calculator, FAQs and risk disclosures. It accepts
no real payments or account credentials. The local Vite API and investor and
owner dashboards are separate. Keep credentials, private keys, investor data
and local environment files out of Git and the published directory.
