// Servidor de salas do MOBA Defender (Cloudflare Worker + Durable Object).
// Só junta os dois jogadores do mesmo código e repassa os recados entre eles: não guarda nada e não conhece as regras do jogo.
// Cada código de sala vira um Durable Object próprio, então uma sala nunca vê o que passa em outra.
import { DurableObject } from 'cloudflare:workers';

const CODIGO = /^[A-Z0-9]{4,8}$/, ID = /^[hg][a-z0-9]{1,12}$/;
const MAX_RECADO = 16384;        // a maior coisa que passa é a ficha da ligação direta (alguns KB)
const MAX_POR_SEG = 120;         // o jogo manda uns 15 por segundo; acima disso é abuso
const VIDA_MS = 4 * 3600 * 1000; // a sala some depois de 4 h, mesmo aberta
const ENTRADAS_POR_MIN = 30;     // por endereço, em cada servidor da Cloudflare: segura quem tenta adivinhar códigos

const entradas = new Map(); // ip -> [início da janela, contagem]; vive só na memória deste servidor
function muitasEntradas(ip) {
  const agora = Date.now(), e = entradas.get(ip);
  if (!e || agora - e[0] > 60000) { entradas.set(ip, [agora, 1]); if (entradas.size > 5000) entradas.clear(); return false; }
  return ++e[1] > ENTRADAS_POR_MIN;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/') return new Response('MOBA Defender: servidor de salas no ar.\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const m = u.pathname.match(/^\/sala\/([^/]+)$/);
    if (!m) return new Response('não encontrado', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('esperava WebSocket', { status: 426 });
    const origens = String(env.ORIGENS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (origens.length && !origens.includes(req.headers.get('Origin') || '')) return new Response('origem não autorizada', { status: 403 });
    const codigo = m[1].toUpperCase(), papel = u.searchParams.get('papel'), id = u.searchParams.get('id') || '';
    if (!CODIGO.test(codigo) || (papel !== 'h' && papel !== 'g') || !ID.test(id) || id[0] !== papel) return new Response('pedido inválido', { status: 400 });
    if (muitasEntradas(req.headers.get('CF-Connecting-IP') || '?')) return new Response('muitas tentativas, espere um minuto', { status: 429 });
    return env.SALAS.get(env.SALAS.idFromName(codigo)).fetch(req);
  }
};

export class Sala extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ritmo = new WeakMap(); }

  abertos(papel) { return this.ctx.getWebSockets(papel).filter(w => w.readyState === WebSocket.OPEN); }

  async fetch(req) {
    const u = new URL(req.url), papel = u.searchParams.get('papel'), id = u.searchParams.get('id');
    const [cli, srv] = Object.values(new WebSocketPair());
    // quem cria a sala ('h') precisa do código livre; quem entra ('g') precisa de alguém esperando e da vaga livre
    const erro = papel === 'h' ? (this.abertos('h').length ? 'ocupada' : null)
      : !this.abertos('h').length ? 'semsala' : this.abertos('g').length ? 'cheia' : null;
    if (erro) { srv.accept(); srv.send(JSON.stringify({ srv: erro })); srv.close(4000, erro); return new Response(null, { status: 101, webSocket: cli }); }
    this.ctx.acceptWebSocket(srv, [papel]); // com hibernação: sala parada não gasta nada
    srv.serializeAttachment({ papel, id });
    srv.send(JSON.stringify({ srv: 'ok' }));
    if (papel === 'h') await this.ctx.storage.setAlarm(Date.now() + VIDA_MS);
    return new Response(null, { status: 101, webSocket: cli });
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > MAX_RECADO) return;
    const agora = Date.now(), r = this.ritmo.get(ws) || { t: agora, n: 0 };
    if (agora - r.t >= 1000) { r.t = agora; r.n = 0; }
    if (++r.n > MAX_POR_SEG) { try { ws.close(4008, 'recados demais'); } catch {} return; }
    this.ritmo.set(ws, r);
    const { papel } = ws.deserializeAttachment() || {};
    for (const o of this.abertos(papel === 'h' ? 'g' : 'h')) { try { o.send(msg); } catch {} } // repassa como chegou: o jogo confere tudo do outro lado
  }

  async webSocketClose(ws, code) { this.saiu(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'tchau'); } catch {} }
  async webSocketError(ws) { this.saiu(ws); }

  saiu(ws) { // avisa quem ficou, como o "último recado" do MQTT
    const { papel, id } = ws.deserializeAttachment() || {};
    for (const o of this.abertos(papel === 'h' ? 'g' : 'h')) { try { o.send(JSON.stringify({ bye: 1, de: id })); } catch {} }
  }

  async alarm() { for (const w of this.ctx.getWebSockets()) { try { w.close(4001, 'a sala expirou'); } catch {} } }
}
