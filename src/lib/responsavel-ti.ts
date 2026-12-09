import { supabase } from "@/integrations/supabase/client";
import { nomeResponsavelTi } from "@/lib/patrimonio-regras";

/** Captura a identidade validada no momento da emissão, inclusive para links futuros. */
export async function identificarResponsavelTi<T extends object>(dados: T) {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Entre novamente para identificar o responsável da TI.");
  const responsavelTi = nomeResponsavelTi(data.user);
  if (!responsavelTi) throw new Error("Não foi possível identificar o responsável da TI.");
  return { ...dados, responsavelTi };
}