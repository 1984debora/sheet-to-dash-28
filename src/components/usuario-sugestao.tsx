import { useId, type ComponentProps } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { nomesUsuariosQuery } from "@/lib/inventario";

/** Sugestões opcionais: nomes novos continuam válidos no mesmo campo. */
export function UsuarioSugestao(props: Omit<ComponentProps<typeof Input>, "list">) {
  const listaId = useId();
  const { data: nomes = [], isFetching } = useQuery(nomesUsuariosQuery);
  return (
    <>
      <Input autoComplete="off" {...props} list={listaId} aria-busy={isFetching} />
      <datalist id={listaId}>
        {nomes.map((nome) => <option key={nome} value={nome} />)}
      </datalist>
    </>
  );
}