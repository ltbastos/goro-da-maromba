// CENA 5, "Fecha a caixa.": a tampa volta, a garrafa pula para dentro, outras cinco caem atrás e a caixa se fecha. A caixa vem com o sabor escolhido na abertura; trocar aqui troca a garrafa do filme inteiro. O botão leva ao checkout de js/loja.js.
// A caixa em 3D é de js/caixa3d.js, dentro da mesma cena da garrafa.
import { gsap } from '../vendor/gsap/gsap.js';
import { SABORES } from './sabores.js';
import { lim, mistura, faixa, suave, quique } from './letras.js';
import { soltar } from './serve.js';
import { ver } from './tela.js';

const LUGAR = { deitada: { x: 0.715, y: 0.6, alt: 0.42 }, empe: { x: 0.5, y: 0.335, alt: 0.235 } }, ENTRA = 0.35, INCLINA = 0.32; // ENTRA: em que ponto da passagem a história da caixa começa

export function montarCaixa({ palco, garrafa, sem3D, reduzido, serve, caixa3d, escolha }) {
  const um = s => palco.querySelector(s), secao = um('.caixa'), palete = um('.palete'), foto = um('.caixa-foto'), grade = um('.caixa-sabores'), cada = um('[data-cada]'), outra = um('[data-outra]'), comprar = um('[data-comprar]'), zap = um('[data-zap]'), levar = um('[data-levar]'), fim = um('.fim'), viva = () => caixa3d && !sem3D(); let modo = 'deitada', L = 1, A = 1, botoes = [], listados = '';
  const est = { pulo: 0, volta: 0 }; let pulando = null;
  function medir(l, a, m) { L = l; A = a; modo = m;
    if (modo === 'empe') { const cima = um('.topo').offsetHeight / A, livre = secao.offsetTop / A - cima; LUGAR.empe.alt = lim(livre * 0.62, 0.1, 0.27); LUGAR.empe.y = cima + livre * 0.5; } // em pé, a caixa cabe entre o cabeçalho e o texto
    caixa3d?.medir(L, A, modo); { const g = LUGAR[modo]; foto.style.left = `${g.x * 100}%`; foto.style.top = `${(g.y + 0.02) * 100}%`; foto.style.height = `${(g.alt * 1.49 * 100).toFixed(1)}svh`; } palete.style.setProperty('--x', `${LUGAR[modo].x * 100}%`); palete.style.setProperty('--y', `${LUGAR[modo].y * 100}%`); }
  /** Os botões são os sabores da mesma linha da garrafa escolhida que a loja oficial tinha em estoque, e ela mesma: os quinze não cabem aqui, e estão em "Ver todos". */
  function listar(s) {
    const lista = SABORES.map((x, i) => [x, i]).filter(([x]) => x.linha === s.linha && (!x.esgotado || x === s)), chave = lista.map(([, i]) => i).join(); if (chave !== listados) { listados = chave; grade.replaceChildren(...lista.map(([x, i]) => { const b = document.createElement('button'), c = document.createElement('i'); b.type = 'button'; b.dataset.caixa = i; b.setAttribute('role', 'radio'); c.style.background = x.cor; b.append(c, x.curto); return b; })); grade.dataset.quantos = lista.length; botoes = [...grade.children]; }
    botoes.forEach(b => { const sim = +b.dataset.caixa === escolha.i; b.setAttribute('aria-checked', String(sim)); b.tabIndex = sim ? 0 : -1; });
  }
  function vestir(s) { palete.style.setProperty('--c', s.fundo[0]); palete.style.setProperty('--d', s.fundo[1]); fim.style.setProperty('--cor', s.cor); caixa3d?.cor(s.cor, s.linha === 'sem'); }
  escolha.ouvir((s, i, quem) => {
    listar(s); const sem = s.linha === 'sem', aviso = sem ? 'Beba bem gelado.' : 'Para maiores de 18 anos. Beba com moderação.'; cada.textContent = s.cada; outra.previousSibling.data = sem ? 'Quer com álcool? ' : 'Prefere sem álcool? '; outra.textContent = sem ? 'Ver os combos' : 'Ver o Saabooor';
    comprar.querySelector('i b').textContent = s.preco; comprar.setAttribute('aria-label', `Comprar ${s.titulo}, caixa com 6, ${s.preco}`);
    zap.href = `https://wa.me/?text=${encodeURIComponent(`Cola na Mansão, felas: ${s.titulo}, caixa com 6 garrafas de 1 litro por ${s.preco}. ${location.origin}${location.pathname}\n${aviso}`)}`;
    levar.querySelector('b').textContent = s.curto; levar.setAttribute('aria-label', `Comprar a caixa de ${s.titulo}, 6 garrafas por ${s.preco}`);
    if (L > 1) medir(L, A, modo); if (quem !== 'caixa' || reduzido || !viva()) return vestir(s);
    pulando?.kill(); est.volta = 0; pulando = gsap.timeline().to(est, { pulo: 1, duration: 0.3, ease: 'power2.out' }, 0).to(est, { pulo: 0, duration: 0.34, ease: 'bounce.out' }, 0.3).to(est, { volta: 1, duration: 0.6, ease: 'power2.inOut' }, 0).call(() => vestir(escolha.sabor), null, 0.26);
  });
  grade.addEventListener('click', ev => { const b = ev.target.closest('[data-caixa]'); if (b) escolha.por(+b.dataset.caixa, 'caixa'); });
  grade.addEventListener('keydown', ev => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d || !ev.target.matches('[data-caixa]')) return; ev.preventDefault(); ev.stopPropagation(); escolha.por(+botoes[(botoes.findIndex(b => +b.dataset.caixa === escolha.i) + d + botoes.length) % botoes.length].dataset.caixa, 'caixa'); botoes.find(b => +b.dataset.caixa === escolha.i).focus({ preventScroll: true }); });
  outra.addEventListener('click', () => { const vai = escolha.sabor.linha === 'sem' ? 'com' : 'sem'; escolha.por(SABORES.findIndex(s => s.linha === vai && !s.esgotado), 'caixa'); });

  /** A caixa no lugar dela. sobe: quanto falta para chegar, vindo de baixo; em pé, de cima, para não passar pela garrafa */
  function porCaixa(t, mira, sobe = 0, k = 1, primeira = true) { const g = LUGAR[modo]; caixa3d.mostrar(true); caixa3d.por({ x: g.x, y: g.y + sobe - est.pulo * 0.07, alt: g.alt, giro: -0.42 + mira.px * 0.16 + est.volta * 2 * Math.PI + Math.sin(t * 0.5) * 0.03, inclina: mistura(0.52, INCLINA, suave(0.56, 0.82, k)) + mira.py * 0.04 }); /* aberta, ela se inclina para se ver dentro */ caixa3d.quadro(k, t, primeira); }
  function guiar(pose, q, t, mira) {
    const k = lim(q - 6), dentro = k >= ENTRA; serve.guiar(pose, 6, t, mira); pose.sombra *= 1 - suave(0, 0.12, k); pose.oculta = k > ENTRA; pose.y += viva() ? 0 : faixa(0.05, ENTRA, k) ** 2 * 1.2; if (!garrafa) return; garrafa.tampa(k < 0.17 ? soltar(1 - faixa(0, 0.17, k), modo, t) : {});
    pose.giro += suave(0.08, ENTRA, k) * 2 * Math.PI; if (!viva()) return; pose.perto = 0.5 * suave(0, 0.1, k); /* ela passa pela frente da caixa, nunca por dentro do papelão */ { const abre = suave(0.03, 0.2, k); pose.x -= abre * (modo === 'empe' ? 0.13 : 0.12); pose.y += abre * (modo === 'empe' ? 0.1 : 0); pose.alt *= 1 - abre * (modo === 'empe' ? 0.2 : 0.12); } // abre espaço para a caixa
    porCaixa(t, mira, (1 - quique(faixa(0.06, 0.26, k), 0.8)) * (modo === 'empe' ? -0.75 : 1.1), faixa(ENTRA, 1, k), dentro); garrafa.mostrar(!dentro);
    // agacha, salta e, lá em cima, vira a primeira das seis, que cai na caixa
    const v = caixa3d.vaga(0, 0), salta = suave(0.17, ENTRA, k), agacha = Math.sin(faixa(0.1, 0.22, k) * Math.PI); pose.estica = 1 - agacha * 0.05; pose.y += agacha * 0.012; pose.x = mistura(pose.x, v.x, salta); pose.y = mistura(pose.y, v.y, salta); pose.alt = mistura(pose.alt, v.alt, salta); pose.giro += salta * (v.giro ?? 0); pose.tomba = mistura(pose.tomba, v.tomba ?? 0, salta) - Math.sin(salta * Math.PI) * 0.35; pose.inclina = mistura(pose.inclina, v.inclina ?? 0, salta);
  }
  function quadro(q) {
    const k = lim(q - 6), x = lim(q - 7); ver(palete, suave(0.16, 0.5, k) * (1 - suave(0.05, 0.34, x))); const op = suave(0.5, 0.72, k) * (1 - suave(0, 0.14, x)); ver(secao, op, true); secao.style.setProperty('--y', `${((1 - suave(0.5, 0.78, k)) * 40 - x * 90).toFixed(1)}px`);
    if (!viva()) { foto.hidden = false; ver(foto, suave(0.4, 0.7, k) * (1 - suave(0, 0.3, x))); }
  }
  function sumir() { ver(palete, 0); ver(secao, 0, true); ver(foto, 0); }
  return { de: 6.02, ate: 7.5, medir, guiar, desenhar() { garrafa.desenhar(); }, quadro, sumir, porCaixa, viva, INCLINA, lugar: () => LUGAR[modo] };
}
