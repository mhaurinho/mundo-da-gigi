# Mundo da Gigi — ATUALIZAÇÃO v6: Quintal dos Brinquedos 🧶

Evoluir o jogo existente. NÃO reescrever. Manter seleção dos 3 gatos, lagoa, produtos, portal e todos os recursos. `npm run build` deve passar.

## Direção
O usuário quer mais interações físicas divertidas no estilo Bruno Simon, mas com organização e leveza: criar UMA área "Quintal dos Brinquedos" perto da Boutique/ao lado do caminho, bem legível, sem espalhar objetos pelo mapa inteiro. Usar física fake/scripted via distância + lerp/velocidade simples — NÃO instalar engine física.

## Produtos reais de brinquedos do catálogo
Basear os nomes/categorias no portfólio real Boutique do Gato:
- All For Paws (AFP)
- Catnip Orgânico Yeowww
- Catnip Meowijuana
- Varinhas para Gatos
- Quebra-Cabeça
- Arranhador para Gatos

## Objetos interativos obrigatórios
1. **Bolinhas AFP** (3 bolas coloridas): ao encostar/correr, empurrar no chão (velocidade/direção fake, desacelera e quica uma vez em obstáculos/borda). Se o gato correr atrás por alguns segundos: toast "[nome] não larga a bolinha AFP!" + felicidade.
2. **Novelo de lã gigante**: rolável, deixa um fio/linha curta que aparece atrás enquanto gira; se for empurrado até o tapete marcado, mini objetivo "Leve o novelo para a caminha" + recompensa.
3. **Ratinho Catnip Yeowww**: objeto pequeno. Ao tocar, ele faz movimento de fuga em zigue-zague por 5 segundos; alcançar completa uma caçada, partículas verdes e inicia/renova modo catnip.
4. **Varinha para Gatos**: ao entrar perto, um brinquedo de pena preso na ponta flutua em 3-4 pontos próximos; o gato precisa tocar 3 vezes. A cada patada há partículas; ao completar +15 felicidade.
5. **Caixas de brinquedos Boutique do Gato**: pilha de 4 caixas leves/prateleira baixa. Quando o gato bate correndo, tombam em sequência via rotação lerp e se espalham um pouco. Mostrar "[nome] fez bagunça na Boutique! 😼". Depois de 12s elas se arrumam magicamente de volta.
6. **Quebra-cabeça de petiscos**: tabuleiro baixo com 4 peças coloridas. Passar sobre/empurrar todas as peças deixa o tabuleiro "resolvido", libera corações e +10 felicidade.

## HUD / missões
- Nova seção ou mini contador: "Brincadeiras: x/5" com tooltip em mobile; não poluir HUD.
- 5 missões novas:
  - Corra atrás da bolinha AFP
  - Leve o novelo para a caminha
  - Alcance o ratinho Catnip Yeowww
  - Vença a varinha para gatos
  - Faça bagunça na Boutique
- Cada uma +5 felicidade; completar as cinco: confete e toast "[nome] é a campeã das brincadeiras! 🏆".
- Todos os textos usam o gato selecionado dinamicamente (Valentina/Gigi/Dexter) e persistem por personagem.

## Visual/organização
- Área delimitada por tapete/tatame low-poly claro, cestinha de brinquedos e plaquinha "Cantinho de Brincar"; algumas almofadas, mas sem poluir.
- Elementos visuais inspirados no catálogo e paleta laranja/teal da Boutique.
- Para celular: interações só por encostar/movimentar; nenhum botão extra obrigatório.

## Qualidade
- Manter performance mobile: poucos objetos, simples geometria, nenhuma dependência pesada.
- Não quebrar colisões atuais, portal, lagoa ou os produtos.
- Rodar `npm run build` ao final.
