/** Nome de exibição do usuário: o nome que ele cadastrou, senão o e-mail. */
export function nomeDoUsuario(usuario: { email?: string | null; user_metadata?: Record<string, unknown> | null }) {
  const meta = usuario.user_metadata ?? {};
  for (const chave of ["full_name", "name", "nome"]) {
    const valor = meta[chave];
    if (typeof valor === "string" && valor.trim()) return valor.trim();
  }
  return usuario.email ?? "";
}
