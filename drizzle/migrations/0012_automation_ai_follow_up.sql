ALTER TABLE public.automation_executions ADD COLUMN follow_up_started_at timestamptz, ADD COLUMN follow_up_attempts integer NOT NULL DEFAULT 0 CHECK (follow_up_attempts >= 0), ADD COLUMN follow_up_cancelled_at timestamptz, ADD COLUMN follow_up_cancel_reason text, ADD COLUMN paused_at timestamptz;
CREATE OR REPLACE FUNCTION public.cancel_follow_up_on_inbound() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.direction = 'IN' THEN
 WITH cancelled AS (
 UPDATE public.automation_executions SET replied=true, follow_up_cancelled_at=now(), follow_up_cancel_reason='REPLIED', status=CASE WHEN status='PAUSED' THEN 'PAUSED' ELSE 'CONVERSING' END, updated_at=now()
 WHERE phone=NEW.phone AND follow_up_started_at IS NOT NULL AND follow_up_cancelled_at IS NULL AND status IN ('PENDING','WAITING','RUNNING','PAUSED') RETURNING id
 ) INSERT INTO public.automation_logs(execution_id,event,status,data) SELECT id,'FOLLOW_UP_CANCELLED','OK',jsonb_build_object('reason','REPLIED','messageId',NEW.id) FROM cancelled;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.cancel_follow_up_on_inbound() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cancel_automation_follow_up AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.cancel_follow_up_on_inbound();