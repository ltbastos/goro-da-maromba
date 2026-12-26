// A ABERTURA: a garrafa no meio, o nome dos dois lados e os ingredientes em volta, em três distâncias. Rolando, ela dá uma cambalhota enquanto gira e para em pé, mais embaixo. Quem escolhe a garrafa do filme é o carrossel daqui (js/escolha.js); o filtro mostra só as com álcool, só as sem, ou todas.
//
// montarAbertura({ palco, sabores, escolha, garrafa, depois, cenas, reduzido })  ->  {   depois: a cena 2 (js/pleno.js) | cenas: da 3 à 6 (js/cenas.js)
//   medir(L, A), quadro(p, agora, dt)   p: 0 na abertura, 1 com a garrafa pousada
//   trocar(i, sentido), filtrar(linha), nascer(), aquecer(i) }
// garrafa: o que js/garrafa.js devolve, ou null sem 3D: aí vale a foto de reserva.
import { gsap } from '../vendor/gsap/gsap.js';
import { lim, mistura, faixa, suave, medirTextos, largura } from './letras.js';

// As vagas dos ingredientes. A última repete, em foco, o primeiro ingrediente do sabor. x e y em % da tela, tamanho, distância (-1 longe, 1 perto) e se está fora de foco (a imagem vem pronta de img/soltos/borradas, feita por ferramentas/borrar.py). deitada: computador; em pé: celular.
const VAGAS = {
  deitada: [[-3, 27, 38, 1, 1], [21, 20, 17, 0.25, 0], [35, 80, 21, 0.6, 0], [64, 15, 13, -0.5, 1], [81.5, 24, 23, 0.4, 0], [104, 57, 32, 0.9, 1], [31, 50, 10, -0.8, 1], [65.5, 76.5, 21, 0.7, 0]],
  empe: [[-5, 38, 42, 1, 1], [14, 27, 20, 0.25, 0], [12, 49.5, 24, 0.6, 0], [73, 21.5, 12, -0.5, 1], [87, 28, 30, 0.4, 0], [114, 38, 38, 0.9, 1], [30, 14, 11, -0.8, 1], [87.5, 50, 21, 0.7, 0]],
};
// Onde a garrafa fica na abertura. x, y: o meio; alt: a altura, em telas. O pouso é o lugar dela na cena seguinte: depois.lugar.
const LUGAR = { deitada: { x: 0.5, y: 0.475, alt: 0.79 }, empe: { x: 0.5, y: 0.392, alt: 0.47 } };
// A cambalhota é a da primeira versão do site, com as mesmas contas: uma volta para trás e uma em torno de si, juntas, com o meio mais rápido.
const CUBICA = k => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2), RODA = [0.02, 0.95];
// O esticamento da letra do nome, em %, e a meia largura da garrafa, na altura dela.
const ESTICA = { deitada: 64, empe: 60 }, MEIA = 0.154;
/** O ponto da rolagem em que a base aponta para a câmera e o rótulo não aparece. */
export const VIRA = 0.377;

export function montarAbertura({ palco, sabores, escolha, garrafa, depois = null, cenas = null, reduzido = false, sem3D = () => !garrafa }) {
  const um = s => palco.querySelector(s), camadas = ['longe', 'meio', 'perto'].map(n => um(`.soltos-${n}`)), palavras = [...palco.querySelectorAll('.nome span')], cores = [...palco.querySelectorAll('.cor')], info = um('.info'), controles = um('.escolha'), faixaDeSabores = um('.sabores'), filtro = um('.filtro'), filtros = [...filtro.children], sombra = um('.sombra'), marca = um('.fundo-marca'), aviso = um('.aviso');
  const campos = { titulo: um('[data-titulo]'), frase: um('[data-frase]'), dose: um('.info .dose'), acao: um('[data-acao]'), preco: um('[data-preco]') }, reserva = um('.garrafa-reserva'), respingo = um('.respingo'), pega = um('.pega'); // pega: um botão invisível em cima da garrafa. Passar o mouse a faz crescer um tiquinho, clicar leva ao checkout com ela na sacola (js/loja.js)
  let toca = 0, tocando = false; for (const [ev, sim] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) pega.addEventListener(ev, e => { if (e.pointerType !== 'touch') tocando = sim && (ev !== 'focus' || pega.matches(':focus-visible')); });
  const botoes = sabores.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.sabor = i; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', s.titulo); b.style.setProperty('--cor', s.cor); b.append(document.createElement('i')); return b; }); faixaDeSabores.replaceChildren(...botoes);
  let lista = sabores.map((_, i) => i), linha = '', L = 1, A = 1, modo = 'deitada', atual = escolha.i, ladoDaCor = 0, trocando = null, corpo = 100, estica = 64, linha0 = 0, encaixes = {};
  const mira = { x: 0, y: 0, px: 0, py: 0 }, est = { giro: 0, escala: 1, estica: 1, nasce: 1 }; let pAntes = -1;

  // Cada sabor tem o seu grupo de ingredientes, já na página: trocar não baixa nada.
  const grupos = sabores.map((s, i) => [...s.soltos, [s.soltos[0][0], 26]].map(([img, giro], n) => {
    const el = new Image(); el.src = `img/soltos/${VAGAS.deitada[n][4] ? 'borradas/' : ''}${img}.webp`; el.alt = ''; el.decoding = 'async'; el.draggable = false; el.className = 'solto'; el.hidden = true; return { el, giro, n, i, e: 0, sai: 0, fase: n * 1.7 + i };
  }));
  const naTela = new Set();
  /** Tamanho e lugar de cada um nesta tela. U: a unidade; em tela mais quadrada eles encolhem, os dois da esquerda saem de cima do logo e da legenda, e o da direita não desce em cima do nome. No celular deitado, o que cairia em cima do nome não aparece. */
  function vagar() {
    const empe = modo === 'empe', U = empe ? Math.min(L, A * 0.55) : Math.min(A, L * 0.6), legenda = info.offsetLeft + info.offsetWidth, desce = empe ? Math.max(0, (LUGAR.empe.y - LUGAR.empe.alt / 2) * 100 - 17) : 0; // em celular baixo o nome fica mais embaixo, e os de cima descem com ele
    for (const g of grupos) for (const s of g) {
      const [x0, y, t0, z, borra] = VAGAS[modo][s.n], aperto = empe || A < 500 ? 0 : 0.475 - linha0 / A, t = empe ? t0 : s.n === 1 ? (A < 500 ? 0 : t0 * (1 - aperto * 4)) : s.n === 4 ? (A < 500 ? t0 * 0.72 : t0 * (1 - aperto * 4)) : t0, largo = t * U / 100, x = empe ? x0 : s.n === 1 ? Math.max(x0, (206 + largo * 0.42) / L * 100) : s.n === 2 ? Math.max(x0, (legenda + 10 + largo * 0.58) / L * 100) : x0;
      Object.assign(s, { x, y: empe ? (s.n === 2 ? LUGAR.empe.y * 100 + 7 : y + (s.n === 1 || s.n === 3 || s.n === 4 ? desce : 0)) : s.n === 4 ? Math.min(A < 500 ? y + 9 : y, (linha0 - corpo * 0.36 - largo * 0.56) / A * 100) : s.n === 1 ? (A < 500 ? y + 9 : y - aperto * 80) : y, t, z, largo }); const camada = camadas[z < 0 ? 0 : z < 0.5 ? 1 : 2]; if (s.el.parentNode !== camada) camada.append(s.el); s.el.style.width = `${(largo * (borra ? 1.12 : 1)).toFixed(1)}px`; // a borrada traz 6% de folga de cada lado
    }
  }

  const comecos = t => [...t].map((_, k) => t.slice(0, k + 1)), tabela = medirTextos(palco, sabores.flatMap(s => s.nome.flatMap(comecos))); // de cada palavra, também os começos: é assim que se sabe onde cada letra está
  /** O nome é sempre a mesma letra: um tamanho e um esticamento só, para todas as garrafas. Quem manda é o nome mais comprido da lista, que tem de caber na tela com a garrafa no meio; em pé, a palavra mais comprida. */
  function caber() {
    const empe = modo === 'empe', mede = t => largura(tabela[t], 1, ESTICA[modo]), maior = Math.max(...(empe ? sabores.flatMap(s => s.nome).map(mede) : sabores.map(s => mede(s.nome[0]) + mede(s.nome[1])))); estica = ESTICA[modo]; encaixes = {};
    corpo = Math.min(A * (empe ? 0.15 : 0.25), (L * 0.92 - (empe ? 0 : LUGAR.deitada.alt * A * MEIA * 1.62)) / maior); for (const el of palavras) { el.style.fontSize = `${corpo.toFixed(2)}px`; el.style.fontStretch = `${estica}%`; }
  }
  /** Onde começa cada palavra. O nome fica no meio da tela e passa por trás da garrafa; o espaço entre as palavras é escolhido nome a nome, para nenhuma ficar longe dela nem aparecer lasca de letra na beirada. Tudo é medido em corpos da letra, a partir do meio da tela. */
  function encaixar([p1, p2]) {
    const letras = p => { let de = 0; return comecos(p).map((t, k) => { const ate = largura(tabela[t], 1, estica), l = [de, ate, p[k] === 'L' ? 0.9 : 0.55]; de = ate; return l; }); }; // de onde a onde vai cada letra, e quanto dela tem de sobrar à direita da garrafa para se ler: do L, só o pé não basta
    const a = letras(p1), b = letras(p2), la = a.at(-1)[1], lb = b.at(-1)[1], h = LUGAR.deitada.alt * A * MEIA / corpo; let melhor = null;
    for (let vao = 0.24; vao <= h * 2 + 0.3; vao += 0.02) for (let d = -0.1; d <= 0.101; d += 0.02) { // vao: o espaço entre as palavras | d: um passinho para o lado, que o olho não vê
      const x1 = d - (la + vao + lb) / 2, x2 = x1 + la + vao; let custo = d * d * 3, esq = 9, dir = 9;
      for (const [x, l] of [[x1, a], [x2, b]]) for (const [de, ate, pede] of l) {
        const p = x + de, q = x + ate, e = lim((Math.min(q, -h) - p) / (q - p)), r = lim((q - Math.max(p, h)) / (q - p)); // quanto da letra aparece de cada lado da garrafa
        if (e > 0.2) esq = Math.min(esq, -h - Math.min(q, -h)); if (r > 0.2) dir = Math.min(dir, Math.max(p, h) - h);
        if (e > 0.03 && e < 0.55) custo += (0.55 - e) * 0.5; if (r > 0.03 && r < pede) custo += (pede - r) * 0.5; custo += (1 - Math.max(e, r)) * 0.05;
      }
      for (const vazio of [esq, dir]) custo += Math.max(0, vazio - 0.1) ** 2 * 4; if (!melhor || custo < melhor.custo) melhor = { custo, x1, x2 };
    }
    return melhor;
  }
  function escrever(i) {
    const { nome, letra } = sabores[i], e = modo === 'empe' ? null : encaixes[nome] ??= encaixar(nome); palavras.forEach((el, k) => { el.textContent = nome[k]; el.style.color = letra; el.parentNode.style.left = e ? `${(L / 2 + (k ? e.x2 : e.x1) * corpo).toFixed(1)}px` : ''; }); // em pé cada palavra tem a sua linha, já centrada no CSS
  }
  function pintar(el, s) { el.style.background = `radial-gradient(${modo === 'empe' ? '95% 58% at 50% 40%' : '62% 78% at 50% 50%'},${s.fundo[0]} 0%,${s.fundo[1]} 46%,${s.fundo[2]} 100%)`; }
  /** Só os textos: é também com eles que assentar() mede. */
  function escreverLegenda(s) { campos.titulo.replaceChildren(...s.titulo.split(' + ').flatMap((t, k) => (k ? [' ', Object.assign(document.createElement('i'), { textContent: '+' }), ' ', t] : [t]))); campos.frase.textContent = s.frase; campos.dose.textContent = s.dose; campos.preco.textContent = s.preco; }
  function legendar(i) {
    const s = sabores[i]; escreverLegenda(s); campos.acao.setAttribute('aria-label', `Comprar ${s.titulo}, caixa com 6, ${s.preco}`); pega.setAttribute('aria-label', `Comprar ${s.titulo}`);
    botoes.forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); botoes.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; }); centrar(); if (reserva && sem3D()) reserva.src = `img/reserva/${s.id}.webp`; s.fundo.forEach((c, k) => palco.style.setProperty(`--f${k}`, c));
  }
  /** A bolinha escolhida fica no meio da faixa, quando a faixa é mais curta que a lista. */
  function centrar(jeito = 'smooth') { const b = botoes[atual], sobra = faixaDeSabores.scrollWidth - faixaDeSabores.clientWidth; controles.classList.toggle('corre', sobra > 4); if (sobra > 4) faixaDeSabores.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - faixaDeSabores.clientWidth / 2, behavior: reduzido ? 'instant' : jeito }); }
  /** '' todas, 'com' ou 'sem' álcool. Se a garrafa de agora ficou de fora, entra a primeira da lista. */
  function filtrar(qual) {
    linha = qual; lista = sabores.map((_, i) => i).filter(i => !qual || sabores[i].linha === qual); filtros.forEach(b => { const sim = b.dataset.linha === qual; b.setAttribute('aria-checked', String(sim)); b.tabIndex = sim ? 0 : -1; }); botoes.forEach((b, i) => { b.hidden = !lista.includes(i); });
    if (lista.includes(atual)) centrar(); else trocar(lista[0], 1);
  }
  /** Um passo para o lado, dentro da lista filtrada. */
  const passo = d => trocar(lista[(lista.indexOf(atual) + d + lista.length) % lista.length], d);
  /** A legenda tem sempre a altura da maior delas: o filtro e o botão não saem do lugar quando a garrafa muda. No celular, a segunda palavra e a garrafa se acomodam acima dela. */
  function assentar() {
    info.style.height = ''; let maior = 0; for (const s of sabores) { escreverLegenda(s); maior = Math.max(maior, info.offsetHeight); } escreverLegenda(sabores[atual]); info.style.height = `${maior}px`; if (modo !== 'empe') { linha0 = Math.min(A * 0.475, info.offsetTop - A * 0.012 - corpo * 0.36); um('.nome').style.setProperty('--linha', `${linha0.toFixed(1)}px`); return; } // em tela baixa o nome sobe até caber acima do filtro
    const alta = corpo * 0.68, encosta = alta * (A < 710 ? 0.22 : 0.14), cima = um('.topo').offsetHeight + A * 0.012, meio = info.offsetTop - A * 0.012 - corpo * 0.38, nome = um('.nome').style; // alta: a altura da maiúscula; encosta: o quanto a garrafa passa na frente de cada palavra, só na beirada
    nome.setProperty('--primeira', `${(cima + alta / 2 + corpo * 0.07).toFixed(1)}px`); nome.setProperty('--segunda', `${meio.toFixed(1)}px`); const topo = (cima + alta - encosta) / A, pe = (meio - corpo * 0.41 + encosta) / A; LUGAR.empe.alt = pe - topo; LUGAR.empe.y = (pe + topo) / 2;
  }
  function mostrar(i) { for (const s of [...naTela]) if (s.i !== i) { s.el.hidden = true; naTela.delete(s); } for (const s of grupos[i]) { s.e = 1; s.sai = 0; s.el.hidden = false; naTela.add(s); } }

  function trocar(i, sentido = 1) {
    if (i === atual) return; trocando?.progress(1); const de = atual; atual = i; escolha.por(i, 'abertura'); legendar(i); const nova = cores[ladoDaCor ^= 1], velha = cores[ladoDaCor ^ 1]; pintar(nova, sabores[i]);
    if (reduzido) { nova.style.zIndex = 1; velha.style.zIndex = 0; nova.style.clipPath = 'none'; escrever(i); garrafa?.sabor(i); mostrar(i); pAntes = -1; return; }
    nova.style.zIndex = 1; velha.style.zIndex = 0; const lugar = LUGAR[modo], saem = grupos[de], entram = grupos[i]; for (const s of entram) { s.e = 0; s.sai = 0; s.el.hidden = false; naTela.add(s); }
    const t = trocando = gsap.timeline({ onComplete() { trocando = null; for (const s of saem) if (s.i !== atual) { s.el.hidden = true; naTela.delete(s); s.sai = 0; } est.giro = 0; } });
    t.to(saem, { sai: 1, duration: 0.55, ease: 'power2.in', stagger: 0.015 }, 0)
      .to(est, { giro: sentido * 2 * Math.PI, duration: 1.15, ease: 'power3.inOut' }, 0)
      .to(est, { estica: 1.07, duration: 0.45, ease: 'power2.in' }, 0).to(est, { estica: 1, duration: 0.7, ease: 'elastic.out(1,.45)' }, 0.62)
      .call(() => garrafa?.sabor(i), null, 0.57) // no meio do giro, com o rótulo de costas e a garrafa no mais rápido
      .fromTo(nova, { clipPath: `circle(0% at ${lugar.x * 100}% ${lugar.y * 100}%)` }, { clipPath: `circle(125% at ${lugar.x * 100}% ${lugar.y * 100}%)`, duration: 0.95, ease: 'power3.inOut' }, 0.22)
      .to(palavras, { yPercent: k => (k ? 112 : -112), duration: 0.36, ease: 'power3.in' }, 0.08)
      .call(() => { escrever(i); }, null, 0.5).fromTo(palavras, { yPercent: k => (k ? -112 : 112) }, { yPercent: 0, duration: 0.62, ease: 'expo.out', immediateRender: false }, 0.6)
      .to(entram, { e: 1, duration: 0.95, ease: 'back.out(1.35)', stagger: 0.03 }, 0.55);
  }
  /** A troca veio de outra cena, a da caixa: aqui muda tudo de uma vez, sem ninguém ver. */
  escolha.ouvir((s, i, quem) => {
    if (quem !== 'caixa') return; trocando?.progress(1); atual = i; if (!lista.includes(i)) filtrar(''); legendar(i); pintar(cores[ladoDaCor], s); escrever(i); garrafa?.sabor(i); mostrar(i); pAntes = -1;
  });
  /** Depois da entrada: ela chega girando e tudo explode para fora. */
  function nascer() {
    if (reduzido) return; for (const s of grupos[atual]) s.e = 0; est.nasce = 0; est.giro = -4 * Math.PI; gsap.set(palavras, { yPercent: k => (k ? 112 : -112) });
    gsap.timeline().to(est, { nasce: 1, duration: 1.25, ease: 'back.out(1.25)' }, 0).to(est, { giro: 0, duration: 1.7, ease: 'power3.out' }, 0).to(grupos[atual], { e: 1, duration: 1.15, ease: 'back.out(1.3)', stagger: 0.04 }, 0.35).to(palavras, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.3).fromTo([info, controles], { '--sobe': 1 }, { '--sobe': 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }, 0.7);
  }

  function medir(l, a) { L = l; A = a; modo = L / A < 0.9 ? 'empe' : 'deitada'; palco.dataset.modo = modo; caber(); assentar(); vagar(); { const g = LUGAR[modo]; pega.style.cssText = `left:${(g.x * L).toFixed(0)}px;top:${(g.y * A).toFixed(0)}px;height:${(g.alt * A).toFixed(0)}px;width:${(g.alt * A * 0.31).toFixed(0)}px`; } // o modo muda o CSS: só mede depois dele
    garrafa?.medir(L, A); pintar(cores[ladoDaCor], sabores[atual]); escrever(atual); depois?.medir(L, A, modo, LUGAR.empe.y); cenas?.medir(L, A, modo); centrar('instant'); pAntes = -1; }
  function apontar(x, y) { mira.x = x / L * 2 - 1; mira.y = y / A * 2 - 1; }

  function quadro(p, agora, dt, q = 0) {
    const t = agora / 1000, k = 1 - Math.exp(-dt / 0.14); mira.px += (mira.x - mira.px) * k; mira.py += (mira.y - mira.py) * k; const solto = 1 - suave(0, 0.5, p), viagem = suave(0.02, 0.95, p), a = LUGAR[modo], b = depois.lugar;
    const o = CUBICA(faixa(...RODA, p)), arco = Math.sin(o * Math.PI), cai = p < 0.88 ? 0 : Math.sin(faixa(0.88, 1, p) * Math.PI), x = mistura(a.x, b.x, viagem), y = mistura(a.y, b.y, viagem) + (reduzido ? 0 : Math.sin(t * 1.15) * 0.006 * (1 - viagem)) + cai * 0.012; // cai: o tranco do pouso
    toca += ((tocando && p < 0.04 ? 1 : 0) - toca) * (1 - Math.exp(-dt / 0.11));
    const pose = { x, y: y - toca * 0.004, alt: mistura(a.alt, b.alt, viagem) * (1 + 0.06 * arco) * est.nasce * (1 + 0.035 * toca), tomba: arco * -0.12 + mira.px * -0.02, giro: est.giro + toca * 0.1 - o * 2 * Math.PI + 0.18 * arco + mira.px * 0.32 * (1 - viagem * 0.5) + (reduzido ? 0 : Math.sin(t * 0.6) * 0.05), inclina: -o * 2 * Math.PI - 0.22 * arco + mira.py * 0.05, estica: est.estica * (1 - cai * 0.05) };
    if (!trocando) garrafa?.sabor(atual); if (q > 2) cenas.guiar(pose, q, t, mira); else { cenas.antes(); depois.guiar(pose, q); }
    if (sem3D()) { reserva.style.visibility = pose.oculta ? 'hidden' : ''; reserva.style.transform = `translate3d(${(pose.x * L).toFixed(1)}px,${(pose.y * A).toFixed(1)}px,0) translate(-50%,-50%) rotate(${(-pose.tomba).toFixed(3)}rad) scale(${pose.alt.toFixed(4)},${(pose.alt * Math.cos(pose.inclina)).toFixed(4)})`; } else garrafa.por(pose);
    if (q > 2) cenas.desenhar(q, t, mira); else garrafa?.desenhar();
    const base = b.y + b.alt * 0.5; sombra.style.transform = `translate3d(${(pose.x * L).toFixed(1)}px,${((pose.y + pose.alt / Math.max(est.nasce, 0.01) * 0.5) * A).toFixed(1)}px,0) translate(-50%,-50%) scale(${(1.7 - 0.75 * suave(0.55, 0.9, p) + cai * 0.12).toFixed(3)})`; sombra.style.opacity = (0.95 * suave(0.5, 0.9, p) * (pose.sombra ?? 1)).toFixed(3); // ela fecha e escurece conforme a garrafa chega
    // Os ingredientes: nascem na garrafa, flutuam, seguem de leve o mouse e, na rolagem, passam pela câmera conforme a distância.
    for (const s of naTela) {
      const fora = p > 0.72; if (s.fora !== fora) { s.fora = fora; s.el.style.visibility = fora ? 'hidden' : ''; } if (fora) continue; // já saiu de cena: não gasta quadro
      const perto = (s.z + 1) / 2, lado = s.x < 50 ? -1 : 1, cx = a.x * 100, cy = a.y * 100, e = s.e, foge = s.sai * 0.75;
      const bx = mistura(cx, s.x, e) + (s.x - cx) * foge + lado * p * (4 + 16 * perto) - mira.px * (0.3 + 1.7 * perto) * solto, by = mistura(cy, s.y, e) + (s.y - cy) * foge - p * (34 + 105 * perto) - mira.py * (0.3 + 1.5 * perto) * solto + (reduzido ? 0 : Math.sin(t * (0.5 + perto * 0.3) + s.fase) * (0.5 + perto * 0.5));
      const esc = lim(e, 0, 1.2) * (1 + s.sai * 0.6 + p * perto * 0.5), gira = s.giro + (1 - e) * -150 * lado + s.sai * 70 * lado + p * 80 * lado * (0.4 + perto) + (reduzido ? 0 : Math.sin(t * 0.45 + s.fase) * 5 * (1 - viagem)), some = 1 - suave(0.4, 0.7, p);
      s.el.style.transform = `translate3d(${(bx / 100 * L).toFixed(1)}px,${(by / 100 * A).toFixed(1)}px,0) translate(-50%,-50%) rotate(${gira.toFixed(2)}deg) scale(${esc.toFixed(3)})`; s.el.style.opacity = lim(e * 4) * (1 - s.sai ** 2) * some;
    }
    { const k = faixa(0.84, 1, p), sobe = Math.sin(k * Math.PI); respingo.style.visibility = sobe > 0.01 && !reduzido ? 'visible' : 'hidden'; respingo.style.transform = `translate3d(${(x * L).toFixed(1)}px,${((base + 0.03) * A).toFixed(1)}px,0) translate(-50%,-100%) scale(${(0.7 + 0.75 * k).toFixed(3)},${(0.25 + 0.95 * sobe).toFixed(3)})`; respingo.style.opacity = (sobe * (1 - k * 0.35)).toFixed(3); }
    if (p === pAntes) return; pAntes = p;
    // O que só depende da rolagem: as palavras se abrem para a garrafa passar, a legenda sai e a próxima palavra chega.
    const abre = suave(0.02, 0.7, p), nome = um('.nome'); nome.style.setProperty('--abre', abre.toFixed(4)); nome.style.visibility = abre > 0.995 ? 'hidden' : '';
    pega.style.visibility = p < 0.04 ? 'visible' : 'hidden'; const some = suave(0.03, 0.3, p); for (const el of q > 0.5 ? [info, controles] : [info, controles, aviso]) { el.style.setProperty('--some', some.toFixed(3)); el.style.visibility = some > 0.99 ? 'hidden' : ''; }
    marca.style.transform = `translate(-50%,-50%) scale(${(1 + p * 0.35).toFixed(3)})`; marca.style.opacity = 0.13 * (1 - suave(0.2, 0.5, p));
    depois?.palavra({ vem: suave(0.58, 1, p), puxa: suave(0.66, 1, p), pula: cai, q }); // a batida empurra a palavra
  }

  controles.addEventListener('click', ev => { const b = ev.target.closest('[data-sabor],[data-passo]'); if (!b) return; if (b.dataset.passo) passo(+b.dataset.passo); else { const i = +b.dataset.sabor; trocar(i, i > atual ? 1 : -1); } });
  const SETAS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  controles.addEventListener('keydown', ev => { const d = SETAS[ev.key]; if (!d || !ev.target.matches('[data-sabor]')) return; ev.preventDefault(); passo(d); botoes[atual].focus({ preventScroll: true }); });
  filtro.addEventListener('click', ev => { const b = ev.target.closest('[data-linha]'); if (b) filtrar(b.dataset.linha); });
  filtro.addEventListener('keydown', ev => { const d = SETAS[ev.key]; if (!d) return; ev.preventDefault(); const b = filtros[(filtros.findIndex(f => f.dataset.linha === linha) + d + filtros.length) % filtros.length]; filtrar(b.dataset.linha); b.focus({ preventScroll: true }); });
  let toque = null; palco.addEventListener('touchstart', ev => { const c = ev.touches[0]; toque = ev.touches.length === 1 && !ev.target.closest('.sabores') ? { x: c.clientX, y: c.clientY } : null; }, { passive: true });
  palco.addEventListener('touchend', ev => { if (!toque) return; const c = ev.changedTouches[0], dx = c.clientX - toque.x, dy = c.clientY - toque.y; toque = null; if (pAntes < 0.1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) passo(dx < 0 ? 1 : -1); }, { passive: true });
  palco.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') apontar(ev.clientX, ev.clientY); }, { passive: true }); palco.addEventListener('pointerleave', () => { mira.x = mira.y = 0; });

  cores[0].style.zIndex = 1; filtrar(sabores[atual].linha); legendar(atual); mostrar(atual); garrafa?.sabor(atual);
  return { mira, medir, quadro, trocar, filtrar, nascer, imagens: grupos.flat().map(s => s.el), get atual() { return atual; }, perdeu() { legendar(atual); pAntes = -1; }, get trocando() { return !!trocando; },
    aquecer(i, comIngredientes = true) { garrafa?.aquecer(i); if (comIngredientes) mostrar(i); }, ensaiar(i) { trocar(i); return k => trocando?.progress(k); }, voltar() { garrafa?.sabor(atual); mostrar(atual); pAntes = -1; } };
}
