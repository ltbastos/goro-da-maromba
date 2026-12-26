// CENA 3, "Eles vieram pelo sabor." Anoitece, o disco voador chega, acende o feixe em cima da garrafa e confere o que tem nela. Ela não sai do chão. Conferido, o feixe falha e o disco vai embora; no final (js/fim.js) ele volta e leva a caixa.
import { lim, mistura, faixa, suave, quique } from './letras.js';
import { ver, levar } from './tela.js';

const PARADA = { deitada: { x: 0.69, y: 0.645, alt: 0.52 }, empe: { x: 0.5, y: 0.485, alt: 0.33 } }, DISCO = { deitada: { y: 0.17, l: 0.8 }, empe: { y: 0.175, l: 0.52 } }; // o lugar da garrafa | l: largura do disco, em alturas de tela
const CONFERE = [0.62, 0.97]; // o anel de luz desce pela garrafa entre estes dois pontos, e as três informações acendem conforme ele passa

export function montarDisco({ palco, garrafa, escolha, reduzido }) {
  const um = s => palco.querySelector(s), ceu = um('.ceu'), estrelas = um('.estrelas'), terra = um('.terra'), poca = um('.poca'), feixe = um('.feixe-tras'), frente = um('.feixe-frente'), disco = um('.disco'), aneis = [um('.anel-tras'), um('.anel-frente')], ficha = um('.vieram .ficha'), provas = [...um('.provas').children]; let L = 1, A = 1, modo = 'deitada', dl = 1;
  // As estrelas: um desenho feito aqui, sempre igual
  { let n = 11; const r = () => (n = (n * 16807) % 2147483647) / 2147483647; estrelas.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">${Array.from({ length: 130 }, () => `<circle cx="${(r() * 900).toFixed(0)}" cy="${(r() * 900).toFixed(0)}" r="${(0.5 + r() ** 4 * 1.9).toFixed(2)}" fill="${r() > 0.75 ? '#ffb3e0' : '#fff'}" opacity="${(0.25 + r() * 0.7).toFixed(2)}"/>`).join('')}</svg>`)}")`; }
  escolha.ouvir(s => { provas.forEach((el, i) => { el.lastChild.textContent = s.provas[i]; }); });

  function medir(l, a, m) {
    L = l; A = a; modo = m; const g = PARADA[modo]; if (modo === 'empe') { const cima = DISCO.empe.y + 0.05, baixo = ficha.offsetTop / A - 0.035; g.alt = lim((baixo - cima) * 0.8, 0.2, 0.4); g.y = baixo - g.alt / 2; } // em pé, ela cabe entre o disco e o texto
    dl = Math.min(DISCO[modo].l * A, L * (modo === 'empe' ? 1.02 : 0.62)); disco.style.width = `${dl.toFixed(0)}px`; for (const f of [feixe, frente]) f.style.width = `${(dl * 1.7).toFixed(0)}px`;
    const larga = g.alt * A * 0.315 * 1.24; for (const e of aneis) { e.style.width = `${larga.toFixed(0)}px`; e.style.height = `${(larga * 0.27).toFixed(0)}px`; }
    const chao = (g.y + g.alt / 2) * A; terra.style.top = `${(chao - g.alt * A * 0.07).toFixed(0)}px`; poca.style.transform = `translate3d(${(g.x * L).toFixed(0)}px,${chao.toFixed(0)}px,0) translate(-50%,-50%)`; poca.style.width = `${(g.alt * A * 1.35).toFixed(0)}px`; poca.style.height = `${(g.alt * A * 0.24).toFixed(0)}px`;
  }
  /** O feixe falha duas vezes e apaga. */
  const falha = k => (k <= 0 ? 1 : k < 0.06 ? mistura(1, 0.3, k / 0.06) : k < 0.11 ? mistura(0.3, 0.95, (k - 0.06) / 0.05) : k < 0.2 ? mistura(0.95, 0, (k - 0.11) / 0.09) : 0);

  /** O disco e o feixe dele. x, y: o meio do disco, em px | luz: 0 a 1 | desce: até onde o feixe já desceu | banha: o quanto o feixe passa também pela frente da garrafa */
  function nave({ x, y, luz, desce = 1, t, some = false, banha = 0 }) {
    disco.style.visibility = some ? 'hidden' : 'visible'; if (some) { ver(frente, 0); return ver(feixe, 0); } x += Math.sin(t * 0.5) * 0.008 * L; y += Math.sin(t * 0.9) * 0.006 * A; disco.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${(Math.sin(t * 0.7) * 1.6).toFixed(2)}deg)`;
    const onde = `translate3d(${x.toFixed(1)}px,${(y + dl * 0.075).toFixed(1)}px,0) translateX(-50%) scaleY(${desce.toFixed(3)})`, brilho = luz * (0.94 + Math.sin(t * 5) * 0.03); ver(feixe, brilho); feixe.style.transform = onde; ver(frente, brilho * banha); if (banha) frente.style.transform = onde;
  }

  function guiar(pose, q, t) {
    const k = lim(q - 2), g = PARADA[modo], de = { ...pose }, vai = suave(0.04, 0.5, k), pulo = Math.sin(vai * Math.PI), susto = Math.sin(faixa(0.5, 0.64, k) * Math.PI); // ela pula para o lugar e se encolhe quando a luz bate
    levar(pose, de, g, vai); pose.y -= pulo * 0.05; pose.tomba += -pulo * 0.14; pose.giro += vai * 2 * Math.PI; pose.inclina *= 0.5; pose.sombra = 0.9 * (1 - pulo * 0.6); pose.estica = (pose.estica ?? 1) * (1 - susto * 0.045 + pulo * 0.02); pose.y += susto * 0.012; pose.giro += suave(0.6, 1, k) * Math.sin(t * 0.55) * 0.22;
  }

  function quadro(q, t, mira) {
    const k = lim(q - 2), s = lim(q - 3), g = PARADA[modo], luz = suave(0.42, 0.56, k) * falha(s * 1.5); ver(ceu, suave(0, 0.3, k)); ver(terra, suave(0.05, 0.36, k) * (1 - suave(0.1, 0.34, s))); ver(poca, luz * suave(0.52, 0.64, k));
    estrelas.style.transform = `translate3d(${(-mira.px * 8).toFixed(1)}px,${(-mira.py * 6).toFixed(1)}px,0)`;
    // o disco chega de cima e balança; na saída, o feixe falha e ele foge
    const chega = quique(faixa(0.14, 0.52, k), 1.1), foge = faixa(0.12, 0.42, s) ** 2; nave({ x: (g.x + foge * 0.3) * L - mira.px * 10, y: (DISCO[modo].y * chega - (1 - chega) * 0.3 - foge * 0.75) * A, luz, desce: suave(0.42, 0.62, k), t, some: k < 0.12 || foge >= 1, banha: 0.34 * suave(0.5, 0.66, k) });
    // o anel desce uma vez com a rolagem; parado na cena, ele sobe e desce devagar
    const passa = faixa(...CONFERE, k), v = k < 1 ? suave(0, 1, passa) : reduzido ? 0.62 : 0.5 + 0.5 * Math.cos((t % 1000) * 0.9), alto = g.alt * A, y = g.y * A + mistura(-0.44, 0.44, v) * alto, some = luz * suave(0.58, 0.66, k) * (1 - suave(0, 0.08, s)), cinta = v < 0.18 ? mistura(0.52, 1, suave(0.02, 0.18, v)) : 1; // no gargalo ele aperta
    for (const e of aneis) { ver(e, some); if (some) e.style.transform = `translate3d(${(g.x * L).toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${cinta.toFixed(3)})`; }
    const a = suave(0.5, 0.74, k) * (1 - suave(0.02, 0.2, s)); ver(ficha, a); ficha.style.setProperty('--y', `${((1 - suave(0.5, 0.78, k)) * 40 - suave(0.02, 0.22, s) * 60).toFixed(1)}px`);
    provas.forEach((el, i) => { const m = quique(faixa(0.68 + i * 0.1, 0.78 + i * 0.1, k), 1.6); if (el.m === m) return; el.m = m; el.style.opacity = lim(m * 1.4).toFixed(3); el.style.transform = `translate3d(${((1 - m) * -22).toFixed(1)}px,0,0)`; el.style.setProperty('--ok', lim(m).toFixed(3)); });
  }
  function sumir() { for (const el of [ceu, terra, poca, ficha, feixe, frente, ...aneis]) ver(el, 0); disco.style.visibility = 'hidden'; }
  return { de: 2, ate: 3.5, medir, guiar, quadro, sumir, desenhar() { garrafa.desenhar(); }, imagens: [disco, feixe, frente], nave, boca: () => dl * 0.062, ceu, estrelas }; // boca: quantos pixels abaixo do meio do disco fica a abertura acesa
}
