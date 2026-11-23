# Dataset hosting

The public dataset service is hosted on the Netlify project
`2994a09f-11bc-40e1-8a3a-d3e3a91455ff` (`finfolk-datasets.netlify.app`), at
`datasets.finfolk.com.au`. This preserves the current read-only production service.
The separate Next.js/admin migration branch remains independent.

`npm run setup` fetches bounded, pinned Git/LFS metadata and the catalogue;
`npm run build:netlify` builds the public static catalogue, the dataset function,
and the allowlisted large-file edge routes. Original surveys stay in Git LFS.
No large survey objects are copied into the deployment or a new data store.

The dataset function retains catalogue, release, contour/tile reconstruction and
provider endpoints. Files over 16 MiB stream through an edge function to avoid the
20 MB ordinary function response limit. Both canonical release paths and existing
coastal aliases are retained. The edge handler verifies upstream length and retains
ETags and compression; browser DatasetCache continues checking decoded SHA-256.
Node upstream fetching handles automatic HTTP decompression without labelling decoded
bytes as gzip. Static files retain the existing branding, menus and CSP.

Use the pinned local Netlify CLI. Link only this project, never the main FinFolk
site. `.netlify/` is ignored and contains checkout-local link/build state. Use the
existing CLI login or `NETLIFY_AUTH_TOKEN`; never commit credentials.

```sh
npm ci
npm run setup
npm test
npm exec netlify link -- --id 2994a09f-11bc-40e1-8a3a-d3e3a91455ff
npm exec netlify build -- --offline --context deploy-preview
npm exec netlify deploy -- --no-build --site 2994a09f-11bc-40e1-8a3a-d3e3a91455ff --json
node scripts/verify-netlify.mjs https://DEPLOY_ID--finfolk-datasets.netlify.app
node scripts/verify-map-release.mjs https://DEPLOY_ID--finfolk-datasets.netlify.app
```

Publish only after checks pass. Verify the canonical hostname, HTTPS, provider
metadata, byte hashes and large-file routes before detaching its old Sites domain.
Netlify Git continuous deployment is currently unlinked; deployments use the CLI.
Keep the historical Sites platform deployment available during the move.

## Verified cutover — 24 November 2026

- Netlify production deployment: `6b049fde85d82b7fe07017c6`.
- Deployed application source: `41055c4`; domain and hosting documentation follow separately.
- Canonical DNS: DNS-only CNAME `datasets.finfolk.com.au` → `finfolk-datasets.netlify.app`.
- HTTPS certificate issued for `datasets.finfolk.com.au`; expires 21 February 2027. Netlify manages renewal.
- 20 service/runtime tests pass. Draft acceptance verified all 139 published records,
  current release metadata, CORS/method contracts, decoded map-file hashes and vector tiles.
- Canonical HTTPS, catalogue, provider rewriting, map-file hashes and vector tile checks passed.
- All 21 large-file routes passed HEAD checks; a 68,279,419-byte survey download
  streamed through Netlify and matched its original SHA-256.
- Survey release remains `5a4144d050db1f5106ee9e90721c3e5d63fdba6dc7e3ca24f1866ceb038bb657`.

The old Sites platform deployment is retained as historical infrastructure. Its
identity is archived in `docs/sites-origin.json`; it is not the active hosting
configuration. Use the Netlify project and workflow for future production updates.
