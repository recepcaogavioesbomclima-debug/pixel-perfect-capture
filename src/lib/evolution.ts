/** Validacoes puras da integracao Evolution API, sem acesso a rede ou segredos. */

export function normalizeEvolutionApiUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("Informe a URL completa da Evolution API, começando com https://.");
  }

  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("A URL da Evolution API deve usar HTTPS.");
  }
  if (url.username || url.password) throw new Error("Não coloque usuário ou senha na URL da Evolution API.");

  const blitzDashboard = url.hostname === "dashboard.blitz.cloud" || url.pathname.startsWith("/apps/");
  if (blitzDashboard) {
    throw new Error(
      "Esse é o endereço do painel do Blitz Cloud, não da Evolution API. No Blitz, abra o app Evolution e copie o endereço público do app (ex.: https://evolution.sua-conta.prod.page), sem /apps nem ?tab=logs.",
    );
  }
  if (url.search || url.hash) {
    throw new Error("Use somente o endereço base da Evolution API, sem parâmetros como ?tab=logs.");
  }

  return url.toString().replace(/\/$/, "");
}

/** Mensagem especifica para respostas que nao podem ser tratadas como dados da Evolution. */
export function evolutionResponseError(status: number, contentType: string, text: string): string | null {
  const html = contentType.includes("text/html") || /^\s*<!doctype html|^\s*<html/i.test(text);
  if (html) {
    if (/blitz\.cloud|blitz-html|Sign in to blitz/i.test(text)) {
      return "A URL configurada abriu a autenticação do Blitz Cloud, não a Evolution API. Use o endereço público do app Evolution (ex.: https://evolution.sua-conta.prod.page), sem /apps nem ?tab=logs. Se o endereço já for o do app, libere o acesso para chamadas de API no Blitz em Settings → Access.";
    }
    return "O endereço respondeu uma página HTML em vez da Evolution API. Confira a URL base; ela deve apontar para a API, não para um painel ou tela de login.";
  }
  if (status >= 300 && status < 400) {
    return "A Evolution API redirecionou a chamada. Isso normalmente indica URL incorreta ou login exigido pelo servidor/proxy; o redirecionamento não será seguido.";
  }
  if (status === 401 || status === 403) {
    return `Falha de autenticação (HTTP ${status}). Confira a API Key da Evolution e, no Blitz, se o acesso do app permite chamadas de API com chave.`;
  }
  if (status === 404) {
    return "Recurso não encontrado (HTTP 404). O sistema tentará criar a instância quando ela não existir; se a falha continuar, confira a URL base e se o servidor usa Evolution API v2.";
  }
  if (status === 429) return "A Evolution API atingiu o limite de requisições (HTTP 429). Aguarde e tente novamente.";
  if (status >= 500) return `A Evolution API está indisponível (HTTP ${status}). Verifique se o app está ligado no Blitz Cloud.`;
  if (status < 200 || status >= 300) return `A Evolution API recusou a chamada (HTTP ${status}): ${text.slice(0, 300)}`;
  return null;
}

/** Extrai somente um PNG base64 real; nunca gera ou simula um QR. */
export function extractEvolutionQr(json: any): string | null {
  const value = json?.base64 ?? json?.qrcode?.base64;
  if (typeof value !== "string") return null;
  const match = value.match(/^data:image\/png;base64,(.+)$/s);
  const base64 = (match?.[1] ?? value).replace(/\s/g, "");
  if (base64.length < 100 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null;
  return `data:image/png;base64,${base64}`;
}
