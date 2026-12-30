# Commercial enquiry form service

Checks each enquiry and emails it to info@rockgatecapital.co.uk, with reply-to
set to the customer. Nothing is stored, and nothing typed is written to logs.

- `enquiry.mjs` – the checks and the email (not tied to any one company)
- `aws-lambda.mjs` – adapter for AWS Lambda + Amazon SES, London (eu-west-2)
- `enquiry.test.mjs` – run with `node --test form-service/enquiry.test.mjs`

**Not set up yet.** While `enquiryEndpoint` in `lib/siteConfig.js` is blank,
the live site shows a "Contact us" button and no form.

## Setting up on AWS (only if this option is chosen)

No passwords or keys go in this repository, and none are needed in AWS either.
Do everything with the region set to **Europe (London)**.

1. Create an AWS account on the **paid** plan (a "free plan" account closes
   after six months). Set a small budget alert.
2. SES: verify the domain `rockgatecapital.co.uk`, then add the DKIM records it
   shows to Cloudflare DNS (DNS only). Verify `info@rockgatecapital.co.uk` too.
   The account can stay in the SES sandbox, as it only emails that address.
3. SES: if the account is on the "Essentials" plan, you may switch to
   "à la carte".
4. Lambda: create a Node.js function with `enquiry.mjs` and `aws-lambda.mjs`.
   Set the handler to `aws-lambda.handler`, timeout 10 seconds, reserved
   concurrency 2.
5. Environment variables (none are secret):
   - `TO_ADDRESS` = info@rockgatecapital.co.uk
   - `FROM_ADDRESS` = website@rockgatecapital.co.uk
   - `ALLOWED_ORIGINS` = https://rockgatecapital.co.uk
6. Give the function's role permission for `ses:SendEmail` only.
7. Create a Function URL with auth type NONE and **leave its CORS box off**
   (the code handles it).
8. Put that address in `enquiryEndpoint` in `lib/siteConfig.js`.
9. Send one test enquiry and check it arrives.
