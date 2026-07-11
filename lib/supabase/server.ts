import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

// client pros Server Components / Server Actions — carrega a sessão do usuário
// pelos cookies, então continua tudo sob RLS (o usuário só vê o que é dele)
export async function criarSupabaseServer() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          // em Server Component puro isso pode falhar (não dá pra escrever cookie);
          // o middleware é quem renova a sessão, então aqui a gente só tenta
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            /* chamado de um Server Component — sem problema, middleware cobre */
          }
        },
      },
    },
  );
}
