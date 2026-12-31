CREATE TABLE public.gift_expiry_sends (gift_id uuid NOT NULL REFERENCES public.smarty_gifts(id) ON DELETE CASCADE, stage text NOT NULL CHECK (stage IN ('ending','ended')), email_done_at timestamptz, inbox_done_at timestamptz, lease_until timestamptz, attempts integer NOT NULL DEFAULT 0, PRIMARY KEY(gift_id,stage));
GRANT ALL ON public.gift_expiry_sends TO service_role;
ALTER TABLE public.gift_expiry_sends ENABLE ROW LEVEL SECURITY;
CREATE INDEX smarty_gifts_expiry_notices_idx ON public.smarty_gifts(premium_ends_at,id) WHERE environment='live' AND status='claimed';
CREATE FUNCTION public.claim_gift_expiry_notices() RETURNS TABLE(gift_id uuid, stage text) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.gift_expiry_sends AS d (gift_id,stage,lease_until,attempts)
 SELECT g.id, s.stage, now()+interval '5 minutes', 1
 FROM public.smarty_gifts g
 CROSS JOIN (VALUES ('ending'::text),('ended'::text)) s(stage)
 LEFT JOIN public.gift_expiry_sends old ON old.gift_id=g.id AND old.stage=s.stage
 WHERE g.environment='live' AND g.status='claimed' AND g.recipient_id IS NOT NULL
 AND ((s.stage='ending' AND g.premium_ends_at>now() AND g.premium_ends_at<=now()+interval '3 days') OR (s.stage='ended' AND g.premium_ends_at<=now() AND g.premium_ends_at>now()-interval '1 day'))
 AND (old.gift_id IS NULL OR ((old.email_done_at IS NULL OR old.inbox_done_at IS NULL) AND (old.lease_until IS NULL OR old.lease_until<now()) AND old.attempts<3))
 AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=g.recipient_id AND r.role='admin')
 AND NOT EXISTS (SELECT 1 FROM public.subscriptions sub WHERE sub.user_id=g.recipient_id AND sub.environment='live' AND sub.status IN ('active','trialing','past_due','paused','canceled') AND (sub.current_period_end IS NULL OR sub.current_period_end>now()))
 ORDER BY g.premium_ends_at,g.id,s.stage LIMIT 10
 ON CONFLICT (gift_id,stage) DO UPDATE SET lease_until=EXCLUDED.lease_until, attempts=d.attempts+1
 WHERE (d.email_done_at IS NULL OR d.inbox_done_at IS NULL) AND (d.lease_until IS NULL OR d.lease_until<now()) AND d.attempts<3;
 RETURN QUERY SELECT d.gift_id,d.stage FROM public.gift_expiry_sends d WHERE d.lease_until=now()+interval '5 minutes';
END; $$;
REVOKE ALL ON FUNCTION public.claim_gift_expiry_notices() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_gift_expiry_notices() TO service_role;