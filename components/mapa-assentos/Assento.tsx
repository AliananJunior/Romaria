"use client";

import type { EstadoAssento } from "@/lib/types";

// cores estilo cinema: livre respira (branco/borda), reservado é sólido apagado,
// selecionado é o azul mariano cheio. Dourado só na borda do selecionado (detalhe).
const estilo: Record<EstadoAssento, string> = {
  livre: "bg-white border-mariano-200 text-mariano-600 hover:border-mariano-500",
  reservado: "bg-mariano-100 border-mariano-100 text-mariano-300 cursor-not-allowed",
  selecionado: "bg-mariano-600 border-dourado-400 text-white",
};

export function Assento({
  codigo,
  estado,
  onEscolher,
}: {
  codigo: string;
  estado: EstadoAssento;
  onEscolher: () => void;
}) {
  const ocupado = estado === "reservado";
  return (
    <button
      type="button"
      disabled={ocupado}
      onClick={onEscolher}
      aria-label={`Assento ${codigo} — ${estado}`}
      aria-pressed={estado === "selecionado"}
      className={`h-9 w-9 rounded-md border text-xs font-medium transition ${estilo[estado]}`}
    >
      {codigo}
    </button>
  );
}
