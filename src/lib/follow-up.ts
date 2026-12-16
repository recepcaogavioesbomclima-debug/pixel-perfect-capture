export const REPLY_WAIT_PRESETS = [300, 900, 1800, 3600, 7200, 21600, 43200, 86400] as const;

export function waitSeconds(value: unknown): number {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("Informe um tempo de espera maior que zero.");
  return Math.max(1, Math.round(seconds));
}

export function resumedDeadline(deadline: string, pausedAt: string, now: number): string {
  return new Date(now + Math.max(0, Date.parse(deadline) - Date.parse(pausedAt))).toISOString();
}

export function remainingWait(deadline: string, pausedAt: string | null, now: number): string {
  const seconds = Math.max(0, Math.ceil((Date.parse(deadline) - (pausedAt ? Date.parse(pausedAt) : now)) / 1000));
  if (!seconds) return "Pronto para processar";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours ? `${hours}h ` : ""}${minutes}min ${seconds % 60}s${pausedAt ? " · pausado" : ""}`;
}

export function validateFollowUp(message: string, previous: string[]): string {
  const text = message.trim();
  if (!text || text.length > 1000) throw new Error("A IA retornou uma mensagem vazia ou longa demais.");
  const normalize = (value: string) => value.toLocaleLowerCase("pt-BR").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (previous.some((value) => normalize(value) === normalize(text))) throw new Error("A IA repetiu uma mensagem anterior; follow-up interrompido.");
  return text;
}

export class FollowUpError extends Error {}