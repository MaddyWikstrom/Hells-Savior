# Hells Savior

Official site and merch store for recording artist Hells Savior: **[hellssavior.com](https://hellssavior.com)**

Visual identity, merch design, and the site itself were built for the artist from scratch.

## How it works

| Piece | What it does |
|---|---|
| Static pages (`index.html`, `shop.html`, `product.html`, `shows.html`, `about.html`) | The site: music, shows, about, and the merch shop |
| `src/js/shopify.js`, `shop.js`, `product.js`, `cart.js` | Load products and run the cart through Shopify's Storefront API, then hand off to Shopify checkout |
| `src/css/`, `assets/` | Custom styling, animations, logos, and brand fonts |
| Netlify | Hosting, custom domain, security headers, and redirects (`netlify.toml`) |
| Tapstitch | Merch production and fulfillment, connected through Shopify |

## Running locally

It's a static site with no build step. Serve the folder with any local web server, for example:

```bash
npx serve .
```
