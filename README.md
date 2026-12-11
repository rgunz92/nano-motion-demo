# Nano Motion: OpenAI Pixel measurement demo

A small static storefront for a fictional premium activewear retailer, built to show a launch-ready OpenAI Pixel integration. No payment is taken and no order ships.

## Measurement plan

| Business question | Customer action | Event | Where it fires | Key data |
|---|---|---|---|---|
| Is paid traffic landing and browsing? | Any page load | `page_viewed` | Every page | page id, name |
| Which products draw intent? | Views a product | `contents_viewed` | Product page | variant id, name, unit price |
| Who is close to buying? | Adds to cart | `items_added` | Product page, cart quantity + | value, variant, quantity |
| Where do buyers drop off? | Starts checkout | `checkout_started` | Checkout page, once per cart | cart value, all lines |
| What revenue did ads drive? | Completes an order | `order_created` | Confirmation page, once per order | order value, all lines, `event_id`, hashed customer data |

`order_created` is the conversion goal for launch campaigns. The other four give funnel visibility and a fallback goal if purchase volume is thin early on.

## Implementation decisions

- **One measurement module.** Every Pixel call goes through [`assets/js/tracking.js`](assets/js/tracking.js). Pages call `NM.track.*`; nothing else touches `oaiq`.
- **Base snippet first in `<head>`** on every page, as the docs recommend, so early events are queued while the SDK loads.
- **Value is the merchandise subtotal after discounts**, excluding tax and shipping, in integer minor units. Reported return reflects what the ad sold.
- **`event_id` is the order ID.** A server-side event sent later through the Conversions API with the same ID deduplicates against the browser event, so no re-instrumentation is needed.
- **Once-only guards** on `checkout_started` (per cart) and `order_created` (per order) so reloads and back/forward do not inflate counts.
- **Customer data is hashed in the browser** (SHA-256 after the documented normalization) at checkout submit. Raw email, phone and name are never stored or sent. Hashes are passed with `oaiq("init", { user })` before the purchase event.
- **Variant-level product IDs** (`NM-1001-M`) that are meant to match the product feed.
- **Currency in one place** (`NM.config.currency`), so a new market is a configuration change.
- **Click ID** (`oppref`) is captured and stored by the SDK; no site code is needed.

## Demo aids

The "Pixel events" pill at the bottom left opens an inspector that lists each call and its payload as you browse. It also has a "Simulate ad click" button (reloads with an `oppref` parameter) and a toggle for the SDK's console debug mode. The inspector only reads a local log and sends nothing.

Test path: home → Running → Cadence Run Tee → add to cart → cart (try code `MOTION10`) → checkout → "Fill with a test shopper" → place order. Reload the confirmation page to see the duplicate purchase suppressed.

## Not in this build (roadmap)

- Membership program: `registration_completed`, `trial_started`, `subscription_created`
- Conversions API alongside the Pixel, sharing `event_id`
- International: local currency per market and `oaiq("consent", false)` before `init` where consent is required

## Run locally

```
python3 -m http.server 8000
```
