// Teste do servidor de salas com dois jogadores de mentira.
// Uso: em um terminal, `npm run dev`; em outro, `node teste.mjs` (ou `node teste.mjs https://moba-salas.SEU-NOME.workers.dev`)
const BASE = (process.argv[2] || 'http://localhost:8787').replace(/^http/, 'ws').replace(/\/$/, '');
const ORIGEM = 'http://localhost:8000';
const assert = (c, m) => { if (!c) { console.error('FALHOU:', m); process.exit(1); } console.log('ok -', m); };
const codigo = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');

function abre(cod, papel, id = papel + Math.random().toString(36).slice(2, 8), origem = ORIGEM) {
  return new Promise(ok => {
    const ws = new WebSocket(`${BASE}/sala/${cod}?papel=${papel}&id=${id}`, { headers: { Origin: origem } });
    const c = { ws, id, recebidos: [], primeiro: null, fechou: null };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (!c.primeiro) { c.primeiro = m; ok(c); } else c.recebidos.push(m); };
    ws.onclose = e => { c.fechou = e.code; ok(c); };
    ws.onerror = () => { c.fechou ??= 'erro'; ok(c); };
  });
}
const espera = ms => new Promise(r => setTimeout(r, ms));

const A = codigo();
const g0 = await abre(A, 'g'); assert(g0.primeiro?.srv === 'semsala', 'entrar em sala que não existe responde "semsala" na hora');
const h = await abre(A, 'h'); assert(h.primeiro?.srv === 'ok', 'quem cria a sala recebe "ok"');
const h2 = await abre(A, 'h'); assert(h2.primeiro?.srv === 'ocupada', 'segundo criador no mesmo código recebe "ocupada"');
const g = await abre(A, 'g'); assert(g.primeiro?.srv === 'ok', 'quem entra recebe "ok"');
const g2 = await abre(A, 'g'); assert(g2.primeiro?.srv === 'cheia', 'terceiro jogador recebe "cheia"');

h.ws.send(JSON.stringify({ ola: 1, de: h.id })); g.ws.send(JSON.stringify({ oi: 1, de: g.id }));
await espera(300);
assert(g.recebidos.some(m => m.ola) && h.recebidos.some(m => m.oi), 'os recados passam de um para o outro');
assert(!h.recebidos.some(m => m.ola) && !g.recebidos.some(m => m.oi), 'ninguém recebe o próprio recado de volta');

const B = codigo(), hb = await abre(B, 'h'), gb = await abre(B, 'g');
h.ws.send(JSON.stringify({ segredo: 1 })); await espera(300);
assert(!gb.recebidos.length && !hb.recebidos.length, 'outra sala não vê nada da primeira');

const t0 = Date.now(); for (let i = 0; i < 40; i++) g.ws.send(JSON.stringify({ t: i })); await espera(400);
assert(h.recebidos.filter(m => 't' in m).length === 40, `rajada de 40 recados chega inteira (${Date.now() - t0} ms)`);

g.ws.close(); await espera(400);
assert(h.recebidos.some(m => m.bye && m.de === g.id), 'quando um sai, o outro recebe "bye" com o nome de quem saiu');
const g3 = await abre(A, 'g'); assert(g3.primeiro?.srv === 'ok', 'a vaga liberada aceita outro jogador');

const ruim = await abre(codigo(), 'h', undefined, 'https://site-estranho.example'); assert(ruim.fechou && !ruim.primeiro, 'página de outro endereço é recusada');

for (const c of [h, g3, hb, gb]) c.ws.close();
console.log('servidor ok');
process.exit(0);
