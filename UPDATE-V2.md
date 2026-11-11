# Mundo da Gigi — ATUALIZAÇÃO v2

O jogo da v1 (conforme SPEC.md) já está pronto e funcionando neste diretório. NÃO reescrever do zero — evoluir o código existente. `npm run build` deve continuar passando.

## Novos assets reais (já baixados em /public/assets/)
- `outdoor-rio-new-pet.jpg` — arte de divulgação do grupo WhatsApp "Rio New Pet" (com QR code)
- `logo-boutique.jpg` — logo da Boutique do Gato (gato preto mascote)
- Fotos reais de produto: `churu-atum-salmao.jpg`, `creamy-wanpy.jpg`, `combo-wanpy-saches.jpg`, `yowup-iogurte.jpg`, `cats-best-original.jpg`, `yeowww-catnip.jpg`
- Logos de marca: `carnilove-logo.png`, `tiki-cat-logo.png`, `wanpy-logo.png`, `catsbest-logo.png`, `yowup-logo.jpg`

## 1. Rótulos REAIS nos produtos 3D
Aplicar as fotos/logos como textura (TextureLoader / useTexture) na face frontal dos itens 3D correspondentes, mantendo o shape low-poly:
- Sachês → textura do produto correspondente (churu/wanpy/carnilove logo etc.)
- Creamy → `creamy-wanpy.jpg`
- Iogurte → `yowup-iogurte.jpg`
- Catnip → `yeowww-catnip.jpg` no pote (manter nome Meowijuana OU trocar para "Catnip Yeowww" — usar "Catnip Yeowww" pois a foto é dessa marca)
- Areia → `cats-best-original.jpg` no saco
- Adicionar um produto novo: **Churu Atum e Salmão** (petisco cremoso famoso, +15 felicidade) com sua foto real.
Plano de fundo branco das fotos é aceitável (vira "rótulo"). Lado não texturizado mantém cor sólida.

## 2. Outdoor de marketing 🪧
Um outdoor/billboard 3D grande à beira do caminho principal (duas pernas de madeira + painel) exibindo `outdoor-rio-new-pet.jpg` nítido (textura com anisotropy). Perto dele, um segundo outdoor menor com `logo-boutique.jpg` e o texto "boutiquedogato.com.br". Quando a Gigi chega perto do outdoor Rio New Pet, toast: "Rio New Pet — parceiros do bem-estar animal! 🐾".

## 3. Aviãozinho de marketing ✈️
Avião low-poly (primitivas) sobrevoando o mapa em círculo contínuo, puxando uma faixa/banner retangular com texto "BOUTIQUE DO GATO 🧡 boutiquedogato.com.br" (CanvasTexture com texto grande e legível, fundo laranja #F47B20, texto branco). Hélice girando, leve balanço. Sombra fake no chão opcional.

## 4. Botões de ações da Gigi 😺
Painel de botões de emote no HUD (desktop: cantos inferiores com atalhos 1-5; mobile: botões compactos acima do joystick). Ações com animação procedural + mensagem:
1. **Deitar** 💤 — Gigi deita e enrola a cauda, ZZZs flutuando. Aperta de novo ou anda para levantar.
2. **Cantar/Miar** 🎵 — cabeça para cima, notas musicais flutuando, sequência de miados sintetizados (WebAudio, 3-4 miados em tons diferentes, estilo "cantoria").
3. **Se lamber** 🧼 — senta e faz grooming (pata na cabeça), brilhinhos.
4. **Amassar pãozinho** 🍞 — patinhas dianteiras alternando no chão, corações.
5. **Ronronar** �routine — vibração sutil do corpo + som de ronronar sintetizado (oscilador ~25Hz com tremolo) por 4s, corações pequenos.
Ações são interrompidas se o jogador se mover.

## 5. Dedicatória para a Camilla 💌
- Tela inicial: abaixo do subtítulo, "Feito com carinho para a Camilla 🧡".
- Celebração final (felicidade 100): "Camilla, a Gigi está no máximo da felicidade! Obrigado por cuidar tão bem dos gatinhos 🧡" + link boutiquedogato.com.br.

## 6. Missões 🏆
Checklist "Missões da Gigi" (painel recolhível no HUD, ícone 📋):
- Experimente 5 produtos diferentes
- Fique doidona no catnip
- Alcance a varinha
- Use o banheirinho
- Derrube a prateleira
- Visite o outdoor do Rio New Pet
- Cante uma serenata (emote cantar)
Cada missão completada: ✅ + toast "Missão completa!" + bônus de felicidade (+5). Completar todas = chuva extra de confete.

## 7. Sons 🔊
WebAudio sintetizado apenas (nenhum arquivo de áudio): miado curto ao interagir com produto, miado-cantoria no emote, ronronar, "pop" suave ao completar missão, fanfarra simples na celebração. Botão mute 🔇 no HUD. Audio context só inicia após primeiro clique/toque (política de autoplay).

## Qualidade
- Texturas: usar os arquivos de /assets (servidos da pasta public), com `anisotropy` e `SRGBColorSpace` corretos.
- Manter 60fps alvo e jogabilidade mobile impecável (botões não podem atrapalhar o joystick).
- `npm run build` sem erros ao final.
