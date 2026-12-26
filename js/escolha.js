// A garrafa escolhida: uma só para o filme inteiro. Quem escolhe é o carrossel da abertura ou os botões da caixa; todas as cenas ouvem e se vestem dela.
import { SABORES } from './sabores.js';
const ouvintes = []; let atual = SABORES.findIndex(s => s.id === 'sem-zero'); // a página abre na garrafa preta, sem álcool
export const escolha = {
  get i() { return atual; }, get sabor() { return SABORES[atual]; },
  /** quem: de onde veio, para a própria cena não responder a si mesma. Da abertura as outras cenas ainda não aparecem: cada uma se veste num quadro, e o giro da garrafa sai liso. */
  por(i, quem = '') {
    if (i === atual || !SABORES[i]) return; atual = i; if (quem !== 'abertura') { for (const f of ouvintes) f(SABORES[i], i, quem); return; }
    let n = 0; requestAnimationFrame(function vestir() { if (atual !== i || n >= ouvintes.length) return; ouvintes[n++](SABORES[i], i, quem); requestAnimationFrame(vestir); });
  },
  /** Chama já com a escolha de agora e depois a cada troca. */
  ouvir(f) { ouvintes.push(f); f(SABORES[atual], atual, 'inicio'); },
};
