import { useEffect, useState } from "react";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { toast } from "sonner";
import { usePapel } from "@/hooks/use-papel";
import { supabase } from "@/integrations/supabase/client";
import { BuscaGlobal } from "@/components/busca-global";
import { nomeDoUsuario } from "@/lib/nome-usuario";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: Layout,
});

const NAV = [
  { to: "/painel", label: "Painel" },
  { to: "/equipamentos", label: "Equipamentos" },
  { to: "/estoque", label: "Estoque" },
  { to: "/manutencoes", label: "Manutenções" },
  { to: "/setores", label: "Setores e locais" },
  { to: "/admin", label: "Administração" },
] as const;

function Layout() {
  const ctx = Route.useRouteContext();
  const [user, setUser] = useState(ctx.user);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { ehAdmin, papel } = usePapel();
  const [contaAberta, setContaAberta] = useState(false);
  const [nome, setNome] = useState("");
  const [salvando, setSalvando] = useState(false);

  // Mantém o nome da tela atualizado quando o usuário salva um novo em "Minha conta".
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      if (sessao?.user) setUser(sessao.user);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  function abrirConta() {
    const atual = nomeDoUsuario(user);
    setNome(atual === user.email ? "" : atual);
    setContaAberta(true);
  }

  async function salvarNome() {
    const novo = nome.trim();
    if (!novo) { toast.error("Digite um nome."); return; }
    setSalvando(true);
    try {
      const r = await supabase.auth.updateUser({ data: { full_name: novo } });
      if (r.error) throw r.error;
      toast.success("Nome atualizado!");
      setContaAberta(false);
    } catch {
      toast.error("Não foi possível salvar o nome.");
    } finally {
      setSalvando(false);
    }
  }

  async function sair() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-paper font-sans text-ink antialiased">
      <header className="sticky top-0 z-20 shadow-md">
        <div className="bg-card">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-5">
            <Link to="/painel" className="flex flex-col items-center leading-none">
              <span className="font-logo text-[26px] font-bold tracking-[0.12em] text-ink">GASSI</span>
              <span className="font-logo text-[7px] tracking-[0.2em] text-muted-ink">O SHOPPING DOS ÓCULOS</span>
            </Link>
            <div className="ml-2 h-8 w-1 -skew-x-12 bg-brand" />
            <div className="text-[18px] font-extrabold italic tracking-tight text-ink">CONTROLE <span className="text-brand">TI</span></div>
            <div className="ml-auto flex items-center gap-3">
              <BuscaGlobal />
              <button
                type="button"
                onClick={abrirConta}
                title="Registrar meu nome"
                className="hidden items-center gap-1.5 text-[12px] font-medium text-muted-ink hover:text-ink md:flex"
              >
                <UserRound className="size-3.5" />
                <span>{nomeDoUsuario(user)} · {papel === "admin" ? "Administrador" : papel === "tecnico" ? "Técnico" : "Usuário"}</span>
              </button>
            </div>
          </div>
        </div>
        <div className="bg-faixa-gassi">
          <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-5 py-2">
            <nav className="flex gap-1.5 overflow-x-auto">
              {NAV.filter((n) => n.to !== "/admin" || ehAdmin).map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  className="whitespace-nowrap rounded-md border border-primary-foreground/20 px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-primary-foreground/85 hover:bg-brand-deep"
                  activeProps={{ className: "bg-brand-deep text-primary-foreground shadow-inner" }}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            <button onClick={sair} className="ml-auto rounded-md border border-primary-foreground/20 bg-brand-deep px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-primary-foreground">
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-5 py-6">
        <Outlet />
      </main>
      <Dialog open={contaAberta} onOpenChange={setContaAberta}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Minha conta</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-[13px] text-muted-ink">Seu nome aparece no topo da tela e nos termos de responsabilidade, devolução e patrimônio.</p>
            <div className="space-y-1.5">
              <Label htmlFor="nome-conta">Nome de exibição</Label>
              <Input id="nome-conta" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Débora Andrade" maxLength={80} autoFocus />
            </div>
            <Button onClick={salvarNome} disabled={salvando} className="w-full">{salvando ? "Salvando…" : "Salvar nome"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
