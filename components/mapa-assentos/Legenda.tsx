export function Legenda() {
  const itens = [
    { rotulo: "Livre", classe: "bg-white border-mariano-200" },
    { rotulo: "Ocupado", classe: "bg-mariano-100 border-mariano-100" },
    { rotulo: "Seu lugar", classe: "bg-mariano-600 border-dourado-400" },
  ];
  return (
    <div className="flex flex-wrap gap-4 text-xs text-mariano-500">
      {itens.map((i) => (
        <span key={i.rotulo} className="flex items-center gap-1.5">
          <span className={`h-4 w-4 rounded border ${i.classe}`} />
          {i.rotulo}
        </span>
      ))}
    </div>
  );
}
