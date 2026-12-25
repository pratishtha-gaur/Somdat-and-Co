# Somdat & Company

Quotation-based industrial sewing equipment catalog for a Delhi dealer. There is no checkout. The public site reads only listings whose product, brand and category are published. Owner review is required before going live. See [BUSINESS_VERIFICATION.md](BUSINESS_VERIFICATION.md).

## Interactive prototype

With Node 24, Bash and Docker, run `npm ci`, copy `.env.example` to `.env.local` if absent, then run `npm run demo`. Visit http://localhost:3000. For a private Codex preview set CODEX_PREVIEW_HOST to the exact HTTPS preview hostname without scheme or trailing slash before starting the demo. Use only test details. Telephone and directions links still point to the real business.

The demo starts local MongoDB and uses only the separate somdat_prototype database. The first run adds three illustrative machines alongside the seven unpublished drafts. Test quotes and edits persist in the local container. No external email or Cloudinary uploads run in demo mode. Keep this database out of production.

To review test quotes, run `npm run demo -- admin` from a second interactive terminal in the same checkout. Enter an email and a new password at the prompts, then sign in at /admin. This creates a prototype-only account. No email verification or invitation is sent. Never send passwords in chat or commit them.

## Development

Use Node 24 LTS, npm and Docker with the Linux MongoDB image, or an existing MongoDB server.

```sh
npm ci
cp -n .env.example .env.local
bash scripts/local-db.sh
npm run seed
npm run dev
```

Use http://localhost:3000 with the default SITE_URL. The local Docker container somdat-db binds to loopback only, persists data between restarts and has no database password. Use synthetic data in development. Restart it with the same shell script. For an existing MongoDB instance skip Docker and set MONGODB_URI before seeding. Exported variables override .env.local. Never commit local config.

The initial seed inserts seven draft products, ten draft categories, six draft brands, site defaults and six editable FAQs. It uses upserts by slug or question. Running it again preserves existing keys but can restore deleted or renamed defaults. Use it for initial setup only.

### Create an administrator

On a trusted terminal, check that MONGODB_URI selects the intended database. Use Bash and a password manager. There is no default account or public signup.

```bash
read -r -p "Admin email " ADMIN_EMAIL
read -r -s -p "Unique password (14–128 characters) " ADMIN_PASSWORD
echo
ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_PASSWORD="$ADMIN_PASSWORD" npm run admin
unset ADMIN_EMAIL ADMIN_PASSWORD
```

The script creates a new account and refuses duplicate emails. Use /admin to sign in. Each account has one active eight-hour session. For recovery, provision a replacement account, test access and have the database operator revoke the old account. Do not configure admin passwords as application runtime variables.

## Configuration

| Variable | Purpose |
| --- | --- |
| MONGODB_URI | Required. Use an Atlas URI with an explicit database name and percent-encoded credentials for production. |
| SITE_URL | Required canonical origin with scheme and no path. Use HTTPS in production. Requests from different origins fail CSRF validation. Configure each preview with its own origin. |
| CLOUDINARY_URL | Server-only Cloudinary dashboard connection URL. Required to upload images or brochures. |
| RESEND_API_KEY | Server-only transactional sending key. |
| MAIL_FROM | Sender address on a verified domain. |
| MAIL_TO | Private business notification inbox, independent of public contact settings. |

Create separate Atlas databases and credentials for staging and production. Grant readWrite only on the intended database, select a nearby region, require TLS and restrict network access to trusted deployment egress and setup hosts. Configure Vercel networking or a suitable secure connection as needed. Enable backups on a supported plan or schedule encrypted database exports, restrict backup access and rehearse restoration to an isolated database. Archive original media separately.

Create a Cloudinary product environment, store its URL as a private server variable and enable PDF delivery if required. Authenticated uploads go to the somdat folder. Select JPEG, PNG or WebP under 4 MB and 25 megapixels, or a trusted PDF under 4 MB. The server decodes and re-encodes images. PDFs receive a signature check only. Scan them separately before uploading. Removing a reference does not delete shared media. Review unused assets in Cloudinary.

In Resend verify the sender domain and DNS records, set all three mail variables and submit a test quote. Messages contain the reference and admin link. Delivery failures produce a server warning after a successful database write. There is no automatic retry queue. Check the dashboard daily regardless of email delivery.

## Owner workflow

1. In Settings verify the address, directions, international phone numbers, logo, homepage text and metadata. Enter WhatsApp only after testing it. Leave unknown fields empty. Edit public questions in FAQs.
2. In Brands and Categories check the display name and URL slug, then publish verified entries. Use lowercase letters, digits and hyphens. Reassign linked products before deleting or changing slugs.
3. In Products select Add new or Edit. Add a summary and approved images, use Move up to choose the first image, enter one specification per line as label followed by a colon and value, and leave price blank for Price on Request. Save as a draft until verified. Check Featured for the homepage and Publish verified content for public display. Save and check the public page.
4. In Enquiries search by customer, phone, reference or product. Review the request, add private notes and update status. Export CSV includes private notes and personal data. Protect the file and delete it after use.

## Architecture and checks

- app/[[...path]] renders server-side public pages, metadata, breadcrumbs, local business and product schema. app/widgets.tsx and app/quote.tsx handle navigation, gallery and form interaction.
- app/api/[...path] handles the published catalog, validation, idempotent enquiry references, notifications, sessions, protected CRUD, uploads and exports. app/admin provides the owner interface.
- lib/schema.ts defines shared Zod rules. lib/db.ts reuses Mongoose connections, defines collections and filters catalog queries at the database. Product relationships use unique brand and category slugs.
- app/style.css uses Tailwind and local variable fonts. public/machine.webp is an AI-generated illustration for the hero only. Replace it with approved photography before commercial launch.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
npm start
```

The browser journey needs Chromium (set CHROMIUM to its executable path if different from /usr/bin/chromium), the local MongoDB server and free port 3100. It starts the production build with an isolated random test database, creates temporary admin credentials and drops only that database on completion. A local image fixture substitutes for remote delivery after exercising the missing-Cloudinary error. Email is deliberately unconfigured. Verify live integrations separately. Run node scripts/screens.mjs / /products /contact with the dev server running for desktop and mobile screenshots under /tmp. Use Lighthouse on a production build and again on the final domain.

## Deployment

1. Store the project in a private Git repository. Import into Vercel with Next.js detection, Node 24 and the package scripts. Keep secrets in private environment variables for the correct deployment scope. No custom adapter is needed.
2. Configure Atlas, Cloudinary and Resend. Run seed and admin initialization from a trusted workstation against the intended database once. Keep the cloud development database separate.
3. Add the domain in Vercel, follow its DNS instructions and verify TLS. Redirect other hostnames to the canonical host. Set SITE_URL accordingly and redeploy. Ensure proxies replace untrusted forwarding headers for IP limits. Apply platform rate and body-size limits. Review server logs and database growth.
4. Complete owner verification and validate the live flows. Verify domain ownership with the Google Search Console DNS TXT record, submit /sitemap.xml and inspect representative pages. Admin and API paths are excluded in /robots.txt. No nonessential tracking ships. Before adding optional analytics, review consent, update privacy information and load scripts only after the necessary consent.
