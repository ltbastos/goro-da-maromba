// A letra dos títulos (Anybody) estica de 50 a 150%. Aqui se sabe quanto cada texto ocupa sem medir na página a cada quadro, que é caro.
export const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mistura = (a, b, k) => a + (b - a) * k, faixa = (a, b, v) => lim((v - a) / (b - a)), suave = (a, b, v) => { const k = faixa(a, b, v); return k * k * (3 - 2 * k); };
/** Passa do ponto e volta: 0 a 1, com um pulo de c no fim. */
export const quique = (k, c = 1.7) => { k = lim(k) - 1; return 1 + (c + 1) * k ** 3 + c * k ** 2; };

const PONTOS = [50, 100, 150];
/** Largura de cada texto a 100 px, com a letra em 50, 100 e 150%. Entre esses três desenhos a fonte varia em linha reta. Uma leitura só para todos. */
export function medirTextos(palco, textos) {
  const regua = document.createElement('span'); regua.className = 'regua'; regua.setAttribute('aria-hidden', 'true'); palco.append(regua); const unicos = [...new Set(textos)];
  const pecas = unicos.map(t => PONTOS.map(w => { const e = document.createElement('b'); e.textContent = t; e.style.fontStretch = `${w}%`; regua.append(e); return e; })), tabela = Object.fromEntries(unicos.map((t, i) => [t, pecas[i].map(e => e.offsetWidth / 10)])); regua.remove(); return tabela;
}
/** Largura de uma linha da tabela com este corpo e este esticamento. */
export const largura = ([a, b, c], corpo, w) => corpo / 100 * (w < 100 ? mistura(a, b, (w - 50) / 50) : mistura(b, c, (w - 100) / 50));
/** Quanto esticar para ocupar o alvo. Pode devolver menos de 50 ou mais de 150: quem chama decide o que fazer. */
export const esticar = ([a, b, c], corpo, alvo) => { const v = alvo / corpo * 100; return v < b ? 50 + 50 * (v - a) / (b - a) : 100 + 50 * (v - b) / (c - b); };
/** Soma linhas da tabela: [[linha, quantas], ...]. */
export const somar = partes => PONTOS.map((_, i) => partes.reduce((s, [linha, n]) => s + linha[i] * n, 0));
