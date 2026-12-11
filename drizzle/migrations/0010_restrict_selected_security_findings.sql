CREATE TYPE public.app_role AS ENUM ('admin', 'attendant');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'attendant'::public.app_role FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users ORDER BY created_at LIMIT 1
ON CONFLICT (user_id, role) DO NOTHING;

DROP POLICY "campaigns_read" ON public.reactivation_campaigns;
DROP POLICY "Atendentes leem eventos SLA" ON public.sla_events;
DROP POLICY "Atendentes leem alertas" ON public.inbound_alerts;
DROP POLICY "Attendants read ai events" ON public.ai_events;
DROP POLICY "Atendentes leem ciclos SLA" ON public.sla_cycles;
DROP POLICY "commercial_read" ON public.contact_commercial;
DROP POLICY "commercial_insert" ON public.contact_commercial;
DROP POLICY "commercial_update" ON public.contact_commercial;
DROP POLICY "audit_read" ON public.reactivation_audit;
DROP POLICY "items_read" ON public.reactivation_items;
DROP POLICY "Atendentes editam SLA config" ON public.sla_settings;
DROP POLICY "Atendentes leem SLA config" ON public.sla_settings;
DROP POLICY "Atendentes leem interesse" ON public.lead_interest;

CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "campaigns_read" ON public.reactivation_campaigns FOR SELECT TO authenticated
USING (created_by = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Atendentes leem eventos SLA" ON public.sla_events FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Atendentes leem alertas" ON public.inbound_alerts FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Attendants read ai events" ON public.ai_events FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Atendentes leem ciclos SLA" ON public.sla_cycles FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "commercial_read" ON public.contact_commercial FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "commercial_insert" ON public.contact_commercial FOR INSERT TO authenticated
WITH CHECK ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "commercial_update" ON public.contact_commercial FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "audit_read" ON public.reactivation_audit FOR SELECT TO authenticated
USING (
  actor = (select auth.uid())
  OR campaign_id IN (SELECT id FROM public.reactivation_campaigns WHERE created_by = (select auth.uid()))
  OR (select public.has_role((select auth.uid()), 'admin'))
);

CREATE POLICY "items_read" ON public.reactivation_items FOR SELECT TO authenticated
USING (
  campaign_id IN (SELECT id FROM public.reactivation_campaigns WHERE created_by = (select auth.uid()))
  OR (select public.has_role((select auth.uid()), 'admin'))
);

CREATE POLICY "Atendentes leem SLA config" ON public.sla_settings FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Gerentes editam SLA config" ON public.sla_settings FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Atendentes leem interesse" ON public.lead_interest FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'attendant')) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX reactivation_campaigns_created_by_idx ON public.reactivation_campaigns(created_by, created_at DESC);
CREATE INDEX reactivation_audit_actor_idx ON public.reactivation_audit(actor, created_at DESC);
CREATE INDEX reactivation_audit_campaign_idx ON public.reactivation_audit(campaign_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.reactivation_create(_date date,_interval integer) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid; start_at timestamptz; end_at timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT (public.has_role(auth.uid(),'attendant') OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  IF _date >= (now() AT TIME ZONE 'America/Sao_Paulo')::date THEN RAISE EXCEPTION 'Selecione um dia anterior a hoje'; END IF;
  IF _interval NOT BETWEEN 5 AND 3600 THEN RAISE EXCEPTION 'Intervalo inválido'; END IF;
  start_at := _date::timestamp AT TIME ZONE 'America/Sao_Paulo'; end_at := (_date+1)::timestamp AT TIME ZONE 'America/Sao_Paulo';
  INSERT INTO public.reactivation_campaigns(reference_date,created_by,interval_seconds) VALUES(_date,auth.uid(),_interval) RETURNING id INTO cid;
  INSERT INTO public.reactivation_items(campaign_id,phone,name,last_message_id)
  SELECT cid,m.phone,(SELECT name FROM public.leads l WHERE l.phone=m.phone ORDER BY l.created_at DESC LIMIT 1),(SELECT id FROM public.messages x WHERE x.phone=m.phone ORDER BY x.created_at DESC,x.id DESC LIMIT 1)
  FROM public.messages m WHERE m.created_at>=start_at AND m.created_at<end_at GROUP BY m.phone;
  UPDATE public.reactivation_items i SET decision='BLOCKED',status='ANALYZED',reason='Nova interação depois da data selecionada',analyzed_at=now() WHERE i.campaign_id=cid AND EXISTS(SELECT 1 FROM public.messages m WHERE m.phone=i.phone AND m.created_at>=end_at);
  INSERT INTO public.reactivation_audit(campaign_id,actor,action) VALUES(cid,auth.uid(),'ANALYSIS_REQUESTED');
  RETURN cid;
END $$;

CREATE OR REPLACE FUNCTION public.reactivation_control(_id uuid,_action text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s text; owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT (public.has_role(auth.uid(),'attendant') OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  SELECT status,created_by INTO s,owner FROM public.reactivation_campaigns WHERE id=_id FOR UPDATE;
  IF s IS NULL THEN RAISE EXCEPTION 'Campanha não encontrada'; END IF;
  IF owner <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente o responsável ou um gerente pode controlar esta campanha'; END IF;
  IF _action='SEND' AND s='READY' THEN
    UPDATE public.reactivation_items SET status='QUEUED' WHERE campaign_id=_id AND decision='REACTIVATE' AND status='ANALYZED' AND coalesce(message,'')<>'';
    UPDATE public.reactivation_campaigns SET status='SENDING',authorized_by=auth.uid(),authorized_at=now(),next_at=now() WHERE id=_id;
  ELSIF _action='PAUSE' AND s IN ('ANALYZING','SENDING') THEN UPDATE public.reactivation_campaigns SET status='PAUSED',pause_reason='Pausada pelo consultor' WHERE id=_id;
  ELSIF _action='RESUME' AND s='PAUSED' THEN
    IF EXISTS(SELECT 1 FROM public.reactivation_items WHERE campaign_id=_id AND status IN ('UNKNOWN','SENDING')) THEN RAISE EXCEPTION 'Envio incerto exige conferência; retomada bloqueada'; END IF;
    UPDATE public.reactivation_campaigns SET status=CASE WHEN authorized_at IS NULL THEN 'ANALYZING' ELSE 'SENDING' END,pause_reason=NULL,next_at=now() WHERE id=_id;
  ELSIF _action='CANCEL' THEN UPDATE public.reactivation_campaigns SET status='CANCELLED' WHERE id=_id;
  ELSE RAISE EXCEPTION 'Ação indisponível'; END IF;
  INSERT INTO public.reactivation_audit(campaign_id,actor,action) VALUES(_id,auth.uid(),_action);
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.reactivation_review(_item uuid,_send boolean,_message text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE i public.reactivation_items; s text; owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT (public.has_role(auth.uid(),'attendant') OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  SELECT * INTO i FROM public.reactivation_items WHERE id=_item FOR UPDATE;
  SELECT status,created_by INTO s,owner FROM public.reactivation_campaigns WHERE id=i.campaign_id;
  IF owner <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente o responsável ou um gerente pode revisar esta campanha'; END IF;
  IF i.decision<>'REVIEW' OR s<>'READY' THEN RAISE EXCEPTION 'Revisão indisponível'; END IF;
  IF _send AND (length(trim(coalesce(_message,'')))=0 OR length(_message)>1500) THEN RAISE EXCEPTION 'Preencha a mensagem'; END IF;
  UPDATE public.reactivation_items SET decision=CASE WHEN _send THEN 'REACTIVATE' ELSE 'DO_NOT_SEND' END,message=CASE WHEN _send THEN _message ELSE message END,reviewed_by=auth.uid(),reviewed_at=now(),review_action=CASE WHEN _send THEN 'APPROVE' ELSE 'REJECT' END WHERE id=_item;
  INSERT INTO public.reactivation_audit(campaign_id,item_id,actor,action,data) VALUES(i.campaign_id,i.id,auth.uid(),'REVIEW',jsonb_build_object('send',_send));
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.reactivation_create(date,integer),public.reactivation_control(uuid,text),public.reactivation_review(uuid,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reactivation_create(date,integer),public.reactivation_control(uuid,text),public.reactivation_review(uuid,boolean,text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;