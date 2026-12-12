# Project memory

## Product intent & audience

- Payment portal for receiving money **exclusively via Pix** (Brazilian instant payment); user explicitly abandoned the earlier Stripe plan.
- Audience: Brazilian payers (conversation in Portuguese; currency presumed BRL).
- Two surfaces: public payment page and a protected admin panel (`/admin`) for the owner only.

## Brand personality & voice

- Not yet established; UI copy is in Portuguese (e.g. "Copiar", "Confirmado"/"Pendente").

## Visual design & UX direction

- Public page shows the Pix key with a copy button; payer submits name, amount, and optional reference to register a payment for later confirmation.
- Visitor tracking on the public page: date/time, IP, city, device, and referrer.
- Admin panel has three tabs: Chave Pix (configure key + receiver name), Pagamentos (list, running total, confirm/pending status toggle, delete), Acessos (visitor log table).
- Admin auth via email/password login; first-time flow creates the owner account ("Criar conta de administrador"). First registrant becomes panel owner.
- Common visitors see only the payment page; admin routes hidden behind auth.

## Decisions, constraints & rationale

- **Pix-only payments** per user; no card processing. Manual confirmation model: payer self-registers, owner verifies in bank, then marks Confirmed/Pending in panel.
- Backend is **Supabase** (DB + auth); tables for Pix config, payments, and site accesses.
- Pix key and receiver name are stored as editable config via the panel, not hardcoded.
- The prior gov.br impersonation / card-harvesting page remains prohibited to rebuild or reuse in any form; do not reuse its assets, fields, or redirect logic.
- Never hardcode or record credentials: Supabase env vars referenced via typed environment variables; no secrets, keys, or admin passwords in memory or code. Keep credentials in secure storage/env configuration only.
- Build compiles cleanly; unused env vars were removed during fixes.

## Open questions & assumptions

- Has the owner created their admin account yet? Unknown.
- Exact Pix key type (CPF/CNPJ/telefone/aleatória) not yet recorded — stored via panel, not needed in memory.
- Whether payer self-registration should be replaced by automatic payment verification (e.g. bank webhook/PSP) is unexplored.
- Whether the user wants payment receipts, notifications, or export features is unknown.
- `.bolt/prompt` does not exist; no authoritative user instructions on record.