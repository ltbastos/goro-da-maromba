// A ENTRADA. Tudo preto e a silhueta do alien. Em três etapas: "Não é energético…" se escreve; a mão entra e faz o gesto; e só então "É sabooooor energético!", gritado no ritmo dela.
// No clique, o alien abre os olhos: o site aparece dentro deles e a onda espalha a frase, a mão e o botão para fora da tela. A câmera avança, os olhos crescem até se juntar e a gente entra.
// O tempo de cada peça é de css/entrada.css, que não para enquanto o 3D é montado. Quem carrega é js/main.js, que conta em window.__carga { k, pronta }.
// O clique também confirma a idade, uma vez por visita: numa recarga as etapas são as mesmas, mas a página abre sozinha.
const raiz = document.documentElement, tela = document.querySelector('.entrada'), et = tela.querySelector('.en-et'), porta = tela.querySelector('.en-porta'), fundo = tela.querySelector('.en-fundo'), botao = tela.querySelector('[data-entrar]'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIMITE = 30000; let viu = false; try { viu = !!sessionStorage.getItem('goro-entrou'); } catch {}
const MINIMO = calmo ? 900 : 4000, cobertos = [...document.body.children].filter(e => e !== tela && !/^(SCRIPT|STYLE|NOSCRIPT|LINK)$/.test(e.tagName)); for (const e of cobertos) e.inert = true;

// Se o resto não vier, a página vira a de quem está sem JavaScript, com as mesmas regras.
// O site só começa a carregar depois que a entrada apareceu: montar o 3D ocupa a máquina e seguraria a primeira imagem.
let foi = false; const site = () => { if (!foi) { foi = true; import('./main.js').catch(erro => { console.warn(erro); raiz.classList.add('sem-3d', 'sem-site'); document.head.insertAdjacentHTML('beforeend', document.querySelector('noscript').textContent.replace('.entrada,', '')); window.__carga = { k: 1, pronta: true }; }); } };
try { new PerformanceObserver(l => { if (l.getEntriesByName('first-contentful-paint').length) setTimeout(site, 80); }).observe({ type: 'paint', buffered: true }); } catch {} setTimeout(site, 1500);

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), faixa = (a, b, v) => lim((v - a) / (b - a));
let visto = 0, antes = 0, pronto = false; const comeco = performance.now();
requestAnimationFrame(function anda(agora) {
  if (antes) visto += Math.min(agora - antes, 60); antes = agora; if (visto < MINIMO || !(window.__carga?.pronta || performance.now() - comeco > LIMITE)) return requestAnimationFrame(anda); // visto: só o tempo em que a tela de fato andou
  pronto = true; if (viu) return sair(); tela.classList.add('pode'); botao.disabled = false; botao.focus({ preventScroll: true });
});
botao.addEventListener('click', () => { if (pronto) { try { sessionStorage.setItem('goro-entrou', '1'); } catch {} sair(); } });

let saindo = false;
/** A onda: cada letra, a mão e o botão voam para longe dos olhos do alien, girando e crescendo como quem passa pela câmera. Nada some no lugar: tudo sai pela borda. */
function espalhar(x0, y0) {
  const L = innerWidth, A = innerHeight, longe = Math.hypot(L, A), pecas = [...tela.querySelectorAll('.en-nao i, .en-sabor b, .en-sabor i, .en-acao .botao, .en-idade')].map(el => ({ el, r: el.getBoundingClientRect() })), mao = tela.querySelector('.en-mao'), m = mao.getBoundingClientRect(); // lê tudo antes de mexer
  pecas.forEach(({ el, r }, n) => {
    const dx = r.left + r.width / 2 - x0, dy = r.top + r.height / 2 - y0, perto = Math.hypot(dx, dy) || 1, torto = Math.sin(n * 12.9898) * 0.3, a = Math.atan2(dy, dx) + torto, anda = longe * 0.62 + r.width, largo = r.width > 100;
    el.animate([{}, { transform: `translate(${(Math.cos(a) * anda).toFixed(0)}px,${(Math.sin(a) * anda).toFixed(0)}px) rotate(${(largo ? torto * 60 : torto * 900).toFixed(0)}deg) scale(${largo ? 1.3 : 2.4})` }], { duration: 720 + Math.abs(torto) * 500, delay: 60 + perto / longe * 160, easing: 'cubic-bezier(.55,-.12,.8,.45)', fill: 'forwards' });
  });
  mao.animate([{}, { transform: 'translate(-3%,1%) rotate(-7deg)', offset: 0.22, easing: 'cubic-bezier(.5,0,.85,.5)' }, { transform: `translate(${(L - m.left + m.width * 0.4).toFixed(0)}px,${(A * 0.16).toFixed(0)}px) rotate(34deg) scale(1.5)` }], { duration: 700, easing: 'ease-out', fill: 'forwards' }); // sai puxada pelo pulso, que é o lado direito
}
function sair() {
  if (saindo) return; saindo = true; const soltar = () => { raiz.classList.remove('travada'); document.dispatchEvent(new CustomEvent('entrada:abriu')); for (const e of cobertos) e.inert = false; }, abrir = () => { raiz.classList.remove('entrando'); tela.remove(); document.querySelector('#inicio').focus({ preventScroll: true }); };
  tela.style.pointerEvents = 'none'; botao.blur(); const g = calmo ? null : porta.getContext('2d'); if (!g) { soltar(); tela.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }).finished.then(abrir, abrir); return; } // com menos movimento, ou sem canvas, a tela só clareia
  // A porta: um pano preto com o alien desenhado no mesmo lugar em que ele já estava, e os olhos dele recortados no pano.
  const L = innerWidth, A = innerHeight, d = Math.min(devicePixelRatio || 1, 1.5), r = et.getBoundingClientRect(), s0 = r.width / 429, C = { x: 370.5, y: 262 }, x0 = r.left + (C.x - 157) * s0, y0 = r.top + (C.y - 8) * s0; // C: no meio dos dois olhos
  const cabeca = new Path2D(tela.querySelector('.en-cabeca').getAttribute('d')), [e1, e2, b] = tela.querySelector('.en-olhos').getAttribute('d').match(/M[^M]+/g).map(x => new Path2D(x)), OLHOS = [[e1, 259, 262, 0.61], [e2, 481, 261, -0.61]]; // o desenho, o meio e a inclinação de cada olho
  porta.width = Math.round(L * d); porta.height = Math.round(A * d); const maior = Math.max(5.6, 1.7 * Math.hypot(L, A) / 2 / (145 * s0)); // 145: o quanto os olhos, já juntos, cobrem em volta do meio, no desenho. A sobra é para a tela estar toda descoberta uns quadros antes de a porta sair
  let t0 = 0, solto = false; const DURA = 1380;
  const desenhar = t => {
    const a = faixa(70, 330, t), abre = 1 - (1 - a) ** 3 * (1 - 1.1 * a), vai = faixa(430, DURA, t), e = vai ** 2.6 * 0.88 + vai * 0.12, s = s0 * (1 + 0.035 * Math.sin(faixa(0, 330, t) * Math.PI)) * Math.exp(Math.log(maior) * e), x = x0 + (L / 2 - x0) * e, y = y0 + (A / 2 - y0) * e, larga = 300 * faixa(470, DURA - 160, t) ** 1.7, fio = 1 / Math.sqrt(s / s0);
    const olhar = f => { for (const [olho, cx, cy, gira] of OLHOS) { g.save(); g.translate(cx, cy); g.rotate(gira); g.scale(1, abre); g.rotate(-gira); g.translate(-cx, -cy); f(olho); g.restore(); } };
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#060406'; g.fillRect(0, 0, porta.width, porta.height);
    g.setTransform(d * s, 0, 0, d * s, d * (x - C.x * s), d * (y - C.y * s)); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 1.6;
    g.fillStyle = '#19121b'; g.fill(cabeca); g.strokeStyle = '#ffffff30'; g.stroke(cabeca); g.fillStyle = '#060406'; g.strokeStyle = '#ffffff1c'; for (const p of [e1, e2, b]) { g.fill(p); g.stroke(p); }
    if (abre <= 0) return;
    olhar(p => { g.strokeStyle = '#ff2aa34d'; g.lineWidth = larga + 24 * fio; g.stroke(p); }); olhar(p => { g.strokeStyle = '#ffe600'; g.lineWidth = larga + 8 * fio; g.stroke(p); });
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; olhar(p => { g.fill(p); if (larga > 0.5) { g.lineWidth = larga; g.stroke(p); } });
  };
  desenhar(0); porta.hidden = false; et.style.display = fundo.style.display = 'none'; espalhar(x0, y0);
  requestAnimationFrame(function passo(agora) { t0 ||= agora; const t = agora - t0; if (t > 130 && !solto) { solto = true; soltar(); } if (t >= DURA) return abrir(); desenhar(t); requestAnimationFrame(passo); });
}
