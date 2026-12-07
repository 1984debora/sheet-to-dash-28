import { usePapel } from "@/hooks/use-papel";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Cartao, Campo, Titulo, Vazio, Pill } from "@/components/inventario";
import { equipamentosQuery, fmtData, localizacoesQuery, setorQuery } from "@/lib/inventario";
import { useQuery } from "@tanstack/react-query";
import { EquipamentoForm } from "@/components/equipamento-form";
import { useServerFn } from "@tanstack/react-start";
import { analisarRiscosSetor } from "@/lib/riscos.functions";
import { gerarRelatorioSetor } from "@/lib/relatorio-setor";
// ✅ Correto:
import { TermoDialog } from "@/components/termo-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EstoqueConteudo } from "./estoque";
import { dadosDevolucaoEstoque, encontrarLocalEstoqueTI, setorEhTI } from "@/lib/estoque-regras";

export const Route = createFileRoute("/_authenticated/setores/$id")({
  head: () => ({ meta: [{ title: "Detalhes do setor | Inventário de TI" }, { name: "description", content: "Equipamentos, usuários, aplicativos e acessos protegidos do setor." }, { property: "og:title", content: "Detalhes do setor | Inventário de TI" }, { property: "og:description", content: "Equipamentos, usuários, aplicativos e acessos protegidos do setor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(setorQuery(params.id)),
      context.queryClient.ensureQueryData(equipamentosQuery),
    ]),
  component: Pagina,
});

const tem = (tipo: string, k: string) => tipo.toLowerCase().includes(k);

const usuarioSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome").max(100),
  email: z.union([z.literal(""), z.string().trim().email("E-mail inválido").max(255)]),
  senha_email: z.string().trim().max(100).optional(), // <-- adicione esta linha
  celular: z.string().trim().max(30),
  computador: z.string().trim().max(100).optional(),
  senha: z.string().trim().max(100).optional(),
  anydesk: z.string().trim().max(50).optional(),
  senha_anydesk: z.string().trim().max(100).optional(),
});


function Secao({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <Cartao className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-bold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </Cartao>
  );
}

function Pagina() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(setorQuery(id));
  const { data: todos } = useSuspenseQuery(equipamentosQuery);
  const qc = useQueryClient();
  const { setor, usuarios, apps } = data;
  const equips = todos.filter((e) => e.localizacoes?.setores?.nome === setor.nome && !(setorEhTI(setor.nome) && e.status === "Em estoque"));
  const impressoras = equips.filter((e) => tem(e.tipo, "impressora") || tem(e.tipo, "multifuncional"));
  const celulares = equips.filter((e) => tem(e.tipo, "celular") || tem(e.tipo, "smartphone"));
  const notebooks = equips.filter((e) => tem(e.tipo, "notebook"));
  const scanners = equips.filter((e) => tem(e.tipo, "scanner") || tem(e.tipo, "escaner") || tem(e.tipo, "escâner"));

  const porTipo = Object.entries(
    equips.reduce<Record<string, number>>((a, e) => ((a[e.tipo] = (a[e.tipo] ?? 0) + 1), a), {}),
  ).sort((a, b) => b[1] - a[1]);
  const porModelo = Object.entries(
    equips.reduce<Record<string, number>>((a, e) => {
      const k = [e.tipo, e.marca, e.modelo].filter(Boolean).join(" · ");
      a[k] = (a[k] ?? 0) + 1;
      return a;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  const atualizar = () => qc.invalidateQueries({ queryKey: ["setor", id] });

  async function salvarSetor(campos: { usa_scanner?: boolean; observacoes?: string | null }) {
    const { error } = await supabase.from("setores").update(campos).eq("id", id);
    if (error) { toast.error(error.message); return; }
    atualizar();
  }

    // Usuários
  const [u, setU] = useState({ nome: "", email: "", senha_email: "", celular: "", computador: "", senha: "", anydesk: "", senha_anydesk: "" });
  const [mostrarSenhas, setMostrarSenhas] = useState<Record<string, boolean>>({});
  const [salvandoUsuario, setSalvandoUsuario] = useState(false);



  async function addUsuario(e: React.FormEvent) {
    e.preventDefault();
    if (salvandoUsuario) return;
    const r = usuarioSchema.safeParse(u);
    if (!r.success) { toast.error(r.error.issues[0]?.message ?? "Dados inválidos"); return; }
    const nomeNormalizado = r.data.nome.trim().toLowerCase();
    if (usuarios.some((user) => user.nome.trim().toLowerCase() === nomeNormalizado)) {
      toast.error(`Já existe um colaborador cadastrado com o nome "${r.data.nome.trim()}" neste setor.`);
      return;
    }
    setSalvandoUsuario(true);
    try {
      const { error } = await supabase.from("setor_usuarios").insert({
        setor_id: id,
        nome: r.data.nome.trim(),
        email: r.data.email || null,
        senha_email: r.data.senha_email || null,
        celular: r.data.celular || null,
        computador: r.data.computador || null,
        senha: r.data.senha || null,
        anydesk: r.data.anydesk || null,
        senha_anydesk: r.data.senha_anydesk || null,
      } as any);
      if (error) { toast.error(error.message); return; }
      setU({ nome: "", email: "", senha_email: "", celular: "", computador: "", senha: "", anydesk: "", senha_anydesk: "" });
      toast.success("Usuário cadastrado com sucesso!");
      atualizar();
    } finally {
      setSalvandoUsuario(false);
    }
  }

  // Aplicativos
  const [a, setA] = useState({ nome: "", versao: "", fornecedor: "", ultima_atualizacao: "" });
  async function addApp(e: React.FormEvent) {
    e.preventDefault();
    if (!a.nome.trim()) { toast.error("Informe o nome do aplicativo"); return; }
    const { error } = await supabase.from("setor_aplicativos").insert({
      setor_id: id,
      nome: a.nome.trim().slice(0, 100),
      versao: a.versao.trim().slice(0, 50) || null,
      fornecedor: a.fornecedor.trim().slice(0, 100) || null,
      ultima_atualizacao: a.ultima_atualizacao || null,
    });
    if (error) { toast.error(error.message); return; }
    setA({ nome: "", versao: "", fornecedor: "", ultima_atualizacao: "" });
    atualizar();
  }
  async function marcarAtualizado(appId: string) {
    const hoje = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("setor_aplicativos").update({ ultima_atualizacao: hoje }).eq("id", appId);
    if (error) { toast.error(error.message); return; }
    atualizar();
  }

  async function remover(tabela: "setor_usuarios" | "setor_aplicativos", rid: string) {
    if (!confirm("Remover este registro?")) return;
    const { error } = await supabase.from(tabela).delete().eq("id", rid);
    if (error) { toast.error(error.message); return; }
    atualizar();
  }

  const { data: locais = [] } = useQuery(localizacoesQuery);
    const localSetor = locais.find((l) => l.setor_id === id)?.id;
    const [novoEquip, setNovoEquip] = useState(false);
    const [novaImp, setNovaImp] = useState(false);
    const [termoEquip, setTermoEquip] = useState<(typeof todos)[number] | null>(null);
    const [edit, setEdit] = useState<{ id: string; nome: string; email: string; senha_email: string; celular: string; computador: string;  senha: string; anydesk: string; senha_anydesk: string } | null>(null);

        async function salvarUsuario() {
    if (!edit) return;
    const r = usuarioSchema.safeParse(edit);
    if (!r.success) { toast.error(r.error.issues[0]?.message ?? "Dados inválidos"); return; }

    // 🔒 Trava: não permite renomear para o nome de outro colaborador já existente neste setor
    const nomeNormalizado = r.data.nome.trim().toLowerCase();
    const jaExiste = usuarios.some((user) => user.id !== edit.id && user.nome.trim().toLowerCase() === nomeNormalizado);
    if (jaExiste) {
      toast.error(`Já existe outro colaborador com o nome "${r.data.nome.trim()}" neste setor.`);
      return;
    }

    const { error } = await supabase.from("setor_usuarios").update({
      nome: r.data.nome.trim(),
      email: r.data.email || null,
      celular: r.data.celular || null,
      computador: r.data.computador || null,
      senha_email: r.data.senha_email || null,
      senha: r.data.senha || null,
      anydesk: r.data.anydesk || null,
      senha_anydesk: r.data.senha_anydesk || null,
    } as any).eq("id", edit.id);

    if (error) { toast.error(error.message); return; }
    setEdit(null);
    toast.success("Usuário atualizado com sucesso!");
    atualizar();
  }

  
  const estoqueDisp = todos.filter((e) => e.status === "Em estoque");
  const [troca, setTroca] = useState<{ id: string; novo: string } | null>(null);

  async function garantirLocalEstoqueTI() {
    const existente = encontrarLocalEstoqueTI(locais);
    if (existente) return existente.id;

    let setorTIId = locais.find((local) => setorEhTI(local.setores?.nome ?? ""))?.setor_id;
    if (!setorTIId) {
      const { data: setores, error } = await supabase.from("setores").select("id, nome");
      if (error) { toast.error(error.message); return null; }
      setorTIId = setores.find((setor) => setorEhTI(setor.nome))?.id;
    }
    if (!setorTIId) {
      toast.error("Cadastre o setor TI antes de devolver equipamentos ao estoque.");
      return null;
    }

    const { data: criado, error } = await supabase.from("localizacoes")
      .insert({ setor_id: setorTIId, nome: "Estoque" })
      .select("id")
      .single();
    if (error) { toast.error(`Não foi possível criar o Estoque da TI: ${error.message}`); return null; }
    await qc.invalidateQueries({ queryKey: ["localizacoes"] });
    return criado.id;
  }

  async function retirar(e: (typeof equips)[number]) {
    if (!confirm(`Retirar ${e.patrimonio} do setor e devolver ao Estoque da TI?`)) return;
    const localEstoqueId = await garantirLocalEstoqueTI();
    if (!localEstoqueId) return;
    const { error } = await supabase.from("equipamentos")
      .update(dadosDevolucaoEstoque(localEstoqueId)).eq("id", e.id);
    if (error) { toast.error(error.message); return; }
    const { error: erroHistorico } = await supabase.from("movimentacoes").insert({
      equipamento_id: e.id,
      origem_localizacao_id: e.localizacao_id,
      destino_localizacao_id: localEstoqueId,
      usuario_anterior: e.usuario_responsavel,
      motivo: "Retirado do setor — devolvido ao Estoque da TI",
    });
    if (erroHistorico) toast.error(`Equipamento movido, mas o histórico não foi gravado: ${erroHistorico.message}`);
    else toast.success("Equipamento devolvido ao Estoque da TI");
    qc.invalidateQueries();
  }

  async function substituir() {
    if (!troca?.novo) { toast.error("Escolha o equipamento do estoque"); return; }
    const antigo = equips.find((e) => e.id === troca.id);
    if (!antigo) return;
    const novo = todos.find((e) => e.id === troca.novo);
    const localEstoqueId = await garantirLocalEstoqueTI();
    if (!localEstoqueId) return;
    const r1 = await supabase.from("equipamentos")
      .update(dadosDevolucaoEstoque(localEstoqueId)).eq("id", antigo.id);
    if (r1.error) { toast.error(r1.error.message); return; }
    const r2 = await supabase.from("equipamentos").update({
      status: "Em uso", usuario_responsavel: antigo.usuario_responsavel, localizacao_id: antigo.localizacao_id,
    }).eq("id", troca.novo);
    if (r2.error) {
      await supabase.from("equipamentos").update({
        status: antigo.status,
        usuario_responsavel: antigo.usuario_responsavel,
        localizacao_id: antigo.localizacao_id,
      }).eq("id", antigo.id);
      toast.error(`A substituição foi cancelada: ${r2.error.message}`);
      return;
    }
    const { error: erroHistorico } = await supabase.from("movimentacoes").insert([
      { equipamento_id: antigo.id, origem_localizacao_id: antigo.localizacao_id, destino_localizacao_id: localEstoqueId,
        usuario_anterior: antigo.usuario_responsavel, motivo: `Substituído por ${novo?.patrimonio ?? ""} — devolvido ao Estoque da TI` },
      { equipamento_id: troca.novo, origem_localizacao_id: novo?.localizacao_id ?? null, destino_localizacao_id: antigo.localizacao_id,
        usuario_novo: antigo.usuario_responsavel, motivo: `Substitui ${antigo.patrimonio}` },
    ]);
    if (erroHistorico) toast.error(`Substituição concluída, mas o histórico não foi gravado: ${erroHistorico.message}`);
    else toast.success("Substituição registrada; equipamento antigo enviado ao Estoque da TI");
    setTroca(null);
    qc.invalidateQueries();
  }

  const [obs, setObs] = useState(setor.observacoes ?? "");
  const analisarFn = useServerFn(analisarRiscosSetor);
  const [analise, setAnalise] = useState("");
  const [analisando, setAnalisando] = useState(false);
  async function analisar() {
    setAnalisando(true);
    try {
      const r = await analisarFn({ data: { setorId: id } });
      setAnalise(r.texto);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro na análise");
    } finally {
      setAnalisando(false);
    }
  }
  const { podeEditar, ehAdmin } = usePapel();
  const th = "px-2 py-1.5 text-left font-mono text-[10px] uppercase text-muted-ink";
  const td = "px-2 py-1.5";
  const x = (fn: () => void) => !ehAdmin ? null : (
    <button onClick={fn} className="text-[11px] text-muted-ink hover:text-crit">×</button>
  );
  return (
    <>
      <Link to="/setores" className="font-mono text-[11px] text-muted-ink hover:text-ink">← setores</Link>
      <Titulo titulo={setor.nome} sub={`${equips.length} equipamentos · ${usuarios.length} usuários · ${apps.length} aplicativos`} />
      {termoEquip && <TermoDialog equip={termoEquip} setor={setor.nome} onClose={() => setTermoEquip(null)} />}

      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => gerarRelatorioSetor(setor.nome, equips, usuarios, apps).catch((e) => toast.error(String(e)))}>Baixar relatório PDF</Button>
        {podeEditar && <Button variant="outline" onClick={() => setNovoEquip(true)}>+ Equipamento neste setor</Button>}
        <Button onClick={analisar} disabled={analisando}>{analisando ? "Analisando…" : "Analisar riscos com IA"}</Button>
      </div>

      {novoEquip && <EquipamentoForm aberto localPadrao={localSetor} onClose={() => setNovoEquip(false)} />}
      {analise && (
        <Cartao className="mb-4 p-4">
          <h2 className="mb-2 text-[14px] font-bold">Riscos e recomendações (IA)</h2>
          <div className="whitespace-pre-wrap text-[12.5px] leading-relaxed">{analise}</div>
        </Cartao>
      )}
      {novaImp && (
        <EquipamentoForm
          aberto
          tipoPadrao="Impressora"
          localPadrao={localSetor}
          onClose={() => setNovaImp(false)}
        />
      )}

      <Tabs defaultValue="equipamentos">
        <TabsList className="mb-4">
          <TabsTrigger value="equipamentos">Equipamentos ({equips.length})</TabsTrigger>
          <TabsTrigger value="usuarios">Usuários e Acessos ({usuarios.length})</TabsTrigger>
          <TabsTrigger value="aplicativos">Aplicativos ({apps.length})</TabsTrigger>
          {setorEhTI(setor.nome) && (
            <TabsTrigger value="estoque">Estoque do TI ({estoqueDisp.length})</TabsTrigger>
          )}
        </TabsList>

        {/* ABA 1: EQUIPAMENTOS */}
        <TabsContent value="equipamentos">
          <Cartao className="mb-4 overflow-x-auto p-4">
            <h2 className="mb-2 text-[14px] font-bold">Lista de equipamentos do setor</h2>
            {equips.length === 0 ? <Vazio texto="Nenhum equipamento neste setor." /> : (
              <table className="w-full text-[12.5px]">
                <thead><tr><th className={th}>Patrimônio</th><th className={th}>Tipo</th><th className={th}>Usuário</th><th className={th}>Status</th><th /></tr></thead>
                <tbody className="divide-y divide-line">
                  {equips.map((e) => (
                    <tr key={e.id}>
                      <td className={td}><Link to="/equipamentos/$id" params={{ id: e.id }} className="font-mono hover:text-brand">{e.patrimonio}</Link></td>
                      <td className={td}>{e.tipo} {[e.marca, e.modelo].filter(Boolean).join(" ")}</td>
                      <td className={td}>{e.usuario_responsavel ?? "—"}</td>
                      <td className={td}><Pill texto={e.status} /></td>
                      <td className={td}>
                        {e.status === "Em estoque" ? null : troca?.id === e.id ? (
                          <div className="flex flex-wrap gap-2">
                            <select className="h-8 rounded-md border border-input bg-transparent px-2 text-[12px]" value={troca.novo} onChange={(ev) => setTroca({ ...troca, novo: ev.target.value })}>
                              <option value="">Escolha do estoque…</option>
                              {estoqueDisp.map((s) => <option key={s.id} value={s.id}>{s.patrimonio} · {s.tipo} {s.modelo ?? ""}</option>)}
                            </select>
                            <Button size="sm" onClick={substituir}>Confirmar</Button>
                            <Button size="sm" variant="ghost" onClick={() => setTroca(null)}>Cancelar</Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => setTermoEquip(e)}>Termo</Button>
                            <Button size="sm" variant="outline" onClick={() => setTroca({ id: e.id, novo: "" })}>Substituir</Button>
                            <Button size="sm" variant="outline" onClick={() => retirar(e)}>Retirar p/ estoque</Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Cartao>

          <div className="grid gap-4 lg:grid-cols-2">
            <Secao titulo="Equipamentos do setor">
              {equips.length === 0 ? <Vazio texto="Nenhum equipamento neste setor." /> : (
                <div className="grid gap-4 sm:grid-cols-2 text-[12.5px]">
                  <div>
                    <p className="mb-1 font-mono text-[10px] uppercase text-muted-ink">Por tipo</p>
                    <ul className="divide-y divide-line">
                      {porTipo.map(([t, n]) => <li key={t} className="flex justify-between py-1"><span>{t}</span><b>{n}</b></li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1 font-mono text-[10px] uppercase text-muted-ink">Por modelo</p>
                    <ul className="divide-y divide-line">
                      {porModelo.map(([t, n]) => <li key={t} className="flex justify-between gap-2 py-1"><span>{t}</span><b>{n}</b></li>)}
                    </ul>
                  </div>
                </div>
              )}
            </Secao>

            <Secao
              titulo={`Impressoras (${impressoras.length})`}
              acao={
                podeEditar && (
                  <Button size="sm" variant="outline" onClick={() => setNovaImp(true)}>
                    + Nova impressora
                  </Button>
                )
              }
            >
              {impressoras.length === 0 ? <Vazio texto="Nenhum equipamento do tipo Impressora neste setor." /> : (
                <table className="w-full text-[12.5px]">
                  <thead><tr><th className={th}>Patrimônio</th><th className={th}>Marca / Modelo</th><th className={th}>Conexão</th><th className={th}>IP</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {impressoras.map((e) => (
                      <tr key={e.id}>
                        <td className={td}><Link to="/equipamentos/$id" params={{ id: e.id }} className="font-mono hover:text-brand">{e.patrimonio}</Link></td>
                        <td className={td}>{[e.marca, e.modelo].filter(Boolean).join(" ") || "—"}</td>
                        <td className={td}>{e.conexao ? <Pill texto={e.conexao} /> : "—"}</td>
                        <td className={`${td} font-mono`}>{e.endereco_ip ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Secao>

            <Secao titulo={`Celulares (${celulares.length})`}>
              {celulares.length === 0 ? <Vazio texto="Nenhum equipamento do tipo Celular neste setor." /> : (
                <table className="w-full text-[12.5px]">
                  <thead><tr><th className={th}>Patrimônio</th><th className={th}>Marca / Modelo</th><th className={th}>Responsável</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {celulares.map((e) => (
                      <tr key={e.id}>
                        <td className={td}><Link to="/equipamentos/$id" params={{ id: e.id }} className="font-mono hover:text-brand">{e.patrimonio}</Link></td>
                        <td className={td}>{[e.marca, e.modelo].filter(Boolean).join(" ") || "—"}</td>
                        <td className={td}>{e.usuario_responsavel ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Secao>
          </div>
        </TabsContent>

        {/* ABA 2: USUÁRIOS E ACESSOS */}
        <TabsContent value="usuarios">
          <Secao titulo={`Usuários e Acessos do setor (${usuarios.length})`}>
            {podeEditar && (
              <form onSubmit={addUsuario} autoComplete="off" className="mb-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-4 border-b border-line pb-4">
                <Input placeholder="Nome *" value={u.nome} onChange={(e) => setU({ ...u, nome: e.target.value })} maxLength={100} required />
                <Input placeholder="E-mail" type="email" autoComplete="off" value={u.email} onChange={(e) => setU({ ...u, email: e.target.value })} maxLength={255} />
                <Input placeholder="Celular corporativo" value={u.celular} onChange={(e) => setU({ ...u, celular: e.target.value })} maxLength={30} />
                <Input placeholder="Computador / Hostname" value={u.computador} onChange={(e) => setU({ ...u, computador: e.target.value })} maxLength={100} />
                <Input placeholder="Senha do e-mail" type="password" autoComplete="new-password" value={u.senha_email} onChange={(e) => setU({ ...u, senha_email: e.target.value })} maxLength={100} />
                <Input placeholder="Senha do Windows" type="password" autoComplete="new-password" value={u.senha} onChange={(e) => setU({ ...u, senha: e.target.value })} maxLength={100} />
                <Input placeholder="ID AnyDesk" value={u.anydesk} onChange={(e) => setU({ ...u, anydesk: e.target.value })} maxLength={50} />
                <Input placeholder="Senha AnyDesk" type="password" autoComplete="new-password" value={u.senha_anydesk} onChange={(e) => setU({ ...u, senha_anydesk: e.target.value })} maxLength={100} />
                <Button type="submit" disabled={salvandoUsuario} className="w-full"> {salvandoUsuario ? "Adicionando..." : "+ Adicionar Usuário"}
                </Button>

              </form>
            )}
            {usuarios.length === 0 ? <Vazio texto="Nenhum usuário cadastrado." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr>
                      <th className={th}>Nome</th>
                      <th className={th}>Contato</th>
                      <th className={th}>Computador</th>
                      <th className={th}>Senha E-mail</th>
                      <th className={th}>Senha Windows</th>
                      <th className={th}>AnyDesk</th>
                      <th className={th}>Senha AnyDesk</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {usuarios.map((x2: any) => (
                      edit?.id === x2.id ? (
                        <tr key={x2.id}>
                          <td className={td}><Input value={edit!.nome} onChange={(e) => setEdit({ ...edit!, nome: e.target.value })} maxLength={100} className="h-7 text-xs" /></td>
                          <td className={td}>
                            <div className="grid gap-1">
                              <Input placeholder="E-mail" value={edit!.email} onChange={(e) => setEdit({ ...edit!, email: e.target.value })} className="h-7 text-xs" />
                              <Input placeholder="Celular" value={edit!.celular} onChange={(e) => setEdit({ ...edit!, celular: e.target.value })} className="h-7 text-xs" />
                            </div>
                          </td>
                          <td className={td}><Input value={edit!.computador} onChange={(e) => setEdit({ ...edit!, computador: e.target.value })} className="h-7 text-xs" /></td>
                          <td className={td}><Input value={edit!.senha_email} onChange={(e) => setEdit({ ...edit!, senha_email: e.target.value })} className="h-7 text-xs" /></td>
                          <td className={td}><Input value={edit!.senha} onChange={(e) => setEdit({ ...edit!, senha: e.target.value })} className="h-7 text-xs" /></td>
                          <td className={td}><Input value={edit!.anydesk} onChange={(e) => setEdit({ ...edit!, anydesk: e.target.value })} className="h-7 text-xs" /></td>
                          <td className={td}><Input value={edit!.senha_anydesk} onChange={(e) => setEdit({ ...edit!, senha_anydesk: e.target.value })} className="h-7 text-xs" /></td>
                          <td className={`${td} whitespace-nowrap`}>
                            <button onClick={salvarUsuario} className="text-[11px] text-brand font-semibold hover:underline">salvar</button>{" "}
                            <button onClick={() => setEdit(null)} className="text-[11px] text-muted-ink">cancelar</button>
                          </td>
                        </tr>
                      ) : (
                        <tr key={x2.id}>
                          <td className={td}><span className="font-semibold">{x2.nome}</span></td>
                          <td className={td}>
                            <div>{x2.email ?? "—"}</div>
                            {x2.celular && <div className="text-[11px] text-muted-ink">{x2.celular}</div>}
                          </td>
                          <td className={`${td} font-mono`}>{x2.computador || "—"}</td>
                          <td className={td}>
                            {x2.senha_email ? (
                              <span
                                className="cursor-pointer font-mono bg-muted px-1.5 py-0.5 rounded text-[11px]"
                                title="Clique para ver/ocultar"
                                onClick={() => setMostrarSenhas(p => ({ ...p, [`se_${x2.id}`]: !p[`se_${x2.id}`] }))}
                              >
                                {mostrarSenhas[`se_${x2.id}`] ? x2.senha_email : "••••••••"}
                              </span>
                            ) : "—"}
                          </td>
                          <td className={td}>
                            {x2.senha ? (
                              <span
                                className="cursor-pointer font-mono bg-muted px-1.5 py-0.5 rounded text-[11px]"
                                title="Clique para ver/ocultar"
                                onClick={() => setMostrarSenhas(p => ({ ...p, [`s_${x2.id}`]: !p[`s_${x2.id}`] }))}
                              >
                                {mostrarSenhas[`s_${x2.id}`] ? x2.senha : "••••••••"}
                              </span>
                            ) : "—"}
                          </td>
                          <td className={`${td} font-mono`}>{x2.anydesk || "—"}</td>
                          <td className={td}>
                            {x2.senha_anydesk ? (
                              <span
                                className="cursor-pointer font-mono bg-muted px-1.5 py-0.5 rounded text-[11px]"
                                title="Clique para ver/ocultar"
                                onClick={() => setMostrarSenhas(p => ({ ...p, [`a_${x2.id}`]: !p[`a_${x2.id}`] }))}
                              >
                                {mostrarSenhas[`a_${x2.id}`] ? x2.senha_anydesk : "••••••••"}
                              </span>
                            ) : "—"}
                          </td>
                          <td className={`${td} whitespace-nowrap`}>
                            <button
                              onClick={() => setEdit({
                                id: x2.id,
                                nome: x2.nome,
                                email: x2.email ?? "",
                                celular: x2.celular ?? "",
                                computador: x2.computador ?? "",
                                senha_email: x2.senha_email ?? "",
                                senha: x2.senha ?? "",
                                anydesk: x2.anydesk ?? "",
                                senha_anydesk: x2.senha_anydesk ?? ""
                              })}
                              className="mr-2 text-[11px] text-brand hover:underline"
                            >
                              editar
                            </button>
                            {x(() => remover("setor_usuarios", x2.id))}
                          </td>
                        </tr>
                      )
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Secao>
        </TabsContent>

        {/* ABA 3: APLICATIVOS */}
        <TabsContent value="aplicativos">
          <Secao titulo={`Aplicativos utilizados (${apps.length})`}>
            <form onSubmit={addApp} className="mb-3 grid gap-2 sm:grid-cols-2">
              <Input placeholder="Aplicativo (ex: Office 365)" value={a.nome} onChange={(e) => setA({ ...a, nome: e.target.value })} maxLength={100} />
              <Input placeholder="Versão" value={a.versao} onChange={(e) => setA({ ...a, versao: e.target.value })} maxLength={50} />
              <Input placeholder="Fornecedor" value={a.fornecedor} onChange={(e) => setA({ ...a, fornecedor: e.target.value })} maxLength={100} />
              <div className="flex gap-2">
                <Input type="date" title="Última atualização" value={a.ultima_atualizacao} onChange={(e) => setA({ ...a, ultima_atualizacao: e.target.value })} />
                <Button type="submit">Adicionar</Button>
              </div>
            </form>
            {apps.length === 0 ? <Vazio texto="Nenhum aplicativo cadastrado." /> : (
              <table className="w-full text-[12.5px]">
                <thead><tr><th className={th}>Aplicativo</th><th className={th}>Versão</th><th className={th}>Fornecedor</th><th className={th}>Última atualiz.</th><th /></tr></thead>
                <tbody className="divide-y divide-line">
                  {apps.map((ap) => {
                    const dias = ap.ultima_atualizacao ? (Date.now() - new Date(`${ap.ultima_atualizacao}T12:00:00`).getTime()) / 86400000 : Infinity;
                    return (
                      <tr key={ap.id}>
                        <td className={td}>{ap.nome}</td>
                        <td className={td}>{ap.versao ?? "—"}</td>
                        <td className={td}>{ap.fornecedor ?? "—"}</td>
                        <td className={`${td} ${dias > 90 ? "text-crit" : ""}`}>
                          {fmtData(ap.ultima_atualizacao)}
                          <button onClick={() => marcarAtualizado(ap.id)} className="ml-2 text-[11px] text-brand hover:underline">atualizado hoje</button>
                        </td>
                        <td className={td}>{x(() => remover("setor_aplicativos", ap.id))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            <p className="mt-2 text-[11px] text-muted-ink">Datas em vermelho: sem atualização há mais de 90 dias.</p>
          </Secao>
        </TabsContent>

        {/* ABA EXTRA: ESTOQUE (SE FOR TI) */}
        {setorEhTI(setor.nome) && (
          <TabsContent value="estoque">
            <EstoqueConteudo localPadrao={localSetor} />
          </TabsContent>
        )}
      </Tabs>
    </>
  );
}

  