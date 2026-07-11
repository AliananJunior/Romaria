#!/usr/bin/env node
// Setup interativo do .env — "janela de perguntas" no terminal.
//
// Lê o .env.example pra saber QUAIS chaves pedir (e as dicas nos comentários),
// pergunta cada valor e grava o .env sozinho. Nunca põe segredo no código:
// o .env é ignorado pelo git (.gitignore) e só existe na sua máquina.
//
// Uso:  node scripts/setup-env.mjs      (ou:  pnpm setup)
//
// - Enter em branco mantém o valor que já está no seu .env (mostrado como [atual]).
// - Segredos NUNCA são impressos de volta no terminal.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { stdin as input, stdout as output } from "node:process";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const caminhoExample = join(raiz, ".env.example");
const caminhoEnv = join(raiz, ".env");

if (!existsSync(caminhoExample)) {
  console.error("✗ Não achei o .env.example na raiz do projeto. Abortando.");
  process.exit(1);
}

// Chaves cujo valor é segredo — não ecoamos o valor atual, só sinalizamos que existe.
const SEGREDO = /(KEY|TOKEN|SECRET|SENHA|PASSWORD|SERVICE_ROLE)/i;

// Faz o parse do .env.example preservando os comentários como "dicas" de cada bloco.
function parseExample(texto) {
  const itens = [];
  let dicasAcumuladas = [];
  for (const linhaBruta of texto.split(/\r?\n/)) {
    const linha = linhaBruta.trim();
    if (linha === "") {
      dicasAcumuladas = [];
      continue;
    }
    if (linha.startsWith("#")) {
      dicasAcumuladas.push(linha.replace(/^#+\s?/, ""));
      continue;
    }
    const eq = linha.indexOf("=");
    if (eq === -1) continue;
    const chave = linha.slice(0, eq).trim();
    const padrao = linha.slice(eq + 1).trim();
    itens.push({ chave, padrao, dicas: dicasAcumuladas });
    dicasAcumuladas = [];
  }
  return itens;
}

// Lê valores atuais do .env (se existir) pra usar como default.
function lerEnvAtual() {
  const mapa = {};
  if (!existsSync(caminhoEnv)) return mapa;
  for (const linha of readFileSync(caminhoEnv, "utf8").split(/\r?\n/)) {
    const l = linha.trim();
    if (!l || l.startsWith("#")) continue;
    const eq = l.indexOf("=");
    if (eq === -1) continue;
    mapa[l.slice(0, eq).trim()] = l.slice(eq + 1).trim();
  }
  return mapa;
}

// Escapa aspas/quebras pra gerar uma linha .env válida. Só usa aspas se precisar.
function formatarLinha(chave, valor) {
  const precisaAspas = /[\s#"'$]/.test(valor);
  if (!precisaAspas) return `${chave}=${valor}`;
  const escapado = valor.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `${chave}="${escapado}"`;
}

async function main() {
  const itens = parseExample(readFileSync(caminhoExample, "utf8"));
  const atual = lerEnvAtual();
  const rl = createInterface({ input, output });

  // Leitor de linhas próprio: bufferiza as linhas e resolve uma pergunta por vez.
  // Funciona tanto no terminal (uma linha por Enter) quanto quando as respostas
  // vêm por pipe (ex.: testes/CI) — nesse caso o stream fecha e o resto vira "".
  const buffer = [];
  const fila = [];
  let fechado = false;
  rl.on("line", (l) => {
    const esperando = fila.shift();
    if (esperando) esperando(l);
    else buffer.push(l);
  });
  rl.on("close", () => {
    fechado = true;
    while (fila.length) fila.shift()(null); // respostas restantes = EOF
  });
  const perguntar = (texto) => {
    output.write(texto);
    if (buffer.length) return Promise.resolve(buffer.shift());
    if (fechado) return Promise.resolve(null);
    return new Promise((resolve) => fila.push(resolve));
  };

  console.log("\n== Setup do Romaria — vou perguntar cada chave e gravar no .env ==");
  console.log("   (Enter em branco mantém o valor atual. O .env NÃO vai pro git.)\n");

  const respostas = {};
  for (const { chave, padrao, dicas } of itens) {
    for (const dica of dicas) console.log(`  • ${dica}`);

    const jaTem = atual[chave] !== undefined && atual[chave] !== "";
    const eSegredo = SEGREDO.test(chave);
    let sufixo;
    if (jaTem) sufixo = eSegredo ? " [atual: ****, Enter mantém]" : ` [atual: ${atual[chave]}]`;
    else if (padrao) sufixo = ` [exemplo: ${padrao}]`;
    else sufixo = "";

    const digitado = ((await perguntar(`${chave}${sufixo}: `)) ?? "").trim();

    let valor;
    if (digitado !== "") valor = digitado;
    else if (jaTem) valor = atual[chave];
    else valor = padrao; // pode ficar vazio — a pessoa preenche depois

    respostas[chave] = valor;
    console.log("");
  }

  rl.close();

  const cabecalho = [
    "# Gerado por scripts/setup-env.mjs — valores locais, NÃO versionar.",
    "# Rode `pnpm setup` de novo pra alterar.",
    "",
  ];
  const corpo = itens.map(({ chave }) => formatarLinha(chave, respostas[chave] ?? ""));
  writeFileSync(caminhoEnv, cabecalho.concat(corpo).join("\n") + "\n", "utf8");

  const faltando = itens.filter(({ chave }) => !respostas[chave]).map((i) => i.chave);
  console.log(`✓ .env gravado em ${caminhoEnv}`);
  if (faltando.length) {
    console.log(`⚠ Ainda em branco (preencha quando tiver): ${faltando.join(", ")}`);
  }
  console.log("  Lembrete: o .env é ignorado pelo git — seus segredos ficam só aqui.\n");
}

main().catch((err) => {
  console.error("✗ Deu ruim no setup:", err.message);
  process.exit(1);
});
