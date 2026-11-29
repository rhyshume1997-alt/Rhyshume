# Shopify Admin connection (how it is wired, and how to redo it)

Used by: owners screen (`/owners`), keezer hire bookings, prices and sponsors, events.

## What exists
- A Shopify Dev Dashboard app, "Jack O'Beers website", in Rhys's org, custom-distributed to the Jack O'Beers store (single store, cannot be undone).
- Scopes: read/write products, draft orders, publications.
- The store requires an IP allowlist for the app: Networks AS16509 and AS14618 (Amazon, where Vercel runs). Those networks are shared with other customers.
- The real store handle is `b1x0u6-hy.myshopify.com` (public name `jack-o-beers.myshopify.com`). Admin calls use the real handle.

## Why not client credentials
The client credentials grant only works when the app and the store are in the same Shopify organisation. They are not, so we use the authorization code grant once and keep the offline token.

## Vercel env (Preview only)
`SHOPIFY_ADMIN_DOMAIN`, `SHOPIFY_ADMIN_TOKEN` (sensitive), `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET` (only needed to redo the connect flow), `HIRE_BACKEND=shopify`, `OWNER_USERS`, `SESSION_SECRET`, `EVENTS_BACKEND`, `SHOPIFY_CONNECT_ENABLED=0`.

## Redo / rotate the token
1. Set `SHOPIFY_CONNECT_ENABLED=1` in Vercel (Preview) and redeploy.
2. Open `/api/shopify/connect` on the preview and approve. The callback page shows the token once.
3. Paste it into `SHOPIFY_ADMIN_TOKEN` (sensitive), set `SHOPIFY_CONNECT_ENABLED` back to `0`, redeploy.
The routes are 404 unless the flag is `1`, and the token is never logged or stored by the site.

## Going live
Production needs the same envs set on the Production scope, plus Michael's go ahead. A second app that was installed from Michael's own org is redundant and can be uninstalled.

## Owner password reset by email
`/owners/forgot` emails a 30 minute, one-use link to `/owners/reset`. It is off until these Vercel envs exist: `RESEND_API_KEY`, `NOTIFY_FROM` (a Resend-verified domain address), and `OWNER_EMAILS` written as `michael:addr@x.com;tanya:addr@y.com`. The reply never says whether a name exists. Until then the page tells people to ask Rhys.
