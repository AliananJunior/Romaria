import { FormExcursao } from "@/components/admin/FormExcursao";

export default function NovaExcursaoPage() {
  return (
    <section className="mx-auto max-w-lg space-y-4">
      <h1 className="text-xl font-semibold text-mariano-700">Nova excursão</h1>
      <FormExcursao />
    </section>
  );
}
