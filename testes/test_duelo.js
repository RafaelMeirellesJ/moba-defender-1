// Duelo no mesmo mapa, só as regras (sem navegador): o campeão vermelho obedece a comandos, e a mesma lista de comandos dá a mesma partida.
// Uso: node testes/test_duelo.js index.html   (ou bastiao.html)
const fs = require('fs'), assert = require('assert');
const html = fs.readFileSync(process.argv[2], 'utf8');
const SIM = new Function('module', html.match(/<script id="sim">([\s\S]*?)<\/script>/)[1] + ';return SIM')(undefined);
const DT = 1 / 30, run = (g, s) => { for (let i = 0; i < Math.round(s / DT); i++) SIM.step(g, DT); };
const novo = () => { const g = SIM.newGame('brann'); SIM.startArena(g, 'normal', 'varek'); SIM.callWave(g); return g; };

{ // nasce no portal e fica parado: sem comando, não anda sozinho
  const g = novo(); assert(g.arena.human && g.arena.hero === 'varek', 'arena com campeão vermelho humano');
  run(g, 7); const e = SIM.redOf(g); assert(e, 'campeão vermelho no mapa depois de 6 s');
  const x0 = e.x, y0 = e.y; run(g, 3); assert(Math.hypot(e.x - x0, e.y - y0) < 1, 'parado sem comando');
  // anda para onde mandam
  SIM.redOrder(g, x0 - 300, y0 + 200); run(g, 0.5); const d1 = Math.hypot(e.x - (x0 - 300), e.y - (y0 + 200)); assert(d1 < 350, 'andou na direção do clique'); run(g, 8);
  assert(Math.hypot(e.x - (x0 - 300), e.y - (y0 + 200)) < 4 && e.tx == null, 'chegou e parou');
}
{ // golpes: dano e atordoamento no campeão azul, recarga, investida
  const g = novo(); run(g, 7); const e = SIM.redOf(g), h = g.hero;
  e.x = h.x + 150; e.y = h.y; const hp0 = h.hp;
  assert(SIM.redCast(g, 'q', h.x, h.y) === true, 'Q saiu'); assert(h.hp < hp0 && h.stunT > 0, 'Q feriu e atordoou o azul');
  assert(SIM.redCast(g, 'q', h.x, h.y) === false, 'Q em recarga não sai de novo');
  const x1 = e.x; assert(SIM.redCast(g, 'w', e.x + 1000, e.y) === true && Math.abs(e.x - x1 - SIM.RED.w.range) < 1, 'W salta até o limite do alcance');
  assert(SIM.redCast(g, 'x', 0, 0) === false && SIM.redCast(g, 'r', NaN, 0) === false, 'comando inválido é recusado');
}
{ // ataca o que foi marcado: o campeão azul e o Núcleo azul
  const g = novo(); run(g, 7); const e = SIM.redOf(g), h = g.hero;
  h.x = 1000; h.y = 700; e.x = h.x + 60; e.y = h.y; // longe do cristal azul, que cura o campeão
  e.x = h.x + 60; e.y = h.y; SIM.redOrder(g, h.x, h.y - 22); assert(e.aim === 'hero', 'clique no campeão azul marca ele');
  const hp0 = h.hp; run(g, 2.5); assert(h.hp < hp0, 'bateu no campeão azul');
  h.dead = true; h.respawn = 99; e.hp = e.maxHp = 1e6; // tira o azul da frente e deixa o vermelho de pé sob o tiro do cristal
  SIM.redOrder(g, SIM.BASE.x, SIM.BASE.y - 60); assert(e.aim === 'core', 'clique no Núcleo azul marca ele');
  const l0 = g.lives; run(g, 25); assert(g.lives < l0, 'o Núcleo azul perdeu vidas: ' + l0 + ' -> ' + g.lives);
}
{ // cai e renasce no portal
  const g = novo(); run(g, 7); const e = SIM.redOf(g); SIM.hurt(g, e, 1e9, 'phys'); run(g, 1);
  assert(!SIM.redOf(g), 'caiu'); run(g, g.arena.A.respawn + 1); assert(SIM.redOf(g), 'renasceu');
}
{ // mesma lista de comandos, mesma partida (é disso que a sincronia entre os dois computadores depende)
  const jogo = () => { const g = novo(), S = SIM.SOCKETS.filter(S => Math.hypot(S.x - SIM.BASE.x, S.y - SIM.BASE.y) < 700);
    for (let i = 0; i < 30 * 150; i++) {
      if (i % 240 === 60) SIM.place(g, S[(i / 240 | 0) % S.length].id, SIM.ORDER[(i / 240 | 0) % 5]);
      if (i % 200 === 10) SIM.orderAt(g, 700 + (i % 7) * 60, 800 - (i % 5) * 40);
      if (i % 170 === 5) SIM.redOrder(g, 900 + (i % 9) * 70, 500 + (i % 4) * 90);
      if (i % 260 === 100) SIM.redCast(g, 'qwr'[(i / 260 | 0) % 3], g.hero.x, g.hero.y);
      if (i % 310 === 150) SIM.cast(g, 'q', 900, 600);
      SIM.step(g, DT); g.events.length = 0;
    }
    return JSON.stringify([g.t, g.gold, g.lives, g.wave, g.hero.x, g.hero.y, g.hero.hp, g.enemies.map(e => [e.id, e.x, e.y, e.hp]), g.allies.length, g.towers.map(t => [t.id, t.hp]), g.ecore.hp]); };
  const a = jogo(), b = jogo(); assert(a === b, 'duas partidas com os mesmos comandos ficaram diferentes'); assert(a.length > 200, 'partida com conteúdo');
}
{ // a arena contra o bot continua com o bot no comando
  const g = SIM.newGame('brann'); SIM.startArena(g, 'normal'); SIM.callWave(g); assert(!g.arena.human && !SIM.redOf(g), 'sem humano: é o bot');
  run(g, 20); const e = g.enemies.find(e => e.type === 'inv_' + g.arena.hero); assert(e, 'campeão do bot no mapa');
  const x0 = e.x, y0 = e.y; run(g, 6); assert(Math.hypot(e.x - x0, e.y - y0) > 5, 'o bot anda sozinho');
}
console.log('duelo ok');
