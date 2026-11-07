import { describe, expect, it } from "vitest";
import { autoSendBlockReason } from "@/lib/ai-guard";
describe("trava de envio automático", () => {
  it("bloqueia com atendente", () => expect(autoSendBlockReason({ assigned_to: "x" })).toMatch(/atendente/));
  it("bloqueia pausada", () => expect(autoSendBlockReason({ paused: true })).toMatch(/pausada/));
  it("bloqueia opt-out", () => expect(autoSendBlockReason({ opt_out: true })).not.toBeNull());
  it("descarta resposta de época antiga", () => expect(autoSendBlockReason({ pause_epoch: 2 }, 1)).not.toBeNull());
  it("libera conversa ativa", () => expect(autoSendBlockReason({ pause_epoch: 1 }, 1)).toBeNull());
});
