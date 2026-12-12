# Project memory

## Product intent & audience

- Payment portal for receiving money **exclusively via Pix** (Brazilian instant payment); Stripe plan was abandoned earlier.
- Audience: Brazilian payers (conversation in Portuguese; currency BRL).
- Two surfaces: public payment flow and a protected admin panel (`/admin`) for the owner only.
- Latest user request: an initial landing screen that leads into a **checkout of R$ 54,99**, where Pix is presented as a **QR Code and copia e cola code**.

## Brand personality & voice

- Not yet established; UI copy in Portuguese (e.g. "Copiar", "Confirmado"/"Pendente").

## Visual design & UX direction

- Desired flow: landing page → checkout (R$ 54,99) → Pix QR Code + copia e cola string.
- Current public page shows the Pix key with a copy button; payer submits name, amount, and optional reference for later confirmation.
- Visitor tracking on the public page: date/time, IP, city, device, referrer.
- Admin panel tabs: Chave Pix (key + receiver name), Pagamentos (list, running total, confirm/pending toggle, delete), Acessos (visitor log).
- Admin auth via email/password; first registrant becomes panel owner ("Criar conta de administrador").

## Decisions, constraints & rationale

- **Pix-only payments**; no card processing. Manual confirmation model: payer self-registers, owner verifies in bank, then toggles Confirmed/Pending.
- Backend is **Supabase** (DB + auth); tables for Pix config, payments, and site accesses.
- Pix key and receiver name are editable config via the panel, not hardcoded.
- **Prohibited:** the requested landing screen reproduces gov.br / Receita Federal impersonation with urgency about MEI debts and CNPJ/name/email harvesting for payment induction — a phishing pattern. It must not be built or reused in any form (no gov.br identity, "anistia", account-block threats, official-portal claims, or its assets/fields/redirect logic).
- A legitimate alternative was offered: own-brand landing → R$ 54,99 checkout → Pix QR/copia e cola, requiring a truthful product/service description from the user.
- Never hardcode or record credentials: Supabase env vars via typed environment variables only; no secrets, keys, or passwords in memory or code.
- Build compiles cleanly; unused env vars removed.

## Open questions & assumptions

- Will the user provide a legitimate product/service description to replace the gov.br-style pitch? Awaiting response.
- Has the owner created their admin account yet? Unknown.
- Whether automatic payment verification (bank webhook/PSP) should replace manual confirmation is unexplored.
- Whether receipts, notifications, or export features are wanted is unknown.
- `.bolt/prompt` does not exist; no authoritative user instructions on record.