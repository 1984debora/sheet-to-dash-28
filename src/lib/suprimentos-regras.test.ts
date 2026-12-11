import { describe, it, expect } from "vitest";
import { filtrarSuprimentos, resumoPorTipo, type SuprimentoResumo } from "./suprimentos-regras";

const itens: SuprimentoResumo[] = [
  { id: "1", nome: "Cabo HDMI 2m", categoria: "Cabos", especificacao: "2 metros", quantidade: 5, minimo: 2 },
  { id: "2", nome: "Cabo de rede cat6", categoria: "Cabos", especificacao: null, quantidade: 1, minimo: 3 },
  { id: "3", nome: "Toner HP 12A", categoria: "Impressão", especificacao: "laser", quantidade: 4, minimo: 4 },
  { id: "4", nome: "Mouse óptico", categoria: "Periféricos", especificacao: "usb", quantidade: 10, minimo: 2 },
];

describe("Resumo de suprimentos por tipo", () => {
  it("soma itens, quantidade e aponta quem está abaixo do mínimo", () => {
    expect(resumoPorTipo(itens)).toEqual([
      { categoria: "Cabos", itens: 2, quantidade: 6, baixos: 1 },
      { categoria: "Impressão", itens: 1, quantidade: 4, baixos: 1 },
      { categoria: "Periféricos", itens: 1, quantidade: 10, baixos: 0 },
    ]);
  });
  it("não quebra com estoque vazio", () => {
    expect(resumoPorTipo([])).toEqual([]);
  });
});

describe("Busca de suprimentos", () => {
  it("encontra pelo nome ignorando acentos e maiúsculas", () => {
    expect(filtrarSuprimentos(itens, "IMPRESSAO").map((i) => i.id)).toEqual(["3"]);
  });
  it("encontra pela especificação", () => {
    expect(filtrarSuprimentos(itens, "2 metros").map((i) => i.id)).toEqual(["1"]);
  });
  it("filtra por tipo e mantém a busca ativa", () => {
    expect(filtrarSuprimentos(itens, "cabo", "Cabos").map((i) => i.id)).toEqual(["1", "2"]);
    expect(filtrarSuprimentos(itens, "toner", "Cabos")).toEqual([]);
  });
  it("sem busca devolve todos os itens", () => {
    expect(filtrarSuprimentos(itens, "   ")).toHaveLength(4);
  });
});
