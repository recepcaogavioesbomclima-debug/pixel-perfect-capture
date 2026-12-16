import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { handleInboundReply, processExecution, runDueExecutions } from "@/lib/engine.server";
import { FollowUpError } from "@/lib/follow-up";

const mocks = vi.hoisted(() => ({ from: vi.fn(), send: vi.fn(), generate: vi.fn(), log: vi.fn() }));
vi.mock("@/lib/db.server", () => ({ getDb: () => ({ from: mocks.from }), log: mocks.log, normalizePhone: (phone: string) => phone.replace(/\D/g, "") }));
vi.mock("@/lib/active-provider.server", () => ({ ActiveProvider: { sendMessage: mocks.send } }));
vi.mock("@/lib/follow-up.server", () => ({ generateFollowUp: mocks.generate }));
vi.mock("@/lib/interest.server", () => ({ scheduleInterest: vi.fn(), runPendingInterest: async () => 0 }));
vi.mock("@/lib/ai-reply.server", () => ({ decideReply: vi.fn() }));

type Row = Record<string, unknown>;
let execution: Row;
let tables: Record<string, Row[]>;
const started = "2026-12-16T10:00:00.000Z";
const phone = "5511999999999";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-16T12:00:00.000Z"));
  vi.spyOn(console, "log").mockImplementation(() => {});
  mocks.send.mockReset().mockResolvedValue({ providerMessageId: "confirmed-1", chatId: "chat-1", raw: {} });
  mocks.generate.mockReset().mockResolvedValue("João, continuo à disposição para ajudar.");
  mocks.log.mockClear();
  execution = { id: "exec-1", automation_id: "auto-1", lead_id: "lead-1", phone, status: "RUNNING", current_step: 0, attempts: 0, replied: false, follow_up_started_at: started, follow_up_attempts: 0, next_run_at: started };
  tables = {
    automation_executions: [execution],
    automation_steps: [
      { id: "ai-1", type: "AI_FOLLOW_UP", order_index: 0, config: {} },
      { id: "wait-2", type: "WAIT_FOR_REPLY", order_index: 1, config: { seconds: 86400 } },
      { id: "ai-2", type: "AI_FOLLOW_UP", order_index: 2, config: {} },
    ],
    messages: [], contact_ai: [], contact_commercial: [], send_window: [],
  };
  mocks.from.mockImplementation((table: string) => {
    const filters: ((row: Row) => boolean)[] = [];
    let patch: Row | null = null;
    let insertion: Row | null = null;
    let max = Infinity;
    const result = (single = false) => {
      if (insertion) (tables[table] ??= []).push(insertion);
      const rows = (tables[table] ?? []).filter((row) => filters.every((filter) => filter(row))).slice(0, max);
      if (patch) rows.forEach((row) => Object.assign(row, patch));
      return { data: single ? rows[0] ?? null : rows, error: null };
    };
    const query = {
      select: () => query, order: () => query,
      eq: (key: string, value: unknown) => { filters.push((row) => row[key] === value); return query; },
      neq: (key: string, value: unknown) => { filters.push((row) => row[key] !== value); return query; },
      in: (key: string, values: unknown[]) => { filters.push((row) => values.includes(row[key])); return query; },
      gte: (key: string, value: string) => { filters.push((row) => String(row[key]) >= value); return query; },
      lte: (key: string, value: string) => { filters.push((row) => String(row[key]) <= value); return query; },
      not: (key: string) => { filters.push((row) => row[key] != null); return query; },
      limit: (value: number) => { max = value; return query; },
      update: (value: Row) => { patch = value; return query; },
      insert: (value: Row) => { insertion = value; return query; },
      maybeSingle: async () => result(true), single: async () => result(true),
      then: (resolve: (value: ReturnType<typeof result>) => unknown) => Promise.resolve(result()).then(resolve),
    };
    return query;
  });
});

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

function row() {
  return { id: "exec-1", automation_id: "auto-1", lead_id: "lead-1", phone, status: String(execution["status"]), current_step: Number(execution["current_step"]), attempts: Number(execution["attempts"]), replied: Boolean(execution["replied"]), follow_up_started_at: started, follow_up_attempts: Number(execution["follow_up_attempts"]) };
}

it("confirma o envio de IA e agenda imediatamente a próxima espera de 24 horas", async () => {
  execution["status"] = "PENDING";
  const result = await runDueExecutions(2);
  expect(result.processed).toBe(2);
  expect(mocks.send).toHaveBeenCalledExactlyOnceWith(phone, "João, continuo à disposição para ajudar.");
  expect(execution).toMatchObject({ status: "WAITING", current_step: 2, follow_up_attempts: 1, follow_up_started_at: started, next_run_at: "2026-12-17T12:00:00.000Z" });
  expect(tables["messages"]?.[0]).toMatchObject({ status: "SENT", idempotency_key: "exec:exec-1:step:ai-1" });
});

it("cancela todos os próximos disparos se houver resposta da mesma conversa", async () => {
  tables["messages"]?.push({ id: "in-1", phone, direction: "IN", created_at: "2026-12-16T11:00:00.000Z" });
  await processExecution(row());
  expect(execution).toMatchObject({ status: "CONVERSING", replied: true, follow_up_cancel_reason: "REPLIED" });
  expect(mocks.generate).not.toHaveBeenCalled();
  expect(mocks.send).not.toHaveBeenCalled();
});

it("resposta de outro número não cancela este contato", async () => {
  tables["messages"]?.push({ id: "other", phone: "5511888888888", direction: "IN", created_at: "2026-12-16T11:00:00.000Z" });
  await processExecution(row());
  expect(mocks.send).toHaveBeenCalledOnce();
});

it("bloqueia resposta recebida durante a geração sem retomar a sequência antiga", async () => {
  mocks.generate.mockImplementation(async () => {
    tables["messages"]?.push({ id: "reply", phone, direction: "IN", created_at: new Date().toISOString() });
    await handleInboundReply(phone, "Pode me ajudar?");
    return "João, posso ajudar?";
  });
  await processExecution(row());
  expect(mocks.send).not.toHaveBeenCalled();
  expect(execution).toMatchObject({ status: "CONVERSING", replied: true, current_step: 0, follow_up_attempts: 0 });
});

it("várias respostas permanecem canceladas", async () => {
  await handleInboundReply(phone, "Oi");
  await handleInboundReply(phone, "Quero saber mais");
  expect(execution).toMatchObject({ replied: true, status: "CONVERSING", follow_up_cancel_reason: "REPLIED" });
  expect(mocks.log.mock.calls.filter((call) => call[0] === "FOLLOW_UP_CANCELLED")).toHaveLength(1);
});

it("automação pausada não executa nem envia", async () => {
  execution["status"] = "PAUSED";
  const result = await runDueExecutions(2);
  expect(result.processed).toBe(0);
  expect(mocks.send).not.toHaveBeenCalled();
});

it("envio já confirmado não é repetido nem regenerado", async () => {
  tables["messages"]?.push({ id: "sent", phone, direction: "OUT", status: "SENT", content: "Mensagem anterior", idempotency_key: "exec:exec-1:step:ai-1", provider_message_id: "already-confirmed" });
  await processExecution(row());
  expect(mocks.generate).not.toHaveBeenCalled();
  expect(mocks.send).not.toHaveBeenCalled();
  expect(execution["current_step"]).toBe(1);
});

it("falha de IA não repete geração automaticamente", async () => {
  execution["status"] = "PENDING";
  mocks.generate.mockRejectedValue(new FollowUpError("Resultado desconhecido"));
  await runDueExecutions(2);
  expect(mocks.generate).toHaveBeenCalledOnce();
  expect(execution["status"]).toBe("FAILED");
  expect(mocks.send).not.toHaveBeenCalled();
});

it("conta tentativa somente após confirmação real do provedor", async () => {
  mocks.send.mockRejectedValue(new Error("Falhou"));
  await expect(processExecution(row())).rejects.toThrow("Falhou");
  expect(execution["follow_up_attempts"]).toBe(0);
});
