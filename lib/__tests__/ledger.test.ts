import { describe, expect, it } from "vitest";
import { calcularSaldo, estaQuitada, totalPago } from "../ledger";

// O saldo é o pilar do modelo de ledger — se essa conta errar, o resto desmorona.
describe("ledger", () => {
  it("saldo cai conforme os lançamentos entram", () => {
    expect(calcularSaldo(200, [])).toBe(200);
    expect(calcularSaldo(200, [{ tipo: "entrada", valor: 50 }])).toBe(150);
    expect(
      calcularSaldo(200, [
        { tipo: "entrada", valor: 50 },
        { tipo: "saldo", valor: 150 },
      ]),
    ).toBe(0);
  });

  it("estorno (valor negativo) devolve saldo devedor", () => {
    const lancamentos = [
      { tipo: "entrada" as const, valor: 50 },
      { tipo: "estorno" as const, valor: -50 },
    ];
    expect(totalPago(lancamentos)).toBe(0);
    expect(calcularSaldo(200, lancamentos)).toBe(200);
  });

  it("considera quitada quando saldo zera ou passa", () => {
    expect(estaQuitada(200, [{ tipo: "entrada", valor: 200 }])).toBe(true);
    expect(estaQuitada(200, [{ tipo: "entrada", valor: 199 }])).toBe(false);
  });
});
