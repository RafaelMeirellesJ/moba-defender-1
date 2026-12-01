# Servidor de salas

Serve só para o **duelo online por código**. Ele junta os dois jogadores do mesmo código e repassa os recados entre eles. Não guarda nada e não conhece as regras do jogo.

- Na maioria das partidas ele só apresenta os dois. Depois os computadores se falam direto (WebRTC), e o servidor quase não trabalha.
- Quando a rede não deixa ligação direta (alguns 4G, redes de empresa), ele repassa os comandos da partida.
- Cada código vira uma sala separada (um Durable Object). Uma sala nunca vê o que passa em outra.
- Uma sala aceita só **um criador e um convidado**. Um terceiro recebe "sala cheia".
- A sala some quando quem criou sai, ou depois de 4 horas.
- Só páginas dos endereços listados em `ORIGENS` (no `wrangler.toml`) podem abrir salas.
- Cada endereço de internet pode abrir no máximo 30 salas por minuto, o que segura quem tenta adivinhar códigos.

Roda no **plano grátis da Cloudflare** (Workers Free), que não pede cartão. Se a cota do dia acabar, o jogo usa sozinho o servidor público de reserva até a cota voltar, à meia-noite UTC. Nada é cobrado.

## Publicar (uma vez)

1. Crie uma conta grátis em https://dash.cloudflare.com/sign-up.
2. Nesta pasta, rode:
   ```
   npm install
   npx wrangler login
   npx wrangler deploy
   ```
   O `login` abre o navegador para você autorizar. No primeiro `deploy`, a Cloudflare pede para escolher o nome do seu subdomínio `workers.dev`.
3. O `deploy` termina mostrando o endereço, algo como `https://moba-salas.SEU-NOME.workers.dev`. Abra esse endereço no navegador: tem que aparecer "servidor de salas no ar".
4. Coloque esse endereço em `SALA_SERVIDOR`, no `index.html`, e envie a mudança.

Para publicar uma mudança no servidor depois, é só rodar `npx wrangler deploy` de novo.

## Testar no seu computador

```
npm install
npm run dev
```

Em outro terminal, nesta pasta:

```
node teste.mjs
```

Tem que terminar com `servidor ok`. Para testar o servidor já publicado: `node teste.mjs https://moba-salas.SEU-NOME.workers.dev`. Nesse caso, `http://localhost:8000` precisa estar em `ORIGENS`, que é o padrão.

Para testar o duelo inteiro em dois navegadores, veja `testes/test_online.js`.

## Se o jogo for para outro endereço

Acrescente o endereço novo em `ORIGENS`, no `wrangler.toml`, separado por vírgula e sem barra no fim (exemplo: `https://meujogo.com`). Depois rode `npx wrangler deploy`.
