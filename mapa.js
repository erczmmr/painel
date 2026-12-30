// Mapa da equipe. Todo texto vindo de arquivo entra por textContent, nunca como HTML.
const $ = (s) => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const el = (t, p = {}, ...f) => { const e = document.createElement(t); for (const k in p) k in e ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...f.filter((x) => x != null)); return e };
const sv = (t, p = {}, ...f) => { const e = document.createElementNS(NS, t); for (const k in p) e.setAttribute(k, p[k]); e.append(...f); return e };
const post = async (u, o) => { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Não deu certo. Tente de novo.'); return j };
const num = (n) => n.toLocaleString('pt-BR'), curto = (n) => n >= 1e6 ? (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : n >= 1e4 ? Math.round(n / 1e3).toLocaleString('pt-BR') + ' mil' : num(n), reais = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dia = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), data = (t) => t ? dia(t) + ' às ' + hora(t) : '';
// No site (celular) o painel é só para consulta: os dados vêm cifrados de um gist, e a chave chega depois do # no link.
// Marca: no computador, cada uma tem a sua porta; no celular, o endereço diz (?marca=ia) e cada uma lê o seu arquivo cifrado.
const IA = location.protocol === 'https:' ? new URLSearchParams(location.search).get('marca') === 'ia' : location.port === '8800', TOM = IA ? '255,95,210' : '0,255,156'; document.body.classList.toggle('ia', IA);
const LONGE = location.protocol === 'https:', TXT = IA ? 'painel-ia.txt' : 'painel.txt', GIST = '665af4bf41d6dc126baa5b830ff852e9', LOCAL = `http://127.0.0.1:${IA ? 8800 : 8799}/`, CHAVE = LONGE ? (location.hash.length > 30 ? location.hash.slice(1) : localStorage.getItem('chave') || '') : ''; let lidoEm = 0, copia = '';
async function lerDados() {
  if (!LONGE) { const r = await fetch('/mapa-dados'); if (!r.ok) throw 0; return r.text() }
  if (Date.now() - lidoEm < 7e4) return copia; if (!CHAVE) throw new Error('Abra pelo link completo, com o código depois do #.'); lidoEm = Date.now();
  try { // a API aceita 60 leituras por hora; acima disso, o endereço bruto serve uma cópia de até 5 min
    const b = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), api = await fetch('https://api.github.com/gists/' + GIST, { cache: 'no-store' }).catch(() => null), t = api?.ok ? (await api.json()).files[TXT]?.content || '' : await fetch(`https://gist.githubusercontent.com/erczmmr/${GIST}/raw/${TXT}`, { cache: 'no-store' }).then((r) => { if (!r.ok) throw 0; return r.text() }), d = b(t); let claro;
    try { claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, await crypto.subtle.importKey('raw', b(CHAVE), 'AES-GCM', false, ['decrypt']), d.slice(12)) } catch { throw new Error('O código do link não confere. Use o link completo.') }
    localStorage.setItem('chave', CHAVE); const m = JSON.parse(new TextDecoder().decode(claro)).mapa; if (!m) throw new Error('Os dados do mapa ainda não chegaram. Tento de novo em instantes.'); return copia = JSON.stringify(m);
  } catch (e) { lidoEm = Date.now() - 6e4; throw e }
}
for (const a of document.querySelectorAll('#marcas a')) { const ia = a.dataset.marca === 'ia'; if (ia === IA) a.setAttribute('aria-current', 'page'); if (LONGE) a.href = ia ? '?marca=ia' : './' } $('#completo').href = LOCAL;
if (LONGE) { document.body.classList.add('longe'); // no computador da equipe, vai para o painel completo; em outro aparelho, a leitura falha e fica aqui
  if (CHAVE && matchMedia('(pointer:fine)').matches) fetch(LOCAL + 'estado', { headers: { 'X-Chave': CHAVE }, targetAddressSpace: 'loopback' }).then((r) => { if (r.ok) location.replace(LOCAL) }).catch(() => {}) }
let D = null, sel = null, aba = 'entregas', assinatura = '';
// Posição fixa: quem passa trabalho para quem fica perto. copy > designer > social; roteirista > editor > social.
const LARGO = { copy: [370, 130], designer: [600, 92], social: [830, 130], editor: [975, 380], roteirista: [830, 630], produto: [600, 668], frontend: [370, 630], backend: [225, 380], gerente: [600, 380], reiner: [225, 610] };
// Janela estreita: o mesmo desenho, mais alto do que largo.
let LUGAR = LARGO, CHEIO = [0, 14, 1200, 850];
function medir() { const e = $('#palco').clientWidth < 700; LUGAR = e ? Object.fromEntries(Object.entries(LARGO).map(([k, [x, y]]) => [k, [600 + (x - 600) * .47, 380 + (y - 380) * 1.2]])) : LARGO; CHEIO = e ? [328, -60, 544, 900] : [0, 14, 1200, 850] }
const PASSA = [['copy', 'designer'], ['designer', 'social'], ['roteirista', 'editor'], ['editor', 'social'], ['copy', 'frontend'], ['backend', 'frontend'], ['produto', 'frontend']];
const PRIMEIRO = { livre: 'Livre', fazendo: 'Trabalhando', fila: 'Na fila', alerta: 'Atenção' };
const situacao = (a) => a.agora || a.tarefas.some((t) => t.status === 'fazendo') ? 'fazendo' : a.entregas.some((e) => ['falhou', 'conferir'].includes(e.situacao)) || a.tarefas.some((t) => t.status === 'bloqueado') ? 'alerta' : a.tarefas.length ? 'fila' : 'livre';
const corta = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;

// Ícones de traço, 24 x 24, um por papel
const IC = { reiner: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4', gerente: 'M12 3l2.600 5.400 5.900.800-4.300 4.100 1.100 5.900L12 16.300 6.700 19.200l1.100-5.900L3.500 9.200l5.900-.800z', social: 'M4 12v0M4 9v6h3l8 4.500v-15L7 9zM18.500 8.500a5 5 0 0 1 0 7', designer: 'M4 20l1.200-4.800L16.500 3.900l3.600 3.600L8.800 18.800zM14 6.400l3.600 3.600', copy: 'M5 4h14M5 9h14M5 14h9M5 19h6M17 14v6M14.500 20h5', editor: 'M4 6h16v12H4zM4 10h16M8 6v4M13 6v4M10.500 12.500l4 2-4 2z', roteirista: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5', produto: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', frontend: 'M3.500 5h17v12h-17zM9 21h6M12 17v4M10 8.500L7.500 11 10 13.500M14 8.500l2.500 2.500-2.500 2.500', backend: 'M5 4h14v6H5zM5 14h14v6H5zM8 7h.010M8 17h.010M12 7h4M12 17h4' };
const TI = (t) => /vídeo/i.test(t) ? 'M9 6.500l8 5.500-8 5.500z' : /página|notícia/i.test(t) ? 'M12 4a8 8 0 1 0 .010 0zM4 12h16M12 4c-5 5-5 11 0 16M12 4c5 5 5 11 0 16' : /venda|cliente/i.test(t) ? 'M5 8h14l-1 11H6zM9 8a3 3 0 0 1 6 0' : /facebook|instagram/i.test(t) ? 'M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 10c0 5.500-7 10-7 10z' : 'M7 4h7l4 4v12H7zM14 4v4h4M10 13h5M10 16h4';
const calmo = matchMedia('(prefers-reduced-motion:reduce)'), nos = {}; let ligados = '';
const DEFS = () => { const d = sv('defs'), g = (id, ...v) => { const e = sv('radialGradient', { id }); for (const [o, c, a] of v) e.append(sv('stop', { offset: o, 'stop-color': c, 'stop-opacity': a })); return e }; d.append(g('halo', [0, 'currentColor', .75], [.55, 'currentColor', .16], [1, 'currentColor', 0]), g('disco', ...(IA ? [[0, '#3a1d6e', 1], [.7, '#170a33', 1], [1, '#0a0418', 1]] : [[0, '#1b2623', 1], [.7, '#0a0d0c', 1], [1, '#040505', 1]])), g('sol', ...(IA ? [[0, '#fff5fd', 1], [.28, '#ff9de6', .95], [.62, '#b01fc0', .5], [1, '#3a0a6b', 0]] : [[0, '#f3fffa', 1], [.28, '#6dffc4', .95], [.62, '#00b36e', .5], [1, '#053d28', 0]]))); return d };
const tx = (c, y, z) => { const e = sv('text', { class: c, y }); if (z != null) e.textContent = z; return e };
// Cria os nós uma vez só; depois, pintar() muda o que mudou, sem reiniciar as animações.
function montar() {
  const m = $('#mapa'); m.replaceChildren(DEFS(), sv('g', { id: 'sats' }));
  D.agentes.forEach((a, i) => { const nuc = a.id === 'gerente', r = nuc ? 62 : 38, g = sv('g', { class: 'ag', tabindex: 0, role: 'button', 'data-id': a.id, style: `--i:${nuc ? 0 : i + 1}` }), c = sv('g', { class: 'corpo' + (nuc ? ' nucleo' : '') }), P = 2 * Math.PI * (r + 9);
    c.append(sv('circle', { r: r * 2.1, class: 'halo' + (nuc ? ' pulso' : '') }), sv('circle', { r, class: 'onda' }));
    if (nuc) { c.append(sv('circle', { r: r + 44, class: 'giro volta', 'stroke-width': 1, 'stroke-dasharray': '2 9' }), sv('circle', { r: r + 34, class: 'giro', 'stroke-width': 7, 'stroke-dasharray': '1.500 7.500', style: 'opacity:.35' }), sv('circle', { r: r + 25, class: 'giro volta', 'stroke-width': 2.5, 'stroke-dasharray': '90 34 20 34' })) }
    else c.append(sv('circle', { r: r + 17, class: 'giro', 'stroke-width': 1.2, 'stroke-dasharray': '46 14 6 14' }), sv('circle', { r: r + 22, class: 'giro volta', 'stroke-width': 3, 'stroke-dasharray': '1 11' }));
    const arco = sv('circle', { r: r + 9, class: 'arco', transform: 'rotate(-90)', 'stroke-dasharray': `0 ${P}` }); c.append(sv('circle', { r: r + 9, class: 'trilho' }), arco, sv('circle', { r, class: 'disco' })); if (nuc) c.append(sv('circle', { r: r - 6, fill: 'url(#sol)', class: 'pulso' }));
    c.append(sv('path', { d: IC[a.id], class: 'ico', transform: nuc ? 'scale(1.9) translate(-12 -12)' : 'scale(1.35) translate(-12 -12)', ...(nuc && { style: 'stroke:#03130c;stroke-width:1.6' }) }));
    const l2 = tx('linha2', r + (nuc ? 84 : 58)), nome = tx('nome', r + (nuc ? 66 : 40), a.id === 'produto' ? 'Produtos' : a.nome); g.append(c, nome, l2);
    g.onclick = () => escolher(a.id); g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(a.id) } }; dica(g, () => { const b = D.agentes.find((x) => x.id === a.id), n = D.numeros.agentes[a.id]; return `${b.nome}. ${b.papel}. ${num(n.passos[0])} passos em 7 dias.${b.agora ? ' Agora: ' + b.agora : ''}` });
    nos[a.id] = { g, arco, l2, P }; m.append(g) });
  posicionar(); ligados = '';
}
function posicionar() { for (const id in nos) nos[id].g.setAttribute('transform', `translate(${LUGAR[id].join(' ')})`) }
function desenhar() {
  if (!nos.gerente) montar(); const mx = Math.max(1, ...D.agentes.map((a) => D.numeros.agentes[a.id].passos[0]));
  for (const a of D.agentes) { const n = nos[a.id], s = situacao(a), c = `ag ${s}${sel && sel !== a.id ? ' fora' : ''}`; if (n.g.getAttribute('class') !== c) n.g.setAttribute('class', c); n.s = s; const f = D.numeros.agentes[a.id].passos[0] / mx; n.arco.setAttribute('stroke-dasharray', `${f * n.P} ${n.P}`); n.f = f;
    const t = `${a.entregas.length} entregas`; if (n.t !== t + s) { n.t = t + s; const x = sv('tspan'); x.textContent = PRIMEIRO[s]; n.l2.replaceChildren(t + ', ', x) } n.g.setAttribute('aria-label', `${a.nome}: ${PRIMEIRO[s]}, ${t}`) }
  const q = sel ? sel + JSON.stringify(D.agentes.find((a) => a.id === sel).entregas.slice(0, 10).map((e) => e.titulo)) : ''; if (q !== ligados) { ligados = q; $('#sats').replaceChildren(); SAT = []; if (sel) satelites($('#sats'), D.agentes.find((a) => a.id === sel)) }
}
// As 10 entregas mais novas orbitam o agente, viradas para fora do centro; a lista completa fica ao lado.
let SAT = [];
function satelites(m, a) {
  const [x, y] = LUGAR[a.id], G = LUGAR.gerente, v = a.entregas.slice(0, 10), nuc = a.id === 'gerente', base = nuc ? -Math.PI / 2 : Math.atan2(y - G[1], x - G[0]), leque = nuc ? Math.PI * 2 * (1 - 1 / v.length) : Math.PI * 1.3;
  v.forEach((e, i) => { const an = base + (v.length > 1 ? (i / (v.length - 1) - .5) * leque : 0), R = (i % 2 ? 188 : 124) + (nuc ? 42 : 0), px = x + Math.cos(an) * R, py = y + Math.sin(an) * R, foto = e.arquivo && /\.(png|jpe?g)$/i.test(e.arquivo);
    const g = sv('g', { class: 'ent', transform: `translate(${px} ${py})`, tabindex: 0, role: 'button', 'aria-label': `${e.tipo}: ${e.titulo}`, style: `--i:${i}` }), c = sv('g', { class: 'corpo' }); c.append(sv('circle', { r: 17, class: 'b' }));
    if (foto) { const k = sv('clipPath', { id: 'c' + i }); k.append(sv('circle', { r: 16 })); c.append(k, sv('image', { href: '/ver?p=' + encodeURIComponent(e.arquivo), x: -16, y: -16, width: 32, height: 40, preserveAspectRatio: 'xMidYMin slice', 'clip-path': `url(#c${i})` })) } else c.append(sv('path', { d: TI(e.tipo), transform: 'scale(.78) translate(-12 -12)' }));
    g.append(c, tx('', 31, corta(e.titulo, 21))); g.onclick = () => abrirEntrega(e); g.onkeydown = (k) => { if (k.key === 'Enter') abrirEntrega(e) }; dica(g, () => `${e.tipo}: ${e.titulo}`); m.append(g); SAT.push([px, py, performance.now() + i * 35]) });
}
medir(); let vb = [...CHEIO], anim = 0; $('#mapa').setAttribute('viewBox', vb.join(' '));
function camera() {
  const p = $('#palco').getBoundingClientRect(), l = $('#det').hidden || p.width < 700 ? 0 : 452; let alvo = CHEIO; if (sel) { const h0 = 520, livre = Math.max(200, p.width - l), h = Math.max(h0, 500 * p.height / livre), w = h * p.width / p.height, [x, y] = LUGAR[sel]; alvo = [x - w * livre / p.width / 2, y - h / 2, w, h] }
  cancelAnimationFrame(anim); const de = [...vb], ini = performance.now(), dur = calmo.matches ? 1 : 900, passo = (t) => { const k = Math.min(1, (t - ini) / dur), s = 1 - (1 - k) ** 4; vb = de.map((d, i) => d + (alvo[i] - d) * s); $('#mapa').setAttribute('viewBox', vb.join(' ')); if (k < 1) anim = requestAnimationFrame(passo) }; anim = requestAnimationFrame(passo);
}

// Fundo em canvas: retícula polar, varredura, conexões e pacotes. Pacote rápido e cheio = agente trabalhando; lento = só a ligação.
const cv = $('#fundo'), cx = cv.getContext('2d'), COR = { livre: '0,229,255', fazendo: TOM, fila: IA ? '255,210,31' : '185,140,255', alerta: '255,77,104' }, INICIO = performance.now(); let W = 0, H = 0, mx = 0, my = 0, ax = 0, ay = 0;
const po = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: .25 + Math.random() * .75, v: .3 + Math.random() }));
function tamanho() { const r = $('#palco').getBoundingClientRect(), d = Math.min(2, devicePixelRatio); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0) }
$('#palco').addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5 });
const curva = (a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k] }, bez = (a, c, b, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] };
const chuva = document.createElement('canvas'), ch = chuva.getContext('2d'), SIN = '01<>[]{}/=+*#$%&;:01ABCDEF'; let gotas = [], tch = 0;
function chover(t) {
  if (chuva.width !== Math.round(W) || chuva.height !== Math.round(H)) { chuva.width = Math.round(W); chuva.height = Math.round(H); gotas = Array.from({ length: Math.ceil(W / 22) }, () => ({ y: Math.random() * H * 1.6 - H * .6, v: 5 + Math.random() * 9, c: Math.random() < .13 ? '185,140,255' : Math.random() < .1 ? '0,229,255' : TOM })); ch.font = "13px 'Cascadia Mono',Consolas,monospace" }
  if (t - tch < 50) return; tch = t; ch.globalCompositeOperation = 'destination-out'; ch.fillStyle = 'rgba(0,0,0,.075)'; ch.fillRect(0, 0, W, H); ch.globalCompositeOperation = 'source-over';
  gotas.forEach((g, i) => { ch.fillStyle = `rgba(${g.c},.75)`; ch.fillText(SIN[Math.random() * SIN.length | 0], i * 22 + 5, g.y); g.y += g.v; if (g.y > H + 20) { g.y = -20 - Math.random() * H * .5; g.v = 5 + Math.random() * 9 } });
}
// Decifra: o texto aparece por cima de caracteres sorteados e se resolve em meio segundo.
function decifrar(e, txt) { if (calmo.matches) return void (e.textContent = txt); e.setAttribute('aria-label', txt); const ini = performance.now(), p = (t) => { if (e.getAttribute('aria-label') !== txt) return; const k = Math.min(1, (t - ini) / 550), n = Math.floor(k * txt.length); e.textContent = txt.slice(0, n) + [...txt.slice(n)].map((c) => c === ' ' ? ' ' : SIN[Math.random() * SIN.length | 0]).join(''); if (k < 1) requestAnimationFrame(p) }; requestAnimationFrame(p) }
function quadro(t) {
  if (!document.hidden) pintar(t); if (!calmo.matches) requestAnimationFrame(quadro);
}
function pintar(t) {
  if (!W) tamanho(); const e = Math.min(W / vb[2], H / vb[3]), ox = (W - vb[2] * e) / 2 - vb[0] * e, oy = (H - vb[3] * e) / 2 - vb[1] * e, tela = ([x, y]) => [x * e + ox, y * e + oy], G = tela(LUGAR.gerente), abre = calmo.matches ? 1 : Math.min(1, (t - INICIO - 250) / 1500), sai = abre < 0 ? 0 : 1 - (1 - abre) ** 4;
  ax += (mx - ax) * .04; ay += (my - ay) * .04; cx.clearRect(0, 0, W, H);
  if (!calmo.matches) { chover(t); cx.globalAlpha = sel ? .1 : .2; cx.drawImage(chuva, 0, 0, W, H); cx.globalAlpha = 1 }
  for (const p of po) { const x = ((p.x + t * 1.2e-6 * p.v) % 1) * W - ax * 46 * p.z, y = p.y * H - ay * 46 * p.z; cx.fillStyle = `rgba(${TOM},${.1 + .3 * p.z * (.6 + .4 * Math.sin(t / 1400 * p.v + p.x * 40))})`; cx.fillRect(x, y, p.z * 1.7, p.z * 1.7) }
  const gx = G[0] - ax * 14, gy = G[1] - ay * 14; cx.lineWidth = 1;
  for (let i = 1; i < 7; i++) { cx.strokeStyle = `rgba(90,120,108,${.2 - i * .022})`; cx.beginPath(); cx.arc(gx, gy, i * 105 * e * sai, 0, 7); cx.stroke() }
  cx.beginPath(); for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, r = 420 * e * sai, l = i % 6 ? 5 : 13; cx.moveTo(gx + Math.cos(a) * r, gy + Math.sin(a) * r); cx.lineTo(gx + Math.cos(a) * (r + l), gy + Math.sin(a) * (r + l)) } cx.strokeStyle = `rgba(${TOM},.34)`; cx.stroke();
  if (cx.createConicGradient) { const a = t / 5200 % 1 * Math.PI * 2, g = cx.createConicGradient(a, gx, gy); g.addColorStop(0, `rgba(${TOM},0)`); g.addColorStop(.86, `rgba(${TOM},0)`); g.addColorStop(1, `rgba(${TOM},.085)`); cx.fillStyle = g; cx.beginPath(); cx.arc(gx, gy, 420 * e * sai, 0, 7); cx.fill() }
  if (!nos.gerente) return;
  for (const [a, b] of PASSA) linha(tela(LUGAR[a]), tela(LUGAR[b]), .16, '130,145,138', sel ? .06 : .24, sai, t, 0, e);
  for (const id in nos) if (id !== 'gerente') { const n = nos[id], v = n.s === 'fazendo'; linha(G, tela(LUGAR[id]), .07, COR[n.s] || COR.livre, sel && sel !== id ? .08 : v ? .95 : .5, sai, t, v ? 7 : 1 + Math.round((n.f || 0) * 2), e, v) }
  if (sel) { const o = tela(LUGAR[sel]); for (const [x, y, q] of SAT) { const k = calmo.matches ? 1 : Math.max(0, Math.min(1, (t - q) / 500)); linha(o, tela([x, y]), .1, COR.livre, .55, 1 - (1 - k) ** 3, t, 1, e) } }
}
function linha(a, b, k, cor, al, ate, t, n, e, vivo) {
  if (ate <= 0) return; const c = curva(a, b, k); cx.beginPath(); for (let i = 0; i <= 26; i++) { const [x, y] = bez(a, c, b, i / 26 * ate); i ? cx.lineTo(x, y) : cx.moveTo(x, y) }
  const g = cx.createLinearGradient(...a, ...b); g.addColorStop(0, `rgba(${cor},${al})`); g.addColorStop(1, `rgba(${cor},${al * .55})`); if (vivo) { cx.strokeStyle = `rgba(${cor},.14)`; cx.lineWidth = 9 * e; cx.stroke() } cx.strokeStyle = g; cx.lineWidth = vivo ? 2 : 1.1; cx.stroke(); if (ate < 1 || al < .15) return;
  for (let i = 0; i < n; i++) { const p = (t / (vivo ? 1700 : 6500) + i / n + a[0] * .001) % 1, volta = vivo && i % 2; for (let j = 0; j < 7; j++) { const q = p - j * .012; if (q < 0) break; const [x, y] = bez(a, c, b, volta ? 1 - q : q); cx.fillStyle = `rgba(${j ? cor : '245,255,250'},${(1 - j / 7) * Math.min(1, al + .25)})`; cx.beginPath(); cx.arc(x, y, (vivo ? 3 : 2) * (1 - j / 9), 0, 7); cx.fill() } }
}
const rascunho = {};
function escolher(id) {
  if (sel) rascunho[sel] = $('#texto').value; sel = id; const novo = id && $('#det').hidden; $('#det').hidden = !id; if (novo) { $('#det').classList.remove('entra'); void $('#det').offsetWidth; $('#det').classList.add('entra') } $('#palco').classList.toggle('foco', !!id); $('#voltar').hidden = !id; desenhar(); camera(); if (!id) return;
  const a = D.agentes.find((x) => x.id === id); decifrar($('#dnome'), a.nome); $('#dpapel').textContent = a.papel; $('#texto').value = rascunho[id] || ''; $('#texto').placeholder = id === 'gerente' ? 'O que a equipe deve fazer?' : `Peça algo para: ${a.nome}`; $('#aviso').textContent = ''; $('#falas').replaceChildren(); trocar(aba);
}
function trocar(n) { aba = n; for (const b of document.querySelectorAll('[data-aba]')) { b.setAttribute('aria-selected', b.dataset.aba === n); b.tabIndex = b.dataset.aba === n ? 0 : -1; $('#p-' + b.dataset.aba).hidden = b.dataset.aba !== n } if (n === 'entregas') listar(); if (n === 'conversa') { ultima = ''; conversar() } if (n === 'regras') carregarRegras() }
function listar() {
  const a = D.agentes.find((x) => x.id === sel), p = $('#p-entregas'), topo = p.scrollTop, f = [];
  if (a.agora) f.push(el('p', { className: 'nota' }, 'Agora: ' + a.agora));
  const presa = a.tarefas.filter((t) => t.status === 'bloqueado'), falha = a.entregas.filter((e) => ['falhou', 'conferir'].includes(e.situacao)); if (presa.length || falha.length) f.push(el('h3', { className: 'sub erro', style: 'margin-top:0' }, 'Precisa de atenção'), ...presa.map((t) => el('div', { className: 'item' }, 'Tarefa bloqueada: ' + t.titulo)), ...falha.map((e) => el('div', { className: 'item' }, `Post com problema (${e.situacao}): ${e.titulo}`)));
  if (!a.entregas.length) f.push(el('p', { className: 'vazio' }, 'Nenhuma entrega com link ainda. Peça a primeira em Falar com ele.'));
  for (const e of a.entregas) f.push(el('div', { className: 'item' }, e.arquivo && /\.(png|jpe?g)$/i.test(e.arquivo) ? el('img', { src: '/ver?p=' + encodeURIComponent(e.arquivo), alt: '', loading: 'lazy', onclick: () => ver(e.arquivo) }) : null, el('b', {}, e.titulo), el('small', {}, [e.tipo, e.situacao, data(e.t), e.local && 'no computador da equipe'].filter(Boolean).join(', ')), el('div', { className: 'acoes' }, e.url && el('a', { href: e.url, target: '_blank', rel: 'noopener' }, /kiwify/.test(e.url) ? 'Abrir página de compra' : /facebook|instagram/.test(e.url) ? 'Abrir o perfil' : 'Abrir a página'), e.arquivo && el('button', { className: 'liga', onclick: () => ver(e.arquivo) }, 'Ver aqui'), e.arquivo && el('button', { className: 'liga', onclick: () => abrir(e.arquivo) }, 'Abrir no computador'), e.arquivo && el('button', { className: 'liga', onclick: () => abrir(e.arquivo, 'pasta') }, 'Mostrar na pasta'))));
  const bloco = (t, v) => v.length && f.push(el('h3', { className: 'sub' }, t), ...v.map((x) => el('div', { className: 'item' }, el('span', {}, x.titulo), el('br'), el('small', {}, data(x.t)))));
  bloco('Tarefas abertas', a.tarefas.filter((t) => t.status !== 'bloqueado').map((t) => ({ ...t, titulo: ({ fazendo: 'Fazendo: ', fila: 'Na fila: ' })[t.status] + t.titulo }))); bloco('Últimas tarefas feitas', a.feitas); p.replaceChildren(...f); p.scrollTop = topo;
}
function abrirEntrega(e) { if (e.arquivo) ver(e.arquivo); else if (!e.url) { $('#vnome').textContent = e.titulo; $('#previa').replaceChildren(el('p', { style: 'padding:24px;text-align:center' }, 'Este arquivo fica no computador da equipe. Abra o painel lá para ver.')); if (!$('#ver').open) $('#ver').showModal() } else window.open(e.url, '_blank', 'noopener') }

// Conversa e regras
let ultima = '';
async function conversar() {
  if (!sel || aba !== 'conversa' || LONGE) return; const id = sel, c = await (await fetch('/conversa?agente=' + id)).json(); if (id !== sel) return; const s = JSON.stringify(c); if (s === ultima) return; ultima = s;
  const f = $('#falas'), fim = f.scrollHeight - f.scrollTop - f.clientHeight < 60; f.replaceChildren(...(c.falas.length ? c.falas.map((x) => el('div', { className: 'fala' + (x.de === 'eric' ? ' eu' : ''), title: data(x.t) }, x.texto)) : [el('p', { className: 'vazio' }, 'Escreva o pedido abaixo. "Fazer agora" começa na hora, neste computador.')]), ...(c.pensando ? [el('div', { className: 'fala vivo' }, 'Trabalhando: ' + (c.agora || 'começando'))] : [])); if (fim || c.pensando) f.scrollTop = f.scrollHeight;
  $('#parar').hidden = !c.pensando; $('#agora').disabled = $('#fila').disabled = c.pensando;
}
async function pedir(modo) { const t = $('#texto').value.trim(), a = $('#aviso'); a.className = 'nota'; if (!t) { a.textContent = 'Escreva o pedido primeiro.'; return $('#texto').focus() } $('#agora').disabled = $('#fila').disabled = true; try { await post('/pedir', { texto: t, agente: sel, modo }); $('#texto').value = ''; rascunho[sel] = ''; ultima = ''; a.textContent = `Pedidos nas últimas 24 horas: ${D.limite.usados + 1} de ${D.limite.total}.` } catch (e) { a.className = 'nota erro'; a.textContent = e.message; $('#agora').disabled = $('#fila').disabled = false } conversar(); atualizar() }
let regrasDe = '', regrasLidas = '';
async function carregarRegras() { if (LONGE) return; const id = sel, t = (await (await fetch('/regras?agente=' + id)).json()).texto || ''; if (id !== sel) return; if (regrasDe === id && $('#regras').value !== regrasLidas) return; regrasDe = id; $('#regras').value = regrasLidas = t; $('#ravisa').textContent = '' }
$('#salvar').onclick = async () => { const a = $('#ravisa'); a.className = 'nota'; try { await post('/regras', { agente: sel, texto: $('#regras').value }); regrasLidas = $('#regras').value; a.textContent = 'Regras salvas. Valem a partir do próximo trabalho.' } catch (e) { a.className = 'nota erro'; a.textContent = e.message } };
$('#agora').onclick = () => pedir('agora'); $('#fila').onclick = () => pedir('fila'); $('#parar').onclick = () => post('/parar?agente=' + sel, {}).catch(() => {}); $('#texto').onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) pedir('agora') };
$('#fecha').onclick = $('#voltar').onclick = () => { const id = sel; escolher(null); $(`[data-id="${id}"]`)?.focus() };
for (const b of document.querySelectorAll('[data-aba]')) { b.onclick = () => trocar(b.dataset.aba); b.onkeydown = (e) => { const v = [...document.querySelectorAll('[data-aba]')], i = v.indexOf(b) + ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] || 0); if (v[i] && v[i] !== b) { trocar(v[i].dataset.aba); v[i].focus() } } }
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || $('#ver').open) return; if ($('#lado').classList.contains('aberto')) return $('#lado').classList.remove('aberto'); if (sel) $('#fecha').click() });

// Biblioteca: só o que a equipe produziu, por tipo. Sai das entregas dos agentes, então se atualiza sozinha.
const GRUPOS = [['Posts', ['Imagem']], ['Carrosséis', ['Carrossel']], ['Legendas', ['Legenda']], ['Vídeos', ['Vídeo']], ['Roteiros', ['Roteiro', 'Legenda e conferência']], ['Notícias', ['Notícia']], ['Textos', ['Pesquisa', 'Texto de venda']], ['Produtos', ['Arquivo do cliente', 'Curso']], ['Capas', ['Capa']], ['Outros', ['Entrega']]];
const abertos = new Set(['Posts', 'Vídeos']); let bib = '', marcado = '';
const ICO = (d, c) => { const s = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': true }); s.append(sv('path', { d, fill: 'none', stroke: c, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return s };
const PASTA = 'M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', FOTO = 'M5 5h14v14H5zM5 16l4.500-4.500 3 3 2.500-2.500 4 4M9 9h.010';
function biblioteca() {
  const busca = $('#busca').value.trim().toLowerCase(), vis = new Set(), usa = new Set(GRUPOS.flatMap(([, t]) => t)), it = D.agentes.flatMap((a) => a.entregas).filter((e) => { const k = e.arquivo || e.url || e.tipo + e.titulo; if (!usa.has(e.tipo)) return false; return vis.has(k) ? false : vis.add(k) }), v = GRUPOS.map(([n, t]) => [n, it.filter((e) => t.includes(e.tipo) && (!busca || (e.titulo + ' ' + (e.arquivo || '')).toLowerCase().includes(busca))).sort((a, b) => n === 'Carrosséis' ? a.titulo.localeCompare(b.titulo, 'pt-BR', { numeric: true }) : b.t - a.t)]).filter(([, l]) => l.length);
  const s = JSON.stringify([busca, marcado, [...abertos], v.map(([n, l]) => [n, l.map((e) => e.titulo)])]); if (s === bib) return; bib = s; const foco = document.activeElement?.dataset?.k, topo = $('#arvore').scrollTop;
  $('#arvore').replaceChildren(el('ul', {}, ...v.map(([n, l]) => { const ab = !!busca || abertos.has(n), b = el('button', { className: 'no pasta' }, el('span', { className: 'seta' }, '▶'), ICO(PASTA, '#b98cff'), n, el('span', { className: 'qt' }, String(l.length))); b.dataset.k = 'g:' + n; b.setAttribute('aria-expanded', ab); b.onclick = () => { abertos.has(n) ? abertos.delete(n) : abertos.add(n); biblioteca() };
    return el('li', {}, b, ab ? el('ul', {}, ...l.map((e) => { const k = e.arquivo || e.url || e.tipo + e.titulo, img = e.arquivo && /\.(png|jpe?g)$/i.test(e.arquivo), f = el('button', { className: 'no' + (marcado === k ? ' aqui' : ''), title: e.titulo }, img ? el('img', { src: '/ver?p=' + encodeURIComponent(e.arquivo), alt: '', loading: 'lazy' }) : ICO(TI(e.tipo), '#00e5ff'), el('span', { className: 'tt' }, e.titulo)); f.dataset.k = k; f.onclick = () => { marcado = k; $('#caminho').textContent = e.arquivo || e.url || 'No computador da equipe'; abrirEntrega(e); biblioteca() }; return el('li', {}, f) })) : null) })));
  if (!v.length) $('#arvore').append(el('p', { className: 'nota', style: 'padding:8px 12px' }, busca ? 'Nada com esse nome.' : 'Ainda não há arquivos.')); $('#arvore').scrollTop = topo; if (foco) [...document.querySelectorAll('#arvore .no')].find((x) => x.dataset.k === foco)?.focus();
}
$('#busca').oninput = biblioteca;
$('#arvore').onkeydown = (e) => { const v = [...document.querySelectorAll('.no')], i = v.indexOf(document.activeElement); if (i < 0) return; const b = v[i], ab = b.getAttribute('aria-expanded'); if (e.key === 'ArrowDown') v[i + 1]?.focus(); else if (e.key === 'ArrowUp') v[i - 1]?.focus(); else if (e.key === 'ArrowRight' && ab === 'false' || e.key === 'ArrowLeft' && ab === 'true') b.click(); else return; e.preventDefault() };
$('#menu').onclick = () => $('#lado').classList.toggle('aberto'); $('main').addEventListener('click', (e) => { if (e.target.id !== 'menu') $('#lado').classList.remove('aberto') });

// Prévia
let vendo = ''; const extDe = (p) => p.split('.').pop().toLowerCase();
async function ver(p) {
  vendo = p; $('#vnome').textContent = p; const u = '/ver?p=' + encodeURIComponent(p), e = extDe(p), a = $('#previa'); a.replaceChildren(); if (!$('#ver').open) $('#ver').showModal();
  if (/^(png|jpe?g|webp|gif|svg)$/.test(e)) return a.append(el('img', { src: u, alt: p.split('\\').pop() })); if (/^(mp4|webm)$/.test(e)) return a.append(el('video', { src: u, controls: true })); if (/^(mp3|wav)$/.test(e)) return a.append(el('audio', { src: u, controls: true })); if (/^(pdf|html?)$/.test(e)) return a.append(el('iframe', { src: u, title: 'Prévia' }));
  const r = await fetch(u), t = r.ok ? await r.text() : (await r.json().catch(() => ({}))).erro || 'Não consegui abrir.'; if (vendo === p) a.replaceChildren(el(r.ok ? 'pre' : 'p', {}, t));
}
async function abrir(p, modo) { try { await post('/abrir', { p, modo }) } catch (e) { vendo = p; $('#vnome').textContent = p; $('#previa').replaceChildren(el('p', {}, e.message)); if (!$('#ver').open) $('#ver').showModal() } }
$('#vabre').onclick = () => abrir(vendo); $('#vpasta').onclick = () => abrir(vendo, 'pasta'); $('#vfecha').onclick = () => $('#ver').close(); $('#ver').onclose = () => { vendo = ''; $('#previa').replaceChildren() };

// Dica ao passar o mouse
function dica(e, f) { e.addEventListener('pointermove', (m) => { const d = $('#dica'); d.textContent = f(); d.hidden = false; const r = d.getBoundingClientRect(); d.style.left = Math.min(m.clientX + 14, innerWidth - r.width - 8) + 'px'; d.style.top = (m.clientY + r.height + 24 > innerHeight ? m.clientY - r.height - 10 : m.clientY + 16) + 'px' }); e.addEventListener('pointerleave', () => { $('#dica').hidden = true }) }

// Gráficos
const card = (t, c, ...f) => el('article', { className: 'card mold ' + c }, el('h3', {}, t), ...f);
const dif = ([a, b]) => { if (!D.numeros.temAnterior || !b) return el('div', { className: 'dif' }, `Sem semana anterior para comparar: os registros começam em ${dia(D.numeros.comeco)}.`); const p = Math.round((a - b) / b * 100); return el('div', { className: 'dif' }, `${p > 0 ? '▲ ' : p < 0 ? '▼ ' : ''}${Math.abs(p)}% ${p > 0 ? 'a mais' : p < 0 ? 'a menos' : 'de diferença'} que nos 7 dias anteriores (${curto(b)})`) };
function serie(c, cor, nome, area) {
  const v = D.numeros.dias, W = 560, H = 190, b = 24, mx = Math.max(1, ...v.map((d) => d[c])), passo = W / v.length, X = (i) => (i + .5) * passo, Y = (n) => H - b - (H - b - 26) * n / mx, s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': `${nome} por dia, últimos 14 dias` });
  for (const f of [.5, 1]) s.append(sv('line', { x1: 0, x2: W, y1: Y(mx * f), y2: Y(mx * f), stroke: '#1d2323' })); s.append(sv('line', { x1: 0, x2: W, y1: H - b, y2: H - b, stroke: '#3a4541' })); const alto = v.reduce((i, d, k) => d[c] > v[i][c] ? k : i, 0);
  if (area) { const d = sv('defs'), g = sv('linearGradient', { id: 'gr', x1: 0, x2: 0, y1: 0, y2: 1 }); g.append(sv('stop', { offset: 0, 'stop-color': '#0fa968', 'stop-opacity': .5 }), sv('stop', { offset: 1, 'stop-color': '#0fa968', 'stop-opacity': 0 })); d.append(g); const p0 = Math.max(0, v.findIndex((d) => d.t + 864e5 > D.numeros.comeco)), l = 'M' + v.map((d, i) => `${X(i)} ${Y(d[c])}`).slice(p0).join('L'); s.append(d, sv('path', { d: `${l}L${X(13)} ${H - b}L${X(p0)} ${H - b}Z`, fill: 'url(#gr)', class: 'area' }), sv('path', { d: l, fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-linejoin': 'round', pathLength: 1, class: 'traco' })) }
  v.forEach((d, i) => { const h = H - b - Y(d[c]), x = i * passo + 7, w = passo - 14, g = sv('g'); g.append(sv('rect', { x: i * passo, y: 0, width: passo, height: H, fill: 'transparent' })); if (h > 0) g.append(area ? sv('circle', { cx: X(i), cy: Y(d[c]), r: 4.5, fill: cor, stroke: '#0b0d0d', 'stroke-width': 2 }) : sv('path', { d: ((q) => `M${x} ${H - b}v${-(h - q)}q0 ${-q} ${q} ${-q}h${w - 2 * q}q${q} 0 ${q} ${q}v${h - q}z`)(Math.min(h, w / 2 - .5, 11)), fill: i > 6 ? cor : '#66716c', class: 'col' })); if (h > 0 && i === alto) { const t = sv('text', { x: Math.min(W - 26, X(i)), y: Y(d[c]) - 10, 'text-anchor': 'middle' }); t.textContent = curto(d[c]); g.append(t) } if (i % 3 === 1) { const t = sv('text', { x: X(i), y: H - 6, 'text-anchor': 'middle' }); t.textContent = dia(d.t); g.append(t) } dica(g, () => `${dia(d.t)}: ${num(d[c])} ${nome.toLowerCase()}`); s.append(g) });
  return el('div', {}, s, el('details', {}, el('summary', {}, 'Ver em tabela'), el('table', {}, el('tbody', {}, ...v.filter((d) => d[c]).map((d) => el('tr', {}, el('td', {}, dia(d.t)), el('td', { className: 'n' }, num(d[c]))))))));
}
const medidor = (nome, m) => { if (!m) return el('p', { className: 'vazio' }, nome + ': ainda não lido'); const r = Math.max(0, 100 - m.valor); return el('div', { className: 'med' }, el('div', { className: 'linha' }, el('span', {}, nome), el('b', {}, `${r}% livre`)), el('div', { className: 'barra' }, el('i', { style: `width:${r}%;background:${r < 15 ? '#ff4d68' : r < 35 ? '#a566f5' : '#00c97b'}` })), el('div', { className: 'dif' }, `${m.valor}% usado, ${m.msg}. Lido em ${data(m.t)}.`)) };
function rosca() {
  const n = D.numeros, top = n.errosPor, cor = { Comandos: '--s1', Navegador: '--s2', Arquivos: '--s3', 'Pesquisa na internet': '--s4', Outros: '--s5' }, taxa = n.execucoes[0] ? n.erros[0] / n.execucoes[0] * 100 : 0, s = sv('svg', { viewBox: '0 0 130 130', role: 'img', 'aria-label': 'Falhas por tipo' }), C = 2 * Math.PI * 50; let ac = 0;
  if (!n.falhas) s.append(sv('circle', { cx: 65, cy: 65, r: 50, fill: 'none', stroke: '#1c2221', 'stroke-width': 18 }));
  for (const [k, q] of top) { const f = q / n.falhas, a = sv('circle', { cx: 65, cy: 65, r: 50, fill: 'none', stroke: `var(${cor[k]})`, 'stroke-width': 18, 'stroke-dasharray': `${Math.max(.5, f * C - 2)} ${C}`, 'stroke-dashoffset': -ac * C, transform: 'rotate(-90 65 65)' }); dica(a, () => `${k}: ${q} falhas, ${Math.round(f * 100)}%`); s.append(a); ac += f }
  const t = sv('text', { x: 65, y: 67, 'text-anchor': 'middle', class: 'num' }); t.textContent = taxa.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'; const t2 = sv('text', { x: 65, y: 83, 'text-anchor': 'middle' }); t2.textContent = 'das ações'; s.append(t, t2);
  return el('div', { className: 'rosca' }, s, el('table', {}, el('tbody', {}, ...top.map(([k, q]) => el('tr', {}, el('td', {}, el('i', { className: 'pt', style: `background:var(${cor[k]})` }), k), el('td', { className: 'n' }, num(q)))))));
}
function uso() {
  const n = D.numeros, v = D.agentes.map((a) => ({ a, ...n.agentes[a.id] })).sort((x, y) => y.passos[0] - x.passos[0]), mx = Math.max(1, ...v.flatMap((x) => x.passos));
  return el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Agente'), el('th', { style: 'width:38%' }, 'Passos em 7 dias'), el('th', { className: 'n' }, 'Passos'), el('th', { className: 'n' }, 'Tokens'), el('th', { className: 'n' }, 'Pedidos seus'))), el('tbody', {}, ...v.map((x) => el('tr', {}, el('td', {}, x.a.nome), el('td', {}, el('div', { className: 'barra' }, el('i', { style: `width:${x.passos[0] / mx * 100}%` })), n.temAnterior ? el('div', { className: 'barra ant', title: `7 dias anteriores: ${x.passos[1]}` }, el('i', { style: `width:${x.passos[1] / mx * 100}%` })) : null), el('td', { className: 'n' }, num(x.passos[0])), el('td', { className: 'n' }, x.tokens[0] ? curto(x.tokens[0]) : 'sem registro'), el('td', { className: 'n' }, x.pedidos[0] ? `${x.pedidos[0]}${x.falhas[0] ? ` (${x.falhas[0]} com falha)` : ''}` : '0')))));
}
const vigia = new IntersectionObserver((v) => { for (const x of v) if (x.isIntersecting) { x.target.classList.add('vem'); vigia.unobserve(x.target); setTimeout(() => x.target.classList.remove('vem'), 2600) } }, { threshold: .15 });
// Números que sobem até o valor. Só animam quando o valor muda.
const vistos = {}; function sobe(e, k, n, f) { const de = vistos[k] ?? 0; vistos[k] = n; if (de === n || calmo.matches) return void (e.textContent = f(n)); const ini = performance.now(), p = (t) => { const q = Math.min(1, (t - ini) / 1400), s = 1 - (1 - q) ** 4; e.textContent = f(Math.round(de + (n - de) * s)); if (q < 1) requestAnimationFrame(p) }; requestAnimationFrame(p) }
const arcoDe = (id, nome) => { const C = 2 * Math.PI * 40, s = sv('svg', { viewBox: '0 0 104 104', role: 'img', id }); s.append(sv('circle', { cx: 52, cy: 52, r: 40, stroke: '#26302c', 'stroke-dasharray': '3 3.980' }), sv('circle', { cx: 52, cy: 52, r: 40, class: 'v', transform: 'rotate(-90 52 52)', 'stroke-dasharray': `0 ${C}` })); const a = sv('text', { x: 52, y: 55, style: 'font-size:22px;font-weight:600' }), b = sv('text', { x: 52, y: 70, style: 'font-size:11px;fill:#a2b3ab' }); b.textContent = nome; s.append(a, b); return s };
function leituras() { // cantos do mapa: os números do dia
  const n = D.numeros, hoje = n.dias.at(-1), v = n.vendas, bl = (t, id) => el('div', {}, el('dt', {}, t), el('dd', {}, el('span', { id }), el('small', { id: id + 's' })));
  if (!$('#l1')) { $('#leie').append(el('div', {}, el('dt', {}, 'Tokens que restam'), el('dd', { className: 'arcos', style: 'margin-top:8px' }, arcoDe('a5', '5 horas'), arcoDe('as', 'semana'))), bl('Tokens gastos hoje', 'l1')); $('#leid').append(bl('Vendas', 'l2'), bl('Ações hoje', 'l3')) }
  for (const [id, m] of [['a5', n.plano.h5], ['as', n.plano.semana]]) { const s = $('#' + id), q = m ? Math.max(0, 100 - m.valor) : 0, C = 2 * Math.PI * 40, c = s.querySelector('.v'); setTimeout(() => { c.setAttribute('stroke-dasharray', `${q / 100 * C} ${C}`); c.setAttribute('stroke', q < 15 ? '#ff4d68' : q < 35 ? '#b98cff' : '#00ff9c') }, 60); m ? sobe(s.querySelector('text'), id, q, (x) => x + '%') : s.querySelector('text').textContent = '?'; s.setAttribute('aria-label', m ? `${q}% livre, lido em ${data(m.t)}` : 'ainda não lido') }
  sobe($('#l1'), 'l1', hoje.tokens, curto); $('#l1s').textContent = n.plano.semana ? `Semana ${n.plano.semana.msg}` : ''; if (v.quantidade) sobe($('#l2'), 'l2', v.quantidade.valor, num); else $('#l2').textContent = 'Não lidas'; $('#l2s').textContent = `${reais(v.total)} recebidos${v.quantidade ? `, lido em ${data(v.quantidade.t)}` : ''}`; sobe($('#l3'), 'l3', hoje.execucoes, num); $('#l3s').textContent = `${num(hoje.erros)} com falha`;
  const nome = Object.fromEntries(D.agentes.map((a) => [a.id, a.nome])), L = D.passos.slice(0, 4), k = L.map((p) => p.t).join(); if ($('#log').dataset.k !== k) { $('#log').dataset.k = k; $('#log').replaceChildren(...L.map((p, i) => el('p', { className: i ? '' : 'novo' }, `${hora(p.t)}  ${nome[p.agente] || p.agente}: ${p.msg}`))) }
}
$('#comando').onsubmit = (e) => { e.preventDefault(); const t = $('#cmd').value.trim(); if (!t) return $('#cmd').focus(); $('#cmd').value = ''; rascunho.gerente = t; aba = 'conversa'; escolher('gerente'); pedir('agora') };
setInterval(() => { $('#relogio').textContent = new Date().toLocaleTimeString('pt-BR') }, 1000);
function graficos() {
  const n = D.numeros, v = n.vendas, nome = Object.fromEntries(D.agentes.map((a) => [a.id, a.nome])), abertos = [...document.querySelectorAll('#graf details')].map((d) => d.open);
  const novos = [
    card('Vendas', '', el('div', { className: 'num' }, v.quantidade ? `${num(v.quantidade.valor)} vendas` : 'Ainda não lidas'), el('div', { className: 'dif' }, `${reais(v.total)} recebidos.${v.quantidade ? ` Lido na Kiwify em ${data(v.quantidade.t)}.` : ''}${v.visitas ? ` ${num(v.visitas.valor)} cliques vindos do Google em 28 dias.` : ''}`), el('table', {}, el('tbody', {}, ...v.produtos.map((p) => el('tr', {}, el('td', {}, el('a', { href: p.url, target: '_blank', rel: 'noopener' }, p.nome)), el('td', { className: 'n' }, reais(p.preco))))))),
    card('Tokens que restam', '', medidor('Limite de 5 horas', n.plano.h5), medidor('Limite da semana', n.plano.semana), el('div', { className: 'dif' }, 'O plano informa só a porcentagem, não a quantidade. A equipe lê no início e no fim da rotina.')),
    card('Falhas nas ações', '', rosca(), el('div', { className: 'dif' }, `${num(n.erros[0])} de ${num(n.execucoes[0])} ações em 7 dias. Muitas são tentativas que o agente refez em seguida.`), dif(n.erros)),
    card('Tokens gastos', 'g6', el('div', { className: 'num' }, curto(n.tokens[0])), dif(n.tokens), serie('tokens', 'var(--s1)', 'Tokens', true), el('div', { className: 'dif' }, 'Nesta pasta, em conversas e rotinas. Não conta a releitura do cache.')),
    card('Execuções', 'g6', el('div', { className: 'num' }, `${num(n.execucoes[0])} ações`), dif(n.execucoes), serie('execucoes', 'var(--s2)', 'Ações'), el('div', { className: 'dif' }, `${num(n.tarefas.feitas)} tarefas feitas em 7 dias, ${num(n.tarefas.fila)} na fila, ${num(n.tarefas.bloqueadas)} bloqueadas.`)),
    card('Quem mais trabalha', 'g6', uso(), el('div', { className: 'dif' }, n.temAnterior ? 'A barra fina mostra os 7 dias anteriores.' : `Sem semana anterior: os registros começam em ${dia(n.comeco)}.`, ' Tokens divididos por igual quando dois papéis usaram o mesmo agente.')),
    card('Em tempo real', 'g6', ...D.passos.slice(0, 9).map((p) => el('div', { className: 'vivo-l' }, el('time', {}, hora(p.t)), el('span', {}, el('b', {}, nome[p.agente] || p.agente), ': ' + p.msg))))];
  // Troca só o cartão que mudou; cada um se anima uma vez, quando aparece na tela.
  novos.forEach((n, i) => { const v = $('#graf').children[i]; if (!v) { $('#graf').append(n); vigia.observe(n) } else if (v.innerHTML !== n.innerHTML) v.replaceWith(n) });
  [...document.querySelectorAll('#graf details')].forEach((d, i) => { d.open = !!abertos[i] });
}
async function atualizar() {
  try { const t = await lerDados(); if (t === assinatura) return; assinatura = t; D = JSON.parse(t); const c = D.ciclo, tr = D.agentes.filter((a) => situacao(a) === 'fazendo');
    $('#ciclo').className = ''; $('#ciclo').textContent = tr.length ? `Trabalhando agora: ${tr.map((a) => a.nome).join(', ')}` : c ? `${c.acao === 'fim' ? 'Última rotina terminou em' : 'Rotina iniciada em'} ${data(c.t)}` : ''; if (D.pedidos.length) $('#ciclo').textContent += `${$('#ciclo').textContent ? '. ' : ''}Esperam por você: ${D.pedidos.map((p) => p.msg).join('; ')}`;
    desenhar(); biblioteca(); leituras(); graficos(); if (sel && aba === 'entregas') listar() } catch (e) { if (LONGE && D) return; $('#ciclo').textContent = LONGE ? e.message || 'Sem conexão. Tento de novo em instantes.' : 'Sem contato com o servidor do painel. Ele volta sozinho quando o Windows reinicia.'; $('#ciclo').className = 'erro' }
}
document.body.classList.add('boot'); requestAnimationFrame(quadro); if (calmo.matches) setTimeout(() => pintar(performance.now()), 600); atualizar().then(() => { setTimeout(() => document.body.classList.remove('boot'), 2600); const h = location.hash.slice(1); if (LUGAR[h]) escolher(h) }); setInterval(() => { if (document.hidden) return; atualizar(); conversar().catch(() => {}) }, 4000); addEventListener('resize', () => { medir(); tamanho(); if (nos.gerente) { posicionar(); ligados = ''; desenhar() } camera(); if (calmo.matches) pintar(performance.now()) }); addEventListener('hashchange', () => { const h = location.hash.slice(1); if (LUGAR[h]) escolher(h) });
