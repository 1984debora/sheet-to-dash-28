import { describe, expect, it } from "vitest";
import { unificarNomesUsuarios } from "./nomes-usuarios";

describe("Sugestões de responsáveis e destinatários", () => {
  it("inclui colaboradores cadastrados, responsáveis atuais e nomes de equipamentos anteriores", () => {
    expect(unificarNomesUsuarios(["Ana Souza"], ["Bruno Lima"], ["Carla Dias"]))
      .toEqual(["Ana Souza", "Bruno Lima", "Carla Dias"]);
  });
  it("remove nomes vazios e duplicados preservando acentos", () => {
    expect(unificarNomesUsuarios(["  Débora  Andrade ", "déBORA Andrade", null, "", "   "]))
      .toEqual(["Débora Andrade"]);
  });
});