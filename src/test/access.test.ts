import { describe, expect, it } from "vitest";

import { requireCrmAccess, requireSlaAdmin, type AccessContext } from "@/lib/access.server";

function contextWithRoles(roles: string[]): AccessContext {
  return {
    userId: "00000000-0000-0000-0000-000000000001",
    supabase: {
      rpc: async (_name: string, args: { _role: string }) => ({ data: roles.includes(args._role), error: null }),
    } as unknown as AccessContext["supabase"],
  };
}

describe("autorização do CRM", () => {
  it("bloqueia dados de clientes para uma conta sem função autorizada", async () => {
    await expect(requireCrmAccess(contextWithRoles([]))).rejects.toThrow("liberado como atendente");
  });

  it("permite dados de clientes para atendente ou gerente", async () => {
    await expect(requireCrmAccess(contextWithRoles(["attendant"]))).resolves.toBeUndefined();
    await expect(requireCrmAccess(contextWithRoles(["admin"]))).resolves.toBeUndefined();
  });

  it("permite alterar prazos somente para gerente", async () => {
    await expect(requireSlaAdmin(contextWithRoles(["attendant"]))).rejects.toThrow("Somente um gerente");
    await expect(requireSlaAdmin(contextWithRoles(["admin"]))).resolves.toBeUndefined();
  });
});
