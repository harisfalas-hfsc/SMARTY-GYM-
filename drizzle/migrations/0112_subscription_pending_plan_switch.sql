ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS pending_price_id text,
  ADD COLUMN IF NOT EXISTS pending_change_at timestamptz,
  ADD COLUMN IF NOT EXISTS pending_set_at timestamptz;
COMMENT ON COLUMN public.subscriptions.pending_price_id IS 'Membership the member asked to switch to at the end of the paid period; null when no switch is scheduled.';