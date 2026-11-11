# Mundo da Gigi — ATUALIZAÇÃO v3: "Sonho Mágico da Gigi" ✨

O jogo (SPEC.md + UPDATE-V2.md + trilha sonora) está pronto e no ar. NÃO reescrever — evoluir. `npm run build` deve passar ao final.

## Conceito
O arranhador central (a casinha com a abertura escura) vira um **portal secreto**. Ao entrar, a Gigi é transportada para uma fase mágica: o "Sonho Mágico da Gigi" — mundo noturno de ilhas flutuantes onde ela VOA. Benchmarks: portais do CryptoGO, Nyan Cat (rastro de arco-íris), fases secretas de Mario, atmosfera Monument Valley/Ghibli.

## 1. O portal 🌀
- Ao se aproximar da abertura da casinha do arranhador, prompt "✨ Entrar no sonho?" (toast + encostar entra; não precisa de botão extra).
- Partículas de brilho roxas/douradas saindo da abertura da casinha o tempo todo (chama atenção).
- Transição: fade com estrelinhas/espiral de brilhos (~1,5s) para o mundo mágico. Mesma transição na volta.

## 2. O mundo mágico 🌙
Cena SEPARADA (componente MagicWorld) com:
- Céu noturno: fundo gradiente azul-profundo/roxo, estrelas (Points), lua grande low-poly, aurora colorida suave (planos ondulantes translúcidos com shader simples ou vertex colors animados).
- **Ilhas flutuantes** low-poly (8–12): topo de grama roxa/azulada, rocha embaixo em cone invertido, cristais brilhantes, árvores cor-de-rosa. Ilhas flutuam devagar (bobbing).
- Decoração: novelos de lã gigantes, almofadas flutuantes, peixes dourados low-poly nadando pelo ar em cardumes (movimento senoidal), vagalumes/partículas douradas.
- Uma ilha central maior com uma caminha mágica da Gigi e um **portal de volta** (arco brilhante).

## 3. Voo da Gigi 🌈
- Na fase mágica a Gigi VOA (estilo Nyan Cat): movimento livre WASD/setas + subir (Espaço) e descer (Shift ou C). Mobile: joystick + botões ⬆️/⬇️ no lugar de Pular/Correr.
- **Rastro de arco-íris** atrás dela enquanto se move (ribbon/trail de faixas coloridas que esmaecem, estilo Nyan Cat; pode usar drei Trail ou mesh custom).
- Patas recolhidas/esticadas em pose de voo, cauda esticada, leve ondulação do corpo.
- Limites suaves do mundo (esfera invisível ~raio 80; empurra de volta com aviso "✨ O sonho termina aqui...").

## 4. Objetivo: 7 Estrelas-Peixe ⭐🐟
- 7 colecionáveis "estrela-peixe" (peixinho dourado dentro de uma estrela brilhante, girando) escondidos: atrás de ilhas, dentro de um novelo, perto da lua, no meio de um cardume etc.
- HUD na fase mágica: contador "⭐ 3/7" + minimensagem a cada coleta ("A Gigi caçou uma estrela-peixe! ✨").
- Ao coletar as 7: celebração mágica (explosão de estrelas + arco-íris) e a Gigi ganha a **Coroa da Gigi 👑** — coroinha dourada low-poly que fica na cabeça dela PERMANENTEMENTE (inclusive de volta ao mundo normal). Mensagem: "Gigi, rainha do Sonho Mágico! 👑 Camilla deve estar orgulhosa 🧡". +20 felicidade.
- Estado da coroa persistido em localStorage.

## 5. Música e sons 🎶
- Na fase mágica: tocar APENAS track2.mp3 em loop (mais etérea), com fade entre mundos (fade out track atual ~1s, fade in track2). Ao voltar, retoma a playlist normal.
- Sons: "twinkle" sintetizado ao coletar estrela-peixe, acorde mágico ao entrar no portal.

## 6. Integração com missões 📋
- Nova missão: "Descubra o mundo secreto ✨" (entrar no portal).
- Nova missão: "Torne-se a rainha do sonho 👑" (coletar as 7 estrelas-peixe).
- Painel de missões acessível também na fase mágica.

## 7. Qualidade
- Trocar de cena deve preservar estado do mundo normal (felicidade, missões, itens).
- Performance mobile: mundo mágico também leve (instancing para estrelas/cristais, poucos materiais).
- A celebração final de felicidade 100 continua funcionando normalmente.
- `npm run build` sem erros.
