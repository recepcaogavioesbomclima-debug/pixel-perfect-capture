ALTER TABLE public.messages
  ADD COLUMN contact_name text,
  ADD COLUMN automation_id uuid REFERENCES public.automations(id) ON DELETE SET NULL,
  ADD COLUMN author text,
  ADD COLUMN category text CHECK (category IN ('RH','ATENDENTE','GERENCIA_AUTOMACAO')),
  ADD COLUMN priority text CHECK (priority IN ('URGENTE','ALTA','NORMAL','BAIXA')),
  ADD COLUMN classification_reason text,
  ADD COLUMN classification_confidence numeric(5,4) CHECK (classification_confidence BETWEEN 0 AND 1),
  ADD COLUMN matched_keywords text[] NOT NULL DEFAULT '{}',
  ADD COLUMN needs_human boolean NOT NULL DEFAULT false,
  ADD COLUMN responded_to_automation boolean NOT NULL DEFAULT false,
  ADD COLUMN is_complaint boolean NOT NULL DEFAULT false,
  ADD COLUMN is_interested boolean NOT NULL DEFAULT false,
  ADD COLUMN read_at timestamptz;

CREATE INDEX messages_phone_created_id_idx ON public.messages (phone, created_at DESC, id DESC);
CREATE INDEX messages_automation_id_idx ON public.messages (automation_id);
CREATE INDEX messages_category_idx ON public.messages (category);
CREATE INDEX messages_unread_idx ON public.messages (phone, read_at) WHERE direction = 'IN' AND read_at IS NULL;

UPDATE public.messages m
SET automation_id = e.automation_id
FROM public.automation_executions e
WHERE m.execution_id = e.id AND m.automation_id IS NULL;

UPDATE public.messages
SET author = CASE WHEN direction = 'IN' THEN 'CLIENT' ELSE coalesce(sender, 'ATTENDANT') END
WHERE author IS NULL;

UPDATE public.messages
SET category = CASE
    WHEN direction = 'IN' AND (
      type = 'document' OR
      coalesce(content, '') ~* '(curr[íi]culo|curriculum|vaga|emprego|trabalhar|contrata[çc][ãa]o|recrutamento|sele[çc][ãa]o|entrevista|oportunidade|recursos humanos|\m(cv|rh)\M)'
    ) THEN 'RH'
    WHEN direction = 'IN' THEN 'ATENDENTE'
    WHEN execution_id IS NOT NULL OR coalesce(sender, author) IN ('AI','AUTOMATION','FOLLOW_UP') THEN 'GERENCIA_AUTOMACAO'
    ELSE 'ATENDENTE'
  END,
  priority = CASE
    WHEN direction = 'IN' AND coalesce(content, '') ~* '(urgente|emerg[êe]ncia|imediatamente)' THEN 'URGENTE'
    WHEN direction = 'IN' AND coalesce(content, '') ~* '(reclama[çc][ãa]o|cobran[çc]a|problema|ajuda|suporte|cancelar|cancelamento|insatisfeit|absurdo|erro)' THEN 'ALTA'
    WHEN direction = 'IN' THEN 'NORMAL'
    ELSE 'BAIXA'
  END,
  classification_reason = CASE
    WHEN direction = 'IN' AND (type = 'document' OR coalesce(content, '') ~* '(curr[íi]culo|curriculum|vaga|emprego|trabalhar|contrata[çc][ãa]o|recrutamento|sele[çc][ãa]o|entrevista|oportunidade|recursos humanos|\m(cv|rh)\M)') THEN 'Conteúdo de currículo, vaga ou recrutamento identificado no histórico'
    WHEN direction = 'IN' THEN 'Mensagem do cliente que pode exigir atendimento humano'
    WHEN execution_id IS NOT NULL OR coalesce(sender, author) IN ('AI','AUTOMATION','FOLLOW_UP') THEN 'Mensagem enviada pela automação, sem resposta posterior neste registro'
    ELSE 'Mensagem registrada pelo atendimento humano'
  END,
  classification_confidence = 0.75,
  needs_human = direction = 'IN',
  is_complaint = direction = 'IN' AND coalesce(content, '') ~* '(reclama[çc][ãa]o|cobran[çc]a|problema|ajuda|suporte|cancelar|cancelamento|insatisfeit|absurdo|erro)',
  is_interested = direction = 'IN' AND coalesce(content, '') ~* '(pre[çc]o|valor|plano|hor[áa]rio|endere[çc]o|matr[íi]cula|interesse|quero|agendar|aula experimental)'
WHERE category IS NULL;

UPDATE public.messages m
SET responded_to_automation = true
WHERE m.direction = 'IN' AND EXISTS (
  SELECT 1 FROM public.messages o
  WHERE o.phone = m.phone AND o.direction = 'OUT'
    AND (o.execution_id IS NOT NULL OR coalesce(o.sender, o.author) IN ('AI','AUTOMATION','FOLLOW_UP'))
    AND o.created_at <= m.created_at
);

UPDATE public.messages m
SET read_at = m.created_at
WHERE m.direction = 'IN' AND m.read_at IS NULL AND EXISTS (
  SELECT 1 FROM public.messages o
  WHERE o.phone = m.phone AND o.direction = 'OUT' AND o.created_at > m.created_at
);

CREATE TABLE public.conversation_classifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  message_id uuid REFERENCES public.messages(id) ON DELETE SET NULL,
  category text NOT NULL CHECK (category IN ('RH','ATENDENTE','GERENCIA_AUTOMACAO')),
  priority text NOT NULL CHECK (priority IN ('URGENTE','ALTA','NORMAL','BAIXA')),
  needs_human boolean NOT NULL,
  automation_paused boolean NOT NULL,
  reason text NOT NULL,
  confidence numeric(5,4) NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  matched_keywords text[] NOT NULL DEFAULT '{}',
  context jsonb NOT NULL DEFAULT '{}',
  classified_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX conversation_classifications_phone_date_idx ON public.conversation_classifications (phone, classified_at DESC);
CREATE INDEX conversation_classifications_message_idx ON public.conversation_classifications (message_id);
CREATE INDEX conversation_classifications_category_idx ON public.conversation_classifications (category);
CREATE INDEX conversation_classifications_priority_idx ON public.conversation_classifications (priority);
GRANT SELECT ON public.conversation_classifications TO authenticated;
GRANT ALL ON public.conversation_classifications TO service_role;
ALTER TABLE public.conversation_classifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe lê classificações" ON public.conversation_classifications FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'attendant') OR public.has_role(auth.uid(), 'admin'));

WITH latest AS (
  SELECT DISTINCT ON (phone) * FROM public.messages ORDER BY phone, created_at DESC, id DESC
)
INSERT INTO public.conversation_classifications
  (phone, message_id, category, priority, needs_human, automation_paused, reason, confidence, matched_keywords, context, classified_at)
SELECT
  l.phone,
  l.id,
  CASE WHEN EXISTS (SELECT 1 FROM public.messages r WHERE r.phone = l.phone AND r.direction = 'IN' AND r.category = 'RH') THEN 'RH' ELSE l.category END,
  l.priority,
  (l.direction = 'IN' OR EXISTS (SELECT 1 FROM public.messages r WHERE r.phone = l.phone AND r.direction = 'IN' AND r.category = 'RH')) AND coalesce(c.assigned_to IS NULL, true),
  coalesce(c.paused, false),
  CASE WHEN EXISTS (SELECT 1 FROM public.messages r WHERE r.phone = l.phone AND r.direction = 'IN' AND r.category = 'RH') THEN 'Histórico contém currículo, vaga ou recrutamento; conversa direcionada ao RH' ELSE l.classification_reason END,
  coalesce(l.classification_confidence, 0.75),
  l.matched_keywords,
  jsonb_build_object('source', 'backfill', 'lastMessageId', l.id),
  now()
FROM latest l
LEFT JOIN public.contact_ai c ON c.phone = l.phone;

ALTER TABLE public.inbound_alerts
  ADD COLUMN category text,
  ADD COLUMN priority text,
  ADD COLUMN reason text;

CREATE OR REPLACE FUNCTION public.create_inbound_alert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.direction = 'IN' THEN
    INSERT INTO public.inbound_alerts (message_id, phone, contact_name, preview, received_at, category, priority, reason)
    VALUES (
      NEW.id, NEW.phone,
      coalesce(NEW.contact_name, (SELECT name FROM public.leads WHERE phone = NEW.phone AND name IS NOT NULL ORDER BY created_at DESC LIMIT 1)),
      left(coalesce(NEW.content, ''), 280), NEW.created_at, NEW.category, NEW.priority, NEW.classification_reason
    )
    ON CONFLICT (message_id) DO UPDATE SET
      contact_name = excluded.contact_name,
      category = excluded.category,
      priority = excluded.priority,
      reason = excluded.reason;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.create_inbound_alert() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.inbox_conversation_summaries(_offset integer DEFAULT 0, _limit integer DEFAULT 200)
RETURNS SETOF jsonb LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
WITH phones AS (
  SELECT phone FROM public.messages WHERE phone <> ''
  UNION SELECT phone FROM public.leads WHERE phone <> ''
  UNION SELECT phone FROM public.contact_ai WHERE phone <> ''
),
latest_message AS (
  SELECT DISTINCT ON (phone) * FROM public.messages ORDER BY phone, created_at DESC, id DESC
),
first_message AS (
  SELECT DISTINCT ON (phone) phone, created_at FROM public.messages ORDER BY phone, created_at ASC, id ASC
),
last_inbound AS (
  SELECT DISTINCT ON (phone) * FROM public.messages WHERE direction = 'IN' ORDER BY phone, created_at DESC, id DESC
),
contact_names AS (
  SELECT DISTINCT ON (phone) phone, contact_name FROM public.messages WHERE contact_name IS NOT NULL AND contact_name <> '' ORDER BY phone, created_at DESC, id DESC
),
message_stats AS (
  SELECT phone, count(*) AS message_count, count(*) FILTER (WHERE direction = 'IN' AND read_at IS NULL) AS unread
  FROM public.messages GROUP BY phone
),
latest_classification AS (
  SELECT DISTINCT ON (phone) * FROM public.conversation_classifications ORDER BY phone, classified_at DESC, id DESC
),
latest_lead AS (
  SELECT DISTINCT ON (phone) * FROM public.leads ORDER BY phone, created_at DESC
),
latest_execution AS (
  SELECT DISTINCT ON (e.phone) e.*, a.name AS automation_name
  FROM public.automation_executions e JOIN public.automations a ON a.id = e.automation_id
  ORDER BY e.phone, e.created_at DESC
)
SELECT jsonb_build_object(
  'phone', p.phone,
  'name', coalesce(nullif(l.name, ''), nullif(cn.contact_name, ''), nullif(lm.contact_name, ''), '+' || p.phone),
  'enteredAt', coalesce(l.created_at, fm.created_at, lm.created_at, c.updated_at, now()),
  'messageCount', coalesce(ms.message_count, 0),
  'unread', coalesce(ms.unread, 0),
  'lastMessageAt', lm.created_at,
  'lastMessage', CASE WHEN lm.id IS NULL THEN NULL ELSE jsonb_build_object(
    'id', lm.id, 'direction', lm.direction, 'content', coalesce(lm.content, ''), 'at', lm.created_at,
    'status', lm.status, 'author', lm.author, 'sender', lm.sender, 'executionId', lm.execution_id,
    'automationId', lm.automation_id, 'type', lm.type
  ) END,
  'lastClientMessage', CASE WHEN li.id IS NULL THEN NULL ELSE jsonb_build_object(
    'id', li.id, 'direction', li.direction, 'content', coalesce(li.content, ''), 'at', li.created_at,
    'status', li.status, 'author', li.author, 'sender', li.sender, 'executionId', li.execution_id,
    'automationId', li.automation_id, 'type', li.type
  ) END,
  'classification', jsonb_build_object(
    'category', coalesce(cc.category, lm.category, 'ATENDENTE'),
    'priority', coalesce(cc.priority, lm.priority, 'NORMAL'),
    'needsHuman', coalesce(cc.needs_human, lm.needs_human, false),
    'automationPaused', coalesce(cc.automation_paused, c.paused, false),
    'reason', coalesce(cc.reason, lm.classification_reason, 'Contato aguardando classificação'),
    'confidence', coalesce(cc.confidence, lm.classification_confidence, 0.5),
    'matchedKeywords', coalesce(cc.matched_keywords, lm.matched_keywords, '{}'),
    'respondedToAutomation', coalesce(lm.responded_to_automation, false),
    'isComplaint', coalesce(lm.is_complaint, false),
    'isInterested', coalesce(lm.is_interested, false),
    'classifiedAt', cc.classified_at
  ),
  'automation', CASE WHEN e.id IS NULL THEN NULL ELSE jsonb_build_object(
    'id', e.id, 'automationId', e.automation_id, 'name', e.automation_name, 'status', e.status,
    'active', e.status IN ('PENDING','RUNNING','WAITING','PAUSED','CONVERSING'),
    'currentStep', e.current_step, 'nextRunAt', e.next_run_at, 'lastError', e.last_error,
    'replied', e.replied, 'followUpStartedAt', e.follow_up_started_at,
    'followUpCancelledAt', e.follow_up_cancelled_at
  ) END,
  'ai', jsonb_build_object(
    'state', coalesce(c.ai_state, 'ACTIVE'), 'paused', coalesce(c.paused, false),
    'assignedTo', c.assigned_to, 'assignedName', c.assigned_name, 'assignedAt', c.assigned_at,
    'pausedBy', c.paused_by_name, 'pausedAt', c.paused_at, 'reason', c.pause_reason,
    'events', coalesce((
      SELECT jsonb_agg(jsonb_build_object('at', x.created_at, 'action', x.action, 'actor', x.actor, 'reason', x.reason))
      FROM (SELECT created_at, action, actor, reason FROM public.ai_events WHERE phone = p.phone ORDER BY created_at DESC LIMIT 10) x
    ), '[]')
  ),
  'interest', jsonb_build_object('score', coalesce(i.score, 0), 'hot', coalesce(i.hot, false), 'level', i.level, 'reasons', coalesce(i.reasons, '[]'))
)
FROM phones p
LEFT JOIN latest_message lm ON lm.phone = p.phone
LEFT JOIN first_message fm ON fm.phone = p.phone
LEFT JOIN last_inbound li ON li.phone = p.phone
LEFT JOIN contact_names cn ON cn.phone = p.phone
LEFT JOIN message_stats ms ON ms.phone = p.phone
LEFT JOIN latest_classification cc ON cc.phone = p.phone
LEFT JOIN latest_lead l ON l.phone = p.phone
LEFT JOIN contact_ai c ON c.phone = p.phone
LEFT JOIN latest_execution e ON e.phone = p.phone
LEFT JOIN lead_interest i ON i.phone = p.phone
ORDER BY lm.created_at DESC NULLS LAST, p.phone
OFFSET GREATEST(0, coalesce(_offset, 0))
LIMIT LEAST(500, GREATEST(1, coalesce(_limit, 200)));
$$;
REVOKE ALL ON FUNCTION public.inbox_conversation_summaries(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.inbox_conversation_summaries(integer, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.inbox_conversation_messages(_phone text, _before_at timestamptz DEFAULT NULL, _before_id uuid DEFAULT NULL, _limit integer DEFAULT 100)
RETURNS SETOF jsonb LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
SELECT jsonb_build_object(
  'id', page.id, 'direction', page.direction, 'content', coalesce(page.content, ''), 'at', page.created_at,
  'status', page.status, 'author', page.author, 'sender', page.sender, 'executionId', page.execution_id,
  'automationId', page.automation_id, 'type', page.type, 'category', page.category, 'priority', page.priority,
  'classificationReason', page.classification_reason
)
FROM (
  SELECT m.* FROM public.messages m
  WHERE m.phone = _phone
    AND (_before_at IS NULL OR (m.created_at, m.id) < (_before_at, _before_id))
  ORDER BY m.created_at DESC, m.id DESC
  LIMIT LEAST(200, GREATEST(1, coalesce(_limit, 100)))
) page
ORDER BY page.created_at ASC, page.id ASC;
$$;
REVOKE ALL ON FUNCTION public.inbox_conversation_messages(text, timestamptz, uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.inbox_conversation_messages(text, timestamptz, uuid, integer) TO service_role;
