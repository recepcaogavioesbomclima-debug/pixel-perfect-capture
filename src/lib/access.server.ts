import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export interface AccessContext {
  supabase: SupabaseClient<Database>;
  userId: string;
}

async function hasRole(context: AccessContext, role: "admin" | "attendant") {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: role });
  if (error) throw new Error("Não foi possível validar seu acesso.");
  return Boolean(data);
}

/** Toda leitura privilegiada de dados do CRM passa por esta verificação. */
export async function requireCrmAccess(context: AccessContext) {
  const [attendant, admin] = await Promise.all([hasRole(context, "attendant"), hasRole(context, "admin")]);
  if (!attendant && !admin) throw new Error("Seu usuário precisa ser liberado como atendente por um gerente.");
}

/** Configurações globais de prazo são exclusivas de gerentes. */
export async function requireSlaAdmin(context: AccessContext) {
  if (!(await hasRole(context, "admin"))) throw new Error("Somente um gerente pode alterar os prazos.");
}
