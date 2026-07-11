"use client";

import { useEffect, useState } from "react";

// Conta pra trás quanto falta pro hold vencer. Quando zera, o assento volta pro
// estoque (o cron cuida disso), então avisa o usuário e manda ele voltar.
export function Contador({ expiraEm }: { expiraEm: string }) {
  const [segundos, setSegundos] = useState(() =>
    Math.max(0, Math.floor((new Date(expiraEm).getTime() - Date.now()) / 1000)),
  );

  useEffect(() => {
    if (segundos <= 0) return;
    const t = setInterval(() => {
      setSegundos((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [segundos]);

  if (segundos <= 0) {
    return (
      <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
        O tempo pra segurar esse assento acabou. Escolha o lugar de novo.
      </p>
    );
  }

  const min = Math.floor(segundos / 60);
  const seg = String(segundos % 60).padStart(2, "0");
  return (
    <p className="text-sm text-mariano-500">
      Seu lugar está guardado por mais <span className="font-semibold text-mariano-700">{min}:{seg}</span>
    </p>
  );
}
