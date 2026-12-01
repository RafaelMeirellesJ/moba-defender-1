# MOBA Defender

Jogo de defesa de torres com campeões, para navegador. Três rotas, 10 campeões, itens com receita, arena contra bot e partida online por código de sala.

**Jogar:** https://jpschwab.github.io/moba-defender/

## Como o jogo é feito

O jogo inteiro está em um arquivo só, `index.html`. Não tem instalação nem etapa de montagem.

- As regras ficam no bloco `<script id="sim">` (campeões, habilidades, torres, inimigos, itens, bot). É código puro, sem tela.
- O resto do arquivo é a tela: desenho, sons, loja, painéis e o modo online.
- `arte/` tem as imagens e `som/` tem os sons e a trilha.

## Rodar no seu computador

Na pasta do projeto:

```
python -m http.server 8000
```

Depois abra http://localhost:8000 no navegador.

## Antes de enviar uma mudança

Rode o teste das regras (precisa do Node; leva uns 3 minutos, porque robôs jogam partidas inteiras):

```
node testes/test2.js index.html
```

Tem que terminar com `regras ok`.

## Como enviar

1. `git pull` sempre antes de começar, porque mais de uma pessoa mexe aqui.
2. Faça a mudança e rode o teste.
3. `git add -A`, `git commit -m "o que mudou"`, `git push`.

O que entra na `main` vai ao ar no endereço do jogo em cerca de um minuto.

## Modo online

Em Online, um jogador clica em Criar sala e passa o código de 5 letras; o outro digita o código e entra. A ligação entre os dois usa PeerJS com o servidor público `0.peerjs.com`.

## Direitos

Todos os direitos reservados. O código e a arte não podem ser copiados, redistribuídos ou usados em outro projeto sem autorização do autor.
