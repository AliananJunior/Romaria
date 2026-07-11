"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Assento } from "./Assento";
import { Legenda } from "./Legenda";
import { useToast } from "@/components/ui/toast";
import { segurarAssentoAction } from "@/app/excursao/[id]/actions";
import type { Assento as AssentoModel, EstadoAssento, SeatMap } from "@/lib/types";

interface Props {
  seatMap: SeatMap;
  assentos: AssentoModel[];
  // estado de cada assento por CÓDIGO (livre/reservado/selecionado), montado no server
  estadoPorCodigo: Record<string, EstadoAssento>;
}

export function MapaAssentos({ seatMap, assentos, estadoPorCodigo }: Props) {
  const router = useRouter();
  const avisar = useToast();
  const [pendente, iniciar] = useTransition();
  // qual assento a UI tá tentando segurar agora (pra escurecer/pintar na hora do clique)
  const [tentando, setTentando] = useState<string | null>(null);

  const idPorCodigo = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of assentos) m.set(a.codigo, a.id);
    return m;
  }, [assentos]);

  function escolher(codigo: string) {
    const assentoId = idPorCodigo.get(codigo);
    if (!assentoId) return;

    setTentando(codigo);
    iniciar(async () => {
      const r = await segurarAssentoAction(assentoId);
      if (!r.ok) {
        // deu corrida (ou outro erro): avisa e deixa o mapa recarregar o estado real
        avisar(r.erro ?? "Não deu pra segurar o assento.", "erro");
        setTentando(null);
        router.refresh();
        return;
      }
      // segurou: corre pro checkout pagar a entrada dentro do prazo do hold
      router.push(`/checkout/${r.reservaId}`);
    });
  }

  return (
    <div className="space-y-4">
      <Legenda />
      <div className="overflow-x-auto rounded-lg border border-mariano-100 bg-white p-4">
        {/* frente do ônibus, só pra orientar quem escolhe */}
        <p className="mb-3 text-center text-xs uppercase tracking-wide text-mariano-400">
          frente
        </p>
        <div className="mx-auto w-fit space-y-1.5">
          {Array.from({ length: seatMap.fileiras }, (_, i) => {
            const fileira = i + 1;
            return (
              <div key={fileira} className="flex items-center gap-1.5">
                {seatMap.colunas.map((coluna, c) => {
                  // corredor vira só um vão pra bater com o layout real do ônibus
                  if (coluna === "corredor") {
                    return <span key={`corr-${c}`} className="w-4" aria-hidden />;
                  }
                  const codigo = `${fileira}${coluna}`;
                  const estado: EstadoAssento =
                    tentando === codigo ? "selecionado" : estadoPorCodigo[codigo] ?? "livre";
                  return (
                    <Assento
                      key={codigo}
                      codigo={codigo}
                      estado={estado}
                      onEscolher={() => !pendente && escolher(codigo)}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
