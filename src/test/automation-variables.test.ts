import { beforeEach, describe, expect, it, vi } from "vitest";
import { insertAutomationVariable, renderAutomationMessage } from "@/lib/automation-variables";
import { resolveAutomationMessage } from "@/lib/automation-variables.server";

const mocks = vi.hoisted(() => ({ read: vi.fn(), eq: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/db.server", () => ({ getDb: () => ({ from: mocks.from }) }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockReturnValue({ select: () => ({ eq: mocks.eq }) });
  mocks.eq.mockReturnValue({ maybeSingle: mocks.read });
});

describe("variáveis das mensagens de automação", () => {
  it("personaliza o exemplo solicitado com João", () => {
    expect(renderAutomationMessage("Olá, {{nome}}! Sentimos sua falta na Gaviões. Esperamos você de volta!", { name: "João", phone: "11999999999" }))
      .toBe("Olá, João! Sentimos sua falta na Gaviões. Esperamos você de volta!");
  });
  it("substitui todas as ocorrências de nome e telefone", () => {
    expect(renderAutomationMessage("Olá, {{nome}}! {{nome}}, seu número é {{telefone}}.", { name: "João", phone: "11999999999" }))
      .toBe("Olá, João! João, seu número é 11999999999.");
  });
  it("busca somente o lead vinculado pelo identificador", async () => {
    mocks.read.mockResolvedValue({ data: { name: "João", phone: "11999999999" }, error: null });
    expect(await resolveAutomationMessage("{{nome}}: {{telefone}}", "lead-joao", "5511999999999"))
      .toBe("João: 11999999999");
    expect(mocks.from).toHaveBeenCalledWith("leads");
    expect(mocks.eq).toHaveBeenCalledExactlyOnceWith("id", "lead-joao");
  });
  it("relê dados atualizados em cada etapa de envio", async () => {
    mocks.read.mockResolvedValueOnce({ data: { name: "João", phone: "11999999999" }, error: null })
      .mockResolvedValueOnce({ data: { name: "João Silva", phone: "11888888888" }, error: null });
    expect(await resolveAutomationMessage("{{nome}} {{telefone}}", "lead-joao", "5511999999999")).toBe("João 11999999999");
    expect(await resolveAutomationMessage("{{nome}} {{telefone}}", "lead-joao", "5511999999999")).toBe("João Silva 11888888888");
    expect(mocks.read).toHaveBeenCalledTimes(2);
  });
  it("campos vazios recebem alternativas sem variáveis literais", () => {
    expect(renderAutomationMessage("Olá, {{nome}}! Contato: {{telefone}}.", { name: "  ", phone: null }))
      .toBe("Olá, amigo(a)! Contato: seu WhatsApp.");
  });
  it("execuções antigas sem lead usam apenas o telefone da própria execução", async () => {
    expect(await resolveAutomationMessage("{{nome}} {{telefone}}", null, "5511999999999"))
      .toBe("amigo(a) 5511999999999");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("mantém mensagens existentes sem variáveis intactas", async () => {
    expect(await resolveAutomationMessage("Olá! Tudo bem?", "lead-joao", "5511999999999")).toBe("Olá! Tudo bem?");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("não envia dados incorretos quando a leitura falha", async () => {
    mocks.read.mockResolvedValue({ data: null, error: new Error("leitura indisponível") });
    await expect(resolveAutomationMessage("{{nome}}", "lead-joao", "5511999999999")).rejects.toThrow("leitura indisponível");
  });
  it("lead excluído não provoca busca por outro contato", async () => {
    mocks.read.mockResolvedValue({ data: null, error: null });
    expect(await resolveAutomationMessage("{{nome}} {{telefone}}", "lead-excluido", "5511999999999")).toBe("amigo(a) 5511999999999");
    expect(mocks.eq).toHaveBeenCalledExactlyOnceWith("id", "lead-excluido");
  });
  it("insere a variável no cursor ou substitui o trecho selecionado", () => {
    expect(insertAutomationVariable("Olá, !", "{{nome}}", 5, 5)).toEqual({ text: "Olá, {{nome}}!", cursor: 13 });
    expect(insertAutomationVariable("Olá, João!", "{{nome}}", 5, 9)).toEqual({ text: "Olá, {{nome}}!", cursor: 13 });
  });
});