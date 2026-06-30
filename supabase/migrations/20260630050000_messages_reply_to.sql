-- Reply-to-message: a message may reference the message it replies to.
-- ON DELETE SET NULL so deleting the parent doesn't delete the reply (the
-- quote just disappears). Idempotent.

alter table public.messages
  add column if not exists reply_to bigint references public.messages(id) on delete set null;
