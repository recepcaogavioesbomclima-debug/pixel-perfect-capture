import { afterEach, describe, expect, it, vi } from "vitest";

import { evolutionResponseError, extractEvolutionQr, normalizeEvolutionApiUrl } from "@/lib/evolution";
import { createEvolutionProvider } from "@/lib/evolution-provider.server";

const config = { api_url: "https://evolution.conta.prod.page", api_key: "secret", instance_name: "gavioes-bom-clima", enabled: true };
const png = `data:image/png;base64,${"A".repeat(200)}`;

afterEach(() => vi.unstubAllGlobals());

describe("configuração da Evolution", () => {
  it("rejeita o link do painel de logs do Blitz", () => {
    expect(() => normalizeEvolutionApiUrl("https://dashboard.blitz.cloud/apps/af7378ef?tab=logs")).toThrow(/endereço do painel do Blitz Cloud/);
  });
  it("normaliza o endereço público sem alterar sua pasta", () => {
    expect(normalizeEvolutionApiUrl("https://evolution.conta.prod.page/")).toBe("https://evolution.conta.prod.page");
  });
});

describe("respostas inválidas e QR real", () => {
  it("identifica HTML de login do Blitz mesmo com HTTP 200", () => {
    expect(evolutionResponseError(200, "text/html", '<html class="blitz-html"><title>Sign in to blitz.cloud</title>')).toMatch(/autenticação do Blitz Cloud/);
  });
  it("explica 401, 404, redirecionamento e indisponibilidade", () => {
    expect(evolutionResponseError(401, "application/json", "{}" )).toMatch(/Falha de autenticação/);
    expect(evolutionResponseError(404, "application/json", "{}" )).toMatch(/tentará criar a instância/);
    expect(evolutionResponseError(302, "text/plain", "" )).toMatch(/redirecionou/);
    expect(evolutionResponseError(503, "application/json", "{}" )).toMatch(/indisponível/);
  });
  it("aceita apenas base64 de imagem, nunca HTML", () => {
    expect(extractEvolutionQr({ base64: png })).toBe(png);
    expect(extractEvolutionQr({ base64: "<html>login</html>" })).toBeNull();
    expect(extractEvolutionQr({ instance: { state: "close" } })).toBeNull();
  });
});

describe("chamadas à Evolution", () => {
  it("interrompe no HTML antes de pedir o QR", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("<!doctype html><title>Sign in to blitz.cloud</title>", { status: 200, headers: { "content-type": "text/html" } }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(createEvolutionProvider(config).getQRCode()).rejects.toThrow(/autenticação do Blitz Cloud/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("recupera a instância e devolve o QR recebido", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ instance: { state: "close" } }))
      .mockResolvedValueOnce(Response.json({ base64: png }));
    vi.stubGlobal("fetch", fetchMock);
    const qr = await createEvolutionProvider(config).getQRCode();
    expect(qr.dataUrl).toBe(png);
    expect(fetchMock.mock.calls.map((call) => new URL(String(call[0])).pathname)).toEqual([
      "/instance/connectionState/gavioes-bom-clima",
      "/instance/connect/gavioes-bom-clima",
    ]);
  });

  it("cria a instância somente quando ela não existe", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("{}", { status: 404, headers: { "content-type": "application/json" } }))
      .mockResolvedValueOnce(Response.json({ instance: { instanceName: "gavioes-bom-clima" } }))
      .mockResolvedValueOnce(Response.json({ base64: png }));
    vi.stubGlobal("fetch", fetchMock);
    await createEvolutionProvider(config).getQRCode();
    expect(fetchMock.mock.calls.map((call) => new URL(String(call[0])).pathname)).toEqual([
      "/instance/connectionState/gavioes-bom-clima",
      "/instance/create",
      "/instance/connect/gavioes-bom-clima",
    ]);
  });

  it("rejeita JSON de conexão sem QR", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ instance: { state: "close" } }))
      .mockResolvedValueOnce(Response.json({ instance: { state: "connecting" } }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(createEvolutionProvider(config).getQRCode()).rejects.toThrow(/não devolveu um QR Code/);
  });
});
