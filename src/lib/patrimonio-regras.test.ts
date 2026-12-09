import { describe, expect, it } from "vitest";
import { equipamentosPatrimonio, nomeResponsavelTi } from "./patrimonio-regras";

describe("Envio ao Patrimônio", () => {
  it("mostra apenas equipamentos com status Enviado ao patrimônio", () => {
    expect(equipamentosPatrimonio([
      { id: "1", status: "Enviado ao patrimônio" },
      { id: "2", status: "Em estoque" },
      { id: "3", status: "Em uso" },
    ])).toEqual([{ id: "1", status: "Enviado ao patrimônio" }]);
  });
  it("usa o nome de quem está conectado no responsável da TI", () => {
    expect(nomeResponsavelTi({ email: "tecnico@example.com", user_metadata: { full_name: "Débora Andrade" } })).toBe("Débora Andrade");
  });
  it("identifica pelo login quando a conta não tem nome cadastrado", () => {
    expect(nomeResponsavelTi({ email: "tecnico@example.com", user_metadata: {} })).toBe("tecnico@example.com");
  });
});