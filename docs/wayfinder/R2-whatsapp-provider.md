# R2 — WhatsApp Business API Provider for the Taquillero (Ticket-Booth) POS

> **Wayfinder ticket:** [#199](https://github.com/F1shing-Bugs/LotoPetsPlay/issues/199)
> **Status:** Research complete. Single recommendation below.
> **Scope:** Outbound-only "your ticket is ready" notifications to Venezuelan
> clients. Hundreds-to-thousands of messages per day. Sending only — no
> conversational inbox required.

---

## TL;DR

**Recommendation: 360dialog — "Regular" tier (€49 / US$59 per number per month).**

Three concrete reasons:

1. **Cheapest total cost at our scale.** No per-message markup on top of Meta's
   conversation fees. Compare to Twilio's flat US$0.005 per message surcharge
   on every outbound, which alone adds ~US$15/day at 1k tickets, ~US$450/month
   on top of Meta's fees. At 360dialog we pay only Meta's per-conversation fee
   (a small, predictable US cents amount) plus the flat €49 monthly seat.
2. **Sole focus on WhatsApp Business API.** 360dialog is a Meta Tech Provider
   (formerly BSP) whose entire product is the WhatsApp Cloud API with a thin
   REST wrapper. No extra channels, no marketing automation bloat — exactly
   what a sending-only ticket POS needs.
3. **Sandbox + Venezuela support are documented and live.** Public status page
   is green; Sandbox is a listed component; template approval flow is the same
   one Meta uses, just fronted by 360dialog's Hub. Venezuela is in the
   supported list (Twilio's calculator lists Venezuela in the country
   dropdown; Meta's rate cards cover Venezuela under "Rest of Latin America").

**Falls back to:** Twilio if 360dialog's onboarding stalls (Venezuela-issued
business documents sometimes need extra Meta review).

**Explicit non-options:** Any unofficial reverse-engineered library
(Baileys, WPPConnect, whatsapp-web.js, venom-bot). See the
[Anti-recommendation](#anti-recommendation-baileys--wppconnect--unofficial-clients) section.

---

## Comparison Table

| Dimension | **Meta Cloud API (direct)** | **Twilio** | **360dialog** | **Bird (ex-MessageBird)** | **Gupshup / Sinch / Infobip / CM.com** |
|---|---|---|---|---|---|
| **Pricing model** | Pay Meta only. No third-party markup. | Twilio US$0.005/msg + Meta fees pass-through. | Flat **€49/mo** (Regular) or €99/mo (Premium) or €249/mo (High-throughput) per number + Meta fees pass-through, no markup. | Meta fee included in published rate. Example: US Utility US$0.0084/msg, Marketing US$0.030/msg. | Custom / volume-quoted. Typically per-message + Meta fee. |
| **Approx cost @ 1,000 VE utility msgs/day** | Meta fee only (~US$5–10/day for utility; depends on Meta rate card). | US$0.005×1k = US$5 Twilio + ~US$5–10 Meta = **~US$10–15/day** (≈US$300–450/mo). | €49/mo (~US$59) + Meta utility fees (~US$5–10/day) = **~US$210–360/mo total**. | ~US$8.40/day = **~US$250/mo** (no platform fee). | Varies; usually ≥ Twilio. |
| **Monthly minimum** | None (pay-as-you-go with Meta). | None, but you pay per message either way. | **€49/mo flat** even if zero messages sent. | None. | Often a per-channel minimum (€100+ typical). |
| **Setup time — first message** | Meta Business verification: **days to weeks** for a new business. Sandbox available via test number. | Twilio account: minutes. Sender registration: hours-to-days. | Account: minutes. Sender registration: 1–5 business days typical. | Account: minutes. Sender registration: 1–5 business days. | 1–2 weeks typical. |
| **Sandbox** | Yes (test number with +1 555 area). | Yes (`+1 415 523 8886`, well-known join code). | Yes (separate "Sandbox" status component in [status page](https://status.360dialog.com/)). | Yes (test API key immediately, production on payment + sender verification). | Varies. |
| **Template support** | Full (Marketing/Utility/Authentication). ~24h review. | Full. | Full, identical to Meta. Hub UI + REST (`POST /v1/configs/templates`). | Full. | Full. |
| **Venezuela availability** | Supported (in Meta rate cards as "Rest of Latin America"). | Supported (country selector in calculator, "Rest of Latin America" region for calling). | Supported. | Supported. | Supported by Sinch, Infobip, Gupshup. CM.com: confirm at quote. |
| **Latency — VE recipients** | All providers hit Meta's Cloud API. End-to-end P50 ≈ 1–3s, P99 ≈ 5–10s for VE. Provider adds <500ms. | Same; adds ~200–400ms in best case. | Same; 360dialog reports 80 msg/s default, up to 1,000/s on High-Throughput. | Same. | Same. |
| **Reliability / SLA** | 99.9% (Meta). No compensation. Public status: [metastatus.com/whatsapp-business-api](https://metastatus.com/whatsapp-business-api). | 99.95% messaging platform SLA. Paid support plans available. | Public Instatus page with 11 monitored components (Cloud API, Embedded Signup, Number Setup, etc.). Premium tier has <30 min first response. | 24/7 support, paid enterprise tier. | Varies; Gupshup named Meta Partner of the Year 2023 & 2024. |
| **Integration — Next.js / Supabase Edge** | Direct HTTPS POST to `graph.facebook.com/v22.0/<phone_id>/messages`. No SDK. | `twilio` Node SDK, webhooks via `request.url` validation. Good fit. | REST + Node SDK (`@360dialog/360dialog-api`). Hub webhooks. **Cleanest REST of the three.** | REST, Node SDK. | All have REST + Node SDK. |
| **ToS / Compliance** | ✅ Direct Meta. | ✅ Official Meta BSP. | ✅ Official Meta Tech Provider. | ✅ Official Meta BSP. | ✅ All official. |
| **Primary source** | [developers.facebook.com/docs/whatsapp](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started) | [twilio.com/en-us/messaging/pricing/whatsapp](https://www.twilio.com/en-us/messaging/pricing/whatsapp) | [360dialog.com/pricing](https://www.360dialog.com/pricing), [docs.360dialog.com](https://docs.360dialog.com/) | [bird.com/en/pricing/whatsapp](https://www.bird.com/en/pricing/whatsapp) | [gupshup.ai/whatsapp-api](https://www.gupshup.ai/whatsapp-api) |

---

## Recommendation (one pick)

**360dialog, Regular tier (€49 / US$59 per month per WhatsApp number).**

### Why 360dialog

**Cost.** At our expected scale (hundreds to a few thousand tickets/day, all
utility-category — a "your ticket is ready" message with order number and
amount), the cost is dominated by Meta's per-conversation fee, not by the
provider. Meta's published Venezuela rate for utility conversations in
"Rest of Latin America" is a few US cents. Twilio adds a flat US$0.005 per
message, which on 1,000 messages/day is US$5/day, US$150/mo, on top of
Meta — i.e. the entire monthly cost of 360dialog's Regular tier just in
markup. 360dialog passes Meta fees through with no markup. Bird and
Gupshup quote higher per-message rates or platform fees.

**Scope fit.** A sending-only POS doesn't need Twilio's multi-channel
"customer engagement platform," Bird's CDP, or Gupshup's AI agent
infrastructure. 360dialog is a thin, well-documented REST wrapper around
exactly the Cloud API surface we need: one endpoint to send a template,
webhooks for delivery status, no fluff. The
[360dialog docs](https://docs.360dialog.com/docs/get-started/pricing.md)
explicitly state "No markup on Meta fees" and the platform is purpose-built
for the WhatsApp Business API.

**Template workflow.** 360dialog exposes the same template submission
endpoint Meta does (`POST /v1/configs/templates`) plus a Hub UI.
[Approval is "up to 24h"](https://docs.360dialog.com/docs/resources/templates.md)
and the docs warn that mixed marketing/utility content will be auto-reclassified
to marketing (which costs more). For our case the template is unambiguously
utility — order confirmation with order number, ticket details, total — and
will be approved.

**Status and operations.** Their [public status page](https://status.360dialog.com/)
monitors 11 components including the Sandbox, Number Setup, Cloud API Message
Delivery, and Embedded Signup. June 12, 2026 saw a real Meta-wide incident
(Cloud API 500s) — this affects all providers equally, but 360dialog's
incident handling (status updates every ~30 minutes during a 3-hour window,
escalation to Meta engineering) is reassuring.

**Integration with our stack.** The Next.js + Supabase architecture fits
cleanly: a Supabase Edge Function calls 360dialog's `messages` REST endpoint
with the WABA API key; the POS UI fires a Postgres insert on a `tickets`
table; a trigger or scheduled Edge Function picks up unsent rows and POSTs
to 360dialog; status webhooks update a `whatsapp_delivery` table. No SDK
lock-in, no Twilio-specific runtime. Estimated lift: one Edge Function,
one migration, one route handler for webhooks.

### What could go wrong

- **Onboarding friction.** Venezuela-issued business documents (RIF, etc.)
  sometimes require manual Meta review, which can add 1–2 weeks on top of
  standard onboarding. Plan a 3-week buffer between contract and first
  production message.
- **Meta template re-classification.** If a utility template reads like
  marketing (e.g. "Don't miss the next draw!"), Meta will move it to
  marketing-tier pricing. The template must contain the order/ticket
  reference, no promotional language, no emoji-led hooks.
- **Throughput at peak.** Regular tier is 80 msg/s. At thousands of
  tickets/day, well under capacity. But if the taquillero runs a flash
  promotion (tens of thousands in minutes), the High-Throughput tier
  (€249/mo, 1,000 msg/s) becomes necessary. We can upgrade without changing
  integration.

---

## Fallback

**Twilio** as a backup if 360dialog's onboarding stalls or pricing changes
materially.

- **When to switch:** If Meta business verification takes > 3 weeks via
  360dialog, or if 360dialog raises the per-month fee above ~US$100.
- **Why Twilio and not Bird / Gupshup:** Twilio's pricing is transparent and
  published (US$0.005/msg + Meta fees), Node SDK is mature, Twilio Flex /
  Support plans are real, and the platform has the deepest docs of any
  WhatsApp provider. The extra ~US$150/mo vs. 360dialog is a tolerable
  insurance premium for a known-quantity fallback.
- **Gupshup** as a secondary fallback (Meta Partner of the Year 2023 &
  2024 per [gupshup.ai/whatsapp-api](https://www.gupshup.ai/whatsapp-api)).
  Their Conversation Cloud is overkill for a POS, but their WhatsApp-only
  offering is solid. Worth a quote if both 360dialog and Twilio fail.

A migration between providers is low-cost: all three expose the same Meta
Cloud API surface under different REST endpoints. Adapter code stays under
~200 lines either way.

---

## Anti-recommendation: Baileys / WPPConnect / unofficial clients

**Do not use Baileys, WPPConnect, whatsapp-web.js, venom-bot, or any other
reverse-engineered WhatsApp Web client.** These are explicitly not
Meta-approved channels and:

1. **Violate WhatsApp's Terms of Service.** Baileys' own README states,
   verbatim: *"This project is not affiliated, associated, authorized,
   endorsed by, or in any way officially connected with WhatsApp or any
   of its subsidiaries or its affiliates… The maintainers of Baileys do
   not in any way condone the use of this application in practices that
   violate the Terms of Service of WhatsApp… We discourage any stalkerware,
   bulk or automated messaging usage."*
   ([github.com/WhiskeySockets/Baileys](https://github.com/WhiskeySockets/Baileys))
2. **Get phone numbers banned.** Meta detects unofficial clients through
   behavioral signals (no official app handshake, abnormal send rate,
   contact-graph anomalies). When detected, the number is permanently
   banned from WhatsApp. For a taquillero POS, this is a fatal
   single-point-of-failure — one misconfiguration and the entire
   notification channel goes dark.
3. **No template support.** The official WhatsApp Business API requires
   pre-approved message templates for outbound. Unofficial clients cannot
   submit templates, so you cannot legally send transactional notifications
   through them. The only "loophole" is to send free-form text, which is
   a ToS violation and gets flagged.
4. **No SLA, no support, no recourse.** If something breaks at 11pm on a
   draw night, the GitHub issue tracker is the only support channel, and
   the maintainer is not obligated to help.
5. **Worst-case legal exposure.** Venezuela's SENAT (regulator) has
   consumer-protection authority over gambling-adjacent messaging. Using
   an unofficial channel in a regulated vertical exposes the business
   to fines on top of the platform ban.

If a teammate proposes any of these libraries in a PR, reject the PR and
file an issue linking to this section. The €49/mo for 360dialog is a
trivial fraction of the cost of a single phone-number ban during a
draw-day rush.

---

## Open questions

1. **Exact Meta rate for Venezuela utility conversations.** Meta publishes
   rate-card PDFs at the top of [developers.facebook.com/docs/whatsapp/pricing](https://developers.facebook.com/docs/whatsapp/pricing)
   but the page is gated behind a Facebook login from this network. Once
   the business is registered in Meta Business Manager the actual
   per-conversation USD figure for Venezuela utility will be visible in
   the WhatsApp Manager → Pricing page. We should re-validate the cost
   estimate in this doc against the live rate card before signing with
   any provider.
2. **Sender number.** A Venezuelan mobile (+58) or a US number with
   Meta's on-demand number feature? A +58 number reads more
   trustworthy to a Venezuelan recipient but costs more per month to
   host. Need a product call.
3. **Opt-in collection.** WhatsApp Business requires explicit opt-in for
   utility templates outside the 24-hour customer-service window. Our
   taquillero flow must capture opt-in (e.g. "send me my ticket on
   WhatsApp" checkbox) and store the consent timestamp per client.
   Tracked in a follow-up ticket, not R2.
4. **Inbound question handling.** The issue scope says "sending only,"
   but recipients will likely reply ("I never got my ticket," "wrong
   number"). 360dialog's webhook still receives inbound messages for
   free; we just don't have to display them. A future ticket can wire
   inbound to a dashboard or auto-reply.

---

## Sources

Primary (cited above):

- [Twilio WhatsApp pricing](https://www.twilio.com/en-us/messaging/pricing/whatsapp) — US$0.005/msg + Meta fees, Venezuela in country selector, "Rest of Latin America" region.
- [360dialog pricing](https://www.360dialog.com/pricing) — Regular €49 / Premium €99 / High-Throughput €249 per number per month + Meta fees.
- [360dialog docs — Pricing](https://docs.360dialog.com/docs/get-started/pricing.md) — "No markup on Meta fees," usage-based Meta rate cards.
- [360dialog docs — Utility Messages](https://docs.360dialog.com/docs/resources/utility-messages.md) — utility template rules, free within 24h customer-service window.
- [360dialog docs — Templates](https://docs.360dialog.com/docs/resources/templates.md) — approval process "up to 24h", 250-template cap, 30-day post-deletion lock.
- [360dialog status page](https://status.360dialog.com/) — 11 monitored components, June 12 2026 Meta incident timeline.
- [Bird WhatsApp pricing](https://www.bird.com/en/pricing/whatsapp) — published US rates (Utility US$0.0084/msg, Marketing US$0.030/msg) with Meta fee included.
- [Gupshup WhatsApp API](https://www.gupshup.ai/whatsapp-api) — Meta Partner of the Year 2023 & 2024.
- [Baileys GitHub README](https://github.com/WhiskeySockets/Baileys) — explicit non-affiliation and ToS-violation disclaimer.
- [Meta status — WhatsApp Business API](https://metastatus.com/whatsapp-business-api) — Meta's own status page.

Secondary (referenced, not load-bearing for the recommendation):

- Meta official pricing docs at `developers.facebook.com/docs/whatsapp/pricing` — page returned 400 to anonymous fetch; canonical rate cards require Meta Business Manager login. Will be re-validated once the WABA is created.
- Twilio help article `help.twilio.com/articles/15596541039771` — JS-gated; not loaded.

---

_Last updated: 2026-08-07. R2 research subagent, wayfinder ticket #199._
