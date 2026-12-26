# Mundo da Gigi 🐾

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)

Jogo web 3D em português do Brasil, feito como presente para a [Boutique do Gato](https://boutiquedogato.com.br). O jogador escolhe um dos gatinhos da Camilla — **Valentina**, **Gigi** ou **Dexter** — e explora um mundo low-poly com a loja, produtos, brinquedos, missões e um mundo secreto.

Versão publicada: [mundo-da-gigi.vercel.app](https://mundo-da-gigi.vercel.app/)

## Visão geral

- Interface em PT-BR, com tela inicial para escolher o gato e HUD de felicidade, petiscos, patas e brincadeiras.
- Controles de desktop: `WASD` ou setas para andar, `Shift` para correr e `Espaço` para pular. No celular, joystick virtual e botões de ação.
- Cena 3D com React Three Fiber e Drei; estado do jogo em Zustand.
- Build estático com Vite, configurado para Vercel em `vercel.json` (`dist/`, sem backend).
- Assets locais em `public/assets/`: fotos e logos da loja, além de duas faixas em `public/assets/music/`.

A tela inicial identifica a versão **v9**, com ciclo dia/noite, laser, guarda-roupa 3D e link para a loja.

## Como rodar localmente

Requisito de Node.js herdado do Vite 8.3.8 no lockfile: `^20.19.0 || >=22.12.0`.

```bash
npm install
npm run dev
```

O Vite imprime a URL local (em geral `http://localhost:5173`). Os scripts reais do `package.json` são:

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe o servidor de desenvolvimento (`vite`) |
| `npm run build` | Checa o TypeScript (`tsc --noEmit`) e gera o build de produção (`vite build`) |
| `npm run preview` | Serve o build gerado (`vite preview`) |

Não há script `test` no `package.json`. Os arquivos em `tests/` são diagnósticos pontuais; o comando usado na wave 8 está em [`UPDATE-V8-USABILITY.md`](UPDATE-V8-USABILITY.md).

## Estrutura básica

```text
.
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vercel.json
├── public/
│   └── assets/          # imagens, logos e músicas
├── src/                 # jogo (React + Three.js)
│   ├── main.tsx
│   ├── App.tsx
│   ├── Scene.tsx
│   ├── Cat.tsx
│   ├── World.tsx
│   ├── HUD.tsx
│   └── ...
├── tests/               # testes e checagens de navegador
├── SPEC.md              # especificação inicial
└── UPDATE-V*.md         # notas das waves seguintes
```

## Documentação no repositório

- [`SPEC.md`](SPEC.md) — objetivo, stack e gameplay da primeira versão.
- [`UPDATE-V2.md`](UPDATE-V2.md) a [`UPDATE-V8-USABILITY.md`](UPDATE-V8-USABILITY.md) — evolução do jogo (assets reais, brinquedos, visual, usabilidade).
