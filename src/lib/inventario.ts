import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { unificarNomesUsuarios } from "@/lib/nomes-usuarios";

export const STATUS_EQUIP = ["Em uso", "Em estoque", "Em manutenção", "Enviado ao patrimônio", "Descartado",] as const;
export const CATEGORIAS_SETOR = ["Administrativo", "Lojas", "Franquias"] as const;
export const STATUS_MANUT = ["Aberta", "Em andamento", "Concluída"] as const;
export const acessosQuery = (setorId: string) => queryOptions({
  queryKey: ["setor_acessos", setorId],
  queryFn: async () => ok(await supabase.from("setor_acessos")
    .select("id, hostname, usuario, gerente_adm, anydesk, email, ultima_alteracao")
    .eq("setor_id", setorId).order("hostname")),
});
export const TIPOS_MANUT = ["Corretiva interna", "Corretiva externa", "Preventiva", "Upgrade"] as const;

function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export const nomesUsuariosQuery = queryOptions({
  queryKey: ["nomes_usuarios"],
  queryFn: async () => {
    // Paginação evita perder sugestões quando o inventário ultrapassa o limite de linhas.
    async function carregar(fonte: "cadastro" | "equipamentos" | "historico") {
      const nomes: Array<string | null> = [];
      const tamanho = 500;
      for (let inicio = 0; ; inicio += tamanho) {
        const consulta = fonte === "cadastro"
          ? supabase.from("setor_usuarios").select("id, nome").order("id")
          : fonte === "equipamentos"
            ? supabase.from("equipamentos").select("id, usuario_responsavel").order("id")
            : supabase.from("historico_usuarios").select("id, usuario").order("id");
        const resultado = await consulta.range(inicio, inicio + tamanho - 1);
        if (resultado.error) throw new Error(resultado.error.message);
        const linhas = resultado.data ?? [];
        for (const linha of linhas) {
          nomes.push("nome" in linha ? linha.nome : "usuario_responsavel" in linha ? linha.usuario_responsavel : linha.usuario);
        }
        if (linhas.length < tamanho) return nomes;
      }
    }
    return unificarNomesUsuarios(...await Promise.all([
      carregar("cadastro"), carregar("equipamentos"), carregar("historico"),
    ]));
  },
});

export const localizacoesQuery = queryOptions({
  queryKey: ["localizacoes"],
  queryFn: async () =>
    ok(
      await supabase
        .from("localizacoes")
        .select("id, nome, setor_id, setores(nome)")
        .order("nome"),
    ),
});

export const setoresQuery = queryOptions({
  queryKey: ["setores"],
  queryFn: async () =>
    ok(
      await (supabase.from("setores") as any)
        .select("id, nome, categoria, endereco")
        .order("nome")
    ) as Array<{
      id: string;
      nome: string;
      categoria: string;
      endereco: string | null;
    }>,
});

export const setorQuery = (id: string) =>
  queryOptions({
    queryKey: ["setor", id],
    queryFn: async () => {
      const [s, us, apps] = await Promise.all([
        supabase.from("setores").select("*").eq("id", id).single(),
        supabase.from("setor_usuarios").select("*").eq("setor_id", id).order("nome"),
        supabase.from("setor_aplicativos").select("*").eq("setor_id", id).order("nome"),
      ]);
      return { setor: ok(s), usuarios: ok(us), apps: ok(apps) };
    },
  });

export const equipamentosQuery = queryOptions({
  queryKey: ["equipamentos"],
  queryFn: async () =>
    ok(
      await supabase
        .from("equipamentos")
        .select("*, localizacoes(nome, setores(nome))")
        .order("patrimonio"),
    ),
});

export const equipamentoQuery = (id: string) =>
  queryOptions({
    queryKey: ["equipamento", id],
    queryFn: async () => {
      const [e, mov, man, hist] = await Promise.all([
        supabase
          .from("equipamentos")
          .select("*, localizacoes(nome, setores(nome))")
          .eq("id", id)
          .single(),
        supabase
          .from("movimentacoes")
          .select(
            "*, origem:localizacoes!movimentacoes_origem_localizacao_id_fkey(nome, setores(nome)), destino:localizacoes!movimentacoes_destino_localizacao_id_fkey(nome, setores(nome))",
          )
          .eq("equipamento_id", id)
          .order("data", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("manutencoes")
          .select("*")
          .eq("equipamento_id", id)
          .order("data", { ascending: false }),
        supabase
          .from("historico_usuarios")
          .select("*")
          .eq("equipamento_id", id)
          .order("inicio", { ascending: false }),
      ]);
      return { equip: ok(e), movs: ok(mov), mans: ok(man), hist: ok(hist) };
    },
  });

export const manutencoesQuery = queryOptions({
  queryKey: ["manutencoes"],
  queryFn: async () =>
    ok(
      await supabase
        .from("manutencoes")
        .select("*, equipamentos(id, patrimonio, tipo, modelo, status)")
        .order("data", { ascending: false }),
    ),
});

export const movimentacoesQuery = queryOptions({
  queryKey: ["movimentacoes"],
  queryFn: async () =>
    ok(
      await supabase
        .from("movimentacoes")
        .select(
          "*, equipamentos(id, patrimonio, tipo), origem:localizacoes!movimentacoes_origem_localizacao_id_fkey(nome, setores(nome)), destino:localizacoes!movimentacoes_destino_localizacao_id_fkey(nome, setores(nome))",
        )
        .order("data", { ascending: false })
        .order("created_at", { ascending: false }),
    ),
});

type Loc = { nome: string; setores: { nome: string } | null } | null;
export function rotuloLocal(l: Loc) {
  if (!l) return "—";
  return `${l.setores?.nome ?? "?"} · ${l.nome}`;
}

export function fmtData(s: string | null | undefined) {
  if (!s) return "—";
  const d = new Date(s.length === 10 ? `${s}T12:00:00` : s);
  return d.toLocaleDateString("pt-BR");
}

/** Status da garantia relativo a uma data de referência. */
export function statusGarantia(garantiaAte: string | null, hoje = new Date()) {
  if (!garantiaAte) return "sem";
  const fim = new Date(`${garantiaAte}T23:59:59`);
  if (fim < hoje) return "vencida";
  const dias = (fim.getTime() - hoje.getTime()) / 86400000;
  return dias <= 30 ? "vencendo" : "vigente";
}

export const suprimentosQuery = queryOptions({
  queryKey: ["suprimentos"],
  queryFn: async () =>
    ok(await supabase.from("suprimentos").select("*").order("nome")),
});

export const suprimentoMovimentosQuery = queryOptions({
  queryKey: ["suprimento_movimentos"],
  queryFn: async () =>
{
    const r = await supabase
      .from("suprimento_movimentos")
      .select("*, suprimentos(id, nome, categoria), equipamentos(id, patrimonio)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (!r.error) return r.data ?? [];
    // Banco sem a ligação com equipamentos: carrega sem ela para a página não quebrar.
    const r2 = await supabase
      .from("suprimento_movimentos")
      .select("*, suprimentos(id, nome, categoria)")
      .order("created_at", { ascending: false })
      .limit(200);
    return (ok(r2) ?? []).map((m) => ({ ...m, equipamentos: null as { id: string; patrimonio: string } | null }));
  },
});

export const estoqueMovimentosQuery = queryOptions({
  queryKey: ["estoque_movimentos"],
  queryFn: async () =>
    ok(
      await supabase
        .from("estoque_movimentos")
        .select("*, equipamentos(id, patrimonio, tipo, marca, modelo)")
        .order("created_at", { ascending: false })
        .limit(200),
    ),
});
