"use client";

import { useState } from "react";
import { criarSupabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";

// Login: magic link (link por e-mail, sem senha pra gerenciar) + Google. É o que
// menos atrita pro público de romaria. Admin é o MESMO login — o que muda é a claim.
export default function EntrarPage() {
  const supabase = criarSupabaseBrowser();
  const avisar = useToast();
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);

  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/excursoes` : undefined;

  async function enviarLink(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    setEnviando(false);
    if (error) avisar("Não deu pra enviar o link. Confira o e-mail.", "erro");
    else avisar("Enviamos um link de acesso pro seu e-mail.");
  }

  async function entrarComGoogle() {
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  }

  return (
    <section className="mx-auto max-w-sm space-y-5">
      <h1 className="text-xl font-semibold text-mariano-700">Entrar</h1>

      <form onSubmit={enviarLink} className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-mariano-700">Seu e-mail</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-mariano-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-mariano-500"
            placeholder="voce@email.com"
          />
        </label>
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-md bg-mariano-600 px-4 py-2 font-medium text-white hover:bg-mariano-700 disabled:opacity-60"
        >
          {enviando ? "Enviando..." : "Receber link de acesso"}
        </button>
      </form>

      <div className="flex items-center gap-3 text-xs text-mariano-400">
        <span className="h-px flex-1 bg-mariano-100" /> ou <span className="h-px flex-1 bg-mariano-100" />
      </div>

      <button
        onClick={entrarComGoogle}
        className="w-full rounded-md border border-mariano-200 px-4 py-2 font-medium text-mariano-700 hover:bg-mariano-50"
      >
        Continuar com Google
      </button>
    </section>
  );
}
