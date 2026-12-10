import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { Search, Monitor, Store, User, Copy } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { acessosQuery, equipamentosQuery, setoresQuery } from "@/lib/inventario";
import { Pill } from "@/components/inventario";

// Só colunas de contato: senhas nunca entram na busca.
const colaboradoresBuscaQuery = queryOptions({
  queryKey: ["colaboradores_busca"],
  queryFn: async () => {
    const r = await supabase.from("setor_usuarios").select("id, nome, email, celular, computador, anydesk, setor_id").order("nome");
    if (r.error) throw new Error(r.error.message);
    return r.data ?? [];
  },
});

function copiar(texto: string) {
  navigator.clipboard.writeText(texto).then(() => toast.success("Copiado!"), () => toast.error("Não foi possível copiar."));
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)_auto] items-center gap-2 text-[13px]">
      <span className="text-muted-ink">{rotulo}</span>
      <span className="min-w-0 truncate font-medium">{valor || "—"}</span>
      {valor ? <button type="button" aria-label={`Copiar ${rotulo}`} onClick={() => copiar(valor)} className="shrink-0 text-muted-ink hover:text-ink"><Copy className="size-3.5" /></button> : <span />}
    </div>
  );
}

function FichaLoja({ setorId, onClose }: { setorId: string; onClose: () => void }) {
  const { data: setores = [] } = useQuery(setoresQuery);
  const { data: equips = [] } = useQuery(equipamentosQuery);
  const { data: colabs = [] } = useQuery(colaboradoresBuscaQuery);
  const { data: acessos = [] } = useQuery(acessosQuery(setorId));
  const setor = setores.find((s) => s.id === setorId);
  const eqs = equips.filter((e) => e.localizacoes?.setores?.nome === setor?.nome);
  const pessoas = colabs.filter((c) => c.setor_id === setorId);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>Ficha rápida · {setor?.nome ?? "Loja"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Linha rotulo="Categoria" valor={setor?.categoria} />
            <Linha rotulo="Endereço" valor={setor?.endereco} />
            <Linha rotulo="Equipamentos" valor={String(eqs.length)} />
          </div>
          {acessos.length > 0 && (
            <section>
              <h3 className="mb-1.5 text-[12px] font-bold uppercase tracking-wider text-muted-ink">Acessos remotos</h3>
              <div className="space-y-2">
                {acessos.map((a) => (
                  <div key={a.id} className="rounded-md border border-line p-2">
                    <Linha rotulo="Máquina" valor={a.hostname} />
                    <Linha rotulo="AnyDesk" valor={a.anydesk} />
                    <Linha rotulo="Usuário" valor={a.usuario} />
                    <Linha rotulo="Gerente" valor={a.gerente_adm} />
                  </div>
                ))}
              </div>
            </section>
          )}
          <section>
            <h3 className="mb-1.5 text-[12px] font-bold uppercase tracking-wider text-muted-ink">Colaboradores ({pessoas.length})</h3>
            {pessoas.length === 0 ? <p className="text-[13px] text-muted-ink">Nenhum cadastrado.</p> : (
              <div className="space-y-2">
                {pessoas.map((p) => (
                  <div key={p.id} className="rounded-md border border-line p-2">
                    <div className="mb-1 text-[13px] font-semibold">{p.nome}</div>
                    <Linha rotulo="Contato" valor={p.celular} />
                    <Linha rotulo="E-mail" valor={p.email} />
                    <Linha rotulo="AnyDesk" valor={p.anydesk} />
                  </div>
                ))}
              </div>
            )}
          </section>
          <Link to="/setores/$id" params={{ id: setorId }} onClick={onClose} className="inline-block text-[13px] font-semibold text-brand hover:underline">Abrir página completa da loja →</Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function BuscaGlobal() {
  const [aberto, setAberto] = useState(false);
  const [ficha, setFicha] = useState<string | null>(null);
  const navigate = useNavigate();
  const { data: equips = [] } = useQuery({ ...equipamentosQuery, enabled: aberto });
  const { data: setores = [] } = useQuery({ ...setoresQuery, enabled: aberto });
  const { data: colabs = [] } = useQuery({ ...colaboradoresBuscaQuery, enabled: aberto });
  const nomeSetor = new Map(setores.map((s) => [s.id, s.nome]));

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setAberto((a) => !a); }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  const ir = (fn: () => void) => { setAberto(false); fn(); };

  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className="flex h-9 items-center gap-2 rounded-md border border-line bg-paper px-3 text-[12px] text-muted-ink hover:text-ink">
        <Search className="size-4" /><span className="hidden sm:inline">Buscar loja, equipamento, pessoa…</span>
        <kbd className="hidden rounded border border-line px-1.5 font-mono text-[10px] sm:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={aberto} onOpenChange={setAberto}>
        <CommandInput placeholder="Digite loja, patrimônio, nº de série, nome ou e-mail…" />
        <CommandList className="max-h-[60vh]">
          <CommandEmpty>Nada encontrado.</CommandEmpty>
          <CommandGroup heading="Lojas e setores">
            {setores.map((s) => (
              <CommandItem key={s.id} value={`loja ${s.nome} ${s.endereco ?? ""} ${s.id}`} onSelect={() => ir(() => setFicha(s.id))}>
                <Store /><div className="min-w-0"><div className="truncate font-medium">{s.nome}</div><div className="truncate text-[11px] text-muted-ink">{s.categoria} · {s.endereco ?? "sem endereço"}</div></div>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Equipamentos">
            {equips.map((e) => (
              <CommandItem key={e.id} value={`equip ${e.patrimonio} ${e.numero_serie ?? ""} ${e.tipo} ${e.marca ?? ""} ${e.modelo ?? ""} ${e.usuario_responsavel ?? ""} ${e.id}`} onSelect={() => ir(() => navigate({ to: "/equipamentos/$id", params: { id: e.id } }))}>
                <Monitor /><div className="min-w-0 flex-1"><div className="truncate font-medium"><span className="font-mono">{e.patrimonio}</span> · {e.tipo} {e.modelo ?? ""}</div><div className="truncate text-[11px] text-muted-ink">{e.usuario_responsavel ?? "sem usuário"} · {e.localizacoes?.setores?.nome ?? "—"}</div></div>
                <Pill texto={e.status} />
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Colaboradores">
            {colabs.map((c) => (
              <CommandItem key={c.id} value={`pessoa ${c.nome} ${c.email ?? ""} ${c.computador ?? ""} ${c.id}`} onSelect={() => ir(() => setFicha(c.setor_id))}>
                <User /><div className="min-w-0"><div className="truncate font-medium">{c.nome}</div><div className="truncate text-[11px] text-muted-ink">{nomeSetor.get(c.setor_id) ?? "—"} · {c.email ?? c.celular ?? "sem contato"}</div></div>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
      {ficha && <FichaLoja setorId={ficha} onClose={() => setFicha(null)} />}
    </>
  );
}
