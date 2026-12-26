// CENA 6, o final. O disco volta, e desta vez o feixe leva a caixa. As espadas cortam a tela, cruzam e montam o símbolo; o alien pisca. "Fechou, felas."
import { lim, mistura, faixa, suave, quique } from './letras.js';
import { ver } from './tela.js';

export function montarFim({ palco, garrafa, sem3D, reduzido, disco, caixa, caixa3d }) {
  const um = s => palco.querySelector(s), fim = um('.fim'), alien = um('.fi-alien'), cortes = [...palco.querySelectorAll('.fi-corte')], [d, e, cabeca, olhos] = ['.fi-d', '.fi-e', '.fi-cabeca', '.fi-vazio'].map(um), texto = um('.final'); let L = 1, A = 1, modo = 'deitada';
  const SOBE = { deitada: 0.21, empe: 0.17 };
  function medir(l, a, m) { L = l; A = a; modo = m; }
  function guiar(pose, q, t, mira) {
    pose.oculta = true; garrafa?.mostrar(false); const x = lim(q - 7); if (!caixa.viva() || x > 0.62) return; const g = caixa.lugar(), leva = faixa(0.3, 0.6, x) ** 1.7, solta = suave(0.22, 0.36, x);
    caixa.porCaixa(t, mira); caixa3d.por({ x: g.x, y: mistura(g.y, SOBE[modo] + disco.boca() / A, leva) - solta * 0.02 + Math.sin(t * 1.4) * 0.006 * solta, alt: g.alt * mistura(1, 0.05, leva), giro: -0.42 + leva * 2.6, inclina: caixa.INCLINA + solta * 0.12 });
  }
  function desenhar() { if (caixa.viva()) garrafa.desenhar(); else garrafa.limpar(); }
  function quadro(q, t, mira) {
    const x = lim(q - 7), chega = quique(faixa(0.04, 0.26, x), 1), foge = faixa(0.6, 0.74, x) ** 2, g = caixa.lugar(); ver(disco.ceu, suave(0.02, 0.3, x)); disco.estrelas.style.transform = `translate3d(${(-mira.px * 8).toFixed(1)}px,${(-mira.py * 6).toFixed(1)}px,0)`;
    disco.nave({ x: mistura(g.x * L, L * 0.5, foge), y: (mistura(-0.3, SOBE[modo], chega) - foge * 0.7) * A, luz: suave(0.18, 0.28, x) * (1 - suave(0.58, 0.63, x)), desce: suave(0.18, 0.32, x), t, some: x < 0.03 || foge >= 1 });
    // cada espada vem de um canto, corta a tela e para cruzada
    ver(fim, x > 0.6 ? 1 : 0); if (x <= 0.6) return ver(texto, 0, true); const lado = Math.max(L, A);
    [[e, 1, 0.62], [d, -1, 0.68]].forEach(([el, s, de], i) => { const m = 1 - (1 - faixa(de, de + 0.17, x)) ** 3; el.style.transform = `translate(${((1 - m) * -s * 1500).toFixed(0)}px,${((1 - m) * -1300).toFixed(0)}px) scale(${mistura(2.4, 1, m).toFixed(3)})`; el.style.opacity = +(m > 0); const c = faixa(de - 0.01, de + 0.13, x), r = cortes[i]; r.style.opacity = c > 0 && c < 1 ? (c < 0.5 ? 1 : 2 - c * 2).toFixed(3) : 0; r.style.transform = `rotate(${s * 40}deg) scaleX(${suave(0, 0.5, c).toFixed(3)}) scaleY(${(1.3 - c).toFixed(2)})`; });
    const m = quique(faixa(0.76, 0.92, x), 2.2); cabeca.style.transform = olhos.style.transform = `scale(${Math.max(m, 0).toFixed(4)})`; cabeca.style.opacity = olhos.style.opacity = +(m > 0.01);
    if (x > 0.9 && !reduzido) { const p = t % 4.6, f = p < 0.26 ? Math.abs(p - 0.13) / 0.13 : p > 0.42 && p < 0.62 ? Math.abs(p - 0.52) / 0.1 : 1; olhos.style.transform = `scale(1,${Math.max(f, 0.06).toFixed(3)})`; } // pisca duas vezes, de tempos em tempos
    alien.style.transform = `translate3d(${(mira.px * 9).toFixed(1)}px,${(mira.py * 7).toFixed(1)}px,0)`;
    const y = suave(0.82, 0.99, x); ver(texto, y, true); texto.style.setProperty('--y', `${((1 - y) * 46).toFixed(1)}px`);
  }
  function sumir() { ver(fim, 0); ver(texto, 0, true); ver(disco.ceu, 0); disco.nave({ some: true }); }
  return { de: 7.02, ate: 99, medir, guiar, desenhar, quadro, sumir };
}
