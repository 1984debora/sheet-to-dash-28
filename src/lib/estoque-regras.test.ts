import { describe, it, expect } from "vitest";
import { dadosDevolucaoEstoque, disponivelNoEstoque, encontrarLocalEstoqueTI, setorEhTI } from "./estoque-regras";

describe("Subgrupo Estoque da TI", () => {
  it("aparece dentro do setor TI, não nas lojas", () => {
    expect(setorEhTI("TI")).toBe(true);
    expect(setorEhTI("Loja 1")).toBe(false);
  });
  it("lista somente equipamentos disponíveis em estoque", () => {
    expect(["Em uso", "Em estoque", "Em manutenção", "Descartado"].filter(status => disponivelNoEstoque({ status }))).toEqual(["Em estoque"]);
  });
  it("escolhe o local Estoque da TI, e não o estoque de outro setor", () => {
    const locais = [
      { id: "outro", nome: "Estoque", setor_id: "1", setores: { nome: "Almoxarifado" } },
      { id: "sala-ti", nome: "Sala principal", setor_id: "2", setores: { nome: "TI" } },
      { id: "estoque-ti", nome: "Estoque", setor_id: "2", setores: { nome: "TI" } },
    ];
    expect(encontrarLocalEstoqueTI(locais)?.id).toBe("estoque-ti");
  });
  it("não usa outra sala do TI como substituta do Estoque", () => {
    const locais = [
      { id: "sala-ti", nome: "Sala principal", setor_id: "2", setores: { nome: "TI" } },
      { id: "estoque-loja", nome: "Estoque", setor_id: "1", setores: { nome: "Loja 1" } },
    ];
    expect(encontrarLocalEstoqueTI(locais)).toBeUndefined();
  });
  it("ao devolver, limpa o responsável e vincula o equipamento ao Estoque da TI", () => {
    expect(dadosDevolucaoEstoque("estoque-ti")).toEqual({
      status: "Em estoque",
      usuario_responsavel: null,
      localizacao_id: "estoque-ti",
    });
  });
});
