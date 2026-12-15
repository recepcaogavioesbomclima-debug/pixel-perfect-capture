import { afterEach, expect, it, vi } from "vitest";
import { runDueExecutions } from "@/lib/engine.server";

const mocks = vi.hoisted(() => ({ from: vi.fn(), send: vi.fn(), inserted: [] as Record<string, unknown>[] }));
vi.mock("@/lib/db.server", () => ({ getDb: () => ({ from: mocks.from }), log: vi.fn(), normalizePhone: (phone: string) => phone }));
vi.mock("@/lib/active-provider.server", () => ({ ActiveProvider: { sendMessage: mocks.send } }));
vi.mock("@/lib/ai-reply.server", () => ({ decideReply: vi.fn() }));
vi.mock("@/lib/interest.server", () => ({ runPendingInterest: async () => 0 }));

afterEach(() => vi.restoreAllMocks());

it("o worker envia e registra a mensagem personalizada pelo mesmo provedor idempotente", async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  mocks.inserted.length = 0;
  mocks.send.mockResolvedValue({ providerMessageId: "confirmed-123", chatId: "chat-joao", raw: {} });
  mocks.from.mockImplementation((table: string) => {
    let updating = false;
    const filters: Record<string, unknown> = {};
    const result = (single: boolean) => {
      if (table === "automation_executions" && single) return {
        data: updating ? { id: "exec-joao" } : {
          id: "exec-joao", automation_id: "auto-1", lead_id: "lead-joao", phone: "5511999999999",
          status: "PENDING", current_step: 0, attempts: 0, replied: false,
        }, error: null,
      };
      if (table === "automation_steps") return { data: [{ id: "step-1", order_index: 0, type: "SEND_MESSAGE", config: { message: "Olá, {{nome}}! Número: {{telefone}}." } }], error: null };
      if (table === "leads") {
        expect(filters["id"]).toBe("lead-joao");
        return { data: { name: "João", phone: "11999999999" }, error: null };
      }
      return { data: single ? null : [], error: null };
    };
    const query = {
      select: () => query,
      eq: (key: string, value: unknown) => { filters[key] = value; return query; },
      neq: () => query, in: () => query, lte: () => query, not: () => query, order: () => query, limit: () => query,
      update: () => { updating = true; return query; },
      insert: (value: Record<string, unknown>) => { if (table === "messages") mocks.inserted.push(value); return query; },
      maybeSingle: async () => result(true),
      then: (resolve: (value: ReturnType<typeof result>) => unknown) => Promise.resolve(result(false)).then(resolve),
    };
    return query;
  });
  const outcome = await runDueExecutions(1);
  expect(outcome.processed).toBe(1);
  expect(mocks.send).toHaveBeenCalledExactlyOnceWith("5511999999999", "Olá, João! Número: 11999999999.");
  expect(mocks.inserted).toEqual([expect.objectContaining({
    content: "Olá, João! Número: 11999999999.", phone: "5511999999999",
    idempotency_key: "exec:exec-joao:step:step-1", sender: "AUTOMATION",
  })]);
});