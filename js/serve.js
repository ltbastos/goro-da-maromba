// CENA 4, "Abre. Gelo. Serve.": três batidas e um copo enchendo. A garrafa escolhida pula do gramado do disco para o balcão, a tampa desenrosca (4), o gelo cai no copo (5), ela vira e enche o copo (6).
// O copo, o gelo e a bebida dentro dele são de js/copo.js. A bebida da foto é âmbar: a cor de cada sabor vem de `bebida`, em js/sabores.js.
import { lim, mistura, faixa, suave, quique } from './letras.js';
import { ver, levar } from './tela.js';
import { VOLTA } from './gargalo.js';
import { montarCopo } from './copo.js';

const COPO = { deitada: { x: 0.77, base: 0.925, alt: 0.47 }, empe: { x: 0.71, base: 0.845, alt: 0.285 } }, GARRAFA = { deitada: { x: 0.535, alt: 0.75 }, empe: { x: 0.31, alt: 0.445 } }, RAZAO = 606 / 800;
const NIVEL = 0.406, FUNDO = 0.88, VIRA = 2.1, GROSSO = 0.235; // no copo, de 0 a 1 da imagem: até onde a bebida sobe e o fundo | VIRA: quanto a garrafa vira para servir | GROSSO: a largura do líquido que cai, na largura do copo

/** A tampa saindo: k = 0, fechada; até 0,42 desenrosca, subindo o passo da rosca a cada volta; até 0,68 sobe reta, até passar da boca; depois vai para o lado, com o oco virado para quem olha. De trás para a frente, ela fecha. */
export function soltar(k, modo, t = 0) {
  const roda = faixa(0, 0.42, k), livre = suave(0.36, 0.68, k), lado = quique(faixa(0.62, 1, k), 1.1), leve = faixa(0.7, 1, k), voltas = 2.5, empe = modo === 'empe';
  return { sobe: roda * voltas * VOLTA / 0.981 + livre * 0.1 - lado ** 4 * (empe ? 0.05 : 0.09) + leve * Math.sin(t * 1.4) * 0.006, lado: -lado * (empe ? 0.185 : 0.225), gira: roda * voltas * 2 * Math.PI + lado * 0.6, tomba: lado * 0.5 + leve * Math.sin(t * 1.1) * 0.05, inclina: -lado * 0.62 };
}

export function montarServe({ palco, garrafa, sem3D, disco, escolha }) {
  const um = s => palco.querySelector(s), bar = um('.bar'), luz = um('.bar-luz'), chao = um('.bar-sombra'), copo = um('.copo'), dentro = montarCopo(copo), fio = um('.fio'), g2 = fio.getContext('2d'), liquido = Object.assign(new Image(), { src: 'img/copo/liquido.webp', decoding: 'async' }), batidas = um('.batidas'), palavras = [...batidas.children], texto = um('.serve-texto');
  let folha = liquido; liquido.decode().then(() => createImageBitmap(liquido)).then(b => { folha = b; }).catch(() => {}); // já aberta na memória: o primeiro gole não engasga
  let L = 1, A = 1, modo = 'deitada', c = {}, descanso = {}, serve = {}, F = {};
  escolha.ouvir(s => { dentro.cor(s.bebida); fio.style.filter = `${s.bebida === 'none' ? '' : s.bebida} saturate(1.15) brightness(1.06)`; bar.style.setProperty('--b0', s.fundo[0]); bar.style.setProperty('--b1', s.fundo[1]); bar.style.setProperty('--b2', s.fundo[2]); });
  function medir(l, a, m) {
    L = l; A = a; modo = m; const p = COPO[modo], alt = modo === 'empe' ? Math.min(p.alt * A, L * 0.52 / RAZAO) : Math.min(p.alt * A, L * 0.3 / RAZAO), larg = alt * RAZAO; c = { x: p.x * L, y: p.base * A - alt, alt, larg }; // y: o alto da imagem
    copo.style.width = `${larg.toFixed(1)}px`; copo.style.height = `${alt.toFixed(1)}px`; dentro.medir(larg, alt, c.y, Math.min(devicePixelRatio || 1, 2));
    { const d = Math.min(devicePixelRatio || 1, 2); F = { x: c.x - larg * 0.72, y: c.y - alt * 0.24, l: larg * 0.86, a: alt * 1.18, d }; fio.width = Math.round(F.l * d); fio.height = Math.round(F.a * d); fio.style.cssText += `;left:${F.x.toFixed(1)}px;top:${F.y.toFixed(1)}px;width:${F.l.toFixed(1)}px;height:${F.a.toFixed(1)}px`; } // só o pedaço da tela por onde a bebida passa
    const g = GARRAFA[modo], altG = g.alt; descanso = { x: g.x, y: p.base - altG / 2 - 0.004, alt: altG };
    // A boca para em cima do copo, à esquerda do gelo: daí sai o lugar do corpo.
    const boca = { x: (c.x - larg * 0.46) / A, y: c.y / A - 0.012 }, h = altG * 0.44; serve = { x: (boca.x - h * Math.sin(VIRA)) * A / L, y: boca.y + h * Math.cos(VIRA), alt: altG };
    luz.style.left = `${(c.x).toFixed(0)}px`; luz.style.top = `${(c.y + alt * 0.4).toFixed(0)}px`; chao.style.transform = `translate3d(${c.x.toFixed(0)}px,${(p.base * A - alt * 0.012).toFixed(0)}px,0) translate(-50%,-50%)`; chao.style.width = `${(larg * 1.5).toFixed(0)}px`;
  }

  function guiar(pose, q, t) {
    const k = lim(q - 3), s = lim(q - 5), vem = suave(0.1, 0.62, k), v = suave(0.03, 0.34, s) * (1 - suave(0.76, 0.98, s)), pulo = Math.sin(faixa(0.1, 0.62, k) * Math.PI);
    disco.guiar(pose, 3, t); const la = { ...pose }; levar(pose, la, descanso, vem); pose.y -= pulo * 0.05; pose.giro += vem * 2 * Math.PI; pose.tomba += -pulo * 0.1; pose.sombra = (1 - pulo * 0.7) * (1 - v) * 0.9;
    if (v) { const a = { ...pose }; levar(pose, a, serve, suave(0, 0.8, v), v); pose.tomba = mistura(a.tomba, -VIRA, v) + Math.sin(t * 9) * 0.004 * v; }
    if (!garrafa) return;
    // a tampa sai e fica no ar, ao lado do gargalo; no gelo, vai embora; servido o copo, volta para perto
    const a = soltar(faixa(0.56, 1, k), modo, t), some = suave(0, 0.34, lim(q - 4)) * (1 - suave(0.8, 1, s)); garrafa.tampa({ ...a, sobe: a.sobe + some * 0.7, lado: a.lado - some * 0.9, tomba: a.tomba + some * 2.4 });
  }
  function desenhar() { garrafa.desenhar(); }

  function quadro(q, t) {
    const k = lim(q - 3), g = lim(q - 4), s = lim(q - 5), sai = lim(q - 6), calmo = !t; ver(bar, suave(0.02, 0.3, k) * (1 - suave(0.3, 0.6, sai))); ver(luz, suave(0.3, 0.8, k) * (0.62 + 0.38 * suave(0.36, 0.8, s)));
    // ---------- as palavras: acende a da vez ----------
    const m = suave(0.55, 0.85, k) * (1 - suave(0, 0.16, sai)); ver(batidas, m); ver(texto, suave(0.7, 0.95, k) * (1 - suave(0, 0.14, sai))); const vez = [q < 4 ? 1 : 1 - suave(0.1, 0.4, g), suave(0.2, 0.5, g) * (1 - suave(0.05, 0.3, s)), suave(0.1, 0.36, s)];
    palavras.forEach((el, i) => { const foi = i === 0 ? suave(0.1, 0.4, g) : i === 1 ? suave(0.05, 0.3, s) : 0, e = quique(faixa(0.55 + i * 0.08, 0.85 + i * 0.07, k), 1.2); el.style.setProperty('--vez', vez[i].toFixed(3)); el.style.opacity = Math.max(0.26, vez[i], foi * 0.9).toFixed(3); el.style.transform = `translate3d(${((1 - e) * -120 - suave(0, 0.2, sai) * 160).toFixed(1)}px,0,0) scale(${(1 + vez[i] * 0.06).toFixed(3)})`; });
    texto.style.setProperty('--y', `${((1 - suave(0.7, 1, k)) * 30).toFixed(1)}px`);
    // ---------- o copo ----------
    const f = suave(0.38, 0.8, s), nivel = mistura(FUNDO, NIVEL, f), servindo = suave(0.34, 0.4, s) * (1 - suave(0.74, 0.8, s)); dentro.quadro(g, s, f, (calmo ? 0 : 0.012) * servindo, t);
    const chega = quique(faixa(0.34, 0.74, k), 0.9), leva = suave(0, 0.36, sai), x = c.x + (1 - chega) * (L - c.x + c.larg) + leva * (L - c.x + c.larg), y = c.y + dentro.tranco() * c.alt * 0.012;
    copo.style.visibility = chega > 0 && leva < 1 ? 'visible' : 'hidden'; copo.style.transform = `translate3d(${(x - c.larg / 2).toFixed(1)}px,${y.toFixed(1)}px,0)`; ver(chao, chega * (1 - suave(0, 0.16, sai)) * 0.9);
    // ---------- a bebida caindo: da boca até o nível dentro do copo ----------
    const abre = faixa(0.32, 0.4, s), fecha = faixa(0.73, 0.8, s), corre = abre > 0 && fecha < 1 && !sem3D(); fio.style.visibility = corre ? 'visible' : 'hidden'; if (corre) cair(garrafa.boca(), c.y + c.alt * nivel, abre, fecha, t);
  }
  /** O líquido é um vídeo de verdade em 24 quadros, numa folha de 8 por 3 (ferramentas/liquido.py). Aqui ele é desenhado em fatias, para seguir a curva de quem sai da boca com impulso e cai. */
  function cair(boca, fim, abre, fecha, t) {
    const x0 = boca.x * L - F.x, y0 = boca.y * A - F.y - c.larg * 0.03, yf = fim - F.y, queda = c.y + c.alt * FUNDO - F.y - y0, topo = mistura(y0, yf, fecha ** 1.5), ponta = mistura(y0, yf, abre ** 1.6), W = c.larg * GROSSO, alcance = c.larg * 0.17;
    let v = alcance / Math.sqrt(2 * queda); for (let i = 0; i < 4; i++) v = alcance / (Math.sqrt((0.58 * v) ** 2 + 2 * queda) - 0.58 * v); const curva = y => x0 + v * (Math.sqrt((0.58 * v) ** 2 + 2 * Math.max(y - y0, 0)) - 0.58 * v); // sai para o lado e a gravidade puxa
    g2.setTransform(F.d, 0, 0, F.d, 0, 0); g2.clearRect(0, 0, F.l, F.a); const n = t * 24, quadros = [[Math.floor(n) % 24, 1], [(Math.floor(n) + 1) % 24, n % 1]], afina = 1 - fecha * 0.4;
    // saida: na boca o líquido dobra sobre a borda, em vez de começar reto
    if (folha !== liquido || liquido.naturalWidth) for (const [q, op] of quadros) if (op > 0.02) { g2.globalAlpha = op; for (let y = topo; y < ponta;) {
      const fatia = y - topo < W * 1.1 || ponta - y < W * 0.5 ? 1 / F.d : 2.5, u = lim((y - y0) / queda, 0, 0.995), pontaDeBaixo = abre < 1 ? Math.sqrt(1 - (1 - lim((ponta - y) / (W * 0.45))) ** 2) : 1, deCima = fecha ? Math.sqrt(1 - (1 - lim((y - topo) / (W * 1.4))) ** 2) : 1, saida = fecha ? 1 : Math.sqrt(1 - (1 - lim((y - y0) / (W * 0.62))) ** 2), w = W * afina * Math.min(pontaDeBaixo, deCima, saida);
      if (w > 0.5) g2.drawImage(folha, q % 8 * 112, (q >> 3) * 496 + u * 496, 112, Math.min(Math.max(fatia / queda * 496, 1), 496 - u * 496), curva(y) - w / 2 - (1 - saida) * W * 0.3 + Math.sin(y * 0.03 - t * 11) * W * 0.02, y, w, fatia + 0.6);
      y += fatia;
    } }
    // onde bate: a bebida abre em volta e salpica
    if (abre >= 1 && fecha < 1) { const x = curva(yf), r = W * 0.62 * afina, luz = g2.createRadialGradient(0, 0, 0, 0, 0, r); luz.addColorStop(0, '#ffe9b4d9'); luz.addColorStop(0.45, '#f6b23a8c'); luz.addColorStop(1, '#f6b23a00'); g2.globalAlpha = 1; g2.save(); g2.translate(x, yf); g2.scale(1, 0.3); g2.fillStyle = luz; g2.beginPath(); g2.arc(0, 0, r, 0, 7); g2.fill(); g2.restore();
      g2.fillStyle = '#ffd98a'; for (let i = 0; i < 9; i++) { const f = (t * 2.3 + i * 0.37) % 1, d = Math.sin(i * 2.4) * W; g2.globalAlpha = 0.9 * (1 - f); g2.beginPath(); g2.arc(x + d * (0.3 + 0.6 * f), yf - Math.sin(f * Math.PI) * W * (0.18 + 0.3 * Math.abs(Math.cos(i * 1.7))), W * (0.022 + 0.02 * ((i * 7) % 3)), 0, 7); g2.fill(); } }
    g2.globalAlpha = 1;
  }
  function sumir() { for (const el of [bar, luz, batidas, texto, chao]) ver(el, 0); for (const el of [copo, fio]) el.style.visibility = 'hidden'; }
  return { de: 3.01, ate: 6.62, medir, guiar, desenhar, quadro, sumir, imagens: [...dentro.imagens, liquido], descanso: () => descanso };
}
