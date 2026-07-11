import type { Config } from "tailwindcss";

// Paleta "Sagrado Moderno": branco manda, azul mariano na estrutura,
// dourado SÓ nos detalhes (borda de destaque, selo, ícone) — nunca preenchendo bloco.
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        mariano: {
          50: "#eef3fb",
          100: "#d7e2f4",
          500: "#2f5aa8", // azul mariano base — o tom da estrutura
          600: "#264a8c",
          700: "#1d3a6e",
        },
        dourado: {
          400: "#d4af37",
          500: "#c39a2b", // detalhe apenas: filete, selo, hover de link importante
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
