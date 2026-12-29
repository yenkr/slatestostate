# Contact form backend

The contact form on `index.html` posts to this Cloudflare Worker, which sends
the enquiry to `support@slatestostate.com` through Resend. The Resend API
key stays inside Cloudflare, never in the website code.

## One-time setup (about 10 minutes)

1. **Resend:** sign up at https://resend.com and create a sending API key.
   Without a verified domain, Resend only delivers to the account's own email.
   Create an API key (API Keys → Create, permission "Sending access").
2. **Cloudflare:** create a free account at https://dash.cloudflare.com.
3. **Configure and deploy** (needs Node.js). From the repository root:

   ```bash
   npx wrangler login
   npx wrangler secret put RESEND_API_KEY --config worker/wrangler.toml
   npx wrangler deploy --config worker/wrangler.toml
   ```

   Paste your Resend API key at the secure prompt; do not put it in a file or
   commit it. The dedicated Worker URL is
   `https://slates-contact.slatestostates.workers.dev/`.
4. **Publish the site:** `index.html` is configured to post to that URL.
   Commit and push the site change so the live page uses this endpoint.

## Git-based Worker deployment

In Cloudflare, open the `slates-contact` Worker and configure
**Settings → Build** to use:

- Repository: `yenkr/slatestostate`
- Branch: `main`
- Root directory: `worker`
- Build command: leave blank
- Deploy command: `npx wrangler deploy`

The Worker settings are stored in Cloudflare; they are not selected by
`wrangler.toml`. Keep `RESEND_API_KEY` in the Worker's runtime secrets, not in
Git. Each push to `main` will deploy the Worker from `worker/wrangler.toml`. Add
`RESEND_API_KEY` in the Worker's runtime secrets before testing submissions.

## Test

Open the site, send the form, and check the Gmail inbox (and the spam folder the
first time; mark it "Not spam"). Replying to the email answers the visitor.

Logs: `npx wrangler tail --name slates-contact` while submitting the form.

## Later: own domain

`FROM_EMAIL` in `wrangler.toml` must use an address on a domain verified in
Resend. If the sender or website domain changes, update `FROM_EMAIL` or
`ALLOWED_ORIGINS` and deploy the Worker again.
