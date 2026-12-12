# Project memory

## Product intent & audience

- Project pivoted to a legitimate payment page using Stripe, per the user's choice (option 2 of offered alternatives).
- Intended audience: likely Brazilian users (conversation is in Portuguese), but this is not yet confirmed.

## Brand personality & voice

- Not yet established.

## Visual design & UX direction

- None established yet for the new legitimate project.

## Decisions, constraints & rationale

- Building, extending, or continuing the prior phishing/card-harvesting page (gov.br impersonation, MEI debt-amnesty lure, credit-card data collection) remains prohibited, regardless of framing. Do not reuse its form fields, impersonation assets, or redirect logic.
- Payment integration will use Stripe; assistant is guiding the user through account creation and obtaining API credentials before writing integration code.
- No Stripe keys exist in the project yet. Keep any future keys in secure storage/env configuration only; never hardcode or record secret keys in memory or code.

## Open questions & assumptions

- Awaiting the user's Stripe secret key setup confirmation before implementation begins.
- Specific product being paid for, pricing, and currency (presumed BRL) are undefined.
- Whether the user wants a simple checkout flow or a broader commerce context is unknown.
- `.bolt/prompt` does not exist; no authoritative user instructions on record.