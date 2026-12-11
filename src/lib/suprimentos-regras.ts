export type SuprimentoResumo = {
  id: string;
  nome: string;
  categoria: string;
  especificacao: string | null;
  quantidade: number;
  minimo: number;
};

export type ResumoTipo = {
  categoria: string;
  itens: number;
  quantidade: number;
  baixos: number;
};

function semAcento(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Quantos itens, quanto em estoque e quantos abaixo do mínimo existem em cada tipo. */
export function resumoPorTipo(itens: SuprimentoResumo[]): ResumoTipo[] {
  const porTipo = new Map<string, ResumoTipo>();
  for (const item of itens) {
    const atual = porTipo.get(item.categoria) ?? {
      categoria: item.categoria,
      itens: 0,
      quantidade: 0,
      baixos: 0,
    };
    atual.itens += 1;
    atual.quantidade += item.quantidade;
    if (item.quantidade <= item.minimo) atual.baixos += 1;
    porTipo.set(item.categoria, atual);
  }
  return [...porTipo.values()].sort((a, b) => b.itens - a.itens || a.categoria.localeCompare(b.categoria, "pt-BR"));
}

/** Busca por nome, especificação ou tipo; `tipo` vazio mantém todos os tipos. */
export function filtrarSuprimentos(
  itens: SuprimentoResumo[],
  busca: string,
  tipo = "",
): SuprimentoResumo[] {
  const termo = semAcento(busca.trim());
  return itens.filter((item) => {
    if (tipo && item.categoria !== tipo) return false;
    if (!termo) return true;
    return [item.nome, item.categoria, item.especificacao ?? ""].some((campo) =>
      semAcento(campo).includes(termo),
    );
  });
}
