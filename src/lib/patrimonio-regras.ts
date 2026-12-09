export function equipamentosPatrimonio<T extends { status: string }>(equipamentos: T[]): T[] {
  return equipamentos.filter((e) => e.status === "Enviado ao patrimônio");
}

export function nomeResponsavelTi(usuario: { email?: string; user_metadata: Record<string, unknown> }) {
  for (const chave of ["full_name", "name", "nome"]) {
    const valor = usuario.user_metadata[chave];
    if (typeof valor === "string" && valor.trim()) return valor.trim();
  }
  return usuario.email ?? "";
}