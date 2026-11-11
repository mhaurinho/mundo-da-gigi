# V7 — piloto visual: lagoa e bordas do jardim

## Escopo e decisões

- Evolução do jogo existente, não uma reconstrução. O piloto fica num raio de 12 unidades da lagoa e nas bordas externas do jardim de brinquedos (raio de 8). Nenhum cinema/comunidade, física ou pós-processamento foi adicionado.
- `VisualGarden.tsx`: vegetação e rastros procedurais, sementes fixas. O layout, colisões, caminhos e posições dos produtos/brinquedos continuam iguais.
- Grama: clusters irregulares com até **360 tufos**, cada um com cinco lâminas triangulares sólidas; **357** instâncias geradas neste layout. Um único mesh/material, variações de tamanho/verde, vento por shader Lambert leve. Tufos ficam fora dos caminhos, lagoa, objetos e superfície jogável do jardim.
- Interação: proximidade de gato no chão inclina/afasta e comprime os tufos; amortecimento rápido ao contato e recuperação mais lenta. Matrizes atualizadas imperativamente apenas enquanto mudam; nenhuma atualização React por tufo/frame. Sem colisões novas nem alteração do controlador do gato.
- Árvores: copas arredondadas/floridas próximas à lagoa substituídas por grupos de volumes facetados; pinheiros mantêm o núcleo e ganham volumes complementares. **23** volumes instanciados, tons variados e balanço mínimo no shader. Uma submissão instanciada para sombras; profundidade/sombra usa geometria estática (movimento visual pequeno), evitando shader de profundidade adicional.
- Folhas caídas: até **100**, **74** geradas, em uma instância de mesh nas bordas dos caminhos (nunca no eixo livre). Tons areia/rosa/verde seco preservam a paleta Boutique.
- Patinhas: pool circular de **48** planos com desenho procedural, alternância lateral, espaçamento por distância e fade entre 1,4 e 5 segundos. Somente no piloto e no terreno/caminho livre; exclui água, objetos, cama, superfície de brinquedos, saltos, voo, mundo mágico, gato oculto e pausa. Distância é reiniciada em teleporte/voo para não criar rastros de travessia.
- Água da lagoa: teal, ondas baixas por shader, linhas suaves e espuma discreta junto à margem, sem reflexão/refração cara. Barcos, peixes, missão e plantas aquáticas mantidos; folhas de nenúfar elevadas ligeiramente para não disputar profundidade com as cristas das ondas.
- Luz normal ligeiramente mais quente; mantém uma única luz direcional e os limites de resolução existentes (1024 touch / 2048 desktop). Usa `PCFShadowMap` com raio 2: o Three instalado avisou que `PCFSoftShadowMap` foi removido e já recorria automaticamente a PCF; o tipo explícito elimina essa incompatibilidade. Sem luzes extras ou cascatas. A luz do mundo mágico não foi alterada.
- Preservados sem alterações de código: três gatos, seleção/progresso por gato, `Toys.tsx` completo, produtos, portais, mundo mágico, áudio/músicas e controles.

## Verificação executada

- `npm run build`: TypeScript e bundle de produção aprovados.
- `git diff --check`: aprovado.
- Navegador local: build estático em `127.0.0.1:4173` e diagnósticos no Vite em `4174` (4173 já estava ocupado; nenhum servidor preexistente foi interrompido).
- Inspeção visual desktop da lagoa: água teal, margem, grama agrupada, folhas e novas copas visíveis; caminhos/produtos legíveis e barcos presentes. Aproximação à lagoa disparou texto e missão, alterando felicidade para 5% e checklist para 1/15.
- Viewport mobile **390 × 844**, touch habilitado antes do reload: cena renderizada, joystick, correr/pular e HUD dentro da tela, sem overflow horizontal. Dexter selecionado apareceu no modelo e HUD; reload preservou a seleção e o progresso observado (5%, 1/15).
- Entrada por teclado CDP exercitada: gato mudou de posição. O renderer headless tem pacing irregular; isso NÃO é benchmark de velocidade/FPS.
- Diagnósticos WebGL: todos os programas consultados com `LINK_STATUS = true`; contagens reais dos pools conferidas na cena.
- Testes determinísticos chamando os callbacks reais de frame do R3F: escala vertical de tufo diminuiu perto do gato e aumentou ao afastá-lo; patinha criada no terreno; após seis segundos simulados, nenhum rastro ativo; tentativa durante voo não alterou nascimentos. No build de produção, 70 passos de teste reutilizaram os 48 slots sem expansão; guardas de voo e salto impediram novos rastros. Estes são testes de callbacks/tempo simulado, não caminhadas completas em tempo real.

## Limites / próximo playtest

- Não foi medido FPS em celular físico; o mundo existente já tem muitas submissões de desenho. O piloto acrescenta cinco meshes visuais, quatro deles instanciados, com limites fixos.
- Vento/água estilizados, sem simulação física; sombras de copas não acompanham o minúsculo deslocamento do vento. Água não usa espelhamento/refração.
- Nenhum teste end-to-end novo de todos os brinquedos, músicas, voo e portais foi feito nesta wave; esses módulos foram preservados, não declarados retestados. Valentina permaneceu disponível na seleção, mas o teste de modelo desta wave usou Gigi e Dexter.
- Emojis aparecem como caixas no headless (limitação de fontes já existente). Durante navegação/diagnósticos no servidor dev também apareceram avisos React de desmontagem síncrona; o build estático voltou a renderizar normalmente. Não se afirma console dev totalmente limpo.
- Captura desktop da build final: `/root/.hermes/cache/scratch/gigi-v7-desktop.png`.
- Sem commit e sem publicação. Playtest final e deploy ficam para o agente principal.
