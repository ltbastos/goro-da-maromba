// CENA 2, "EM PLENO 2027…". Os anos correm durante a cambalhota e a garrafa pousa no meio do 2027 (1). Depois ela vai para o lado com um giro, o ano encolhe e entra na frase: "Em pleno 2027… e você bebendo drink ruim!" (2).
// Na 1 não há mais nada além do ano e da garrafa. Na 2 vem a informação que não está em outro lugar da página: para que serve e como fica melhor, da loja oficial.
//
// montarPleno({ palco, escolha, reduzido, sem3D }) -> {
//   medir(L, A, modo), lugar      onde a garrafa pousa
//   palavra({ vem, pula, q })     o ano chegando, ainda na abertura
//   guiar(pose, q)                muda a pose da garrafa | q: de 0 a 1 na cambalhota, 1 no ano, 2 na frase
//   quadro(q, agora, mira), sair(k), foto(id), imagens }
import { lim, mistura, faixa, suave, quique, medirTextos, largura, esticar } from './letras.js';

// A garrafa, por modo. x, y: o meio; alt: a altura, em telas. Em pé, y e alt são calculados em medir(): ela vai do ano até o chão.
const LUGAR = { deitada: { x: 0.5, y: 0.6, alt: 0.68 }, empe: { x: 0.5, y: 0.5, alt: 0.46 } }, FIM = { deitada: { x: 0.845, y: 0.56, alt: 0.72 }, empe: { x: 0.76, y: 0.6, alt: 0.44 } };
const SOLTOS = { deitada: [[75, 86, 17, -14], [100, 93, 34, 20]], empe: [[88, 62, 21, -14], [-3, 70, 24, 20]] }; // o da frente, em foco, e o de perto, fora de foco: x, y, tamanho, giro
const ANOS = ['19', '20', '21', '22', '23', '24', '25', '26', '27'], EM = 'EM PLENO', LINHAS = ['EM PLENO 2027…', 'E VOCÊ BEBENDO', 'DRINK RUIM!'], GRITO = ['DRINK', 'RUIM!'];
const escuro = (hex, k) => `color-mix(in oklab,${hex},#0b060b ${Math.round(k * 100)}%)`;

export function montarPleno({ palco, escolha, reduzido = false, sem3D = () => false }) {
  const um = s => palco.querySelector(s), ano = um('.ano'), [g0, g1, g2] = ano.children, tintas = [...palco.querySelectorAll('.tinta')], fecho = um('.fecho'), linhas = [...fecho.querySelectorAll('.frase > span')], grito = [...linhas[2].children], texto = fecho.querySelector('.serve-para'), reticencias = linhas[0].querySelector('i'), aviso = um('.aviso'), reserva = um('.garrafa-reserva');
  const T = medirTextos(palco, [EM, ...ANOS, `${EM} ${ANOS[1]}`, ...LINHAS, ...GRITO]); let L = 1, A = 1, modo = 'deitada', alvo = {}, desenho = -1, antes = -1, rotuloNaTela = '', soltoU = 1, naTela = '27';
  let c0 = 60, w0 = 100, y0 = 0, c1 = 300, w1 = 60, y1 = 0, vao = 100, borda = 20, f1 = 40, s1 = 80; // corpo, esticamento e altura de "EM PLENO" e do ano; o vão da garrafa; e o tamanho dos dois na frase

  const soltos = [0, 1].map(n => { const el = new Image(); el.alt = ''; el.decoding = 'async'; el.draggable = false; el.className = 'solto'; el.style.visibility = 'hidden'; um(n ? '.soltos-perto' : '.soltos-meio').append(el); return { el, n }; });
  /** A cena inteira se veste da garrafa escolhida. */
  escolha.ouvir(s => {
    const [troca, serve] = s.diz; texto.firstChild.textContent = troca; texto.lastChild.textContent = serve;
    soltos[0].img = s.soltos[1][0]; soltos[1].img = s.soltos[0][0]; soltos[0].el.src = `img/soltos/${soltos[0].img}.webp`; soltos[1].el.src = `img/soltos/borradas/${soltos[1].img}.webp`; desenho = antes = -1; if (L > 1) medir(L, A, modo);
  });

  function medir(l, a, m) {
    L = l; A = a; modo = m; desenho = antes = -1; const empe = modo === 'empe', topo = um('.topo').offsetHeight, chao1 = A - Math.max(46, A * 0.06), alvoL = L * (empe ? 0.92 : 0.93); borda = (L - alvoL) / 2;
    // ---------- a frase: linhas da mesma largura; a que grita é "drink ruim!", que em pé vira duas ----------
    const W = empe ? L * 0.9 : Math.min(L * 0.685, 1300), estica = [78, 74, 82], corpos = LINHAS.map((t, i) => W * [empe ? 0.74 : 0.62, 1, 1][i] / largura(T[empe && i === 2 ? GRITO[0] : t], 1, estica[i])), alta = (corpos[0] + corpos[1] + corpos[2] * (empe ? 1.72 : 1)) * 0.98, cabe = Math.min(1, (empe ? A * 0.42 : Math.min(A * 0.6, A - 42 - fecho.offsetTop - texto.offsetHeight - parseFloat(getComputedStyle(texto).marginTop))) / alta); // a frase e o texto cabem acima da faixa do aviso
    linhas.forEach((el, i) => { el.style.fontSize = `${(corpos[i] * cabe).toFixed(1)}px`; el.style.fontStretch = `${estica[i]}%`; }); grito.forEach((el, i) => { el.style.fontStretch = empe ? `${lim(esticar(T[GRITO[i]], corpos[2] * cabe, W * cabe), 50, 150).toFixed(1)}%` : ''; }); f1 = corpos[0] * cabe; s1 = estica[0];
    // ---------- o ano: "EM PLENO" em cima, "20" e "27" dos dois lados da garrafa ----------
    if (empe) {
      c0 = Math.min(L * 0.17, A * 0.075); w0 = lim(esticar(T[EM], c0, alvoL), 50, 150); y0 = topo + c0 * 0.5; vao = L * 0.045; c1 = Math.min((alvoL - vao) / 2 / largura(T['20'], 1, 50), A * 0.25); w1 = lim(esticar(T['20'], c1, (alvoL - vao) / 2), 50, 150); y1 = y0 + c0 * 0.46 + c1 * 0.4;
      const cima = y1 + c1 * 0.35, pe = chao1; LUGAR.empe.alt = lim((pe - cima) / A, 0.2, 0.62); LUGAR.empe.y = pe / A - LUGAR.empe.alt / 2; const fimDaFrase = fecho.offsetTop + linhas[2].offsetTop + linhas[2].offsetHeight, chao = A * 0.94; FIM.empe.alt = lim((chao - fimDaFrase) / A - 0.03, 0.22, 0.52); FIM.empe.y = chao / A - FIM.empe.alt / 2;
      SOLTOS.empe[0][1] = (y1 + c1 * 0.62) / A * 100; fecho.style.setProperty('--meio', `${(FIM.empe.y * A).toFixed(1)}px`);
    } else {
      const lugar = LUGAR.deitada; vao = lugar.alt * A * 0.315 + A * 0.03; const lado = (alvoL - vao) / 2, pe = chao1; c0 = Math.min(A * 0.125, L * 0.075); y0 = topo + c0 * 0.42; w0 = lim(esticar(T[EM], c0, (lugar.y - lugar.alt / 2) * A < y0 + c0 * 0.42 ? L / 2 - borda - lugar.alt * A * 0.125 : alvoL * 0.62), 50, 118); // em tela baixa a tampa sobe até esta linha: a palavra para antes dela
      const cima = y0 + c0 * 0.5 + A * 0.012; c1 = Math.min(lado / largura(T['20'], 1, 50), (pe - cima) / 0.76); w1 = lim(esticar(T['20'], c1, lado), 50, 150); y1 = cima + (pe - cima) / 2 + c1 * 0.01;
    }
    g0.style.fontSize = `${c0.toFixed(1)}px`; for (const g of [g1, g2]) g.style.fontSize = `${c1.toFixed(1)}px`;
    soltoU = empe ? Math.min(L, A * 0.55) : Math.min(A, L * 0.6); for (const s of soltos) s.el.style.width = `${(SOLTOS[modo][s.n][2] * soltoU / 100 * (s.n ? 1.12 : 1) * (s.img === 'raio' ? 0.62 : 1)).toFixed(1)}px`; // o raio é alto: menos largura
    alvo = { x: fecho.offsetLeft + linhas[0].offsetLeft, y: fecho.offsetTop + linhas[0].offsetTop + linhas[0].offsetHeight / 2 }; // sem getBoundingClientRect: a frase pode estar deslocada, saindo de cena
  }

  /** Escreve o ano: que ano é, o quanto a letra abriu e o caminho até a frase: primeiro ele anda para o lado, depois sobe, para não passar por cima de "em pleno". */
  function palavra({ vem = 1, pula = 0, q = 0 }) {
    ano.style.visibility = vem < 0.005 ? 'hidden' : 'visible'; if (vem < 0.005) return; g1.style.opacity = g2.style.opacity = faixa(0, 0.22, vem).toFixed(3); g0.style.opacity = suave(0.72, 0.98, vem).toFixed(3);
    const corre = reduzido || vem >= 0.92 ? ANOS.length - 1 : vem / 0.92 * (ANOS.length - 1), n = ANOS[Math.floor(corre)], salto = corre % 1; if (n !== naTela) { naTela = n; g2.textContent = n; } // os anos passam junto com o giro
    const z = suave(1.1, 1.62, q), abre = suave(0, 1, vem), bate = pula * 0.03 * A, larga = 1 + pula * 0.03, desce = (1 - vem) * 0.2 * A + bate;
    const w = mistura(50, w1, abre), a1 = largura(T['20'], c1, w), a0 = largura(T[EM], c0, w0), empe = modo === 'empe', xEm = empe ? (L - a0) / 2 : borda;
    const zx = 1 - (1 - z) ** 2.6, s0 = f1 / c0, sA = f1 / c1, x20 = alvo.x + largura(T[`${EM} 20`], f1, s1) - largura(T['20'], f1, s1);
    por(g0, T[EM], T[EM], c0, mistura(w0, s1, z), mistura(xEm, alvo.x, z), mistura(y0 + (1 - suave(0.72, 1, vem)) * 0.05 * A, alvo.y, z), mistura(1, s0, z));
    const w20 = mistura(w, s1, z), e20 = mistura(larga, sA, z), xDo20 = mistura(L / 2 - vao / 2 - a1 * larga, x20, zx); por(g1, T['20'], T['20'], c1, w20, xDo20, mistura(y1 + desce, alvo.y, z), e20);
    por(g2, T['27'], T[n], c1, mistura(w * largura(T['20'], 1, w) / largura(T['27'], 1, w), s1, z), xDo20 + largura(T['20'], c1, w20) * e20 + vao * (1 - zx), mistura(y1 + desce - (n === '27' ? 0 : (salto - 0.5) * c1 * 0.07), alvo.y, z), e20);
  }
  // Desenhar a letra em outro esticamento é caro. Ela só muda em degraus, e a escala na horizontal cobre a diferença: na tela corre liso.
  function por(el, certa, escrita, corpo, w, x, y, s) {
    const wd = lim(Math.round(w / 4) * 4, 50, 150), sx = s * largura(certa, 1, w) / largura(escrita, 1, wd); if (el.w !== wd) { el.w = wd; el.style.fontStretch = `${wd}%`; }
    el.style.transform = `translate3d(${x.toFixed(1)}px,${(y - corpo * 0.42).toFixed(1)}px,0) scale(${sx.toFixed(4)},${s.toFixed(4)})`;
  }

  function guiar(pose, q) {
    if (q <= 1) return; const k = lim(q - 1), lugar = LUGAR[modo], fim = FIM[modo], m = suave(0.05, 0.9, k), v = suave(0.1, 0.86, k), s = Math.sin(v * Math.PI); // antes disso ela está na cambalhota, que é da abertura
    pose.x = mistura(lugar.x, fim.x, m); pose.y += mistura(lugar.y, fim.y, m) - lugar.y - Math.sin(m * Math.PI) * 0.03; pose.alt = mistura(lugar.alt, fim.alt, m); pose.giro += v * 2 * Math.PI; pose.tomba += -s * 0.13; pose.estica *= 1 - s * 0.03;
  }
  /** Sem 3D: que garrafa a foto mostra. */
  function foto(id) { if (rotuloNaTela !== id) { rotuloNaTela = id; reserva.src = `img/reserva/${id}.webp`; } }
  const pintar = (el, cores) => { cores.forEach((c, n) => el.style.setProperty(`--f${n}`, c)); };

  function quadro(q, agora, mira = { px: 0, py: 0 }) {
    const t = agora / 1000, k = lim(q - 1), lugar = LUGAR[modo], fim = FIM[modo], ligado = q > 0.02;
    // ---------- cor: na chegada e na frase, ela nasce da garrafa ----------
    if (ligado) {
      const i = q < 1 ? 0 : 1, s = escolha.sabor; if (i !== desenho) { desenho = i; const chao = s.fundo, noite = [escuro(s.fundo[1], 0.05), escuro(s.fundo[1], 0.42), escuro(s.fundo[2], 0.2)]; if (i) pintar(tintas[0], chao); pintar(tintas[1], i ? noite : chao); tintas[0].style.visibility = i ? 'visible' : 'hidden'; }
      const abre = i ? suave(0.14, 0.86, k) : suave(0, 0.62, q), m = suave(0.05, 0.9, k), cx = (i ? mistura(lugar.x, fim.x, m) : mistura(0.5, lugar.x, suave(0, 1, q))) * L, cy = (i ? mistura(lugar.y, fim.y, m) : lugar.y * mistura(0.88, 1, q)) * A, alcance = Math.hypot(Math.max(cx, L - cx), Math.max(cy, A - cy)); tintas[1].style.visibility = abre > 0 ? 'visible' : 'hidden'; tintas[1].style.clipPath = abre >= 1 ? 'none' : `circle(${(abre * alcance).toFixed(0)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px)`;
    } else { desenho = -1; for (const el of tintas) el.style.visibility = 'hidden'; }
    // ---------- ingredientes ----------
    for (const s of soltos) { const d = 1 - q, some = Math.abs(d) > 0.98 || !ligado; s.el.style.visibility = some ? 'hidden' : 'visible'; if (some) continue; const [sx, sy, , sg] = SOLTOS[modo][s.n], sobe = Math.sign(d) * suave(0.02, 0.98, Math.abs(d)) * (s.n ? 165 : 125); s.el.style.transform = `translate3d(${((sx - mira.px * (s.n ? 1.6 : 0.8)) / 100 * L).toFixed(1)}px,${((sy + sobe + (reduzido ? 0 : Math.sin(t * 0.9) * 0.8)) / 100 * A).toFixed(1)}px,0) translate(-50%,-50%) rotate(${(sg + d * 70).toFixed(1)}deg)`; }
    if (q === antes) return; antes = q;
    if (q >= 1) palavra({ q }); // antes disso quem chama é a abertura
    // ---------- a frase: "e você bebendo" entra correndo, "drink ruim!" cai como carimbo ----------
    fecho.style.visibility = q > 1.28 ? 'visible' : 'hidden'; if (q > 1.28) {
      const m = 1 - (1 - faixa(1.54, 1.8, q)) ** 3, r = faixa(1.64, 1.9, q), e = quique(r, 1.6), x = 1 - (1 - faixa(1.78, 1.99, q)) ** 3;
      reticencias.style.opacity = faixa(1.6, 1.7, q).toFixed(3); linhas[1].style.opacity = m.toFixed(3); linhas[1].style.transform = `translate3d(${((1 - m) * -9).toFixed(2)}vw,0,0)`;
      linhas[2].style.opacity = faixa(0, 0.25, r).toFixed(3); linhas[2].style.transform = `rotate(${((1 - e) * -5).toFixed(2)}deg) scale(${(1.28 - 0.28 * e).toFixed(4)})`; texto.style.opacity = x.toFixed(3); texto.style.transform = `translate3d(0,${((1 - x) * 26).toFixed(1)}px,0)`;
    }
    aviso.classList.toggle('fita', q > 0.5); if (q > 0.5) { const op = q > 1.5 ? 1 : 1 - suave(0.14, 0.42, Math.abs(Math.round(q) - q)); aviso.style.setProperty('--some', (1 - op).toFixed(3)); aviso.style.visibility = op > 0.01 ? 'visible' : 'hidden'; }
  }
  /** A cena vai embora para a do disco chegar. k: 0 inteira, 1 fora. */
  let saiu = 0; function sair(k) { if (k === saiu) return; saiu = k; const y = k ? `0 ${(-k * k * A * 0.5).toFixed(1)}px` : ''; fecho.style.translate = ano.style.translate = y; fecho.style.opacity = 1 - k; ano.style.display = k >= 1 ? 'none' : ''; for (const el of tintas) el.style.visibility = k >= 1 ? 'hidden' : 'visible'; if (!k) { antes = -1; desenho = -1; } else if (k >= 1) fecho.style.visibility = 'hidden'; }
  return { get lugar() { return LUGAR[modo]; }, sair, foto, medir, palavra, guiar, quadro, imagens: soltos.map(s => s.el) };
}
