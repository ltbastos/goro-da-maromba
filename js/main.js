// Liga tudo: carrega, aquece escondido atrás da entrada, e a cada quadro leva a posição da rolagem até a cena.
import Lenis from '../vendor/lenis/lenis.js';
import { criarJornada } from './jornada.js';
import { SABORES } from './sabores.js';
import { escolha } from './escolha.js';
import { montarAbertura, VIRA } from './abertura.js';
import { montarPleno } from './pleno.js';
import { montarCenas, PARADAS } from './cenas.js';
import('./loja.js').catch(erro => console.error('A loja não abriu.', erro)); // se ela falhar, o filme continua

const raiz = document.documentElement, um = s => document.querySelector(s), palco = um('.palco'), filme = um('.filme'), reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches, lim = (v, a, b) => Math.min(b, Math.max(a, v));
const PESOS = { fontes: 1, garrafa: 5, caixa: 1, imagens: 3, aquece: 3 }, partes = Object.fromEntries(Object.keys(PESOS).map(n => [n, 0])), total = Object.values(PESOS).reduce((a, b) => a + b);
const anda = (nome, k = 1) => { if (k >= 1) performance.mark(`carga:${nome}`); partes[nome] = Math.max(partes[nome], k); window.__carga = { k: Object.entries(partes).reduce((a, [n, v]) => a + v * PESOS[n], 0) / total, pronta: false }; };
const quadros = async n => { for (let i = 0; i < n; i++) await new Promise(ok => { const t = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(t); ok(); }); }); };

const canvas = um('#garrafa'), sem3D = () => !garrafa || garrafa.perdida; let garrafa = null, abertura = null;
const fontes = Promise.allSettled([document.fonts.load('900 60px Estica', 'MAÇÃ'), document.fonts.load('600 18px Archivo', 'Comprar')]).then(() => anda('fontes'));
try { const { criarGarrafa } = await import('./garrafa.js'); garrafa = await Promise.race([criarGarrafa(canvas, SABORES, { andar: k => anda('garrafa', k) }), new Promise((_, falha) => setTimeout(() => falha(new Error('passou de 24 s')), 24000))]); } catch (erro) { console.warn('Sem 3D, fica a foto.', erro?.message); raiz.classList.add('sem-3d'); }
anda('garrafa'); await fontes;
// A caixa é desenhada em código e usa a mesma placa. Se falhar, só ela vira foto.
const tenta = async (nome, fazer) => { if (!garrafa) return null; try { return await fazer(); } catch (erro) { console.warn(`${nome}: fica a foto.`, erro); return null; } }, pequena = Math.min(screen.width, screen.height) < 600;
const caixa3d = await tenta('Caixa', async () => (await import('./caixa3d.js')).criarCaixa(garrafa, { pequena })); caixa3d?.aquecer(); caixa3d?.mostrar(false); anda('caixa');

// ---------- a cena e a rolagem ----------
const pleno = montarPleno({ palco, escolha, reduzido, sem3D });
const cenas = montarCenas({ palco, garrafa, pleno, escolha, reduzido, sem3D, caixa3d });
abertura = montarAbertura({ palco, sabores: SABORES, escolha, garrafa, depois: pleno, cenas, reduzido, sem3D });
let aquecendo = true, preso = raiz.classList.contains('travada'); // preso: a entrada ainda cobre tudo e a mão não mexe na história
const jornada = criarJornada(); const PASSOS = PARADAS - 1; let L = 0, A = 0, C1 = 1, folga = 1, passo = 1, solta = 2, lenis = null, dedos = 0, daRoda = -1e9, daMao = -1e9, antes = performance.now(), yAntes = scrollY, lido = scrollY; // lido: onde a história estava no último quadro
// Passagens por segundo, conforme o quanto cada uma tem para mostrar. A chave é a parada de onde ela sai.
const RITMO = { 1: [[0, 0.6], [0.5, 0.75], [1, 0.55]], 2: [[0, 0.5], [0.5, 0.42], [1, 0.42]], 3: [[0, 0.5], [0.5, 0.45], [1, 0.45]], 4: [[0, 0.7], [0.5, 0.62], [0.8, 0.85], [1, 1.1]], 5: [[0, 0.5], [0.4, 0.32], [0.8, 0.36], [1, 0.5]], 6: [[0, 0.45], [0.3, 0.3], [1, 0.3]], 7: [[0, 0.42], [0.4, 0.34], [1, 0.36]] };
function medir() {
  const l = palco.clientWidth, a = palco.clientHeight; if (!l || (l === L && a === A)) return; const [p, q] = L ? historia(lido) : [0, 0], naHistoria = L && lido > 2 && lido < solta + 2, noRodape = L && lido >= solta + 2 ? lido - solta : 0; // lido, e não scrollY: numa página que encolheu, o navegador já cortou a rolagem
  L = l; A = a; abertura.medir(L, A); solta = Math.max(filme.offsetHeight - A, 1); C1 = (reduzido ? 0.5 : 1.6) * A; folga = reduzido ? 0 : 0.04 * A; passo = (solta - C1 - (PASSOS + 1) * folga) / PASSOS;
  // Um gesto leva, no máximo, até a próxima parada.
  const cenas = [{ de: 0, ate: C1, ritmo: [[0, 0.5], [0.2, 0.43], [0.8, 0.43], [1, 0.5]] }], repousos = [[0, 1, false, 24]];
  for (let n = 1; n <= PASSOS + 1; n++) { const de = parada(n) + folga; repousos.push([parada(n), n > PASSOS ? solta : de, false, 24]); if (n <= PASSOS) cenas.push({ de, ate: de + passo, ritmo: RITMO[n] ?? [[0, 0.85], [0.4, 1.05], [1, 0.7]] }); }
  jornada.medir({ cenas, solta, A, repousos }); lenis?.resize();
  if (naHistoria) { const y = Math.round(p < 1 ? p * C1 : q >= PARADAS ? solta - 1 : parada(Math.round(q)) + folga / 2); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); yAntes = lido = scrollY; jornada.saltar(true); } // girou o celular ou mudou a janela: a cena continua a mesma
  if (noRodape) { const y = Math.round(solta + noRodape); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); yAntes = lido = scrollY; }
}
/** Onde cada parada começa, em pixels de rolagem: 0 é a abertura, 1 e 2 são de js/pleno.js; dali em diante, js/cenas.js. */
const parada = n => (n ? C1 + (n - 1) * (passo + folga) : 0);
/** p: a abertura até o pouso | q: de 0 a 1 do meio da cambalhota ao pouso, 1 no ano, 2 na frase, 3 a 8 nas cenas de js/cenas.js */
function historia(y) {
  let p = lim(y / C1, 0, 1), q = lim((p - VIRA) / (1 - VIRA), 0, 1); const d = y - C1 - folga; if (d > 0) { const n = lim(Math.floor(d / (passo + folga)), 0, PASSOS - 1); q = 1 + n + lim((d - n * (passo + folga)) / passo, 0, 1); }
  if (reduzido) { p = Math.round(p); q = p ? Math.max(1, Math.round(q)) : 0; } return [p, q];
}
// Abre, gelo e serve são uma ação só, em três batidas. Quem rola de novo quando a batida já aconteceu, mas a passagem ainda está assentando, quer a próxima: o pedido fica guardado e sai assim que ela chega.
let fila = 0, forca = 0; const EMENDA = { 4: 0.62, 5: 0.5 }; // para onde a passagem vai: a partir de que ponto dela um gesto novo já vale para a seguinte
function pedir(rumo) { const q = +raiz.dataset.q, n = Math.ceil(q); fila = rumo > 0 && q < n && q - (n - 1) >= (EMENDA[n] ?? 2) ? n : 0; }
function emendar(q) { if (!fila || preso) return; if (q > fila || q < fila - 1) { fila = 0; return; } if (q !== fila) return; const quanto = jornada.limitar(lenis.targetScroll, 100); if (quanto < 1) return; jornada.entrada(100); lenis.scrollTo(lenis.targetScroll + quanto, { programmatic: false, lerp: 0.1 }); fila = 0; }
/** Clicar numa batida leva a cena até ela, no passo do filme: a animação do meio acontece inteira. Para trás, na metade do tempo. */
const DURA = { 4: 2.4, 5: 1.7, 6: 3 };
function tocar(n) { const y = parada(n) + folga / 2; fila = 0; if (!lenis) return scrollTo(0, y); const q = +raiz.dataset.q; let s = 0; for (let k = 4; k <= 6; k++) s += DURA[k] * Math.max(0, Math.min(Math.max(q, n), k) - Math.max(Math.min(q, n), k - 1)); if (s < 0.05) return; jornada.viajar(); lenis.scrollTo(y, { duration: n > q ? s : s / 2, easing: k => k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, force: true, onComplete() { jornada.viajar(false); } }); }
for (const b of document.querySelectorAll('[data-vai]')) b.addEventListener('click', () => tocar(+b.dataset.vai));
/** Vai até um ponto da história sem parar no caminho. */
function ir(y) { if (!lenis) return scrollTo(0, y); jornada.viajar(); lenis.scrollTo(y, { duration: lim(Math.abs(y - scrollY) / A * 0.45, 0.9, 2.4), force: true, onComplete() { jornada.viajar(false); } }); }
medir(); new ResizeObserver(medir).observe(palco); addEventListener('resize', medir); // resize vem antes do quadro: a cena é medida antes que alguém leia a rolagem cortada
if (!reduzido) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, virtualScroll(d) {
    if (preso) return false; if (d.event.type !== 'wheel' || d.event.ctrlKey) return true; const f = Math.abs(d.deltaY); if (performance.now() - daRoda > 130 || f > forca * 2 + 20) pedir(Math.sign(d.deltaY)); forca = f; jornada.entrada(d.deltaY); daRoda = performance.now(); const quanto = jornada.limitar(lenis.targetScroll, d.deltaY); if (quanto === d.deltaY) return true;
    d.deltaY = quanto; if (quanto) return true; if (d.event.cancelable) d.event.preventDefault(); return false;
  } });
  if (preso) lenis.stop();
  for (const t of ['touchstart', 'touchmove', 'touchend', 'keydown']) addEventListener(t, () => { daMao = performance.now(); if (t === 'keydown') jornada.viajar(false); }, { passive: true });
  const contar = ev => { dedos = ev.touches.length; if (ev.type === 'touchstart' && dedos === 1) { yDedo = ev.touches[0].clientY; pedir(1); vale = fila; fila = 0; } if (ev.type === 'touchend' && vale) { if (yDedo - ev.changedTouches[0].clientY > 40) fila = vale; vale = 0; } }; let yDedo = 0, vale = 0; for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, contar, { passive: true });
}
/** A história terminou num ponto que não é o da barra: a página vai para lá de uma vez. O palco é fixo, então na tela nada muda. */
function casar() { const quer = jornada.quer; if (quer === null || dedos || performance.now() - Math.max(daRoda, daMao) > 6000) return; const y = Math.round(quer); if (Math.abs(scrollY - y) <= 1) return; lenis.scrollTo(y, { immediate: true, force: true }); yAntes = scrollY; jornada.casar(scrollY); }

// Com uma tela da loja aberta a rolagem fica presa. Atrás da busca, da sacola e da conta o filme continua vivo; quando a tela cobre tudo (.loja-cheia, em js/loja.js), ele nem é desenhado.
document.addEventListener('loja:abriu', () => { preso = true; fila = 0; lenis?.stop(); }); document.addEventListener('loja:fechou', () => { preso = false; antes = performance.now(); lenis?.start(); });
let vista = true, passou = false; /* passou: a cena 2 já saiu da tela e não gasta quadro */ new IntersectionObserver(l => { vista = l[0].isIntersecting; }).observe(palco); 
function quadro(agora) {
  requestAnimationFrame(quadro); const dt = lim((agora - antes) / 1000, 0.001, 0.1); antes = agora; if (document.hidden || raiz.classList.contains('loja-cheia')) return; if (palco.clientWidth !== L || palco.clientHeight !== A) medir(); let y = scrollY;
  if (lenis) { lenis.raf(agora); y = jornada.passo(scrollY, dt, { destino: lenis.targetScroll, rolou: scrollY - yAntes, dedo: dedos > 0 }); yAntes = scrollY; casar(); }
  lido = y; const [p, q] = historia(y); if (lenis) emendar(q); raiz.dataset.p = p.toFixed(3); raiz.dataset.q = q.toFixed(3);
  if (vista && !aquecendo) { abertura.quadro(p, agora, dt, q); if (q <= 2 || !passou) pleno.quadro(Math.min(q, 2), agora, abertura.mira); passou = q > 2.36; cenas.quadro(q, agora, abertura.mira); }
}

// ---------- carga: baixa, abre e desenha cada sabor uma vez, para nada travar depois ----------
{ let n = 0; const imgs = [...abertura.imagens, ...pleno.imagens, ...cenas.imagens]; await Promise.race([Promise.all(imgs.map(async i => { await i.decode().catch(() => {}); anda('imagens', ++n / imgs.length); })), new Promise(ok => setTimeout(ok, 15000))]); anda('imagens'); }
// Todos os rótulos vão para a placa agora. Os ingredientes, só os das garrafas a um clique da primeira: as vizinhas dela no filtro em que a página abre e a primeira dos outros.
const PRIMEIRA = escolha.i, PERTO = new Set([0, PRIMEIRA, PRIMEIRA + 1, SABORES.length - 1]);
for (let i = 0; i < SABORES.length; i++) { abertura.aquecer(i, PERTO.has(i)); abertura.quadro(0, performance.now(), 0.016); await quadros(PERTO.has(i) ? 2 : 1); anda('aquece', (i + 1) / SABORES.length / 2); }
performance.mark('carga:rotulos'); abertura.voltar(); if (!reduzido) for (const i of [PRIMEIRA + 1, PRIMEIRA]) { // vai e volta
  const ir = abertura.ensaiar(i); for (const k of [0.15, 0.4, 0.6, 0.85, 1]) { ir(k); abertura.quadro(0, performance.now(), 0.016); await quadros(1); } } // a primeira troca de sabor de verdade já sai lisa
performance.mark('carga:trocas'); abertura.voltar(); for (const [p, q] of [...(reduzido ? [] : [0.2, 0.38, 0.5, 0.65, 0.8, 0.93]).map(p => [p, lim((p - VIRA) / (1 - VIRA), 0, 1)]), ...(reduzido ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 1.3, 1.6, 2, 2.2, 2.5, 2.7, 3, 3.1, 3.3, 3.7, 4, 4.4, 5, 5.34, 5.5, 5.75, 5.86, 6, 6.2, 6.5, 6.8, 7, 7.4, 7.7, 8]).map(q => [1, q]), [0, 0]]) { const t = performance.now(); abertura.quadro(p, t, 0.016, q); pleno.quadro(Math.min(q, 2), t); cenas.quadro(q, t); await quadros(1); anda('aquece', 0.5 + q / 16); } abertura.voltar(); // o filme inteiro passa uma vez escondido
aquecendo = false; if (scrollY > 2) jornada.saltar(true); requestAnimationFrame(quadro);
window.__carga = { k: 1, pronta: true }; raiz.classList.add('pronta'); document.dispatchEvent(new CustomEvent('carga:pronta'));
document.addEventListener('entrada:abriu', () => { preso = false; lenis?.start(); if (scrollY < A * 0.3) abertura.nascer(); }, { once: true });
canvas.addEventListener('perdida', () => { raiz.classList.add('sem-3d'); abertura.medir(L, A); abertura.perdeu(); }); // medir de novo põe no lugar as fotos da caixa e da garrafa
const inicio = foco => { ir(0); if (foco) um('#inicio').focus({ preventScroll: true }); };
for (const a of document.querySelectorAll('a[href="#inicio"]')) a.addEventListener('click', ev => { ev.preventDefault(); inicio(true); });
addEventListener('keydown', ev => { if (ev.key === 'Home' && lenis && !preso && !ev.defaultPrevented && !ev.target.closest?.('input,textarea,[role=radio]')) { ev.preventDefault(); inicio(false); } });
// Os textos com botão já estão na página, só que transparentes. Quem chega neles pelo teclado leva a cena junto; o clique do mouse, não: ele já está na cena, e às vezes pede para ir a outra.
for (const [el, n] of ['.caixa', '.final'].map(s => [um(s), +um(s).dataset.parada])) el.addEventListener('focusin', ev => { if (ev.target.matches(':focus-visible')) requestAnimationFrame(() => { if (Math.round(+raiz.dataset.q) !== n) ir(parada(n) + folga / 2); }); });
palco.addEventListener('scroll', () => { palco.scrollTop = 0; }); // sem overflow: clip, o foco rolaria o palco por dentro
{ const ver = () => raiz.classList.toggle('tem-topo', scrollY > innerHeight * 0.5); addEventListener('scroll', ver, { passive: true }); ver(); }
if (window.__estudo) window.__estudo({ garrafa, cenas, caixa3d, escolha, abertura, jornada, lenis, parada, get folga() { return folga; }, get passo() { return passo; }, get C1() { return C1; } });
