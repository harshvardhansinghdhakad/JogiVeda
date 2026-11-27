# Jogi Veda

The Next.js storefront, customer accounts and owner panel share a Cloudflare D1 database on Workers. Local Node.js development uses SQLite.

## Cloudflare deployment

Workers Builds follows `main` with the repository root set to `/` and the deploy command set to `npm run deploy`. Build from a clean checkout. The public images are included as Worker Static Assets. The production D1 binding is `DB` (`jogiveda-store`). Apply new SQL migrations with `npx wrangler d1 migrations apply jogiveda-store --remote` before deploying code that requires them. Previews use a separate database, `jogiveda-preview`.

Set the owner's `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` in the Worker's **Settings → Variables and Secrets**. Use the salted hash produced by the local setup script. Configure any enabled payment, mail and Google services using the variable names below. Keep secret values in the Worker settings. When switching to a custom domain, update `vars.SITE_URL` in `wrangler.jsonc` and the callback URLs at the relevant providers.

## Run on Windows

For owner photo uploads, enable R2 in the dashboard, create the private bucket `jogiveda-product-images`, enable the `PRODUCT_IMAGES` binding line in `wrangler.jsonc` and deploy. The Products panel then accepts JPG, PNG and WebP photographs up to 5 MiB. The Worker serves uploaded photos without a public bucket domain.

Use Node.js 24 or later. Extract the whole archive, then double-click **Install-JogiVeda.cmd** in the extracted folder. The installer copies the project into **C:\Local projects\JogiVeda**, installs the pinned dependencies, asks for the owner email, and displays a generated password once. Save the password. The installer stops if the target folder already exists.

You can also start directly from the extracted JogiVeda directory.

~~~powershell
npm ci
npm run setup
npm run dev
~~~

Open http://localhost:3000 and http://localhost:3000/admin. Use the owner email and generated password on the admin page. Email sign-up and COD checkout work locally. Mobile numbers are collected at delivery details. Run the production server with **npm run build** followed by **npm start**.

## Pages and files

| Area | URL |
| --- | --- |
| Home and shop | / and /collections/all |
| Hair oil | /products/jogi-veda-natural-hair-oil-100ml |
| About, ingredients, routine, FAQs, contact | /pages/about-us, /pages/ingredients, /pages/how-to-use, /pages/faqs, /pages/contact |
| Campaigns | /landing/hair-fall, /landing/dandruff, /landing/hair-growth, /landing/18-herbs, /landing/founder |
| Hair care blog | /blogs/hair-care and three article URLs in content/routes.json |
| Customer, password recovery, owner | /account, /reset-password, /admin |
| Discovery | /robots.txt, /sitemap.xml, /llms.txt, /llms-full.txt |

The source sitemap listed the contact and blog URLs without corresponding HTML pages. Their bodies use the supplied contact details, ingredient descriptions and routine. Existing placeholders remain in **content/pages**, **content/footer.html**, and the reference copy in **lib/source-seo.js**. No placeholder-management fields were added. Unpriced combos have no checkout price. The initial ₹499 price and stock of 120 come from the prototype and can be updated under Products. The live store starts with zero orders and zero customers.

## Admin

Dashboard shows orders, sales, pending orders and inventory. Orders can be expanded and updated. Products supports prices, stock, draft rows and publishing new products with name, pack, image, price and ingredients. Additional live items get a product page and an ingredients page. Customers are aggregated from registered accounts and delivery details. Content edits the source home headline and announcement. Settings controls login, COD, mobile collection and free delivery. Turning off free delivery pauses checkout until a delivery fee is implemented. Payments controls gateway mode, public key and payment methods.

## Configuration

Copy only needed settings from **.env.example** to **.env.local**. Restart Next after changing the environment. Set **SITE_URL** to the exact origin used by customers, including the local port where applicable. It drives canonicals, social cards, sitemap, OAuth callback, and same-origin requests.

- Optional owner two-factor login uses an authenticator app. Provision the same random Base32 secret (at least 16 decoded bytes) in the authenticator and ADMIN_TOTP_SECRET. The owner login then requires its six-digit code.
- Google sign-in uses a Google web OAuth client. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, and register SITE_URL followed by /api/google/callback as its redirect URI.
- Password recovery sends through Resend. Set RESEND_API_KEY and RESET_EMAIL_FROM to a verified sending address. Reset links expire after 30 minutes.
- Razorpay requires a matching public Key ID and server-side RAZORPAY_TEST_SECRET or RAZORPAY_LIVE_SECRET. Select the matching mode under Payments. Configure automatic capture, subscribe to payment.captured and order.paid at /webhooks/razorpay and set RAZORPAY_WEBHOOK_SECRET. A client click alone cannot mark an order paid. Pending online orders reserve inventory. Reconcile abandoned gateway orders and inventory before restocking. COD does not require a gateway.
- Delivery time, returns, product claims and placeholder text are inherited from the supplied design. Tracking and transactional WhatsApp/SMS delivery require a shipping or messaging provider. The WhatsApp contact button opens the source business number.
- The original font stylesheet loads from Google Fonts. Offline rendering uses the specified fallback fonts.

## Runtime and data

Use a Node server with a persistent local volume for DATA_DIR (default **./data**). Keep a single writable database shared by the site and admin. Use a SQLite backup or stop the server before copying the database and associated WAL files. Use HTTPS on your public origin. SQLite data in an ephemeral deployment is not durable. Keep .env.local and the database outside version control.

Each request renders only the requested page. Public content fragments are under **content/pages**, shared chrome in **content**, source styles in **app/globals.css**, and the 13 original deduplicated images under **public/media**. Sessions, orders, catalog and admin settings live on the server. A customer's browser stores the cart and checkout retry identifier. The sample orders and simulated logins from the prototype are excluded.

