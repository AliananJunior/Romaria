"use client";

import { createContext, useCallback, useContext, useState } from "react";

// Toast simples pra dar feedback de salvar/editar/apagar. Nada de lib pesada — o
// projeto só precisa de "deu certo" / "deu ruim" some sozinho.
type Tom = "ok" | "erro";
interface Aviso {
  id: number;
  texto: string;
  tom: Tom;
}

const ToastCtx = createContext<(texto: string, tom?: Tom) => void>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const avisar = useCallback((texto: string, tom: Tom = "ok") => {
    const id = Date.now();
    setAvisos((a) => [...a, { id, texto, tom }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastCtx.Provider value={avisar}>
      {children}
      <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2">
        {avisos.map((a) => (
          <div
            key={a.id}
            role="status"
            className={
              "rounded-md px-4 py-2 text-sm text-white shadow-lg " +
              (a.tom === "ok" ? "bg-mariano-600" : "bg-red-600")
            }
          >
            {a.texto}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
