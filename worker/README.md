# Contact form backend

The contact form on `index.html` posts to this Cloudflare Worker, which sends
the enquiry to `support@slatestostate.com` through Resend. The Resend API
key stays inside Cloudflare, never in the website code.

## One-time setup (about 10 minutes)

1. **Resend:** sign up at https://resend.com and create a sending API key.
   Without a verified domain, Resend only delivers to the account's own email.
   Create an API key (API Keys → Create, permission "Sending access").
2. **Cloudflare:** create a free account at https://dash.cloudflare.com.
3. **Deploy** (needs Node.js):

   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put RESEND_API_KEY     # paste the key when asked
   npx wrangler deploy
   ```

   The deploy prints a URL like `https://zemgeez-contact.<you>.workers.dev`.
4. **Connect the form:** in `index.html`, set the form's `data-endpoint`
   to that URL, then commit and push.

## Git-based Worker deployment

In Cloudflare, open the `zemgeez-contact` Worker and configure
**Settings → Build** to use:

- Repository: `yenkr/slatestostate`
- Branch: `main`
- Root directory: `worker`
- Build command: leave blank
- Deploy command: `npx wrangler deploy`

The Worker settings are stored in Cloudflare; they are not selected by
`wrangler.toml`. Keep `RESEND_API_KEY` in the Worker's runtime secrets, not in
Git. Each push to `main` will deploy the Worker from `worker/wrangler.toml`.

## Test

Open the site, send the form, and check the Gmail inbox (and the spam folder the
first time; mark it "Not spam"). Replying to the email answers the visitor.

Logs: `npx wrangler tail` while submitting the form.

## Later: own domain

After verifying a domain in Resend, change `FROM_EMAIL` in `wrangler.toml`
(e.g. `Slates to States <hello@yourdomain.com>`), add the domain to `ALLOWED_ORIGINS`
if the site moves there, and run `npx wrangler deploy` again.
