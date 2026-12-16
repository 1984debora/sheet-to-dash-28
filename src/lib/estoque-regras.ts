export function setorEhTI(nome: string) {
  return /^(ti|t\.?\s*i\.?|tecnologia da informa[cç][aã]o|inform[aá]tica)$/i.test(nome.trim());
}
export function disponivelNoEstoque(equip: { status: string }) {
  return equip.status === "Em estoque";
}

export type LocalEstoque = {
  id: string;
  nome: string;
  setor_id: string;
  setores: { nome: string } | null;
};

/** Localiza somente o destino "Estoque" dentro do setor TI. */
export function encontrarLocalEstoqueTI(locais: LocalEstoque[]) {
  return locais.find(
    (local) =>
      setorEhTI(local.setores?.nome ?? "") &&
      local.nome.trim().toLocaleLowerCase("pt-BR") === "estoque",
  );
}

export function dadosDevolucaoEstoque(localEstoqueId: string) {
  return {
    status: "Em estoque",
    usuario_responsavel: null,
    localizacao_id: localEstoqueId,
  } as const;
}
