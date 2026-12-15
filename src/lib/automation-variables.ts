export const AUTOMATION_VARIABLES = [
  { key: "nome", label: "Nome do contato", token: "{{nome}}" },
  { key: "telefone", label: "Número de telefone", token: "{{telefone}}" },
] as const;

export interface AutomationLeadData {
  name?: string | null;
  phone?: string | null;
}

/** Single-pass substitution: values never become new template instructions. */
export function renderAutomationMessage(template: string, lead: AutomationLeadData): string {
  return template.replace(/\{\{\s*(nome|telefone)\s*\}\}/g, (_, key: string) =>
    key === "nome" ? lead.name?.trim() || "amigo(a)" : lead.phone?.trim() || "seu WhatsApp",
  );
}

export function insertAutomationVariable(text: string, token: string, start: number, end: number) {
  return { text: text.slice(0, start) + token + text.slice(end), cursor: start + token.length };
}