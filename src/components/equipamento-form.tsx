import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UsuarioSugestao } from "@/components/usuario-sugestao";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Campo, selectCls } from "@/components/inventario";
import { SugestaoConta, ContaDoAparelho, vincularConta } from "@/components/contas-moveis";
import { localizacoesQuery, setoresQuery, rotuloLocal, STATUS_EQUIP } from "@/lib/inventario";

type Equip = Tables<"equipamentos">;

const TIPOS_COMPUTADOR = ["notebook", "desktop", "servidor", "computador", "workstation"];
const RAM_CAP = ["4 GB", "8 GB", "16 GB", "32 GB", "64 GB", "128 GB"];
const RAM_TIPO = ["DDR3", "DDR4", "DDR5", "LPDDR4", "LPDDR5"];
const DISCO_TIPO = ["SSD NVMe", "SSD SATA", "HD Mecânico"];
const DISCO_CAP = ["128 GB", "256 GB", "512 GB", "1 TB", "2 TB", "4 TB"];
const SO = ["Windows 11 Pro", "Windows 11 Home", "Windows 10 Home", "Windows Server", "Linux Ubuntu", "macOS"];

export function ehMovel(tipo: string) {
  return /celular|smartphone|tablet|iphone|ipad/i.test(tipo);
}

const RAM_MOVEL = ["3 GB", "4 GB", "6 GB", "8 GB", "12 GB", "16 GB"];
const ARM_MOVEL = ["32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB"];

function ehComputador(tipo: string) {
  const t = tipo.toLowerCase();
  return TIPOS_COMPUTADOR.some((k) => t.includes(k));
}

export function EquipamentoForm({
  aberto,
  onClose,
  equip,
  localPadrao,
  statusPadrao = "Em uso",
  tipoPadrao,
}: {
  aberto: boolean;
  onClose: () => void;
  equip?: Equip;
  localPadrao?: string | undefined;
  statusPadrao?: string;
  tipoPadrao?: string;
}) {
  const qc = useQueryClient();
  const { data: locais = [] } = useQuery(localizacoesQuery);
  const [f, setF] = useState({
    patrimonio: equip?.patrimonio ?? "",
    numero_serie: equip?.numero_serie ?? "",
    tipo: equip?.tipo ?? tipoPadrao ?? "",
    marca: equip?.marca ?? "",
    modelo: equip?.modelo ?? "",
    usuario_responsavel: equip?.usuario_responsavel ?? "",
    data_compra: equip?.data_compra ?? "",
    garantia_ate: equip?.garantia_ate ?? "",
    status: equip?.status ?? statusPadrao,
    localizacao_id: equip?.localizacao_id ?? localPadrao ?? "",
    observacoes: equip?.observacoes ?? "",
    processador: equip?.processador ?? "",
    ram_capacidade: equip?.ram_capacidade ?? "",
    ram_tipo: equip?.ram_tipo ?? "",
    armazenamento_tipo: equip?.armazenamento_tipo ?? "",
    armazenamento_capacidade: equip?.armazenamento_capacidade ?? "",
    sistema_operacional: equip?.sistema_operacional ?? "",
    conexao: equip?.conexao ?? "",
    endereco_ip: equip?.endereco_ip ?? "",
    segunda_tela_patrimonio: (equip as any)?.segunda_tela_patrimonio ?? "",
    segunda_tela_serie: (equip as any)?.segunda_tela_serie ?? "",
  });
  const [segundaTela, setSegundaTela] = useState(equip?.segunda_tela ?? false);
  const [salvando, setSalvando] = useState(false);
  const [contaId, setContaId] = useState("");
  const [novoLocal, setNovoLocal] = useState(false);

    const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  // Preenchimento automático ao mudar o status
  const aoMudarStatus = (novoStatus: string) => {
    setF((p) => {
      let novoLocal = p.localizacao_id;
      let novoUsuario = p.usuario_responsavel;

      if (novoStatus === "Em estoque") {
        // Busca subsetor 'Estoque' de TI ou qualquer local do setor TI
        const localEstoqueTI =
          locais.find(
            (l) =>
              /ti|inform[aá]tica/i.test(l.setores?.nome ?? "") &&
              /estoque/i.test(l.nome)
          ) ??
          locais.find((l) => /ti|inform[aá]tica/i.test(l.setores?.nome ?? ""));

        if (localEstoqueTI) novoLocal = localEstoqueTI.id;
        novoUsuario = ""; // Limpa usuário responsável
      } else if (novoStatus === "Enviado ao patrimônio") {
        // Busca 'Patrimonio - Sacomã' ou setor Suprimentos/Patrimônio
        const localPatrimonio = locais.find(
          (l) =>
            (/patrim[oô]nio/i.test(l.nome) && /suprimento/i.test(l.setores?.nome ?? "")) ||
            /patrim[oô]nio/i.test(l.nome) ||
            /patrim[oô]nio/i.test(l.setores?.nome ?? "")
        );

        if (localPatrimonio) novoLocal = localPatrimonio.id;
        novoUsuario = ""; // Limpa usuário responsável
      }

      return {
        ...p,
        status: novoStatus,
        localizacao_id: novoLocal,
        usuario_responsavel: novoUsuario,
      };
    });
  };

  const hw = ehComputador(f.tipo);
  const imp = /impressora|multifuncional/i.test(f.tipo);
  const note = /notebook/i.test(f.tipo);
  const mob = ehMovel(f.tipo);
  const n = (v: string) => v.trim() || null;

  async function salvar(e: React.FormEvent) {

    e.preventDefault();
    if (!f.patrimonio.trim() || !f.tipo.trim()) {
      toast.error("Informe patrimônio e tipo");
      return;
    }
    setSalvando(true);
    const payload = {
      ...f,
      patrimonio: f.patrimonio.trim().slice(0, 50),
      tipo: f.tipo.trim().slice(0, 60),
      numero_serie: n(f.numero_serie),
      marca: n(f.marca),
      modelo: n(f.modelo),
      usuario_responsavel: n(f.usuario_responsavel),
      data_compra: f.data_compra || null,
      garantia_ate: f.garantia_ate || null,
      localizacao_id: f.localizacao_id || null,
      observacoes: n(f.observacoes),
      processador: hw ? n(f.processador) : null,
      ram_capacidade: hw || mob ? n(f.ram_capacidade) : null,
      ram_tipo: hw ? n(f.ram_tipo) : null,
      armazenamento_tipo: hw ? n(f.armazenamento_tipo) : null,
      armazenamento_capacidade: hw || mob ? n(f.armazenamento_capacidade) : null,
      sistema_operacional: hw ? n(f.sistema_operacional) : null,
      conexao: imp ? n(f.conexao) : null,
      endereco_ip: imp ? n(f.endereco_ip) : null,
      segunda_tela: note ? segundaTela : false,
      segunda_tela_patrimonio: note && segundaTela ? n(f.segunda_tela_patrimonio) : null,
      segunda_tela_serie: note && segundaTela ? n(f.segunda_tela_serie) : null,
    };

    const { data: salvo, error } = equip
      ? await supabase.from("equipamentos").update(payload).eq("id", equip.id).select("id").single()
      : await supabase.from("equipamentos").insert(payload).select("id").single();

    if (!error && salvo && mob && contaId) {
      const ok = await vincularConta(contaId, salvo.id);
      if (!ok) toast.error("A conta escolhida já foi usada em outro aparelho. Escolha outra na edição.");
    }

    // Registro automático no histórico de Movimentações
    if (!error && salvo) {
      const houveMudanca =
        equip &&
        (equip.localizacao_id !== payload.localizacao_id ||
          equip.usuario_responsavel !== payload.usuario_responsavel ||
          equip.status !== payload.status);

      if (houveMudanca) {
        const motivoMov =
          payload.status === "Enviado ao patrimônio"
            ? "Enviado ao patrimônio"
            : payload.status === "Em estoque"
            ? "Devolvido ao estoque do TI"
            : `Alteração de status (${payload.status})`;

        await supabase.from("movimentacoes").insert({
          equipamento_id: equip.id,
          origem_localizacao_id: equip.localizacao_id,
          destino_localizacao_id: payload.localizacao_id,
          usuario_anterior: equip.usuario_responsavel,
          usuario_novo: payload.usuario_responsavel,
          motivo: motivoMov.slice(0, 500),
          data: new Date().toISOString().slice(0, 10),
        });
      } else if (!equip && payload.status === "Enviado ao patrimônio") {
        await supabase.from("movimentacoes").insert({
          equipamento_id: salvo.id,
          origem_localizacao_id: null,
          destino_localizacao_id: payload.localizacao_id,
          usuario_anterior: null,
          usuario_novo: null,
          motivo: "Cadastro inicial - Enviado ao patrimônio",
          data: new Date().toISOString().slice(0, 10),
        });
      }
    }

    setSalvando(false);
    if (error) {
      toast.error(error.message.includes("duplicate") ? "Patrimônio já cadastrado" : error.message);
      return;
    }
    toast.success(equip ? "Equipamento atualizado" : "Equipamento cadastrado");
    qc.invalidateQueries();
    onClose();
  }

  const lista = (id: string, ops: string[]) => (
    <datalist id={id}>{ops.map((o) => <option key={o} value={o} />)}</datalist>
  );

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{equip ? "Editar equipamento" : "Novo equipamento"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-2">
          <Campo label="Patrimônio *"><Input value={f.patrimonio} onChange={set("patrimonio")} maxLength={50} /></Campo>
          <Campo label="Tipo * (ex: Notebook, Desktop, Monitor)">
            <Input value={f.tipo} onChange={set("tipo")} maxLength={60} list="tipos-equip" />
            {lista("tipos-equip", ["Notebook", "Desktop", "Servidor", "Monitor", "Impressora", "Celular", "Tablet", "iPad", "iPhone", "Switch", "Roteador"])}
          </Campo>
          <Campo label={mob ? "IMEI / Nº de série" : "Nº de série"}><Input value={f.numero_serie} onChange={set("numero_serie")} maxLength={100} /></Campo>
          <Campo label="Marca"><Input value={f.marca} onChange={set("marca")} maxLength={60} /></Campo>
          <Campo label="Modelo"><Input value={f.modelo} onChange={set("modelo")} maxLength={100} /></Campo>
          <Campo label="Usuário responsável"><UsuarioSugestao aria-label="Usuário responsável" value={f.usuario_responsavel} onChange={set("usuario_responsavel")} maxLength={100} /></Campo>
          <Campo label="Data de compra"><Input type="date" value={f.data_compra} onChange={set("data_compra")} /></Campo>
          <Campo label="Garantia até"><Input type="date" value={f.garantia_ate} onChange={set("garantia_ate")} /></Campo>
          
          <Campo label="Status">
            <select className={selectCls} value={f.status} onChange={(e) => aoMudarStatus(e.target.value)}>
              {STATUS_EQUIP.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Campo>

          <Campo label="Setor · Localização">
            <div className="flex gap-2">
              <select className={selectCls} value={f.localizacao_id} onChange={set("localizacao_id")}>
                <option value="">— sem local —</option>
                {locais.map((l) => <option key={l.id} value={l.id}>{rotuloLocal(l)}</option>)}
              </select>
              <Button type="button" variant="outline" size="sm" onClick={() => setNovoLocal(true)}>+ Novo</Button>
            </div>
          </Campo>

          {hw && (
            <fieldset className="grid gap-3 rounded-md border border-border p-3 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-1 font-mono text-[11px] uppercase tracking-wide text-muted-ink">Especificações de hardware</legend>
              <div className="sm:col-span-2">
                <Campo label="Processador"><Input value={f.processador} onChange={set("processador")} maxLength={100} placeholder="ex: Intel Core i5 12ª geração" /></Campo>
              </div>
              <Campo label="Memória RAM · capacidade">
                <Input value={f.ram_capacidade} onChange={set("ram_capacidade")} maxLength={20} list="ram-cap" />
                {lista("ram-cap", RAM_CAP)}
              </Campo>
              <Campo label="Memória RAM · tipo">
                <Input value={f.ram_tipo} onChange={set("ram_tipo")} maxLength={20} list="ram-tipo" />
                {lista("ram-tipo", RAM_TIPO)}
              </Campo>
              <Campo label="Armazenamento · tipo">
                <Input value={f.armazenamento_tipo} onChange={set("armazenamento_tipo")} maxLength={30} list="disco-tipo" />
                {lista("disco-tipo", DISCO_TIPO)}
              </Campo>
              <Campo label="Armazenamento · capacidade">
                <Input value={f.armazenamento_capacidade} onChange={set("armazenamento_capacidade")} maxLength={20} list="disco-cap" />
                {lista("disco-cap", DISCO_CAP)}
              </Campo>
              <div className="sm:col-span-2">
                <Campo label="Sistema operacional">
                  <Input value={f.sistema_operacional} onChange={set("sistema_operacional")} maxLength={60} list="so-lista" />
                  {lista("so-lista", SO)}
                </Campo>
              </div>
            </fieldset>
          )}

          {mob && (
            <fieldset className="grid gap-3 rounded-md border border-border p-3 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-1 font-mono text-[11px] uppercase tracking-wide text-muted-ink">Especificações do dispositivo móvel</legend>
              <Campo label="Memória RAM">
                <Input value={f.ram_capacidade} onChange={set("ram_capacidade")} maxLength={20} list="ram-movel" />
                {lista("ram-movel", RAM_MOVEL)}
              </Campo>
              <Campo label="Armazenamento">
                <Input value={f.armazenamento_capacidade} onChange={set("armazenamento_capacidade")} maxLength={20} list="arm-movel" />
                {lista("arm-movel", ARM_MOVEL)}
              </Campo>
            </fieldset>
          )}

          {mob && equip && <ContaDoAparelho equipamentoId={equip.id} />}
          {mob && <SugestaoConta valor={contaId} onChange={setContaId} />}

          {imp && (
            <fieldset className="grid gap-3 rounded-md border border-border p-3 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-1 font-mono text-[11px] uppercase tracking-wide text-muted-ink">Rede da impressora</legend>
              <Campo label="Conexão">
                <select className={selectCls} value={f.conexao} onChange={set("conexao")}>
                  <option value="">—</option>
                  {["Cabo de rede", "Wi-Fi", "USB"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </Campo>
              <Campo label="Endereço IP"><Input value={f.endereco_ip} onChange={set("endereco_ip")} maxLength={45} placeholder="ex: 192.168.1.150" /></Campo>
            </fieldset>
          )}

          {note && (
            <div className="grid gap-2 sm:col-span-2 rounded-md border border-line p-3 bg-card/40">
              <label className="flex items-center gap-2 text-[12.5px] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={segundaTela}
                  onChange={(e) => setSegundaTela(e.target.checked)}
                />
                Usa segunda tela (Monitor adicional)
              </label>

              {segundaTela && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-line">
                  <Campo label="Patrimônio da 2ª tela">
                    <Input
                      value={f.segunda_tela_patrimonio}
                      onChange={set("segunda_tela_patrimonio" as any)}
                      placeholder="Ex: 24510"
                      maxLength={50}
                    />
                  </Campo>
                  <Campo label="Nº de Série da 2ª tela">
                    <Input
                      value={f.segunda_tela_serie}
                      onChange={set("segunda_tela_serie" as any)}
                      placeholder="Ex: CN49200XZ"
                      maxLength={100}
                    />
                  </Campo>
                </div>
              )}
            </div>
          )}

          <div className="sm:col-span-2">
            <Campo label="Observações"><Textarea value={f.observacoes} onChange={set("observacoes")} maxLength={1000} /></Campo>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={salvando}>Salvar</Button>
          </div>
        </form>
        <NovoLocalDialog
          aberto={novoLocal}
          onClose={() => setNovoLocal(false)}
          onCriado={(id) => setF((p) => ({ ...p, localizacao_id: id }))}
        />
      </DialogContent>
    </Dialog>
  );
}

function NovoLocalDialog({ aberto, onClose, onCriado }: { aberto: boolean; onClose: () => void; onCriado: (id: string) => void }) {
  const qc = useQueryClient();
  const { data: setores = [] } = useQuery(setoresQuery);
  const [setorId, setSetorId] = useState("");
  const [novoSetor, setNovoSetor] = useState("");
  const [sala, setSala] = useState("Sala principal");
  const [salvando, setSalvando] = useState(false);

  async function criar() {
    if (!setorId && !novoSetor.trim()) { toast.error("Escolha ou digite um setor"); return; }
    if (!sala.trim()) { toast.error("Informe a sala/ambiente"); return; }
    setSalvando(true);
    let sid = setorId;
    if (!sid) {
      const { data, error } = await supabase.from("setores").insert({ nome: novoSetor.trim().slice(0, 80) }).select("id").single();
      if (error || !data) { setSalvando(false); toast.error(error?.message ?? "Erro ao criar setor"); return; }
      sid = data.id;
    }
    const { data: loc, error } = await supabase.from("localizacoes").insert({ setor_id: sid, nome: sala.trim().slice(0, 80) }).select("id").single();
    setSalvando(false);
    if (error || !loc) { toast.error(error?.message ?? "Erro ao criar local"); return; }
    await qc.invalidateQueries({ queryKey: ["localizacoes"] });
    await qc.invalidateQueries({ queryKey: ["setores"] });
    onCriado(loc.id);
    toast.success("Local cadastrado e selecionado");
    setSetorId(""); setNovoSetor(""); setSala("Sala principal");
    onClose();
  }

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Novo setor / local</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <Campo label="Setor existente">
            <select className={selectCls} value={setorId} onChange={(e) => setSetorId(e.target.value)}>
              <option value="">— criar novo setor —</option>
              {setores.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </Campo>
          {!setorId && (
            <Campo label="Nome do novo setor"><Input value={novoSetor} onChange={(e) => setNovoSetor(e.target.value)} maxLength={80} placeholder="ex: Jurídico" /></Campo>
          )}
          <Campo label="Sala / ambiente"><Input value={sala} onChange={(e) => setSala(e.target.value)} maxLength={80} /></Campo>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="button" onClick={criar} disabled={salvando}>Cadastrar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
