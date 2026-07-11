import Link from "next/link";
import { FormConfig, type CampoView } from "@/components/admin/FormConfig";
import { CAMPOS_CONFIG, statusConfig } from "@/lib/config-local";

export const dynamic = "force-dynamic";

// Tela de Configurações — "janela de perguntas" com interface. Grava em .env.local
// (ignorado pelo git). O valor dos segredos NUNCA sai do servidor: mandamos pro
// cliente só se cada chave já está definida.
export default function ConfiguracoesPage() {
  const status = statusConfig();
  const podeEscrever = process.env.NODE_ENV !== "production" || process.env.ALLOW_CONFIG_UI === "1";

  const campos: CampoView[] = CAMPOS_CONFIG.map((c) => ({
    chave: c.chave,
    rotulo: c.rotulo,
    segredo: c.segredo,
    dica: c.dica,
    definido: status[c.chave],
  }));

  return (
    <section className="space-y-4">
      <div>
        <Link href="/admin" className="text-sm text-mariano-500 hover:text-mariano-700">
          ← Administração
        </Link>
        <h1 className="mt-1 text-xl font-semibold text-mariano-700">Configurações</h1>
        <p className="mt-1 text-sm text-mariano-500">
          Chaves de API e URLs. Salvo em <code className="text-mariano-700">.env.local</code> (fora
          do git). Vale depois de reiniciar o <code className="text-mariano-700">pnpm dev</code>.
        </p>
      </div>

      <FormConfig campos={campos} podeEscrever={podeEscrever} />
    </section>
  );
}
