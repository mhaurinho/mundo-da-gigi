# Mundo da Gigi — ATUALIZAÇÃO v4: Escolha dos 3 Gatinhos 🐾

O jogo existente tem todas as atualizações v1-v3. NÃO reescrever do zero. Evoluir o código atual e manter portal/fase mágica, produtos, missões, música e mobile. No final `npm run build` deve passar sem erros.

## Contexto correto dos gatos
A imagem de referência está em `/public/assets/gigi-family-reference.jpg`.

Existem 3 personagens jogáveis, nesta ordem na tela de escolha:
1. **Valentina** (card da ESQUERDA): gata calico/tricolor — corpo majoritariamente branco, manchas grandes laranja/caramelo e marrom/preto, cauda fofa laranja/marrom, olho claro. Basear no gato da esquerda da foto.
2. **Gigi** (card CENTRAL e opção padrão): gata CINZA RAJADA/tabby — corpo cinza médio, listras cinza-escuras/pretas visíveis na lateral, cauda rajada escura, peito/barriga mais claros. Basear na gata cinza rajada da direita da foto. Ela é a dona do "Mundo da Gigi".
3. **Dexter** (card da DIREITA): gato preto e branco tuxedo / estilo Frajola — o modelo preto/branco JÁ existente no jogo. Renomeá-lo de Gigi para Dexter, sem perder sua aparência charmosa.

## 1. Tela de escolha
Depois da tela inicial (ou transformar a tela inicial em fluxo de 2 etapas elegante):
- Título: "Quem vai brincar hoje?"
- Subtítulo: "Escolha um dos gatinhos da Camilla 🧡"
- Três cards 3D/preview grandes, lado a lado no desktop e em carrossel/coluna no mobile.
- Card mostra mini-modelo animado low-poly, nome e perfil:
  - **Valentina** — "A charmosa tricolor"
  - **Gigi** — "A dona do mundo mágico" (badge "Principal")
  - **Dexter** — "O explorador Frajola"
- Card selecionado fica destacado com borda dourada, brilho e pequenas patinhas; botão "▶ Brincar com [nome]".
- Gigi deve vir pré-selecionada.
- Pequena animação: cada modelo pisca e mexe a cauda; no hover/touch do card, faz um pulinho.

## 2. Modelos jogáveis
Criar `Cat.tsx` (ou arquitetura equivalente) parametrizável por `catId`, em vez de duplicar a lógica do player:
- Manter animações e hitbox iguais para todos: caminhar, correr, pular, voar na fase mágica, deitar, cantar, lamber, amassar pãozinho e ronronar.
- **Gigi tabby**: materiais cinza com listras escuras feitas por faixas de geometria simples/curvas em corpo, patas e cauda. Focinho e peito off-white. Olhos verde/amarelo.
- **Valentina calico**: base branca, manchas low-poly laranja e marrom/pretas assimétricas no corpo/cabeça; cauda volumosa em segmentos com laranja/marrom. Olhos verde claros.
- **Dexter tuxedo**: reutilizar a Gigi preta/branca antiga, agora chamada Dexter. Olhos verdes.
- Visual continua low-poly coerente; não usar GLTF/assets externos.

## 3. Personalização dinâmica no jogo
- HUD passa de "Felicidade da Gigi" para "Felicidade da [nome selecionado]".
- "Missões da Gigi" vira "Missões de [nome]".
- Toasts/ações usam o nome do selecionado: "Valentina amou o sachê!", "Dexter entrou no modo turbo!", etc.
- No portal: se for Gigi, texto "Entrar no Sonho Mágico da Gigi?". Se outro, "Acompanhar Gigi no Sonho Mágico?".
- Na fase mágica, objetivo/HUD adapta: "Estrelas-peixe: x/7" sem supor personagem, mas a narrativa continua sendo o mundo da Gigi.
- Ao conquistar a coroa: "[nome], convidado de honra do Sonho Mágico da Gigi! 👑". A coroa é exibida no personagem que a conquistou e persistida POR personagem em localStorage.
- Tela final de felicidade: "Camilla, [nome] está no máximo da felicidade!".

## 4. Persistência e troca
- Guardar último gato escolhido em localStorage (ex. `gigi-selected-cat`) e pré-selecionar na próxima visita, mas permitir sempre trocar.
- No HUD, adicionar pequeno botão 🐾 "Trocar gatinho". Ao clicar: confirmar opcionalmente "Trocar de gatinho? Você continuará no começo da vila" e voltar à tela de escolha, preservando progresso/missões/recompensas por personagem.
- Não quebrar a música nem os botões mobile quando troca.

## 5. Qualidade/móvel
- Seleção precisa caber e ser bonita em 390×844; evitar cards pequenos demais.
- Gigi cinza rajada deve estar claramente diferente de Dexter preto/branco na tela de escolha e mundo.
- `npm run build` limpo.
