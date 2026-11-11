# Mundo da Gigi — jogo 3D surpresa

## Objetivo
Jogo web 3D fofo e polido, em português do Brasil, feito como surpresa para a dona da loja Boutique do Gato (boutiquedogato.com.br). A estrela é **Gigi**, uma gata preto e branco estilo "tuxedo" (tipo Frajola: corpo preto, peito/barriga/focinho/patas brancas).

## Referência de estilo
Jogo de referência: mundo aberto 3D low-poly visto de câmera alta/isométrica suave, chão verde, árvores low-poly, estradinhas, construções simples, atmosfera alegre (como CryptoGO). Visual low-poly flat-shaded, cores pastéis alegres, iluminação suave com sombras.

## Stack (obrigatório)
- Vite + React + TypeScript
- three.js via @react-three/fiber + @react-three/drei
- Zero assets externos pesados: TODA a geometria (gata, árvores, produtos, loja) construída com primitivas three.js (boxes, spheres, cylinders, cones) — estilo low-poly procedural. Nenhum download de modelos GLTF externos.
- Sons: opcional, pode usar WebAudio API para miados sintetizados simples (não baixar arquivos). Se ficar ruim, omitir som.
- Build estático (`vite build`) que funcione em Vercel sem backend.

## O mundo
Uma "ilha/vila" low-poly (~plano verde grande com borda) contendo:
- A lojinha **Boutique do Gato** (construção fofa com placa, telhado colorido, laranja/teal como o site: laranja #F47B20 e teal #0E8E8E aproximados)
- Árvores, flores, arbustos low-poly espalhados
- Caminhos de terra/pedra
- Uma caminha de gato / arranhador gigante como ponto central decorativo
- Céu azul claro, nuvens low-poly flutuando

## A Gigi
- Gata tuxedo low-poly feita de primitivas: corpo preto, peito e barriga brancos, focinho branco, 4 patas com "meias" brancas, cauda preta com ponta branca, olhos verdes, orelhas pretas triangulares.
- Animação procedural: cauda balança, corpo "quica" levemente ao andar, orelhas mexem.
- Controles: WASD/setas para andar (ela gira para a direção do movimento), Shift corre, Espaço pula (com mini squash-and-stretch). 
- **Mobile**: joystick virtual na tela (arrastar) + botão de pulo. O jogo TEM que ser jogável no celular — a destinatária vai abrir no celular.
- Câmera: terceira pessoa suave seguindo a Gigi (lerp), levemente alta.

## Gameplay — interagir com os produtos da loja
Produtos reais da Boutique do Gato espalhados pelo mundo como itens 3D colecionáveis/interativos (cada um com rótulo flutuante com o nome real):
1. **Sachês Tiki Cat / Carnilove / Wanpy Stew** — ao tocar, Gigi "come" (animação de pulinho feliz + corações), +10 pontos de felicidade.
2. **Creamy Wanpy / Tiki Cat Stix** (petisco cremoso) — +15 felicidade, corações extras.
3. **Catnip Meowijuana** 🌿 — Gigi fica DOIDONA por 8 segundos: corre 2x mais rápido, dá cambalhotas/giros, partículas verdes/estrelinhas ao redor. Efeito cômico.
4. **Varinha para gatos** — inicia mini-caçada: a varinha flutua e foge, se a Gigi alcançar ganha +25 felicidade e confete.
5. **Iogurte funcional** — +10 felicidade.
6. **Areia Cats Best / banheiro fechado** — easter egg: Gigi entra, telinha "momento privacidade 🙈", sai e +5.
7. Prateleiras na porta da loja com caixinhas; se a Gigi esbarrar correndo, caixinhas caem (física fake simples) — "Gigi!!! 😤" aparece na tela, mas +5 felicidade porque gato é assim mesmo.

## HUD / UI (em PT-BR, fofa)
- Medidor de **Felicidade da Gigi** (barra com corações, 0–100).
- Contador de petiscos comidos.
- Mensagens contextuais fofas ao interagir ("Gigi amou o sachê Tiki Cat! 😻", "Meowijuana ativada... Gigi entrou no modo turbo 🌿😵").
- Tela inicial: título "Mundo da Gigi 🐾", subtítulo "Um presente para a Boutique do Gato", instruções de controle, botão "▶ Brincar com a Gigi". Design dark com acentos laranja/teal (paleta do site).
- Ao encher a barra de felicidade (100): celebração final — confete, corações, mensagem "A Gigi está no máximo da felicidade! Obrigado por cuidar tão bem dos gatinhos 🧡" + link para boutiquedogato.com.br.

## Qualidade
- 60fps alvo; manter contagem de polígonos e draw calls baixas, usar instancing para árvores/flores se precisar.
- Deve rodar e ficar bonito tanto em desktop quanto em celular (responsivo, touch).
- Código organizado em componentes (Gigi.tsx, World.tsx, Products.tsx, HUD.tsx, etc.).
- `npm run build` precisa passar sem erros. Testar com `npm run dev` não é possível interativamente, mas garantir build limpo e lógica sólida.

## Entregável
Projeto completo em /root/gigi-game pronto para `vercel deploy`. Incluir vercel.json se necessário (SPA estática, output dist/).
