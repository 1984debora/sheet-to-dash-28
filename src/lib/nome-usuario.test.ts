import { describe, expect, it } from "vitest";
import { nomeDoUsuario } from "./nome-usuario";

describe("Nome de exibição do usuário", () => {
  it("mostra o nome cadastrado, sem espaços sobrando", () => {
    expect(nomeDoUsuario({ email: "d@oticasgassi.com.br", user_metadata: { full_name: " Débora Andrade " } })).toBe("Débora Andrade");
  });
  it("cai para o e-mail quando a conta ainda não tem nome", () => {
    expect(nomeDoUsuario({ email: "d@oticasgassi.com.br", user_metadata: {} })).toBe("d@oticasgassi.com.br");
  });
});
