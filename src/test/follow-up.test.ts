import { describe, expect, it } from "vitest";
import { REPLY_WAIT_PRESETS, remainingWait, resumedDeadline, validateFollowUp, waitSeconds } from "@/lib/follow-up";

describe("tempos do follow-up", () => {
  it("oferece 5, 15, 30 minutos e 1, 2, 6, 12, 24 horas", () => {
    expect(REPLY_WAIT_PRESETS).toEqual([300, 900, 1800, 3600, 7200, 21600, 43200, 86400]);
  });
  it("permite tempo personalizado em segundos inteiros", () => {
    expect(waitSeconds(450)).toBe(450);
    expect(() => waitSeconds(0)).toThrow();
    expect(() => waitSeconds(Infinity)).toThrow();
  });
  it("pausa o contador e retoma só os 90 minutos restantes", () => {
    const deadline = "2026-12-16T14:00:00Z";
    const pausedAt = "2026-12-16T12:30:00Z";
    expect(resumedDeadline(deadline, pausedAt, Date.parse("2026-12-17T10:00:00Z"))).toBe("2026-12-17T11:30:00.000Z");
    expect(remainingWait(deadline, pausedAt, Date.parse("2026-12-17T10:00:00Z"))).toBe("1h 30min 0s · pausado");
  });
  it("não permite mensagem duplicada mesmo com pontuação diferente", () => {
    expect(() => validateFollowUp("Olá, João!", ["olá joão"])).toThrow("repetiu");
    expect(validateFollowUp("João, continuo à disposição.", ["Olá, João!"])).toBe("João, continuo à disposição.");
  });
});