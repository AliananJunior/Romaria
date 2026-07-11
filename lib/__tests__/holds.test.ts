import { describe, expect, it } from "vitest";
import { holdAtivo, segundosRestantes } from "../holds";

describe("holds", () => {
  const agora = new Date("2026-07-09T12:00:00Z");

  it("hold no futuro está ativo; no passado, não", () => {
    const futuro = new Date("2026-07-09T12:10:00Z").toISOString();
    const passado = new Date("2026-07-09T11:50:00Z").toISOString();
    expect(holdAtivo({ status: "hold", hold_expira_em: futuro }, agora)).toBe(true);
    expect(holdAtivo({ status: "hold", hold_expira_em: passado }, agora)).toBe(false);
  });

  it("reserva confirmada não conta como hold ativo", () => {
    const futuro = new Date("2026-07-09T12:10:00Z").toISOString();
    expect(holdAtivo({ status: "confirmada", hold_expira_em: futuro }, agora)).toBe(false);
  });

  it("segundos restantes nunca fica negativo", () => {
    const passado = new Date("2026-07-09T11:59:00Z").toISOString();
    expect(segundosRestantes({ hold_expira_em: passado }, agora)).toBe(0);
    const futuro = new Date("2026-07-09T12:02:00Z").toISOString();
    expect(segundosRestantes({ hold_expira_em: futuro }, agora)).toBe(120);
  });
});
