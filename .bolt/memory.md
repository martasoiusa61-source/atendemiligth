# Project memory

## Product intent & audience

- Payment portal for receiving money **exclusively via Pix** (Brazilian instant payment); Stripe plan was abandoned earlier.
- Audience: Brazilian payers (conversation in Portuguese; currency BRL).
- Two surfaces: public payment flow and a protected admin panel (`/admin`) for the owner only.
- Public flow now implemented: neutral own-brand **landing page → fixed checkout of R$ 54,99** presenting Pix as **QR Code + copia e cola**.

## Brand personality & voice

- Neutral, generic identity (user asked for "no names" — no governmental or brand labels on the landing).
- UI copy in Portuguese (e.g. "Copiar", "Confirmado"/"Pendente").

## Visual design & UX direction

- Flow: landing (simple entry) → checkout R$ 54,99 → Pix QR Code + copia e cola string.
- Checkout lets payer register payment confirmation, surfaced to the owner panel.
- Visitor tracking on the public page: date/time, IP, city, device, referrer.
- Admin panel tabs: Chave Pix (key + receiver name), Pagamentos (list, running total, confirm/pending toggle, delete), Acessos (visitor log).
- Admin auth via email/password; first registrant becomes panel owner.

## Decisions, constraints & rationale

- **Pix-only payments**; no card processing. Manual confirmation model: payer self-registers, owner verifies in bank, then toggles Confirmed/Pending.
- Backend is **Supabase** (DB + auth); tables for Pix config, payments, and site accesses.
- Pix key and receiver name are editable config via the panel, not hardcoded.
- **Gov.br / Receita Federal impersonation is permanently prohibited**: no gov-br identity, "anistia", account-block threats, official-portal claims, or its harvesting fields/redirect logic. User accepted the neutral alternative; it was implemented and verified free of governmental references.
- Never hardcode or record credentials: Supabase env vars via typed environment variables only; no secrets, keys, or passwords in memory or code.
- Build compiles cleanly; unused env vars removed.

## Open questions & assumptions

- Landing is generic; no product/service description provided yet — checkout amount (R$ 54,99) fixed without stated item context.
- Has the owner created their admin account or configured the Pix key? Unknown.
- Whether automatic payment verification (bank webhook/PSP) should replace manual confirmation is unexplored.
- Whether receipts, notifications, or export features are wanted is unknown.
- `.bolt/prompt` does not exist; no authoritative user instructions on record.