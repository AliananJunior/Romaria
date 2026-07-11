"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { criarSupabaseServer } from "@/lib/supabase/server";

export interface EstadoForm {
  erro?: string;
  campo?: string; // qual campo marcar como inválido no form
}

// Validação na ENTRADA (aqui) além das constraints do banco. O banco é a rede de
// segurança; isso aqui é pra dar erro amigável antes de bater lá.
function validar(f: {
  destino: string;
  preco: number;
  valorEntrada: number;
  dataSaida: string;
  prazo: string;
}): EstadoForm | null {
  if (!f.destino.trim()) return { erro: "Informe o destino.", campo: "destino" };
  if (!(f.preco > 0)) return { erro: "O preço tem que ser maior que zero.", campo: "preco" };
  if (!(f.valorEntrada > 0)) return { erro: "A entrada tem que ser maior que zero.", campo: "valorEntrada" };
  if (f.valorEntrada > f.preco) return { erro: "A entrada não pode passar do preço total.", campo: "valorEntrada" };
  if (!f.dataSaida) return { erro: "Informe a data de saída.", campo: "dataSaida" };
  if (!f.prazo) return { erro: "Informe o prazo de pagamento.", campo: "prazo" };
  return null;
}

export async function salvarExcursao(_prev: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const id = (formData.get("id") as string) || null;
  const campos = {
    destino: (formData.get("destino") as string) ?? "",
    preco: Number(formData.get("preco")),
    valorEntrada: Number(formData.get("valorEntrada")),
    dataSaida: (formData.get("dataSaida") as string) ?? "",
    prazo: (formData.get("prazo") as string) ?? "",
    status: (formData.get("status") as string) ?? "rascunho",
  };

  const invalido = validar(campos);
  if (invalido) return invalido;

  const supabase = await criarSupabaseServer();
  const payload = {
    destino: campos.destino.trim(),
    preco: campos.preco,
    valor_entrada: campos.valorEntrada,
    data_saida: campos.dataSaida,
    prazo_pagamento: campos.prazo,
    status: campos.status,
  };

  const { error } = id
    ? await supabase.from("excursoes").update(payload).eq("id", id)
    : await supabase.from("excursoes").insert(payload);

  if (error) {
    // não vaza detalhe interno pro admin também — loga e devolve mensagem seca
    console.error("salvarExcursao", error);
    return { erro: "Não deu pra salvar. Confira os dados e tente de novo." };
  }

  revalidatePath("/admin/excursoes");
  redirect("/admin/excursoes?salvo=1");
}

// Apagar de verdade a gente evita: arquiva (soft delete) pra não perder histórico
// de reserva/pagamento amarrado nela.
export async function arquivarExcursao(formData: FormData) {
  const id = formData.get("id") as string;
  const supabase = await criarSupabaseServer();
  await supabase
    .from("excursoes")
    .update({ arquivada_em: new Date().toISOString(), status: "encerrada" })
    .eq("id", id);
  revalidatePath("/admin/excursoes");
}
