# Wave 8 — usabilidade, câmera e feedback

## Escopo aprovado
Evolução do projeto existente, sem cinema, vitrine/comunidade, novo mapa, engine de física ou dependências novas. Preservados três gatos e perfis de progresso, missões, produtos, músicas, barcos, portal/Sonho Mágico, brinquedos V6 e jardim/água/pegadas V7. Não houve remodelagem de vegetação; apenas redução de densidade no modo Leve. Folhas recortadas ficam para outra wave.

## Implementação
- **Câmera:** painel nativo recolhível com botões rotulados (giro, elevação, zoom e centralizar) e área própria de arraste mouse/toque; roda do mouse sobre canvas também controla zoom. Gestos globais não foram adicionados: joystick/emotes continuam donos dos seus próprios ponteiros. Botões têm foco visível e aria-labels.
- Órbita de 8–20 unidades, elevação de 0,32–1,05 rad; enquadramento retrato multiplica distância por 1,4. Interpolação em coordenadas esféricas impede que uma meia-volta atravesse o gato. Alvo acompanha o gato no chão/pulo/voo e câmera normal fica acima do solo. Movimento WASD/setas/joystick relativo à orientação efetiva da câmera, sem alterar subir/descer do voo. Não é um sistema novo de colisão da câmera com árvores/prédios.
- **Orientação:** Destinos recolhível (Brinquedos/Lagoa/Portal), uma seleção opcional com seta relativa à câmera e distância aproximada em metros; cancelamento explícito. A Lagoa aponta para margem acessível, não para o centro bloqueado por colisão. Sem teleporte. Seleção apagada ao mudar de mundo; destinos normais e guia ocultos no Sonho Mágico. Painéis funcionam como acordeão para não acumular HUD aberto.
- **Feedback:** contatos físicos já existentes com bolinhas/novelo, captura do rato, acertos na varinha, peças do puzzle e caixas acionam patada frontal de 280 ms e pequenas partículas. Gate compartilhado de 400 ms para novos efeitos/sons; física fake não foi substituída. Caixas também emitem impacto individual na queda e mantêm reset de 12 s.
- **Correção de recompensa:** varinha V6 tinha `done` mas o bloco de acerto não o consultava; contatos posteriores podiam continuar somando +10 felicidade. Agora uma rodada completada não distribui recompensas novamente. Meta de três acertos, cooldown de 650 ms e recompensas originais preservados.
- **Gráficos:** preferência global separada dos perfis dos gatos, `gigi-graphics` em localStorage, validação de valor e tolerância a storage indisponível. Padrão Leve em pointer coarse; Bonito no desktop. Troca imediata, sem reload nem remontar objetos de gameplay.
  - Leve: DPR 1, sombras do renderer desligadas, 40% dos tufos decorativos V7 (143/357 nesta cena), sem folhas caídas decorativas, 45% da emissão de partículas, sem brilho extra da água. Água, barcos, pegadas, brinquedos e todas as colisões continuam.
  - Bonito: DPR até 2 desktop / 1,6 touch; sombras existentes, densidade completa, ACES filmic/exposure 1,08, luz ambiente levemente quente com preenchimento de sombra frio; água V7 recebe pequenos reflexos dourados animados controlados por uniform. Sem bloom/composer novo: evitado para não introduzir dependência/custo e risco de estourar a cena. Brilhos mágicos já existentes continuam.

## Controles e teste manual
1. `npm run dev -- --host 0.0.0.0 --port 4174` (verificar a porta impressa: Vite procura outra se ocupada).
2. Escolher qualquer gato; andar com WASD/setas, Shift correr, Espaço pular; mobile joystick + ações existentes.
3. Abrir Câmera: usar ↶/↷, ↑/↓, +/−; arrastar somente na área pontilhada; Centralizar restaura ângulo/zoom. Desktop roda do mouse no mundo = zoom. Com foco em botão/summary, Espaço/Enter ativam a UI, não pulam.
4. Selecionar destino, observar seta/diminuir distância andando, cancelar com ×. Destino Lagoa leva à margem. Entrar no portal para verificar que destinos normais desaparecem.
5. Encostar andando nas bolas/novelo, perseguir rato e varinha, correr nas caixas; verificar patada, impacto, queda e missões. Repetir contatos na varinha concluída não soma felicidade.
6. Alternar Leve/Bonito sem reiniciar; recarregar e confirmar preferência e gato/perfis preservados.
7. Voo: joystick/WASD horizontal, Espaço/Subir para subir, Shift/C/Descer para descer; câmera segue a altitude e mantém órbita.

## Verificações executadas
- `npm run build`: TypeScript + Vite passaram.
- `git diff --check`: passou.
- `node --experimental-strip-types --test tests/*.test.mjs`: 3 testes passando (limites/zoom/ângulo, orientação compartilhada, gate de impacto). Testes escritos/executados antes dos módulos novos.
- Chromium desktop real, build estático em :4173 e Vite efetivo em :4174: seleção/início, UI de câmera e destino, movimento por eventos CDP de teclado. Software rendering lento; não é benchmark de FPS.
- Alternância gráfica observada no renderer real: sombras true/false, toneMapping ACES=4/None=0, exposure 1,08/1; grama 357/143, folhas decorativas true/false, uniform da água 1/0. Programas WebGL compilados com LINK_STATUS=true.
- `tests/wave8-browser.js`: **6 checks passando nos callbacks reais da cena**: bola se desloca e dispara patada, cooldown durante contato, missão da varinha completa, recompensa não se repete, caixas caem e missão completa, programas linkam. Execução determinística dos callbacks de useFrame, não corrida via teclado; usa posicionamento diagnóstico e altera progresso do perfil de teste. Rodar em perfil/browser de teste, após iniciar a partida; não usar como script sobre progresso pessoal. No console Vite: `import('/tests/wave8-browser.js').then(m => m.runWave8Checks()).then(console.table)`. Porta :4173 era servidor estático já existente; diagnóstico por import de fonte deve usar :4174.
- Chromium mobile emulado 390×844, DPR físico 2, touch habilitado antes do reload: três gatos visíveis na seleção, Dexter selecionado e persistido; HUD sem overflow horizontal. Toques reais CDP em joystick + arraste de câmera simultâneos mantiveram joystick ativo enquanto yaw mudou 0,4 rad; soltar encerrou joystick. Emotes e botões de ação continuaram visíveis.
- Mobile: trocar Leve → Bonito mostrou DPR 1 → 1,6 e sombras desligadas/ligadas, shaders linkando. Reload reteve Leve, Dexter e progresso distinto de Gigi. Guia de Brinquedos caiu de 17 m para 11 m com movimento real do joystick.
- Portal de ida/volta acionado por aproximação com posicionamento diagnóstico, não caminhada integral até o marco: mundo/flying alternam corretamente, destinos escondem e voltam. No Sonho Mágico, botão Subir real elevou Dexter de Y=104,5 para Y≈106,42, câmera orbitou e 48 programas WebGL linkaram; modo Leve também linkou.

## Limitações / não executado
Sem aparelho físico, medição de GPU/FPS, audição de sons/músicas ou repetição de todas as quinze missões/7 estrelas com os três gatos. Música/áudio/produtos não foram refeitos. Um teste inicial renderizando cada frame diagnóstico bloqueou software renderer; foi encerrado/reaberto e o harness passou a avançar callbacks sem renderizar centenas de frames síncronos. Não foi introduzido composer, portanto não há composer/bloom novo a validar. Nenhum deploy ou commit nesta wave.
