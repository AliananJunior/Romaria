import { NextResponse } from "next/server";
import { criarSupabaseServer } from "@/lib/supabase/server";

// Callback do OAuth/magic link: troca o "code" da URL pela sessão (cookies). Sem
// essa rota, o Google/magic link volta com um código que ninguém resgata e o login
// não completa.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const proximo = searchParams.get("next") ?? "/excursoes";

  if (code) {
    const supabase = await criarSupabaseServer();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(`${origin}${proximo}`);
}
