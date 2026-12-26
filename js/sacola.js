// A SACOLA. Uma linha por garrafa, em caixas de 6. Fica guardada só neste aparelho, e nada é vendido: a loja é de demonstração.
import { SABORES } from './sabores.js';
const CHAVE = 'goro-sacola', MAX = 20, ouvintes = [], caixas = new Map();
try { for (const [id, n] of JSON.parse(localStorage.getItem(CHAVE) || '[]')) if (SABORES.some(s => s.id === id) && n > 0) caixas.set(id, Math.min(MAX, Math.floor(n))); } catch {}
const avisar = id => { try { localStorage.setItem(CHAVE, JSON.stringify([...caixas])); } catch {} for (const f of ouvintes) f(id); };
export const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const sacola = {
  quantas: id => caixas.get(id) ?? 0,
  /** Na ordem em que a pessoa pôs. */
  get itens() { return [...caixas].map(([id, n]) => ({ s: SABORES.find(x => x.id === id), n })); },
  get caixas() { return [...caixas.values()].reduce((a, n) => a + n, 0); },
  get total() { return this.itens.reduce((a, { s, n }) => a + s.valor * n, 0); },
  get temAlcool() { return this.itens.some(({ s }) => s.linha === 'com'); },
  por(id, n) { n = Math.max(0, Math.min(MAX, n)); if (n === this.quantas(id)) return; if (n) caixas.set(id, n); else caixas.delete(id); avisar(id); },
  somar(id, d = 1) { this.por(id, this.quantas(id) + d); },
  /** Quem clica em comprar quer a garrafa na sacola, não mais uma a cada clique. */
  garantir(id) { if (!this.quantas(id)) this.por(id, 1); },
  limpar() { caixas.clear(); avisar(''); },
  ouvir(f) { ouvintes.push(f); f(''); },
};
