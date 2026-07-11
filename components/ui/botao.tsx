"use client";

import { useFormStatus } from "react-dom";

// Botão de submit que se TRAVA sozinho enquanto o form envia. Resolve o clique
// duplo (dois submits) sem cada tela ter que gerenciar loading na mão.
export function BotaoSubmit({
  children,
  enviando,
  className = "",
}: {
  children: React.ReactNode;
  enviando?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={
        "rounded-md bg-mariano-600 px-4 py-2 font-medium text-white transition " +
        "hover:bg-mariano-700 disabled:cursor-not-allowed disabled:opacity-60 " +
        className
      }
    >
      {pending ? (enviando ?? "Enviando...") : children}
    </button>
  );
}
