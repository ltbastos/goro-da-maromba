// A CAIXA (cena 5): seis garrafas caem na caixa de papelão, as abas fecham, a fita corre por cima e o alien carimba a frente. Tudo feito em código: nada para baixar.
//
// criarCaixa(garrafa, { pequena })  ->  {
//   medir(L, A, modo)                  px; modo: 'deitada' ou 'empe', que abre menos as abas dos lados
//   por({ x, y, alt, giro, inclina })  x, y: o meio da caixa, de 0 a 1 da tela | alt: altura do corpo dela, sem as abas, em alturas de tela | radianos
//   quadro(k, t, primeira = true)      k: a história, de 0 a 1; t: segundos | primeira: true, ela cai do alto como as outras; false, não é desenhada; ou onde a garrafa principal está, no formato de garrafa.por: em k = 0 a cópia assume bem ali e voa até a vaga 0
//   vaga(i, k = 1)                     { x, y, alt, giro, tomba, inclina } da garrafa i naquele ponto da história, para garrafa.por. Sem k, o lugar final
//   pousos                             o k em que cada garrafa bate no fundo
//   aquecer()                          promessa: compila e envia tudo à placa, para a primeira passada não engasgar
//   mostrar(sim), cor(hex, semAlcool), descartar()   sem álcool, a frente troca o "+18, beba com moderação"
// }
// As medidas são as da garrafa: 1 unidade tem uns 30 cm. Nada guarda estado entre um quadro e outro: tudo sai de k.
import * as T from 'three';

const E = 0.016, CASA = 0.336, L_ = 3 * CASA + 0.012 + 2 * E, P_ = 2 * CASA + 0.012 + 2 * E, A_ = 1.03, CANTO = 0.02, ABA = P_ / 2 - E / 2 - 0.002; // espessura do papelão, vaga de cada garrafa, largura, profundidade e altura da caixa, raio da quina, comprimento da aba
const VAGAS = [[0, -1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]], CAI = 0.085, ENTRE = 0.093, POUSOS = VAGAS.map((_, i) => i * ENTRE + CAI), BATE = 0.955; // a primeira é a do meio, atrás
const ABERTA = { deitada: { f: 1.98, t: 0.5, l: 0.95 }, empe: { f: 1.98, t: 0.42, l: 0.42 } }, FECHADA = -Math.PI / 2; // ângulo da aba: 0 é em pé, para fora é positivo | frente, trás, lados
const PRETO = [0.0125, 0.0105, 0.0135], KRAFT = [0.5, 0.31, 0.155], AMARELO = '#ffe600';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), faixa = (a, b, v) => lim((v - a) / (b - a)), mistura = (a, b, k) => a + (b - a) * k, suave = k => k * k * (3 - 2 * k), vezes = (c, k) => c.map(v => v * k);
/** Uma batida: vai, volta e morre. u: de 0 (o choque) a 1 (parou). */
const treme = (u, voltas) => (u <= 0 || u >= 1 ? 0 : (1 - u) ** 2 * Math.sin(u * voltas * 2 * Math.PI));

/** Uma pele de linhas x colunas; f(i, j) diz ponto, normal, cor e textura de cada canto. */
function pele(linhas, colunas, f) {
  const p = [], n = [], c = [], uv = [], ix = [];
  for (let i = 0; i < linhas; i++) for (let j = 0; j < colunas; j++) { const v = f(i, j); p.push(...v.p); n.push(...v.n); c.push(...(v.c || [1, 1, 1])); uv.push(...v.uv); if (i && j) { const a = i * colunas + j, b = a - 1, d = a - colunas, e = d - 1; ix.push(e, b, a, e, a, d); } }
  const g = new T.BufferGeometry(); for (const [nome, a, t] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['uv', uv, 2]]) g.setAttribute(nome, new T.Float32BufferAttribute(a, t)); g.setIndex(ix); return g;
}
/** O contorno da caixa, de quina arredondada, encolhido de d. Cada ponto traz a normal, o quanto está perto da quina e a distância já andada, para a fibra não esticar. */
function contorno(d) {
  const hx = L_ / 2 - d, hz = P_ / 2 - d, r = Math.max(CANTO - d, 0.003), pts = [], quina = [[1, 1], [-1, 1], [-1, -1], [1, -1]], arco = (q, a) => { const [sx, sz] = quina[q % 4], g = (q + a) * Math.PI / 2, x = Math.cos(g), z = Math.sin(g); return { x: sx * (hx - r) + x * r, z: sz * (hz - r) + z * r, nx: x, nz: z, perto: 1, quina: 1 }; };
  for (let q = 0; q < 4; q++) { for (let a = 0; a <= 4; a++) pts.push(arco(q, a / 4)); const de = arco(q, 1), ate = arco(q + 1, 0); for (const k of [0.008, 0.12, 0.35, 0.65, 0.88, 0.992]) pts.push({ ...de, x: mistura(de.x, ate.x, k), z: mistura(de.z, ate.z, k), quina: 0, perto: 1 - faixa(0, 0.3, Math.min(k, 1 - k)) }); }
  pts.push(arco(0, 0)); let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; }); return pts;
}
/** Uma volta inteira de papelão. perfil: de fora para dentro, { d: encolhe, y, nd e ny: normal, c: cor, escuro: o quanto o canto escurece, claro: o quanto a quina brilha }. A borda dos lados fica uma folha abaixo, para a aba longa deitar por cima. */
function volta(perfil) {
  const linhas = perfil.map(p => contorno(p.d)); return pele(perfil.length, linhas[0].length, (i, j) => {
    const p = perfil[i], q = linhas[i][j], y = p.y - (p.borda ? E * q.nx * q.nx : 0); return { p: [q.x, y, q.z], n: [q.nx * p.nd, p.ny, q.nz * p.nd], c: vezes(p.c || [1, 1, 1], 1 - (p.escuro || 0) * q.perto + (p.claro || 0) * q.quina), uv: [q.s * 2.4, y * 2.4 + p.d * 2.4] };
  });
}
/** A meia-volta do vinco, com o preto por fora e o cru por dentro: parede e aba têm a mesma, no mesmo centro, então a dobra fecha em qualquer ângulo. A da parede é um fio menor, para as duas não brigarem. */
const vinco = (de, ate) => { const r = []; for (let k = 0; k <= 8; k++) { const a = mistura(de, ate, k / 8); r.push({ a, dentro: k > 4 }); if (k === 4) r.push({ a, dentro: true }); } return r; };

function corpoDaCaixa() {
  const h = A_ / 2, x = 0.007, perfil = [{ d: x * 2, y: -h, nd: 0.2, ny: -1, c: PRETO }, { d: 0, y: -h + x * 2, nd: 1, ny: -0.3, c: vezes(PRETO, 0.8), claro: 2 }, ...[[0, 0.35], [0.12, 0.75], [0.45, 1], [1, 1.25]].map(([v, c]) => ({ d: 0, y: mistura(-h + x * 2, h, v), nd: 1, ny: 0, c: vezes(PRETO, c), claro: 2.2, borda: v === 1 ? 1 : 0 }))];
  for (const { a, dentro } of vinco(Math.PI, 0)) perfil.push({ d: E / 2 + Math.cos(a) * E * 0.46, y: h + Math.sin(a) * E * 0.46, nd: -Math.cos(a), ny: Math.sin(a), c: dentro ? KRAFT : vezes(PRETO, 3), borda: 1 });
  for (const v of [1, 0.9, 0.72, 0.5, 0.25, 0]) perfil.push({ d: E, y: mistura(-h + E, h, v), nd: -1, ny: 0, c: vezes(KRAFT, mistura(0.04, 0.95, v ** 1.8)), escuro: 0.45, borda: v === 1 ? 1 : 0 });
  return volta(perfil);
}
/** Uma aba em pé, com o vinco na origem e a face de fora em +z. Devolve o papelão e o corte, onde se vê a onda. */
function aba(largo) {
  const m = E / 2, meia = y => largo / 2 - 0.014 * lim(y / ABA), fita = [], poe = (z, y, nz, ny, c) => fita.push({ z, y, nz, ny, c });
  for (const y of [ABA, 0.02, 0.008, 0]) poe(m, y, 1, 0, vezes(PRETO, y === 0.008 ? 0.5 : 1)); for (const { a, dentro } of vinco(0, -Math.PI)) poe(Math.cos(a) * m, Math.sin(a) * m, Math.cos(a), Math.sin(a), dentro ? vezes(KRAFT, 0.8) : vezes(PRETO, 3)); for (const y of [0, 0.008, 0.02, ABA]) poe(-m, y, -1, 0, vezes(KRAFT, y === 0.008 ? 0.62 : 0.95));
  const folha = pele(fita.length, 2, (i, j) => { const f = fita[i], l = (j ? 1 : -1) * meia(f.y); return { p: [l, f.y, f.z], n: [0, f.ny, f.nz], c: f.c, uv: [l * 2.4 + 0.3, f.y * 2.4 + (f.nz < 0 ? 0.4 : 0)] }; });
  const quinas = [[-meia(0), 0], [-meia(ABA), ABA], [-meia(ABA), ABA], [meia(ABA), ABA], [meia(ABA), ABA], [meia(0), 0]], lado = [[-1, 0], [-1, 0], [0, 1], [0, 1], [1, 0], [1, 0]];
  const corte = pele(2, 6, (i, j) => ({ p: [...quinas[j], i ? m : -m], n: [...lado[j], 0], uv: [j === 2 ? 0 : j === 3 ? largo / 0.027 : 0.2, i] })); return { folha, corte };
}
/** Uma textura desenhada. pinta(lápis) usa as unidades da caixa. */
function desenho(l, a, px, pinta, repete) {
  const c = document.createElement('canvas'); c.width = Math.round(l * px); c.height = Math.round(a * px); const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (repete) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.refazer = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(px, px); pinta(x); t.needsUpdate = true; }; t.refazer(); return t;
}
/** Escreve uma linha que ocupa exatamente este retângulo, medido pela tinta e não pela caixa da letra. O til e a cedilha passam dele. */
function escrever(x, texto, esq, base, largo, alto, peso = 900) {
  x.save(); x.font = `${peso} 200px Estica, Impact, sans-serif`; const m = x.measureText(texto), maiuscula = x.measureText('H').actualBoundingBoxAscent, tinta = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; x.translate(esq, base); x.scale(largo / tinta, alto / maiuscula); x.fillText(texto, m.actualBoundingBoxLeft, 0); x.restore();
}
/** O alien com as espadas, tirado do SVG da página. Os olhos e o contorno são o próprio papelão. */
function alien(x, largo) {
  const svg = document.querySelector('svg.simbolo'); if (!svg) return; x.save(); x.scale(largo / 780, largo / 780); x.lineWidth = 14; x.fillStyle = '#fff';
  for (const el of svg.querySelectorAll('path')) { const d = new Path2D(el.getAttribute('d')), olhos = el.classList.contains('olhos'); x.globalCompositeOperation = 'destination-out'; if (el.classList.contains('contorno')) x.stroke(d); if (!olhos) x.globalCompositeOperation = 'source-over'; x.fill(d); } x.restore();
}
/** O papelão visto de perto: fibras curtas em todas as direções, quase da mesma cor. */
function fibra(x) {
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = '#dedede'; x.fillRect(0, 0, 1, 1); x.lineWidth = 0.0022;
  for (let i = 0; i < 2600; i++) { const a = r() * 6.3, c = 0.006 + r() * 0.03, px = r(), py = r(), dx = Math.cos(a) * c, dy = Math.sin(a) * c * 0.6; x.strokeStyle = `rgba(${r() < 0.55 ? '255,255,255' : '70,70,70'},${0.08 + r() * 0.3})`; for (const ox of [0, -1, 1]) { x.beginPath(); x.moveTo(px + ox, py); x.quadraticCurveTo(px + ox + dx * 0.5 + dy * 0.4, py + dy * 0.5, px + ox + dx, py + dy); x.stroke(); } }
}
function onda(x) { x.fillStyle = '#2b1809'; x.fillRect(0, 0, 1, 1); x.strokeStyle = '#c89a62'; x.lineWidth = 0.13; x.beginPath(); for (let k = -1; k <= 21; k++) x.lineTo(k / 20, 0.5 + Math.sin(k / 10 * Math.PI) * 0.27); x.stroke(); x.fillStyle = '#dcb27a'; x.fillRect(0, 0, 1, 0.2); x.fillRect(0, 0.8, 1, 0.2); }

// ---------- a fita: sobe por um lado, atravessa o topo e desce pelo outro ----------
const DESCE = 0.17, DOBRA = 0.008, CURVA = DOBRA * Math.PI / 2, LADO = L_ / 2 + 0.002, TOPO = A_ / 2 + E / 2 + 0.0015, TODA = 2 * (DESCE - DOBRA + CURVA + LADO - DOBRA), LARGA = 0.115;
/** Onde a fita está depois de s andados, e para onde é "fora" ali. A segunda metade é o espelho da primeira. */
function trilho(s) {
  if (s > TODA / 2) { const p = trilho(TODA - s); return { ...p, x: -p.x, nx: -p.nx }; } const sobe = DESCE - DOBRA, a = (s - sobe) / DOBRA;
  return s < sobe ? { x: -LADO, y: TOPO - DESCE + s, nx: -1, ny: 0 } : s < sobe + CURVA ? { x: -LADO + DOBRA * (1 - Math.cos(a)), y: TOPO - DOBRA * (1 - Math.sin(a)), nx: -Math.cos(a), ny: Math.sin(a) } : { x: -LADO + DOBRA + s - sobe - CURVA, y: TOPO, nx: 0, ny: 1 };
}

export function criarCaixa(garrafa, { pequena = false } = {}) {
  const raiz = new T.Group(), abalo = new T.Group(), miolo = new T.Group(), px = pequena ? 620 : 1100, h = A_ / 2; miolo.position.y = h; abalo.add(miolo); raiz.add(abalo); raiz.visible = false; garrafa.cena.add(raiz);
  const lixo = [], guarda = o => { lixo.push(o); return o; }, poe = (g, m, pai = miolo) => { const o = new T.Mesh(guarda(g), m); pai.add(o); return o; }, papel = o => guarda(new T.MeshStandardMaterial(o)), mancha = o => guarda(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })), plano = (l, a) => new T.PlaneGeometry(l, a);
  const tFibra = guarda(desenho(1, 1, 512, fibra, true)), tOnda = guarda(desenho(1, 1, 64, onda, true)), tAlien = guarda(desenho(0.78, 0.73, pequena ? 512 : 900, x => alien(x, 0.78))), LF = L_ - 2 * CANTO;
  const cartao = papel({ vertexColors: true, map: tFibra, bumpMap: tFibra, bumpScale: 0.28, roughness: 0.66 }), corte = papel({ map: tOnda, roughness: 0.9 });
  // A tinta: a branca fica fixa; a da faixa e a do alien acompanham o sabor.
  const impressa = o => papel({ roughness: 0.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, ...o }), viva = { emissiveIntensity: 0.3 }, daFaixa = papel({ map: tFibra, roughness: 0.5, ...viva }), doAlien = impressa({ map: tAlien, ...viva }), doCarimbo = impressa({ map: tAlien, depthWrite: false });

  poe(corpoDaCaixa(), cartao);
  poe(volta([0.045, 0.178].map(y => ({ d: -0.0006, y: y - h, nd: 1, ny: 0 }))), daFaixa);
  // O fundo e a colmeia que separa as garrafas, mais escuros lá embaixo.
  const tingir = (g, f) => { const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { c.push(...f(p.getY(i))); g.attributes.uv.setXY(i, (p.getX(i) + p.getZ(i)) * 2.4, p.getY(i) * 2.4); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
  poe(tingir(new T.PlaneGeometry(L_ - 2 * E, P_ - 2 * E).rotateX(-Math.PI / 2), () => vezes(KRAFT, 0.12)), cartao).position.y = -h + E;
  const alta = A_ * 0.84, fundo = y => vezes(KRAFT, mistura(0.03, 0.85, faixa(-alta / 2, alta / 2, y) ** 2.4)); for (const [l, p, x] of [[L_ - 2 * E, 0.007, 0], [0.007, P_ - 2 * E, -CASA / 2], [0.007, P_ - 2 * E, CASA / 2]]) poe(tingir(new T.BoxGeometry(l, alta, p, 1, 6, 1), fundo), cartao).position.set(x, -h + E + alta / 2, 0);

  // A frente impressa.
  let semAlcool = false;
  const tFrente = guarda(desenho(LF, A_, px, x => {
    const b = A_ - 0.07, d = LF - 0.268; x.fillStyle = '#fff'; for (const [t, y] of [['GORO DA', 0.64], ['MANSÃO', 0.812]]) escrever(x, t, 0.045, y, LF - 0.09, 0.125);
    x.fillStyle = '#0d070c'; for (const [t, e, y, l, a] of [['6', 0.05, b, 0.075, 0.086], ['GARRAFAS', 0.142, b - 0.049, 0.2, 0.037], ['DE 1 L', 0.142, b, 0.2, 0.037], ...(semAlcool ? [['SEM CAFEÍNA', d, b - 0.049, 0.218, 0.034], ['E SEM ÁLCOOL', d, b, 0.218, 0.033]] : [['+18', LF - 0.43, b, 0.145, 0.086], ['BEBA COM', d, b - 0.049, 0.218, 0.037], ['MODERAÇÃO', d, b, 0.218, 0.033]])]) escrever(x, t, e, y, l, a, a > 0.05 ? 900 : 800);
  }));
  const tFita = guarda(desenho(0.62, LARGA, pequena ? 560 : 900, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); x.fillStyle = '#1a1204'; escrever(x, 'GORO DA MANSÃO', 0.03, 0.079, 0.44, 0.042); for (let k = 0; k < 4; k++) { x.beginPath(); for (const [a, b] of [[0.51, 0.037], [0.522, 0.037], [0.51, 0.079], [0.498, 0.079]]) x.lineTo(a + k * 0.026, b); x.fill(); } }, true));
  poe(plano(LF, A_), impressa({ map: tFrente })).position.z = P_ / 2 + 0.001;
  const LA = 0.46, AA = LA * 73 / 78, NO = h - 0.05 - AA / 2; for (const s of [1, -1]) { const m = poe(plano(0.44, 0.44 * 73 / 78), doAlien); m.rotation.y = s * Math.PI / 2; m.position.set(s * (L_ / 2 + 0.001), 0.075, 0); }
  const carimbo = poe(plano(LA, AA), doCarimbo); carimbo.renderOrder = 3;
  if (!document.fonts.check('900 100px Estica', 'GORO')) document.fonts.load('900 100px Estica', 'MANSÃO').then(() => { tFrente.refazer(); tFita.refazer(); }).catch(() => {});

  // As abas: cada uma gira no seu vinco.
  const abas = [['f', 0, P_, L_ - 0.006, 0.73, 0.82], ['t', Math.PI, P_, L_ - 0.006, 0.7, 0.785], ['d', Math.PI / 2, L_, P_ - 2 * E - 0.004, 0.6, 0.695], ['e', -Math.PI / 2, L_, P_ - 2 * E - 0.004, 0.625, 0.72]].map(([nome, vira, fundo, largo, de, ate], i) => {
    const lado = new T.Group(), gira = new T.Group(), g = aba(largo), curta = i > 1; lado.rotation.y = vira; gira.position.set(0, h - (curta ? E : 0), fundo / 2 - E / 2); lado.add(gira); miolo.add(lado); poe(g.folha, cartao, gira); poe(g.corte, corte, gira); return { nome: curta ? 'l' : nome, curta, gira, de, ate };
  });

  // A fita deitada, revelada aos poucos, e o rolo, que emagrece até acabar.
  const PASSOS = 150, amarelo = o => papel({ color: AMARELO, emissive: AMARELO, emissiveIntensity: 0.3, roughness: 0.32, ...o }), fita = poe(pele(PASSOS + 1, 2, (i, j) => { const s = i / PASSOS * TODA, p = trilho(s); return { p: [p.x, p.y, (j ? -1 : 1) * LARGA / 2], n: [p.nx, p.ny, 0], uv: [s / 0.62, j] }; }), amarelo({ map: tFita, emissiveMap: tFita }));
  const tRolo = guarda(desenho(1, 1, 128, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); for (let k = 1; k < 9; k++) { x.strokeStyle = `rgba(90,60,0,${k % 2 ? 0.5 : 0.25})`; x.lineWidth = 0.018; x.beginPath(); x.arc(0.5, 0.5, k * 0.055, 0, 7); x.stroke(); } x.fillStyle = '#5b3a12'; x.beginPath(); x.arc(0.5, 0.5, 0.1, 0, 7); x.fill(); }));
  const topoDoRolo = amarelo({ map: tRolo, emissiveMap: tRolo, roughness: 0.6 }), rolo = poe(new T.CylinderGeometry(1, 1, LARGA + 0.004, 40).rotateX(Math.PI / 2), [amarelo(), topoDoRolo, topoDoRolo]);

  // A sombra no chão: uma mancha macia do tamanho da caixa, calculada uma vez.
  const N = 64, FOLGA = 0.34, tinta = new Uint8Array(N * N * 4), longeDe = (v, l) => Math.max(Math.abs((v + 0.5) / N - 0.5) * (l + 2 * FOLGA) - l / 2 + 0.07, 0); for (let i = 0; i < N * N; i++) { const d = Math.hypot(longeDe(i % N, L_), longeDe(i / N | 0, P_)) / (FOLGA + 0.05); tinta[i * 4 + 3] = 255 * Math.max(lim(1 - d) ** 2.4 * 0.8, lim(1 - d * 3.4)); }
  const tSombra = guarda(new T.DataTexture(tinta, N, N)); tSombra.magFilter = T.LinearFilter; tSombra.needsUpdate = true; const daSombra = mancha({ map: tSombra }), sombra = poe(plano(L_ + 2 * FOLGA, P_ + 2 * FOLGA).rotateX(-Math.PI / 2), daSombra, raiz); sombra.position.y = -h - 0.002; sombra.renderOrder = -1;

  // A sombra que a aba da frente, aberta, faz na caixa.
  const daAba = mancha({ map: tSombra }), sobAba = poe(pele(2, 2, (i, j) => ({ p: [(j ? 1 : -1) * LF / 2, h - 0.005 - i * 0.42, P_ / 2 + 0.0013], n: [0, 0, 1], uv: [0.5, 0.62 + i * 0.36] })), daAba);
  const copias = VAGAS.map(() => { const c = garrafa.copia(); miolo.add(c); return c; });

  // ---------- a história ----------
  let aspecto = 1, modo = 'deitada', lugar = { x: 0.5, y: 0.5, alt: 0.4, giro: 0, inclina: 0 }, ALTO = 2.4; // ALTO: de que altura caem, para começar fora da tela
  /** O corpo da caixa em k: cada garrafa que bate dá um tranco, e o carimbo a faz quicar uma vez. Devolve o quanto ela saiu do chão. */
  function abalar(k) {
    let gx = 0, gz = 0, amassa = 0, sobe = 0; POUSOS.forEach((p, i) => { const u = (k - p) / 0.05; if (u <= 0 || u >= 1) return; const [cx, cz] = VAGAS[i], v = treme(u, 1.5); gz -= v * (cx * 0.026 + 0.005); gx += v * cz * 0.013; amassa += treme(u, 1.25) * 0.02; });
    amassa += treme((k - 0.82) / 0.03, 1) * 0.012; // a última aba, que fecha com vontade
    const u = (k - BATE) / 0.034; if (u > 0) { sobe = u < 1 ? 0.085 * 4 * u * (1 - u) : 0; gx -= u < 1 ? Math.sin(Math.min(u * 1.6, 1) * Math.PI) * 0.055 : 0; amassa += u < 0.25 ? 0.03 * Math.sin(u * 4 * Math.PI) : 0; amassa += treme((u - 1) / 0.32, 0.5) * 0.05; }
    abalo.position.y = -h + sobe; abalo.rotation.set(gx, 0, gz); abalo.scale.set(1 + amassa * 0.4, 1 - amassa, 1 + amassa * 0.4); return sobe;
  }
  const pe = -h + E + garrafa.ALTURA / 2, M = new T.Matrix4(), N4 = new T.Matrix4(), p1 = new T.Vector3(), q1 = new T.Quaternion(), e1 = new T.Vector3(), q2 = new T.Quaternion(), giros = new T.Euler();
  /** A garrafa i em k: despenca do alto da tela, bate, volta um dedo e assenta. */
  function cair(alvo, i, k) {
    const u = faixa(i * ENTRE, POUSOS[i], k), v = faixa(0, 0.032, k - POUSOS[i]), [cx, cz] = VAGAS[i], s = i % 2 ? 1 : -1;
    alvo.position.set(cx * CASA, pe + ALTO * (1 - u * u) + 0.034 * 4 * v * (1 - v), cz * CASA / 2); alvo.rotation.set(0, s * (0.12 + 0.9 * (1 - u) ** 1.5), s * 0.07 * (1 - u)); alvo.scale.setScalar(1); return u > 0;
  }
  /** A primeira, vinda de onde a garrafa principal estava: sobe o que faltar para passar das abas, já em cima da vaga, e cai na mesma hora que cairia. */
  function voar(alvo, de, k) {
    const u = k / CAI, meio = alvo.position; cair(alvo, 0, POUSOS[0]); q2.copy(alvo.quaternion); const { x, z } = meio; e1.setScalar(de.alt / garrafa.ALTURA); q1.setFromEuler(giros.set(de.inclina || 0, de.giro || 0, de.tomba || 0, 'ZXY')); raiz.updateMatrix(); M.compose(p1.set((de.x - 0.5) * aspecto, 0.5 - de.y, 0), q1, e1).premultiply(N4.copy(raiz.matrix).invert()).decompose(p1, q1, e1);
    const topo = Math.max(p1.y, pe + 1.3) + 0.08, sobe = Math.sqrt(topo - p1.y), auge = sobe / (sobe + Math.sqrt(topo - pe)), v = suave(faixa(0, mistura(auge, 1, 0.5), u));
    meio.set(mistura(p1.x, x, v), u < auge ? topo - (topo - p1.y) * (1 - u / auge) ** 2 : topo - (topo - pe) * ((u - auge) / (1 - auge)) ** 2, mistura(p1.z, z, v)); alvo.quaternion.slerpQuaternions(q1, q2, v); alvo.scale.setScalar(mistura(e1.y, 1, v)); return true;
  }
  /** Aberta, balança a cada garrafa que bate; fechando, ganha velocidade, bate no que está embaixo e volta um pouco. */
  const giraAba = ({ nome, curta, de, ate }, k, t) => { const a = ABERTA[modo][nome], u = faixa(de, ate, k); let bate = 0; for (const p of POUSOS) bate += treme((k - p) / 0.055, 1.5); return mistura(a, FECHADA, u * u * (1.7 - 0.7 * u)) + (1 - u) * (bate * 0.13 + Math.sin(t * 1.3 + a * 5) * 0.012) + treme((k - ate) / 0.036, 1) * (curta ? 0.13 : 0.2); };

  const api = {
    pousos: POUSOS,
    medir(L, A, m = L < A ? 'empe' : 'deitada') { aspecto = L / A; modo = m; api.por(lugar); },
    por(l) { lugar = { ...lugar, ...l }; const escala = lugar.alt / A_; raiz.position.set((lugar.x - 0.5) * aspecto, 0.5 - lugar.y, 0); raiz.scale.setScalar(escala); raiz.rotation.set(lugar.inclina, lugar.giro, 0, 'XYZ'); ALTO = (lugar.y + 0.05) / (escala * Math.cos(lugar.inclina)) + 0.5; },
    quadro(k, t = 0, primeira = true) {
      k = lim(k); const sobe = abalar(k); daSombra.opacity = 0.78 - sobe * 4; sombra.scale.setScalar(1 + sobe * 0.9);
      for (const a of abas) a.gira.rotation.x = giraAba(a, k, t); const aba = faixa(0.7, 1.98, abas[0].gira.rotation.x); sobAba.visible = aba > 0; daAba.opacity = 0.75 * aba;
      copias.forEach((c, i) => { c.visible = (!i && primeira.alt && k < CAI ? voar(c, primeira, k) : cair(c, i, k)) && k < 0.856 && (i > 0 || !!primeira); });
      // O rolo desce de fora da tela, cola num lado e desenrola até o fim do outro.
      const v = faixa(0.79, 0.85, k), s = suave(faixa(0.85, 0.93, k)) * TODA, p = trilho(s), r = Math.sqrt(Math.max(TODA - s, 0) * 0.0135 / Math.PI), alto = (1 - v) ** 1.6; rolo.visible = v > 0 && r > 0.001; rolo.scale.set(r, r, 1); rolo.position.set(p.x + p.nx * r - alto * 0.5, p.y + p.ny * r + alto * ALTO, 0); rolo.rotation.z = -s / 0.055 - alto * 5; fita.visible = s > 0; fita.geometry.setDrawRange(0, Math.ceil(s / TODA * PASSOS) * 6);
      // O carimbo vem de perto da câmera, cresce de peso e bate.
      const c = faixa(0.9, BATE, k), longe = 1 - c ** 2.4; carimbo.visible = c > 0; carimbo.position.set(longe * 0.42, NO + longe * 0.3, P_ / 2 + 0.0016 + longe * 1.05); carimbo.scale.setScalar(1 + longe * 3.4); carimbo.rotation.z = -0.3 * longe; doCarimbo.opacity = suave(faixa(0, 0.45, c)); doCarimbo.emissiveIntensity = 0.3 + 0.9 * (k > BATE ? 1 - faixa(BATE, 0.99, k) : c ** 3);
    },
    mostrar(sim) { raiz.visible = sim; },
    async aquecer() { await garrafa.render.compileAsync(garrafa.cena, garrafa.camera); for (const o of lixo) if (o.isTexture) garrafa.render.initTexture(o); },
    vaga(i, k = 1) {
      const o = new T.Object3D(); cair(o, i, k); o.updateMatrix(); raiz.updateMatrix(); M.multiplyMatrices(raiz.matrix, o.matrix).decompose(p1, q1, e1); const zc = garrafa.camera.position.z, f = zc / (zc - p1.z); giros.setFromQuaternion(q1, 'ZXY'); // trazida até z = 0 pela linha do olhar: na tela é a mesma
      return { x: 0.5 + p1.x * f / aspecto, y: 0.5 - p1.y * f, alt: garrafa.ALTURA * e1.y * f, giro: giros.y, tomba: giros.z, inclina: giros.x };
    },
    cor(hex, sem = false) { if (sem !== semAlcool) { semAlcool = sem; tFrente.refazer(); } for (const m of [daFaixa, doAlien, doCarimbo]) { m.color.set(hex); m.emissive.set(hex); } },
    descartar() { raiz.removeFromParent(); for (const o of lixo) o.dispose(); }, // as cópias usam a forma e os materiais da garrafa principal: ficam
  };
  api.cor('#ff2aa3'); api.quadro(0); return api;
}
