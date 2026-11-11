# Mundo da Gigi — ATUALIZAÇÃO v5: Polimento visual + lagoa viva

IMPORTANTE: Ainda é necessário implementar `UPDATE-V4.md` (seleção Valentina/Gigi/Dexter), porque a tentativa anterior não chegou a editar o projeto. Implementar V4 COMPLETA e esta V5 em cima do jogo existente. Não reescrever do zero e não remover funcionalidades já existentes (produtos, missões, portal, Sonho Mágico, música, mobile, emotes).

## Objetivo
Melhorar a beleza visual de forma segura, preservando a estética low-poly, leve e fofa. Não adicionar pós-processamento pesado que derrube celular. Preferir luz, materiais, animações e partículas leves.

## 1. Remover o avião
- Remover completamente o avião e a faixa que voavam sobre o mapa (componente, renderização, recursos não usados).
- A mensagem/marketing da Boutique permanece nos outdoors já existentes.

## 2. Lagoa viva com barquinhos 🛶
A lagoa do mundo normal deve virar um ponto mais bonito e interessante:
- Criar 2 barquinhos low-poly de madeira pequenos navegando lentamente em rotas circulares diferentes na água; um com vela listrada laranja/creme e outro com vela teal/creme (paleta Boutique do Gato).
- Cada barquinho deve ter leve balanço (bobbing e rotação) e sombra fake suave sobre a água.
- Deixar esteiras/ondinhas atrás de cada barco: 3-5 elipses/linhas translúcidas que aumentam e desaparecem; sem física real pesada.
- Opcional fofo: uma boia/peixinho acompanha um dos barcos.
- Manter a carpa já existente, mas adicionar 2-3 pequenos peixes saltando de vez em quando (arco simples acima d'água + splash circular).
- Aproximar-se de um barco: toast "Gigi adora ver os barquinhos navegando! ⛵"; completar uma nova missão "Veja os barquinhos da lagoa ⛵" (+5 felicidade).

## 3. Polimento do mundo normal
- Iluminação: directional light quente + hemisphere light suave; sombras já existentes devem ter bordas suaves (PCFSoftShadowMap se o renderer atual permitir), mantendo performance.
- Água: material teal/azul mais bonito com brilho especular falso, ondas lentas/sutis via variação de opacidade/cor ou geometria animada. Não exigir shader complexo.
- Vegetação: pequenas flores/butterflies já existentes devem balançar; adicionar algumas folhas/pétalas caindo perto de árvores e arbustos (partículas leves).
- Caminhos: variar um pouco pedras/cor para não parecer repetitivo, mantendo o visual low-poly.

## 4. Polimento do Sonho Mágico
- Não mexer na estrutura de voo/estrelas/portal que funciona.
- Intensificar aparência mágica de forma leve: névoa baixa sutil perto das ilhas, halos suaves em cristais, reflexo/contorno na lua e 1 estrela cadente ocasional.
- O rastro de arco-íris continua claramente visível; reduzir só se estiver muito pesado.

## 5. Restrições / teste
- Jogável no celular 390x844 sem botões sobrepostos.
- Manter o jogo leve: sem novos downloads 3D/GLTF/áudio; tudo com primitivas three.js e materiais simples.
- Rodar `npm run build` até passar.
