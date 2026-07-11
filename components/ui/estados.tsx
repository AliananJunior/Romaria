// Os três estados que TODA lista/form tem que tratar: carregando, vazio e erro.
// Centralizados aqui pra não reinventar (e não esquecer nenhum) em cada tela.

export function Carregando({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-mariano-500" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-mariano-200 border-t-mariano-500" />
      {label}
    </div>
  );
}

export function Vazio({ titulo, dica }: { titulo: string; dica?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-mariano-100 py-12 text-center">
      <p className="font-medium text-mariano-700">{titulo}</p>
      {dica && <p className="mt-1 text-sm text-mariano-500">{dica}</p>}
    </div>
  );
}

// erro SEMPRE com botão de tentar de novo — nada de tela branca quando a request cai
export function Erro({ mensagem, onTentarDeNovo }: { mensagem: string; onTentarDeNovo?: () => void }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center" role="alert">
      <p className="text-sm text-red-700">{mensagem}</p>
      {onTentarDeNovo && (
        <button
          onClick={onTentarDeNovo}
          className="mt-3 rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
        >
          Tentar de novo
        </button>
      )}
    </div>
  );
}
