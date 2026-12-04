/** Unifica nomes cadastrados e históricos sem restringir a digitação livre. */
export function unificarNomesUsuarios(...fontes: ReadonlyArray<ReadonlyArray<string | null | undefined>>): string[] {
  const nomes = new Map<string, string>();
  for (const fonte of fontes) {
    for (const valor of fonte) {
      const nome = valor?.trim().replace(/\s+/g, " ");
      if (!nome) continue;
      const chave = nome.normalize("NFC").toLocaleLowerCase("pt-BR");
      if (!nomes.has(chave)) nomes.set(chave, nome);
    }
  }
  return [...nomes.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}