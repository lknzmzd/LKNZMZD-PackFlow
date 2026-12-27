# PackFlow on Cloudflare Workers

Deploy a static asset Worker using the root `wrangler.jsonc`. A Cloudflare account with access to the intended zone and access to the GitHub repository are required to go live. The source does not provision DNS or change any routes.

| Workers Builds setting | Value |
|---|---|
| Repository | [lknzmzd/LKNZMZD-PackFlow](https://github.com/lknzmzd/LKNZMZD-PackFlow) |
| Worker name | `lknzmzd-packflow` |
| Production branch | `main` |
| Root directory | `/` (repository root) |
| Build command | `npm run check` |
| Deploy command | `npx wrangler deploy` |
| Node build variable | `NODE_VERSION=24` |
| Static assets | `./dist` in the Wrangler file |
| Proposed custom domain | `packflow.lknzmzd.com` |
| Optional build variable | `SITE_ORIGIN=https://packflow.lknzmzd.com` (default) |

## Git integration

1. Open [Cloudflare](https://dash.cloudflare.com/). Under Workers & Pages, create a Worker and choose the option to import a Git repository. If a Worker with this name exists, confirm it belongs to PackFlow before reusing it.
2. Connect GitHub, granting access only to the PackFlow repository if possible. Select the repository and enter the settings above. Keep automatic dependency installation enabled so npm uses the lockfile. No custom runtime secrets, KV, D1, R2 or Worker entry script are needed.
3. If using a different hostname, set `SITE_ORIGIN` to that HTTPS origin with no path in the **build** environment before deploying. It controls the sitemap, canonical URLs, language links and social tags. Updating a runtime variable alone will not regenerate HTML.
4. Save and deploy. Check the build log for passing tests and verification of 16 localized URLs. Inspect the generated workers.dev address. Keep preview builds isolated from production, and check branch settings before enabling automatic deployments.
5. Check existing DNS records and routes for conflicts. In the Worker's **Settings → Domains & Routes**, add a Custom Domain for the chosen hostname on an active zone. Allow certificate issuance, then check HTTPS. Avoid replacing a record used by a different service.
6. Verify the production URLs in [SEO.md](SEO.md). Disable the workers.dev route and unneeded preview URLs once the custom hostname works, or restrict preview access. Users who saved a draft on another host must export a backup there before switching.

## Local check and optional manual deployment

```sh
npm ci
npm run check
npm run dry-run
npx wrangler dev
```

A dry run prepares assets without publishing. For a manual release from an authorized workstation, run `npx wrangler login`, confirm the active account with `npx wrangler whoami`, then use `npm run deploy` after the checks. Never commit tokens, orders or backups. Manual deployment alone does not connect future Git pushes.

## Troubleshooting and rollback

- If npm cannot find package.json, select the repository root and confirm `main`. There is no prepare script.
- If the build cannot load a native dependency, confirm Node 24, keep optional and development dependencies during installation and use a clean install from the lockfile.
- A wrong canonical requires a rebuild with the corrected `SITE_ORIGIN`. A 404 for every guide usually means the static assets directory or HTML handling was changed.
- Use the Worker's deployment history to roll back to the last known working deployment. Revert the corresponding Git change before the next build. Backups remain in the browser or downloaded files.

[Cloudflare build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Static HTML and custom 404 routing](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/)
