// DA CENA 3 À 6. Aqui só se decide de quem é a vez: cada cena mora no seu arquivo e trabalha entre dois pontos da história. Em todas, a garrafa é a escolhida na abertura (js/escolha.js).
//
// q continua a contagem de js/pleno.js. Cada número inteiro é uma parada, com a composição inteira:
//   1 em pleno 2027 | 2 drink ruim | 3 o disco | 4 abre | 5 gelo | 6 serve | 7 a caixa | 8 o final
//
// Uma cena: { de, ate, medir(L, A, modo), guiar(pose, q, t, mira), desenhar(q, t, mira), quadro(q, t, mira), sumir() }
//   guiar: muda a pose da garrafa, de js/garrafa.js. pose.sombra: 0 a 1; pose.oculta: sem 3D, a foto da garrafa some | desenhar: o que vai na tela 3D | quadro: o que é da página | sumir: chamado uma vez, quando a história sai dela
import { montarDisco } from './disco.js';
import { montarServe } from './serve.js';
import { montarCaixa } from './caixa.js';
import { montarFim } from './fim.js';
import { suave } from './letras.js';

export const PARADAS = 8;
export function montarCenas(tudo) {
  const { garrafa, pleno, reduzido, caixa3d, sem3D, escolha } = tudo, disco = montarDisco(tudo), serve = montarServe({ ...tudo, disco }), caixa = montarCaixa({ ...tudo, serve }), fim = montarFim({ ...tudo, caixa, disco });
  const cenas = [disco, serve, caixa, fim], ativas = new Set(), dono = q => (q <= 3 ? disco : q <= 6 ? serve : q <= 7 ? caixa : fim);
  const selo = tudo.palco.querySelector('.selo'); let escuro = 0; // o quanto o selo de idade escurece o que passa atrás dele
  const tempo = t => (reduzido ? 0 : t);
  return {
    /** Antes da cena 3 a garrafa está à vista e fechada, e não há caixa. Vale a cada quadro: quem salta de longe não passa pelas cenas que desfazem isso. */
    antes() { garrafa?.mostrar(true); garrafa?.tampa(); caixa3d?.mostrar(false); if (sem3D()) pleno.foto(escolha.sabor.id); },
    medir(L, A, modo) { for (const c of cenas) c.medir(L, A, modo); },
    guiar(pose, q, t, mira) { pleno.guiar(pose, 2); pose.inclina += 2 * Math.PI; pose.sombra = 0; garrafa?.mostrar(true); caixa3d?.mostrar(false); garrafa?.tampa(); dono(q).guiar(pose, q, tempo(t), mira); if (sem3D()) pleno.foto(escolha.sabor.id + (q >= 3.8 && q < 6.05 ? '-aberta' : '')); },
    desenhar(q, t, mira) { if (garrafa) dono(q).desenhar(q, tempo(t), mira); },
    quadro(q, agora, mira = { px: 0, py: 0 }) {
      const t = tempo(agora / 1000); pleno.sair(q <= 2 ? 0 : Math.min((q - 2) / 0.24, 1)); const e = +(suave(2.1, 2.5, q) * (1 - suave(3.1, 3.4, q)) + suave(7.02, 7.2, q) * (1 - suave(7.7, 7.9, q))).toFixed(2); if (e !== escuro) selo.style.setProperty('--escuro', escuro = e);
      for (const c of cenas) if (q > c.de && q < c.ate) { ativas.add(c); c.quadro(q, t, mira); } else if (ativas.delete(c)) c.sumir();
    },
    imagens: cenas.flatMap(c => c.imagens ?? []), caixa,
  };
}
