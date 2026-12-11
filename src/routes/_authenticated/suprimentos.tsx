import { usePapel } from "@/hooks/use-papel";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Cartao, Campo, Titulo, Vazio, selectCls } from "@/components/inventario";
import { setoresQuery, equipamentosQuery, suprimentosQuery, suprimentoMovimentosQuery } from "@/lib/inventario";
import { filtrarSuprimentos, resumoPorTipo } from "@/lib/suprimentos-regras";

export const Route = createFileRoute("/_authenticated/suprimentos")({
  head: () => ({ meta: [{ title: "Suprimentos | Inventário de TI" }, { name: "description", content: "Controle de suprimentos de TI: quantidades, mínimos, entradas e saídas." }, { property: "og:title", content: "Suprimentos | Inventário de TI" }, { property: "og:description", content: "Controle de suprimentos de TI: quantidades, mínimos, entradas e saídas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(suprimentosQuery),
      context.queryClient.ensureQueryData(suprimentoMovimentosQuery),
    ]),
  component: SuprimentosConteudo,
});

const CATEGORIAS = ["Cabos", "Periféricos", "Impressão", "Rede", "Peças", "Outros"] as const;

export function SuprimentosConteudo() {
  const { data: itens } = useSuspenseQuery(suprimentosQuery);
  const { data: movs } = useSuspenseQuery(suprimentoMovimentosQuery);
  const qc = useQueryClient();
  const { data: equips = [] } = useQuery(equipamentosQuery);
  const { data: setores = [] } = useQuery(setoresQuery);

  const [novo, setNovo] = useState(false);
  const { podeEditar, ehAdmin } = usePapel();
  const [form, setForm] = useState({ nome: "", categoria: CATEGORIAS[0] as string, especificacao: "", quantidade: "0", minimo: "1" });
  const [mov, setMov] = useState<{ id: string; tipo: "Entrada" | "Saída"; quantidade: string; destino: string; patrimonio: string } | null>(null);
  const [busca, setBusca] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("");

  const baixos = itens.filter((i) => i.quantidade <= i.minimo);
  const resumo = resumoPorTipo(itens);
  const filtrados = filtrarSuprimentos(itens, busca, tipoFiltro);
  const buscando = busca.trim() !== "" || tipoFiltro !== "";

  async function salvarNovo() {
    if (!form.nome.trim()) { toast.error("Informe o nome do suprimento"); return; }
    const { error } = await supabase.from("suprimentos").insert({
      nome: form.nome.trim().slice(0, 100),
      categoria: form.categoria,
      especificacao: form.especificacao.trim() || null,
      quantidade: Math.max(0, Number(form.quantidade) || 0),
      minimo: Math.max(0, Number(form.minimo) || 0),
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Suprimento cadastrado");
    setNovo(false);
    setForm({ nome: "", categoria: CATEGORIAS[0], especificacao: "", quantidade: "0", minimo: "1" });
    qc.invalidateQueries();
  }

  async function excluir(i: { id: string; nome: string }) {
    if (!window.confirm(`Excluir "${i.nome}"? O histórico de movimentações deste item também será apagado.`)) return;
    const { error: errMovs } = await supabase.from("suprimento_movimentos").delete().eq("suprimento_id", i.id);
    if (errMovs) { toast.error(errMovs.message); return; }
    const { error } = await supabase.from("suprimentos").delete().eq("id", i.id);
    if (error) { toast.error(error.message); return; }
    if (mov?.id === i.id) setMov(null);
    toast.success("Item excluído");
    qc.invalidateQueries();
  }

  async function confirmarMov() {
    if (!mov) return;
    const qtd = Number(mov.quantidade);
    if (!qtd || qtd <= 0) { toast.error("Informe uma quantidade válida"); return; }
    const item = itens.find((i) => i.id === mov.id);
    if (!item) return;
    if (mov.tipo === "Saída" && qtd > item.quantidade) { toast.error("Quantidade maior que o disponível"); return; }
    if (mov.tipo === "Saída" && !mov.destino.trim()) { toast.error("Informe o destino da saída"); return; }

    let equipamento_id: string | null = null;
    if (mov.tipo === "Saída" && mov.patrimonio.trim()) {
      const eq = equips.find((e) => e.patrimonio.toLowerCase() === mov.patrimonio.trim().toLowerCase());
      if (!eq) { toast.error("Patrimônio não encontrado"); return; }
      equipamento_id = eq.id;
    }
    const { error: errMov } = await supabase.from("suprimento_movimentos").insert({
      suprimento_id: mov.id,
      tipo: mov.tipo,
      quantidade: qtd,
      destino: mov.tipo === "Saída" ? mov.destino.trim().slice(0, 100) : null,
      equipamento_id,
    });
    if (errMov) { toast.error(errMov.message); return; }
    toast.success(`${mov.tipo} registrada`);
    setMov(null);
    qc.invalidateQueries();
  }

  const th = "px-3 py-2 text-left font-mono text-[10px] uppercase text-muted-ink";
  const td = "px-3 py-2";

  return (
    <>
      <Titulo
        titulo="Suprimentos"
        sub={`${itens.length} itens cadastrados · ${baixos.length} abaixo do mínimo`}
        acao={podeEditar && <Button onClick={() => setNovo(true)}>+ Cadastrar suprimento</Button>}
      />

      {novo && (
        <Cartao className="mb-4 p-4">
          <h2 className="mb-3 text-[14px] font-bold">Novo suprimento</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Campo label="Nome">
              <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} maxLength={100} />
            </Campo>
            <Campo label="Categoria">
              <select className={selectCls} value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Campo>
            <Campo label="Especificação (opcional)">
              <Input value={form.especificacao} onChange={(e) => setForm({ ...form, especificacao: e.target.value })} maxLength={200} />
            </Campo>
            <Campo label="Quantidade inicial">
              <Input type="number" min={0} value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: e.target.value })} />
            </Campo>
            <Campo label="Estoque mínimo">
              <Input type="number" min={0} value={form.minimo} onChange={(e) => setForm({ ...form, minimo: e.target.value })} />
            </Campo>
          </div>
          <div className="mt-3 flex gap-2">
            <Button onClick={salvarNovo}>Salvar</Button>
            <Button variant="ghost" onClick={() => setNovo(false)}>Cancelar</Button>
          </div>
        </Cartao>
      )}

      {baixos.length > 0 && (
        <Cartao className="mb-4 p-4">
          <h2 className="mb-2 text-[14px] font-bold text-warn">Abaixo do estoque mínimo</h2>
          <ul className="divide-y divide-line text-[12.5px]">
            {baixos.map((i) => (
              <li key={i.id} className="flex justify-between py-1">
                <span>{i.nome}</span>
                <span><b>{i.quantidade}</b> em estoque · mínimo {i.minimo}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      <div className="mb-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Cartao className="p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[14px] font-bold">Resumo por tipo de item</h2>
            {tipoFiltro && (
              <button type="button" onClick={() => setTipoFiltro("")} className="font-mono text-[11px] text-brand hover:underline">
                limpar filtro de tipo
              </button>
            )}
          </div>
          {resumo.length === 0 ? <Vazio texto="Nenhum suprimento cadastrado." /> : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {resumo.map((r) => (
                <button
                  key={r.categoria}
                  type="button"
                  aria-pressed={tipoFiltro === r.categoria}
                  onClick={() => setTipoFiltro(tipoFiltro === r.categoria ? "" : r.categoria)}
                  className={`rounded-lg border p-2.5 text-left transition-colors hover:bg-soft ${
                    tipoFiltro === r.categoria ? "border-brand bg-soft" : "border-line"
                  }`}
                >
                  <span className="block text-[12.5px] font-semibold">{r.categoria}</span>
                  <span className="block font-mono text-[11px] text-muted-ink">
                    {r.itens} {r.itens === 1 ? "item" : "itens"} · {r.quantidade} em estoque
                  </span>
                  {r.baixos > 0 && (
                    <span className="mt-1 block font-mono text-[11px] font-semibold text-warn">
                      {r.baixos} abaixo do mínimo
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </Cartao>

        <Cartao className="p-4">
          <h2 className="mb-2 text-[14px] font-bold">Buscar item</h2>
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, especificação ou tipo"
            aria-label="Buscar suprimento"
          />
          <p className="mt-2 font-mono text-[11px] text-muted-ink">
            {filtrados.length} de {itens.length} {itens.length === 1 ? "item" : "itens"}
            {tipoFiltro ? ` · tipo: ${tipoFiltro}` : ""}
          </p>
          {buscando && (
            <Button
              size="sm"
              variant="ghost"
              className="mt-1"
              onClick={() => { setBusca(""); setTipoFiltro(""); }}
            >
              Limpar busca
            </Button>
          )}
        </Cartao>
      </div>

      <Cartao className="mb-4">
        <h2 className="px-4 pt-4 text-[14px] font-bold">Itens</h2>
        {filtrados.length === 0 ? <Vazio texto={itens.length === 0 ? "Nenhum suprimento cadastrado." : "Nenhum item encontrado para esta busca."} /> : (
          <table className="w-full text-[12.5px]">
            <thead><tr><th className={th}>Nome</th><th className={th}>Categoria</th><th className={th}>Especificação</th><th className={th}>Quantidade</th><th className={th}>Mínimo</th><th /></tr></thead>
            <tbody className="divide-y divide-line">
              {filtrados.map((i) => (
                <tr key={i.id}>
                  <td className={`${td} font-medium`}>{i.nome}</td>
                  <td className={td}>{i.categoria}</td>
                  <td className={td}>{i.especificacao ?? "—"}</td>
                  <td className={td}>
                    <b className={i.quantidade <= i.minimo ? "text-warn" : ""}>{i.quantidade}</b>
                  </td>
                  <td className={td}>{i.minimo}</td>
                  <td className={td}>
                    {mov?.id === i.id ? (
                      <div className="flex flex-wrap items-end gap-2">
                        <Campo label="Tipo">
                          <select className={selectCls} value={mov.tipo} onChange={(e) => setMov({ ...mov, tipo: e.target.value as "Entrada" | "Saída" })}>
                            <option value="Entrada">Entrada</option>
                            <option value="Saída">Saída</option>
                          </select>
                        </Campo>
                        <Campo label="Quantidade">
                          <Input type="number" min={1} value={mov.quantidade} onChange={(e) => setMov({ ...mov, quantidade: e.target.value })} />
                        </Campo>
                        {mov.tipo === "Saída" && (
                          <Campo label="Setor / destino">
                            <Input list="setores-sup" placeholder="Setor ou loja" value={mov.destino} onChange={(e) => setMov({ ...mov, destino: e.target.value })} maxLength={100} />
                          </Campo>
                        )}
                        {mov.tipo === "Saída" && (
                          <Campo label="Patrimônio (opcional)">
                            <Input list="patrimonios-sup" value={mov.patrimonio} onChange={(e) => setMov({ ...mov, patrimonio: e.target.value })} maxLength={50} placeholder="ex: 20450" />
                          </Campo>
                        )}
                        <Button size="sm" onClick={confirmarMov}>Confirmar</Button>
                        <Button size="sm" variant="ghost" onClick={() => setMov(null)}>Cancelar</Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => setMov({ id: i.id, tipo: "Saída", quantidade: "1", destino: "", patrimonio: "" })}>Movimentar</Button>
                        {ehAdmin && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => excluir(i)}>Excluir</Button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Cartao>

      <datalist id="setores-sup">{setores.map((s) => <option key={s.id} value={s.nome} />)}</datalist>
      <datalist id="patrimonios-sup">{equips.map((e) => <option key={e.id} value={e.patrimonio}>{[e.tipo, e.modelo].filter(Boolean).join(" ")}</option>)}</datalist>
      <Cartao>
        <h2 className="px-4 pt-4 text-[14px] font-bold">Histórico de movimentações</h2>
        {movs.length === 0 ? <Vazio texto="Nenhuma movimentação ainda." /> : (
          <table className="w-full text-[12.5px]">
            <thead><tr><th className={th}>Data</th><th className={th}>Tipo</th><th className={th}>Item</th><th className={th}>Quantidade</th><th className={th}>Setor / destino</th><th className={th}>Patrimônio</th></tr></thead>
            <tbody className="divide-y divide-line">
              {movs.map((m) => (
                <tr key={m.id}>
                  <td className={`${td} font-mono`}>{new Date(m.created_at).toLocaleString("pt-BR")}</td>
                  <td className={td}><span className={m.tipo === "Entrada" ? "font-semibold text-ok" : "font-semibold text-warn"}>{m.tipo}</span></td>
                  <td className={td}>{m.suprimentos?.nome ?? "—"}</td>
                  <td className={td}>{m.quantidade}</td>
                  <td className={td}>{m.destino ?? "—"}</td>
                  <td className={`${td} font-mono`}>{m.equipamentos?.patrimonio ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Cartao>
    </>
  );
}
