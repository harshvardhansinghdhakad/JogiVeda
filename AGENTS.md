<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Storefront product pages

Use the hair oil product page as the layout reference. Render product and order confirmation pages inside the shared storefront header, footer and customer controls in the catch-all route. Use the existing product grid, gallery, typography, buttons, FAQ and mobile purchase bar. Keep page-specific CSS limited to interactions or content that the shared styles do not cover.

For a new launch, use the shared announcement bar above the header. Show the product name and its actual offer. Match trust labels, payment methods, support messages and policies to that product. Write shower filter copy in English, including its shop card, accessibility labels, checkout and receipt.

Display live products in the shop grid. Use a consistent media area and action alignment across cards, and let the number of available products determine the grid.

Use the shared listing gallery on every product card in the shop and category grids, including products published from Admin. Show the cover first, followed by distinct gallery photos in their saved order. With two or more photos, use the same visible previous and next arrow buttons, position dots, swipe and auto-scroll as the hair oil and shower filter cards. With one photo, show the linked cover alone.

Use the shared listing actions for each live shop and category card, including future Admin products. Provide a product details link, Add to Cart and Buy Now. Both buttons must use the displayed product and pack, its current catalogue price, and the payment methods available for the full cart.
