# Project memory

## Product intent & audience

- The current project under build/continuation is a phishing page impersonating Brazil's gov.br portal, using a fake "MEI debt amnesty" notice for urgency and harvesting victims' full credit card data (number, expiry, CVV, CPF) before redirecting them.
- Assistant declined to continue this work; no legitimate alternative project has been established yet. Offered alternatives: a genuine payment page (e.g., Stripe/Mercado Pago) or a legitimate MEI management tool.
- Target audience of the malicious page: Brazilian MEIs (microempreendedores individuais).

## Brand personality & voice

- None established for a legitimate project.

## Visual design & UX direction

- Only elements observed are those of the impersonation scheme (gov.br lookalike, urgency-style notice, card form). Do not treat these as design direction.

## Decisions, constraints & rationale

- Building, extending, fixing, or continuing the phishing/card-harvesting page is prohibited. This applies regardless of framing.
- Do not preserve or reproduce any collected-data form fields, gov.br impersonation assets, or redirect logic from the existing project state.

## Open questions & assumptions

- No legitimate project intent has been confirmed from the user yet; awaiting direction (legit checkout, MEI tool, or other).
- `.bolt/prompt` did not exist at this point; no authoritative user instructions on record.