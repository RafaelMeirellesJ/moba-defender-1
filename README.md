# MOBA Defender

Jogo de defesa de torres com campeões, para navegador. Três rotas, 10 campeões, itens com receita, arena contra bot e duelo online no mesmo mapa, por código de sala.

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

Tem que terminar com `regras ok`. Se mexer no duelo online, rode também:

```
node testes/test_duelo.js index.html
```

Tem que terminar com `duelo ok`.

## Como enviar

1. `git pull` sempre antes de começar, porque mais de uma pessoa mexe aqui.
2. Faça a mudança e rode o teste.
3. `git add -A`, `git commit -m "o que mudou"`, `git push`.

O que entra na `main` vai ao ar no endereço do jogo em cerca de um minuto.

## Modo online

Em Online, um jogador clica em Criar sala e passa o código de 5 letras; o outro digita o código e entra. Os dois caem no mesmo mapa: quem criou a sala é o azul (joga a arena inteira: torres, loja, campeão) e quem entrou comanda o campeão vermelho.

Como funciona por dentro:

- Os dois computadores rodam a mesma partida, passo a passo, e trocam só os comandos (cliques, habilidades, torres). A simulação não tem sorteio, então comandos iguais no mesmo passo dão a mesma partida nos dois lados.
- Cada comando vale alguns décimos de segundo depois de dado, para dar tempo de chegar ao outro lado. Essa folga é medida na largada.
- A cada poucos segundos os dois comparam um resumo da partida. Se divergirem, aparece o aviso "Partida fora de sincronia".
- Os recados passam pelo servidor MQTT público `broker.emqx.io`, gratuito e sem garantia de ficar no ar.

Qualquer mudança nas regras (`<script id="sim">`) precisa continuar sem sorteio e sem depender do relógio, senão os dois lados se separam.

## Direitos

Todos os direitos reservados. O código e a arte não podem ser copiados, redistribuídos ou usados em outro projeto sem autorização do autor.
