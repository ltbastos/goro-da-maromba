// O que se vê quando a garrafa abre: a tampa lisa, oca, e o gargalo com a rosca. Tudo torneado aqui, em alturas do modelo da garrafa.
// A tampa tem o contorno da que vinha fundida no modelo original: raio 0,095, de 0,3557 a 0,4906, lisa, com a borda de cima levemente chanfrada.
import * as T from 'three';

const BAIXO = 0.3557, ALTO = 0.4906, PASSO = 0.021, R = 0.095; // PASSO: quanto a tampa sobe a cada volta
export const BOCA = 0.469, MEIO = (BAIXO + ALTO) / 2, VOLTA = PASSO; // BOCA: a altura do lábio do gargalo

/** Peça de torno. grupos: listas de [raio, altura]; dentro de uma lista a superfície é contínua, entre listas há uma quina. onda(ang, alt): relevo somado ao raio. Pontos de baixo para cima, a face olha para fora; de cima para baixo, para dentro. */
function torno(grupos, N, onda) {
  const p = [], idx = [], emendas = [];
  for (const g of grupos) {
    const base = p.length / 3; g.forEach(([r, y], j) => { for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, d = onda && r ? r + onda(a, y) : r; p.push(d * Math.sin(a), y, d * Math.cos(a)); } emendas.push(base + j * (N + 1)); });
    for (let j = 0; j < g.length - 1; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, c = a + N + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setIndex(idx); o.computeVertexNormals();
  const n = o.attributes.normal, v = new T.Vector3(), w = new T.Vector3(); for (const e of emendas) { v.fromBufferAttribute(n, e).add(w.fromBufferAttribute(n, e + N)).normalize(); n.setXYZ(e, v.x, v.y, v.z); n.setXYZ(e + N, v.x, v.y, v.z); } // sem risco onde a volta se fecha
  return o;
}
/** Um filete em espiral, que nasce e morre aos poucos. */
const filete = (de, voltas, alto) => (a, y) => { const f = (y - de) / PASSO - a / (2 * Math.PI), n = Math.floor(f), u = n + a / (2 * Math.PI), s = T.MathUtils.smoothstep; return alto * (1 - s(Math.abs(f - n - 0.5), 0.13, 0.3)) * s(u, 0, 0.16) * (1 - s(u, voltas - 0.16, voltas)); };
const reta = (r, de, ate, n) => Array.from({ length: n + 1 }, (_, i) => [r, de + (ate - de) * i / n]);

/** corpo: o material do plástico da garrafa | tampa: o da tampa. Devolve as peças, com a origem da tampa no meio dela. */
export function criarGargalo(corpo, tampa) {
  const chanfro = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return [R - 0.0034 * (1 - Math.cos(a)), ALTO - 0.0034 * (1 - Math.sin(a))]; });
  const fora = new T.Mesh(torno([[[R - 0.0022, BAIXO], [R - 0.0004, BAIXO + 0.0012], [R, BAIXO + 0.003], ...reta(R, BAIXO + 0.006, ALTO - 0.006, 4), ...chanfro, [R - 0.006, ALTO], [R * 0.5, ALTO], [0, ALTO]], [[0.0805, BAIXO], [R - 0.0022, BAIXO]]], 96), tampa);
  const forro = new T.Mesh(torno([[[0, 0.4785], [0.07, 0.4785], [0.0785, 0.4778], [0.0805, 0.475], ...reta(0.0805, 0.47, BAIXO, 38)]], 60, (a, y) => y > 0.468 ? 0 : -filete(0.366, 3.4, 0.0034)(a, y)), tampa);
  for (const m of [fora, forro]) m.position.y = -MEIO; const peca = new T.Group(); peca.add(fora, forro);
  // o ombro sobe até a base do gargalo; é o que aparece no vão, mesmo com a tampa fechada
  const ombro = new T.Mesh(torno([[[0.0856, 0.3512], [0.0838, 0.3532], [0.0812, 0.3549], [0.078, 0.356], [0.0735, 0.3567], [0.066, 0.357]]], 80), corpo);
  const gola = new T.Mesh(torno([
    [[0.0685, 0.3568], [0.0688, 0.3615], [0.0742, 0.3632], [0.0762, 0.3645], [0.0766, 0.3662], [0.0762, 0.3679], [0.0742, 0.3692], [0.0688, 0.3708], [0.0678, 0.373], ...reta(0.0675, 0.3755, 0.4575, 44), [0.0675, 0.461], [0.0686, 0.4625], [0.0688, 0.4655], [0.0678, 0.4678], [0.0655, 0.4689], [0.063, BOCA], [0.0605, 0.4682], [0.0592, 0.4662], [0.0588, 0.462], [0.0586, 0.44], [0.0586, 0.36]],
    [[0.0586, 0.362], [0, 0.362]]], 80, (a, y) => y > 0.376 && y < 0.4575 ? filete(0.379, 3.4, 0.0046)(a, y) : 0), corpo);
  return { peca, forro, ombro, gola };
}
