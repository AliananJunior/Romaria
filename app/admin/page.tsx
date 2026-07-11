import Link from "next/link";

// TODO(guarda de admin): proteger /admin no middleware checando a claim role=admin
// do JWT antes de renderizar. Hoje o RLS já barra escrita de não-admin, mas a tela
// não deveria nem abrir pra quem não é.
export default function AdminHome() {
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold text-mariano-700">Administração</h1>
      <nav className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/admin/excursoes"
          className="rounded-lg border border-mariano-100 bg-white p-4 hover:border-mariano-500"
        >
          <p className="font-medium text-mariano-700">Excursões</p>
          <p className="text-sm text-mariano-500">Criar, editar e arquivar romarias.</p>
        </Link>
        {/* TODO: CRUD de ônibus + editor de seat_map, mesmo padrão das excursões */}
        <span className="rounded-lg border border-dashed border-mariano-100 p-4 text-mariano-400">
          <p className="font-medium">Ônibus</p>
          <p className="text-sm">Em breve — mesmo padrão das excursões.</p>
        </span>
        <Link
          href="/admin/configuracoes"
          className="rounded-lg border border-mariano-100 bg-white p-4 hover:border-mariano-500"
        >
          <p className="font-medium text-mariano-700">Configurações</p>
          <p className="text-sm text-mariano-500">Chaves de API e URLs (salvas fora do git).</p>
        </Link>
      </nav>
    </section>
  );
}
