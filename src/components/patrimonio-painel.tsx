import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { FileDown, Save } from "lucide-react";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { equipamentosQuery, rotuloLocal } from "@/lib/inventario";
import { equipamentosPatrimonio } from "@/lib/patrimonio-regras";
import { identificarResponsavelTi } from "@/lib/responsavel-ti";
import { baixarTermoPatrimonio } from "@/lib/termo-patrimonio";
import { usePapel } from "@/hooks/use-papel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Campo, Vazio } from "@/components/inventario";

function MotivoPatrimonio({ equip, podeEditar }: { equip: Tables<"equipamentos">; podeEditar: boolean }) {
  const qc = useQueryClient();
  const [motivo, setMotivo] = useState(equip.motivo_patrimonio ?? "");
  const [salvando, setSalvando] = useState(false);
  async function salvar() {
    setSalvando(true);
    try {
      const { error } = await supabase.from("equipamentos").update({ motivo_patrimonio: motivo.trim() || null }).eq("id", equip.id);
      if (error) throw error;
      await Promise.all([qc.invalidateQueries({ queryKey: ["equipamentos"] }), qc.invalidateQueries({ queryKey: ["equipamento", equip.id] })]);
      toast.success("Motivo salvo");
    } catch { toast.error("Não foi possível salvar o motivo"); }
    finally { setSalvando(false); }
  }
  if (!podeEditar) return <span>{equip.motivo_patrimonio || "—"}</span>;
  return <div className="flex min-w-64 items-start gap-2">
    <Textarea aria-label={`Motivo do envio de ${equip.patrimonio}`} value={motivo} maxLength={1000} onChange={(e) => setMotivo(e.target.value)} className="min-h-16 text-xs" />
    <Button size="icon" variant="outline" title="Salvar motivo" aria-label={`Salvar motivo de ${equip.patrimonio}`} disabled={salvando || motivo === (equip.motivo_patrimonio ?? "")} onClick={salvar}><Save className="size-4" /></Button>
  </div>;
}

export function PatrimonioPainel() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(equipamentosQuery);
  const { podeEditar } = usePapel();
  const [busca, setBusca] = useState("");
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [aberto, setAberto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dados, setDados] = useState({ empresa: "Óticas Gassi", destino: "Patrimônio", data: new Date().toLocaleDateString("en-CA") });
  const itens = equipamentosPatrimonio(data);
  const filtrados = itens.filter((e) => [e.patrimonio, e.numero_serie, e.tipo, e.modelo, e.motivo_patrimonio, e.localizacoes?.setores?.nome].some((v) => v?.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR"))));
  const escolhidos = itens.filter((e) => selecionados.includes(e.id));
  const todos = filtrados.length > 0 && filtrados.every((e) => selecionados.includes(e.id));
  async function gerar() {
    setBusy(true);
    try {
      const atuais = equipamentosPatrimonio(await qc.fetchQuery(equipamentosQuery)).filter((e) => selecionados.includes(e.id));
      if (atuais.length !== escolhidos.length || !atuais.length) throw new Error("A situação de um equipamento mudou. Confira a seleção.");
      const comResponsavel = await identificarResponsavelTi(dados);
      await baixarTermoPatrimonio(atuais, comResponsavel);
      if (podeEditar) {
        const { error } = await supabase.from("equipamentos")
          .update({ enviado_patrimonio_em: new Date().toISOString(), enviado_patrimonio_por: comResponsavel.responsavelTi })
          .in("id", atuais.map((e) => e.id));
        if (error) throw new Error("Termo baixado, mas não foi possível registrar o envio.");
        await qc.invalidateQueries({ queryKey: ["equipamentos"] });
      }
      setSelecionados([]);
      setAberto(false);
      toast.success("Termo de envio ao Patrimônio baixado");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível gerar o termo"); }
    finally { setBusy(false); }
  }
  return <section>
    <div className="flex flex-wrap items-center gap-3 border-y border-line py-3">
      <Input aria-label="Buscar enviados ao Patrimônio" placeholder="Buscar patrimônio, modelo, motivo…" value={busca} onChange={(e) => setBusca(e.target.value)} className="sm:max-w-80" />
      <Button disabled={!escolhidos.length} onClick={() => setAberto(true)}><FileDown className="mr-2 size-4" />Gerar termo de envio ({escolhidos.length})</Button>
      <span className="ml-auto text-xs text-muted-ink">{filtrados.length} equipamentos</span>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[12.5px]">
        <thead><tr className="border-b border-line text-muted-ink">
          <th className="p-3"><input type="checkbox" aria-label="Selecionar todos os enviados ao Patrimônio" checked={todos} onChange={() => setSelecionados((prev) => todos ? prev.filter((id) => !filtrados.some((e) => e.id === id)) : [...new Set([...prev, ...filtrados.map((e) => e.id)])])} /></th>
          {["Patrimônio", "Equipamento", "Nº de série", "Setor · Local", "Motivo do envio", "Enviado em", "Enviado por"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-line">{filtrados.map((e) => <tr key={e.id}>
          <td className="p-3"><input type="checkbox" aria-label={`Selecionar ${e.patrimonio}`} checked={selecionados.includes(e.id)} onChange={() => setSelecionados((prev) => prev.includes(e.id) ? prev.filter((id) => id !== e.id) : [...prev, e.id])} /></td>
          <td className="p-3 font-mono font-semibold"><Link to="/equipamentos/$id" params={{ id: e.id }} className="hover:underline">{e.patrimonio}</Link></td>
          <td className="p-3">{[e.tipo, e.marca, e.modelo].filter(Boolean).join(" ")}</td>
          <td className="p-3">{e.numero_serie || "—"}</td>
          <td className="p-3">{rotuloLocal(e.localizacoes)}</td>
          <td className="p-3"><MotivoPatrimonio equip={e} podeEditar={podeEditar} /></td>
          <td className="p-3 whitespace-nowrap">{e.enviado_patrimonio_em ? new Date(e.enviado_patrimonio_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : <span className="text-muted-ink">Termo não gerado</span>}</td>
          <td className="p-3">{e.enviado_patrimonio_por || "—"}</td>
        </tr>)}</tbody>
      </table>
      {!filtrados.length && <Vazio texto="Nenhum equipamento enviado ao Patrimônio." />}
    </div>
    <Dialog open={aberto} onOpenChange={(open) => !busy && setAberto(open)}><DialogContent>
      <DialogHeader><DialogTitle>Termo de envio ao Patrimônio</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void gerar(); }}>
        <Campo label="Empresa"><Input required maxLength={150} value={dados.empresa} onChange={(e) => setDados({ ...dados, empresa: e.target.value })} /></Campo>
        <Campo label="Destino"><Input required maxLength={150} value={dados.destino} onChange={(e) => setDados({ ...dados, destino: e.target.value })} /></Campo>
        <Campo label="Data de envio"><Input required type="date" value={dados.data} onChange={(e) => setDados({ ...dados, data: e.target.value })} /></Campo>
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setAberto(false)}>Cancelar</Button><Button type="submit" disabled={busy}>{busy ? "Gerando…" : `Baixar termo (${escolhidos.length})`}</Button></div>
      </form>
    </DialogContent></Dialog>
  </section>;
}