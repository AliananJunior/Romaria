import Link from "next/link";
import { criarSupabaseServer } from "@/lib/supabase/server";
import { formatarReais } from "@/lib/ledger";
import { Erro, Vazio } from "@/components/ui/estados";
import { holdAtivo } from "@/lib/holds";
import type { ReservaStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const rotuloStatus: Record<string, string> = {
  hold: "Segurando lugar",
  confirmada: "Confirmada",
  expirada: "Expirada",
  cancelada: "Cancelada",
};

export default async function MinhasReservasPage() {
  const supabase = await criarSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <Vazio
        titulo="Entre pra ver suas reservas"
        dica="Faça login pra acompanhar seus assentos e pagamentos."
      />
    );
  }

  // RLS já limita às reservas do próprio usuário
  const { data, error } = await supabase
    .from("reservas")
    .select("id, status, hold_expira_em, assentos(codigo), excursoes(destino, data_saida, preco)")
    .order("criado_em", { ascending: false });

  if (error) return <Erro mensagem="Não deu pra carregar suas reservas." />;

  const reservas = (data ?? []) as unknown as Array<{
    id: string;
    status: ReservaStatus;
    hold_expira_em: string | null;
    assentos: { codigo: string };
    excursoes: { destino: string; data_saida: string; preco: number };
  }>;

  if (reservas.length === 0) {
    return (
      <Vazio titulo="Você ainda não tem reservas" dica="Escolha uma romaria e garanta seu lugar." />
    );
  }

  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold text-mariano-700">Minhas reservas</h1>
      <ul className="grid gap-3">
        {reservas.map((r) => {
          const segurando = holdAtivo(r);
          return (
            <li key={r.id}>
              <Link
                href={`/checkout/${r.id}`}
                className="flex items-center justify-between rounded-lg border border-mariano-100 bg-white p-4 hover:border-mariano-500"
              >
                <div>
                  <p className="font-medium text-mariano-700">{r.excursoes.destino}</p>
                  <p className="text-xs text-mariano-500">
                    Assento {r.assentos.codigo} · {formatarReais(r.excursoes.preco)}
                  </p>
                </div>
                <span
                  className={
                    "rounded-full px-2.5 py-1 text-xs font-medium " +
                    (r.status === "confirmada"
                      ? "bg-mariano-600 text-white"
                      : segurando
                        ? "bg-dourado-400 text-white"
                        : "bg-mariano-100 text-mariano-500")
                  }
                >
                  {rotuloStatus[r.status] ?? r.status}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
