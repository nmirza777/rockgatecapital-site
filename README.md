# rockgatecapital-site

Production website for Rockgate Capital Ltd — a Next.js app statically exported
and deployed to GitHub Pages at the custom domain rockgatecapital.co.uk.

## Development

```bash
npm install
npm run dev
```

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds a static
export (`next build`, `output: "export"`) and publishes it to GitHub Pages. The
custom domain is preserved via `public/CNAME`.

Company, contact and regulatory details are edited in `lib/siteConfig.js`.

## Domain, DNS and `www`

Checked on 22 December 2026: **`www.rockgatecapital.co.uk` works and needs no fix.**

- **Hosting:** GitHub Pages (not Cloudflare Pages). The custom domain is
  `rockgatecapital.co.uk`, set by `public/CNAME`.
- **DNS:** the domain's name servers are Cloudflare's, but Cloudflare only holds
  the DNS records. It does not serve the site.
  - The bare domain points at GitHub's four Pages addresses
    (`185.199.108.153` to `185.199.111.153`).
  - `www` is a CNAME to `nmirza777.github.io`.
  - Both resolve to GitHub's addresses, so both records are DNS only (grey
    cloud), not proxied.
- **`www` redirect:** GitHub Pages redirects `www` to the bare domain with a 301
  on its own, for both http and https. The query string and path are kept, so ad
  click IDs (`gclid`, `fbclid`, `msclkid`) survive. Tested on the home page,
  `/privacy` and `/terms-of-business`.
- **Why Rockgate Academy needed a fix and this site did not:** Academy is on
  Cloudflare Pages, where `www` needs its own custom domain and a redirect rule.
  GitHub Pages does this itself.

Things to avoid:

- Do not turn on the Cloudflare proxy (orange cloud) for these two records
  without testing first. It can interfere with GitHub Pages' HTTPS certificate.
- Do not add a Cloudflare redirect rule for `www`. GitHub already does it, and a
  second redirect could create a loop.
- If hosting ever moves to Cloudflare Pages, follow the Rockgate Academy README:
  add `www` as a custom domain, then add a zone-level Redirect Rule for
  `https://www.*` to `https://${1}` (301, preserve query string).
