CREATE OR REPLACE FUNCTION public.claim_conversation(_phone text, _name text)
RETURNS TABLE (ok boolean, assigned_to uuid, assigned_name text, assigned_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.has_role(uid,'attendant') OR public.has_role(uid,'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  INSERT INTO public.contact_ai (phone) VALUES (_phone) ON CONFLICT (phone) DO NOTHING;
  UPDATE public.contact_ai c
     SET assigned_to = uid, assigned_name = _name, assigned_at = now(),
         paused = true, pending_reply_at = NULL, updated_at = now()
   WHERE c.phone = _phone AND c.assigned_to IS NULL;
  IF FOUND THEN
    INSERT INTO public.handoff_log (phone, user_id, user_name, action) VALUES (_phone, uid, _name, 'CLAIM');
  END IF;
  RETURN QUERY SELECT (c.assigned_to = uid), c.assigned_to, c.assigned_name, c.assigned_at
    FROM public.contact_ai c WHERE c.phone = _phone;
END $$;

CREATE OR REPLACE FUNCTION public.release_conversation(_phone text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); nm text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.has_role(uid,'attendant') OR public.has_role(uid,'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  UPDATE public.contact_ai
     SET assigned_to = NULL, assigned_name = NULL, assigned_at = NULL,
         paused = false, pending_reply_at = NULL, updated_at = now()
   WHERE phone = _phone AND assigned_to = uid
   RETURNING assigned_name INTO nm;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.handoff_log (phone, user_id, user_name, action) VALUES (_phone, uid, NULL, 'RELEASE');
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.ai_pause(_phone text, _kind text, _reason text)
RETURNS TABLE (changed boolean, ai_state text, paused_by_name text, paused_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); nm text := COALESCE(auth.jwt()->>'email','Atendente'); st text; was boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.has_role(uid,'attendant') OR public.has_role(uid,'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  IF _kind NOT IN ('HUMAN','MANAGER') THEN RAISE EXCEPTION 'invalid kind'; END IF;
  st := CASE WHEN _kind='MANAGER' THEN 'PAUSED_MANAGER' ELSE 'PAUSED_HUMAN' END;
  INSERT INTO public.contact_ai (phone) VALUES (_phone) ON CONFLICT (phone) DO NOTHING;
  SELECT c.paused INTO was FROM public.contact_ai c WHERE c.phone=_phone FOR UPDATE;
  UPDATE public.contact_ai c SET paused=true, ai_state=st, pending_reply_at=NULL, pause_epoch=c.pause_epoch+1,
    paused_by_name=CASE WHEN was THEN c.paused_by_name ELSE nm END,
    paused_at=CASE WHEN was THEN c.paused_at ELSE now() END,
    pause_reason=CASE WHEN was AND _kind='HUMAN' THEN c.pause_reason ELSE left(_reason,200) END,
    updated_at=now()
  WHERE c.phone=_phone;
  UPDATE public.automation_executions SET pending_reply_at=NULL WHERE phone=_phone AND pending_reply_at IS NOT NULL;
  UPDATE public.messages SET status='CANCELLED', error='Cancelada: atendimento humano'
    WHERE phone=_phone AND direction='OUT' AND status='PENDING' AND COALESCE(sender,'') IN ('AI','AUTOMATION');
  IF NOT was THEN
    INSERT INTO public.ai_events(phone,action,actor,reason) VALUES (_phone, CASE WHEN _kind='MANAGER' THEN 'MANAGER_PAUSE' ELSE 'HUMAN_PAUSE' END, nm, left(_reason,200));
  END IF;
  RETURN QUERY SELECT NOT COALESCE(was,false), c.ai_state, c.paused_by_name, c.paused_at FROM public.contact_ai c WHERE c.phone=_phone;
END $$;

CREATE OR REPLACE FUNCTION public.ai_reactivate(_phone text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); nm text := COALESCE(auth.jwt()->>'email','Atendente');
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.has_role(uid,'attendant') OR public.has_role(uid,'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  UPDATE public.contact_ai c SET paused=false, ai_state='ACTIVE', assigned_to=NULL, assigned_name=NULL, assigned_at=NULL,
    paused_by_name=NULL, paused_at=NULL, pause_reason=NULL, pause_epoch=c.pause_epoch+1, pending_reply_at=NULL, updated_at=now()
  WHERE c.phone=_phone AND c.paused;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.ai_events(phone,action,actor,reason) VALUES (_phone,'REACTIVATED',nm,'Reativação manual');
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.sla_close(_phone text, _reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c public.sla_cycles;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.has_role(auth.uid(),'attendant') OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Acesso de atendente necessário'; END IF;
  UPDATE public.sla_cycles SET status = 'CLOSED', final_status = 'CLOSED', close_reason = left(coalesce(_reason, 'Encerrado'), 200),
    wait_s = public.sla_elapsed(started_at, now()), updated_at = now()
   WHERE phone = _phone AND status = 'OPEN' RETURNING * INTO c;
  IF c.id IS NULL THEN RETURN false; END IF;
  INSERT INTO public.sla_events (cycle_id, phone, event, data) VALUES (c.id, _phone, 'CLOSED', jsonb_build_object('reason', c.close_reason, 'by', auth.uid()));
  RETURN true;
END $$;

REVOKE EXECUTE ON FUNCTION public.sla_tick() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.sla_tick() TO service_role;

REVOKE ALL ON FUNCTION public.claim_conversation(text,text),public.release_conversation(text),public.ai_pause(text,text,text),public.ai_reactivate(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_conversation(text,text),public.release_conversation(text),public.ai_pause(text,text,text),public.ai_reactivate(text) TO authenticated;