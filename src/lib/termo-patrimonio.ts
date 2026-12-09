import type { Tables } from "@/integrations/supabase/types";

export async function baixarTermoPatrimonio(equipamentos: Tables<"equipamentos">[], dados: { empresa: string; data: string; destino: string; responsavelTi: string }) {
  if (!equipamentos.length) throw new Error("Selecione pelo menos um equipamento.");
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF();
  doc.setFontSize(15);
  doc.text("TERMO DE ENVIO AO PATRIMÔNIO", 105, 20, { align: "center" });
  doc.setFontSize(10);
  autoTable(doc, { startY: 30, theme: "plain", body: [
    ["Empresa", dados.empresa], ["Data de envio", dados.data.split("-").reverse().join("/")],
    ["Destino", dados.destino], ["Responsável da TI", dados.responsavelTi],
  ] });
  const fim = () => (doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60;
  autoTable(doc, { startY: fim() + 8, theme: "grid", styles: { fontSize: 9, overflow: "linebreak" },
    head: [["Patrimônio", "Equipamento", "Nº de série", "Motivo do envio"]],
    body: equipamentos.map((e) => [e.patrimonio, [e.tipo, e.marca, e.modelo].filter(Boolean).join(" "), e.numero_serie ?? "—", e.motivo_patrimonio || "Não informado"]),
  });
  let y = fim() + 14;
  if (y > 225) { doc.addPage(); y = 25; }
  doc.text(doc.splitTextToSize("Relacionamos os equipamentos acima para envio ao Patrimônio, pelos motivos informados, para conferência e recebimento.", 174), 18, y);
  y += 28;
  doc.line(18, y, 96, y); doc.line(114, y, 192, y);
  doc.text("Responsável da TI", 18, y + 6);
  doc.text(doc.splitTextToSize(dados.responsavelTi, 78), 18, y + 12);
  doc.text("Responsável pelo recebimento", 114, y + 6);
  doc.save(`envio-patrimonio-${dados.data}.pdf`);
}