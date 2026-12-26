// O COPO: as pedras de gelo caem com física de verdade, a bebida sobe por cima delas e elas boiam. O movimento já vem calculado em js/gelo.js (ferramentas/gelo.mjs); aqui ele só é tocado e desenhado.
// São três camadas: a foto do copo vazio, recortada no nível | a bebida, com a parte de baixo das pedras, dourada, na cor do sabor | a parte seca das pedras, com o vidro passando na frente. Essa última vai até o alto da tela, de onde elas caem.
//
// montarCopo(copo)  ->  { medir(larg, alt, acima, d), quadro(g, s, f, onda, t), tranco(), cor(filtro), imagens }
//   g e s: o quanto já passou da batida do gelo e da de servir | f: o quanto o copo encheu | onda: a agitação da bebida | tranco: quanto o copo treme agora, de -1 a 1
import { lim, mistura, faixa } from './letras.js';
import { PEDRAS, FIM, FUNDO, CHEIO, BATE, CAI, BOIA } from './gelo.js';

const LARG = 606, ALT = 800, CASA = 240, MEIO = 303, RX = 283; // a foto | cada pedra, na folha de pedras | o meio e a meia largura da bebida, no nível cheio
const ATRAS = 44, FRENTE = 25; // a superfície da bebida é uma elipse vista de cima: quanto ela sobe atrás e desce na frente
const COMECA = 0.1, ORDEM = PEDRAS.map((_, i) => i).sort((a, b) => PEDRAS[a][2] - PEDRAS[b][2]);

export function montarCopo(copo) {
  const [vazio, molhado, seco] = copo.children, gm = molhado.getContext('2d'), gs = seco.getContext('2d'), nova = n => Object.assign(new Image(), { src: `img/copo/${n}.webp`, decoding: 'async' }), fotos = { vazio, cheio: nova('cheio'), pedras: nova('pedras') }, img = { ...fotos };
  for (const [n, el] of Object.entries(fotos)) el.decode().then(() => createImageBitmap(el)).then(b => { img[n] = b; feito = ''; }).catch(() => {}); // já abertas na memória: a primeira pedra não engasga
  const pronta = i => i !== fotos.cheio && i !== fotos.pedras && i !== vazio || i.naturalWidth > 0;
  let u = 1, y0 = 0, relogio = 0, tAntes = 0, feito = '', pose = [];

  function medir(larg, alt, acima, d) { u = larg * d / LARG; y0 = acima * d; molhado.width = seco.width = Math.round(larg * d); molhado.height = Math.round(alt * d); seco.height = Math.round((alt + acima) * d); seco.style.cssText = `top:${(-acima).toFixed(1)}px;height:${(alt + acima).toFixed(1)}px`; feito = ''; }

  /** O gelo cai no tempo dele, e não no da rolagem: a gravidade não pode ir mais devagar porque a mão foi. Voltando, sobe junto com a cena. */
  function andar(g, s, t) {
    const dt = t && tAntes ? lim(t - tAntes, 0, 0.05) : 0; tAntes = t; if (!t) { relogio = g >= 1 || s > 0 ? FIM : 0; return; }
    if (g > COMECA) relogio += dt; relogio = Math.max(Math.min(relogio, FIM * faixa(0.04, 0.5, g)), FIM * faixa(0, 0.3, s));
  }
  function posar(f, t) {
    const lista = f > 0 ? BOIA : CAI, n = lim(f > 0 ? f * (BOIA.length - 1) : relogio * 30, 0, lista.length - 1), a = lista[Math.floor(n)], b = lista[Math.ceil(n)], k = n % 1, solta = t ? f : 0;
    pose = PEDRAS.map(([foto, tam, z], i) => { const j = i * 3; return { foto, tam, z, x: mistura(a[j], b[j], k) + Math.sin(t * 0.9 + i * 2.1) * 2 * solta, y: mistura(a[j + 1], b[j + 1], k) + Math.sin(t * 1.5 + i * 1.7) * 3.5 * solta, gira: (mistura(a[j + 2], b[j + 2], k)) / 1000 + Math.sin(t * 1.1 + i) * 0.025 * solta }; });
  }
  /** Uma pedra. linha 0: a folha seca; 1: a molhada. */
  function pedra(ctx, p, linha, dy) { ctx.save(); ctx.translate(p.x * u, p.y * u + dy); ctx.rotate(p.gira); const l = CASA * p.tam * u; ctx.drawImage(img.pedras, p.foto * CASA, linha * CASA, CASA, CASA, -l / 2, -l / 2, l, l); ctx.restore(); }

  /** Navegador sem canvas: a bebida sobe pela foto cheia, sem as pedras. */
  if (!gm || !gs) { copo.append(fotos.cheio); return { medir() {}, quadro(g, s, f) { const y = (mistura(FUNDO, CHEIO - 0.055, f) * 100).toFixed(1); fotos.cheio.style.clipPath = `inset(${f > 0 ? y : 100}% 0 0 0)`; vazio.style.clipPath = f > 0 ? `inset(0 0 ${(100 - y).toFixed(1)}% 0)` : ''; }, tranco: () => 0, cor(filtro) { fotos.cheio.style.filter = filtro; }, imagens: Object.values(fotos) }; }

  function quadro(g, s, f, onda, t) {
    andar(g, s, t); const chave = `${relogio.toFixed(3)} ${f.toFixed(4)} ${f > 0 ? t : 0}`; if (chave === feito || !Object.values(img).every(pronta)) return; feito = chave; posar(f, t);
    const nivel = mistura(FUNDO, CHEIO, f) * ALT, rx = RX * mistura(0.9, 1, f), W = molhado.width, H = molhado.height, aparece = faixa(0, 0.05, f);
    const mar = x => (Math.sin(x * 0.021 + t * 11) + Math.sin(x * 0.011 - t * 7) * 0.7) * onda * ALT, arco = (x, a) => a * Math.sqrt(Math.max(0, 1 - ((x - MEIO) / rx) ** 2)), PASSO = 24;
    // ---------- a foto do vidro seco acaba onde a bebida começa ----------
    if (f > 0) { const p = []; for (let i = 0; i <= 12; i++) { const x = i / 12 * LARG; p.push(`${(i / 0.12).toFixed(1)}% ${((nivel + 9 - arco(x, ATRAS * aparece)) / ALT * 100).toFixed(2)}%`); } vazio.style.clipPath = `polygon(${p.join(',')},100% 0%,0% 0%)`; } else vazio.style.clipPath = '';
    // ---------- a bebida ----------
    gm.setTransform(1, 0, 0, 1, 0, 0); gm.clearRect(0, 0, W, H); molhado.style.visibility = f > 0 ? 'inherit' : 'hidden';
    if (f > 0) {
      const frente = new Path2D(), tudo = new Path2D(), sup = new Path2D(); frente.moveTo(0, H); tudo.moveTo(0, H); for (let x = 0; x <= LARG; x += PASSO) { frente.lineTo(x * u, (nivel + arco(x, FRENTE) + mar(x)) * u); tudo.lineTo(x * u, (nivel - arco(x, ATRAS) + mar(x) * 0.4) * u); }
      for (const p of [frente, tudo]) { p.lineTo(W, H); p.closePath(); }
      for (let x = 0; x <= LARG; x += PASSO) sup[x ? 'lineTo' : 'moveTo'](x * u, (nivel - arco(x, ATRAS) + mar(x) * 0.4) * u); for (let x = LARG - LARG % PASSO; x >= 0; x -= PASSO) sup.lineTo(x * u, (nivel + arco(x, FRENTE) + mar(x) + 2) * u); sup.closePath();
      gm.save(); gm.clip(frente); gm.drawImage(img.cheio, 0, 0, W, H); gm.restore();
      // a superfície, com a espuma, é a da foto cheia, levada até o nível de agora
      { const y1 = 262, h = 80, e = rx / RX; gm.save(); gm.globalAlpha = aparece; gm.clip(sup); gm.drawImage(img.cheio, 0, y1 / ALT * img.cheio.height, img.cheio.width, h / ALT * img.cheio.height, (MEIO - MEIO * e) * u, (nivel - CHEIO * ALT + y1) * u, W * e, h * u); gm.restore(); }
      // dentro da bebida o gelo parece um pouco mais largo e clareia o líquido
      gm.save(); gm.clip(tudo); gm.globalCompositeOperation = 'screen'; gm.translate(MEIO * u, 0); gm.scale(1.04, 1); gm.translate(-MEIO * u, 0);
      for (const i of ORDEM) { const p = pose[i], linha = nivel + p.z * 16; if (p.y + 150 < linha) continue; gm.save(); gm.beginPath(); gm.rect(-W, linha * u, W * 3, H); gm.clip(); gm.globalAlpha = 0.48 + p.z * 0.16; pedra(gm, p, 1, 0); gm.restore(); }
      gm.restore();
    }
    // ---------- a parte seca das pedras ----------
    gs.setTransform(1, 0, 0, 1, 0, 0); gs.clearRect(0, 0, W, seco.height); const naTela = pose.filter(p => p.y * u + y0 > -150 * u); seco.style.visibility = naTela.length ? 'inherit' : 'hidden'; if (!naTela.length) return;
    for (const i of ORDEM) { const p = pose[i], linha = nivel + p.z * 16; if (f > 0 && p.y - 150 > linha) continue; gs.save(); if (f > 0) { gs.beginPath(); gs.rect(0, 0, W, linha * u + y0); gs.clip(); } pedra(gs, p, 0, y0); gs.restore(); }
    gs.globalCompositeOperation = 'source-atop'; gs.globalAlpha = 0.8; gs.drawImage(img.vazio, 0, y0, W, H); gs.globalAlpha = 1; gs.globalCompositeOperation = 'source-over'; // o vidro passa na frente só de onde há pedra
  }
  /** O vidro sente cada batida. */
  function tranco() { let v = 0; if (relogio < FIM) for (const [quando, forca] of BATE) { const k = (relogio - quando) / 0.3; if (k > 0 && k < 1) v += Math.sin(k * Math.PI * 3) * (1 - k) * forca; } return lim(v, -1, 1); }
  return { medir, quadro, tranco, cor(filtro) { molhado.style.filter = filtro; }, imagens: Object.values(fotos) };
}
