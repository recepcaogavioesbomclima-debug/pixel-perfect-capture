import { getDb } from "./db.server";
import { renderAutomationMessage } from "./automation-variables";

/** Read by the execution's lead ID on every step, never by another contact's phone. */
export async function resolveAutomationMessage(template: string, leadId: string | null, executionPhone: string) {
  if (!/\{\{\s*(nome|telefone)\s*\}\}/.test(template)) return template;
  if (!leadId) return renderAutomationMessage(template, { phone: executionPhone });
  const { data: lead, error } = await getDb().from("leads").select("name, phone").eq("id", leadId).maybeSingle();
  if (error) throw error;
  return renderAutomationMessage(template, lead ?? { phone: executionPhone });
}