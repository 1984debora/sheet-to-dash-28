import { nomeDoUsuario } from "@/lib/nome-usuario";

export function equipamentosPatrimonio<T extends { status: string }>(equipamentos: T[]): T[] {
  return equipamentos.filter((e) => e.status === "Enviado ao patrimônio");
}

export function nomeResponsavelTi(usuario: { email?: string; user_metadata: Record<string, unknown> }) {
  return nomeDoUsuario(usuario);
}