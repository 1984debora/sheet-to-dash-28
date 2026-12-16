import { supabase } from "@/integrations/supabase/client";
import { encontrarLocalEstoqueTI, setorEhTI, type LocalEstoque } from "./estoque-regras";

/** Garante o destino oficial das devoluções: local "Estoque" dentro do setor TI. */
export async function garantirLocalEstoqueTI(locais: LocalEstoque[]) {
  const existente = encontrarLocalEstoqueTI(locais);
  if (existente) return existente.id;

  let setorTIId = locais.find((local) => setorEhTI(local.setores?.nome ?? ""))?.setor_id;
  if (!setorTIId) {
    const { data: setores, error } = await supabase.from("setores").select("id, nome");
    if (error) throw new Error(error.message);
    setorTIId = setores.find((setor) => setorEhTI(setor.nome))?.id;
  }
  if (!setorTIId) {
    throw new Error("Cadastre o setor TI antes de enviar equipamentos ao estoque.");
  }

  const { data: criado, error } = await supabase.from("localizacoes")
    .insert({ setor_id: setorTIId, nome: "Estoque" })
    .select("id")
    .single();
  if (error) throw new Error(`Não foi possível criar o Estoque da TI: ${error.message}`);
  return criado.id;
}
