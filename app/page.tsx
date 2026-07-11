import { redirect } from "next/navigation";

// a raiz não tem conteúdo próprio — manda direto pra vitrine de excursões
export default function Home() {
  redirect("/excursoes");
}
