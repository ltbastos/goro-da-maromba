// A jornada: uma posição só, em pixels de rolagem, que persegue a rolagem de verdade com velocidade máxima. HTML, garrafa e frutas saem todos dela,
// então a ordem da história nunca se quebra, nem numa rolada forte.
// O palco é fixo (sticky): enquanto a cena não solta da tela, a história pode ficar para trás sem que nada se desencaixe.
// A mão manda. Um gesto leva a história, no máximo, até o próximo repouso: ali ela assenta e segura um instante, e só segue se a mão continuar pedindo.
// Quando a mão para, o que ela rolou a mais é esquecido: a história termina a passagem em que está, e a página vai para junto dela (quer, abaixo). Assim ninguém passa da cena que queria ver, e quem volta, volta dali.
//
// Veio do Buddha Spa, onde o ritmo foi aprovado. A diferença: aqui as cenas chegam numa lista, cada uma com o seu ritmo.
//
// criarJornada()  ->  { medir({ cenas, solta, A, repousos }), passo(y, dt, mao), entrada(), saltar(), limitar(alvo, quanto), onde, quer, casar(y) }
//   cenas: [{ de, ate, ritmo: [[progresso na cena, cenas por segundo], ...] }], em pixels de rolagem e em ordem. O ritmo vale para a rolada comum; na mais forte, FORTE vezes isso. A régua é quanto a imagem muda por segundo, não a distância
//   solta: onde a última cena se desprende da tela; dali em diante a página rola de verdade | A: altura da tela
//   repousos: [[começo, fim], ...] em ordem, o primeiro a partir de 0: faixas em que a composição está inteira. Com [começo, fim, true], é só de passagem. Um quarto valor, em pixels, diz o quanto basta andar para sair dele
//   passo(y, dt, { destino, rolou, dedo, livre }): anda e devolve a posição. destino: onde a rolagem suave da roda vai parar | rolou: quanto a página andou neste quadro | dedo: há dedo na tela | livre: false com a página pausada
//   quer: onde a página tem de estar para casar com a história parada, ou null. Quem a leva é main.js, que avisa com casar(y)
//   limitar(alvo, quanto): quanto a roda do mouse soma ao alvo da rolagem. Nunca além do próximo repouso
const FORTE = 1.35;
const SOZINHA = 0.8, ARRANQUE = [7, 2.5], PARTIDA = 2.6; // sem a mão, ela vai no máximo a 0,8 tela por segundo. ARRANQUE: quanto ganha a cada segundo, com a mão e sem; PARTIDA: o mesmo, com a mão, depois do topo: sai macia de cada parada. No topo ela responde na hora
const SEGURA = [0.42, 0.28], INERCIA = 1.3, GESTO = 0.13, ATRAVESSA = 0.15; // chegando a um repouso com a mão ainda rolando, quantos segundos ela fica ali (menos, num repouso comprido, que já dá esse tempo); e até quanto, se o que sobra é só o embalo do touchpad, que vai morrendo. GESTO: um vão maior que este entre duas voltas da roda é outro gesto. ATRAVESSA: quantas telas de roda custa um repouso comprido, em que nada se mexe
const ATRASO = 0.1; // segundos de maciez
const CORRIDA = { telas: [3, 4.5], chega: [8, 5.2], voa: 16 }; // mais longe que isto, a pessoa está de passagem, não assistindo: a história corre o que for preciso para chegar neste tempo, em segundos, depois que a mão para. Quanto mais longe, mais depressa. voa: nem assim ela passa disto, em telas por segundo: num trecho livre ela sumiria de um lugar e apareceria em outro
const ESPERA = [0.16, 0.42], ENTROU = 0.25, BASTA = [0.19, 0.11]; // segundos sem a mão até a história seguir sozinha, e até desistir de uma passagem em que mal entrou; e que parte dela, ou quantas telas (com a roda e com o dedo), contam como ter entrado: menos que isto, ela volta
const CEDE = [0.5, 0.9], LONGE = [0.5, 1.2]; // a diferença entre a história e a barra se desfaz enquanto a pessoa rola: quanto de cada pixel, e a partir de quantas telas ela pesa mais
const RESPIRO = 0.08, VOLTA = 0.4; // VOLTA: quem solta a mão até esta distância depois dele, em telas, queria parar nele, e a história volta.
// num repouso de passagem (o terceiro valor dele é true), quem continua rolando não para: a esta distância dele, em telas, a história já pode seguir, e só perde um pouco de velocidade
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mistura = (a, b, k) => a + (b - a) * k;
const suave = (a, b, v) => { const k = lim((v - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Escolhe o repouso de quem parou em p, entre as faixas z: o seguinte no sentido da mão (rumo: 1, -1 ou 0) ou, se ela mal entrou na passagem, o de onde veio. Toques curtos no mesmo sentido se somam. basta: numa passagem comprida, tantos pixels já contam como ter entrado nela. */
export function criarEscolha() {
  let credito = 0, de = 0, guardado = 0;
  return {
    zerar() { credito = guardado = 0; }, devolver() { credito = guardado; }, // devolver: a última escolha não valeu
    escolher(z, p, rumo, basta = Infinity) {
      guardado = credito;
      const i = z.findIndex(([, fim]) => p <= fim + 0.5); if (i < 0) return z.at(-1)[1]; if (p >= z[i][0] - 0.5) { credito = 0; return p; } if (!i) return z[0][0];
      const a = z[i - 1][1], b = z[i][0], k = (p - a) / (b - a); if (!rumo) return k < 0.5 ? a : b;
      const andou = (rumo > 0 ? k : 1 - k) + (de === rumo ? credito : 0), segue = andou >= ENTROU || andou * (b - a) >= (z[rumo > 0 ? i - 1 : i][3] ?? basta); credito = segue ? 0 : andou; de = rumo;
      return segue === rumo > 0 ? b : a;
    },
  };
}

export function criarJornada() {
  let onde = NaN, antes = NaN, mao = 0, pressa = 0, pedido = 0, m = { cenas: [], solta: 3, segura: 0, A: 1, depois: null };
  let desvio = 0, repouso = null, parada = 0, girou = false, vai = 0, rumoDaMao = 0, assenta = false; const escolha = criarEscolha(), escolher = p => escolha.escolher(m.repousos, p, rumoDaMao, BASTA[+(toqueHa > 1)] * m.A); // desvio: quanto a história está à frente da barra | repouso: para onde ela segue sozinha
  let segura = 0, seguraHa = 0, casa = -1, passou = -1, rapido = 0, lento = 0, toqueHa = 9; // segura: quanto falta para o repouso soltar | casa: em que repouso a história está | passou: o repouso de passagem que ela acabou de atravessar sem parar | rapido, lento: a força da roda agora e há pouco. Caindo, é embalo
  let viaja = false, corre = false, pico = 0, prazo = 0, passada = 1, embalo = 0; // pico: o mais longe que ela já ficou nesta corrida, em telas
  const emCasa = y => m.repousos?.findIndex(([a, b]) => y >= a - 1 && y <= b + 1) ?? -1;
  /** Até onde um gesto leva a história neste sentido: a borda do próximo repouso ou, enquanto este segura, nem isso. */
  function ate(rumo) {
    const z = m.repousos; if (!z || corre) return rumo > 0 ? Infinity : -Infinity; if (segura > 0) return onde;
    const passa = parada < GESTO ? RESPIRO * m.A : 0; // a mão ainda está rolando
    return rumo > 0 ? z.find(([a, , leve]) => a > onde + (leve ? passa : 0) + 1)?.[0] ?? Infinity : z.findLast(([, b, leve]) => b < onde - (leve ? passa : 0) - 1)?.[1] ?? 0;
  }
  const conter = p => (p > onde ? Math.min(p, Math.max(ate(1), onde)) : Math.max(p, Math.min(ate(-1), onde)));
  /** Pixels por segundo, no máximo, com a história em `y` e `falta` pixels até a rolagem. */
  function teto(y, falta) {
    const { A } = m, solto = casa >= 0 && !(segura > 0) ? 3 : 1; // num repouso comprido nada se mexe: quem quer seguir não espera por ele
    const { de, ate, ritmo: z } = m.cenas.findLast(c => y >= c.de) ?? m.cenas[0], k = lim((y - de) / (ate - de));
    let i = 1; while (i < z.length - 1 && k > z[i][0]) i++; const v = mistura(z[i - 1][1], z[i][1], lim((k - z[i - 1][0]) / (z[i][0] - z[i - 1][0]))) * (ate - de) * mistura(1, FORTE, pressa);
    return (repouso !== null && !corre ? Math.min(v, SOZINHA * A) : v) * solto;
  }
  /** Quantos segundos a história levaria até o alvo no passo de agora. */
  function duracao(alvo) { const N = 28, d = (alvo - onde) / N; let s = 0; for (let i = 0; i < N; i++) { const y = onde + d * (i + 0.5); s += Math.abs(d) / teto(y, Math.abs(alvo - y)); } return s; }
  /** Entrou num repouso: se a mão ainda rola, ele segura um instante. */
  function chegar() { const c = corre ? -1 : emCasa(onde); if (c === casa) return; if (c >= 0) passou = m.repousos[c][2] && parada < GESTO ? c : -1; if (c >= 0 && parada < ESPERA[0] && !(m.repousos[c][2] && parada < GESTO)) { const [de, ate] = m.repousos[c]; segura = mistura(...SEGURA, pressa) * (1 - 0.65 * suave(0.05, 0.3, (ate - de) / m.A)); seguraHa = 0; } casa = c; }
  return {
    get onde() { return onde; },
    medir(novo) { if (['solta', 'A'].some(k => novo[k] !== m[k])) onde = NaN; m = { segura: 0, depois: null, ...novo }; },
    entrada(quanto = 0) { girou = true; const f = Math.abs(quanto); if (toqueHa > GESTO) rapido = lento = f; else { rapido += (f - rapido) * 0.4; lento += (f - lento) * 0.12; } toqueHa = 0; },
    get quer() { return repouso !== null && parada >= ESPERA[0] && antes < m.solta && Math.abs(repouso - antes) > 1 ? repouso : null; },
    casar(y) { antes = y; desvio = repouso === null ? 0 : repouso - y; if (Math.abs(desvio) < 2) desvio = 0; },
    /** Um pedido de ir longe, como voltar ao início: a história acompanha a barra sem parar nos repousos, até chegar ou até a mão voltar. */
    viajar(sim = true) { viaja = sim; girou = false; },
    saltar(noRepouso = false) { onde = NaN; assenta = noRepouso; },
    passo(y, dt, { destino = y, rolou = NaN, dedo = false, livre = true } = {}) {
      if (viaja && (girou || dedo)) viaja = false; if (viaja) { antes = y; desvio = pressa = embalo = mao = vai = segura = 0; repouso = null; corre = false; parada = 0; escolha.zerar(); casa = emCasa(y); return (onde = y); }
      const calmo = !!m.depois && onde >= m.depois.de, dy = y - antes || 0, andou = Math.abs(rolou === rolou ? rolou : dy) / m.A, pulo = andou > 1.5; antes = y; // pulo: tudo isso num quadro só é recarga, barra clicada longe ou busca na página
      mao = pulo ? 0 : mao + ((calmo ? Math.max(andou, pedido / m.A) : andou) / dt - mao) * (1 - Math.exp(-dt / (calmo ? 0.25 : 0.08))); pedido = 0; // a velocidade da mão, em telas por segundo; no trecho calmo a roda é contida, e conta o que ela pediu
      // Para onde a mão ia, e há quanto tempo parou. Enquanto a roda ainda desliza para o destino dela, a mão já saiu.
      if (dy) { vai = Math.sign(dy) === Math.sign(vai) ? vai + dy : dy; if (Math.abs(vai) > 3) rumoDaMao = Math.sign(vai); }
      parada = girou || (andou / dt > 0.04 && Math.abs(destino - y) < 2) ? 0 : parada + dt; girou = false; toqueHa += dt; // um dedo parado na tela também é a mão parada: é assim que se segura uma página que ainda anda
      if (pulo || !(onde >= 0)) {
        desvio = pressa = 0; escolha.zerar(); repouso = null; corre = false; segura = 0; casa = emCasa(y); if (pulo) parada = 0;
        if (assenta && m.repousos) { rumoDaMao = 0; repouso = escolher(y); parada = 1; } assenta = false; return (onde = repouso ?? y);
      }
      if (y >= m.solta && !(onde < m.segura)) { desvio = pressa = embalo = 0; repouso = null; corre = false; segura = 0; casa = y > m.solta + 2 ? -1 : parada >= ESPERA[0] && m.repousos ? m.repousos.length - 1 : casa; return (onde = y); } // a página já rola de verdade. Parada bem na divisa, ela já está no último repouso: o próximo gesto para cima move a cena, em vez de só entrar nele
      if (segura > 0) { seguraHa += dt; segura -= dt; if (segura <= 0 && seguraHa < INERCIA && toqueHa < GESTO && rapido < lento * 0.93) segura = 0.03; } // o embalo do touchpad não conta como pedido
      if (livre && m.repousos && parada >= ESPERA[0] && destino <= m.solta + 1) {
        const [ini, fim] = m.repousos[passou] ?? [], beira = rumoDaMao > 0 ? fim : ini;
        const volta = repouso === null && !corre && (onde - beira) * rumoDaMao > 0 && Math.abs(onde - beira) < VOLTA * m.A, cedo = volta && toqueHa > 1 && parada < ESPERA[1]; // no toque, entre um deslize e outro a mão também some: só volta depois de um tempo
        if (volta && !cedo) { repouso = beira; escolha.zerar(); }
        if (repouso === null && !cedo) { const p = lim(conter(destino + desvio), 0, m.solta), r = destino <= 1 && !corre && onde < m.repousos[1][0] ? 0 : escolher(p); if ((r - onde) * rumoDaMao >= 0 || parada >= ESPERA[1]) repouso = r; else escolha.devolver(); }
      } else {
        if (repouso !== null) { desvio = lim(onde - y, Math.min(0, repouso - y), Math.max(0, repouso - y)); repouso = null; passou = -1; } // a mão voltou: a história continua dali mesmo, e quem já foi levado de volta uma vez não é mais
        desvio -= Math.sign(desvio) * Math.min(Math.abs(desvio), mistura(...CEDE, suave(...LONGE, Math.abs(desvio) / m.A)) * Math.abs(dy)); // também no primeiro quadro: há quem ande uma página inteira de uma vez, com a tecla e a rolagem suave desligada
      }
      const alvo = repouso ?? lim(conter(destino + desvio), 0, m.solta), falta = Math.abs(alvo - onde), rumo = Math.sign(alvo - onde);
      if (!(falta > 0.5)) { onde = alvo; chegar(); if (!(segura > 0)) pressa = 0; embalo = 0; corre = false; return onde; }
      // Quanto mais forte a rolada e mais longe ela foi, mais ligeira. A pressa dura até chegar: senão, de volta ao topo, os olhos abririam cada vez mais devagar com a pessoa esperando.
      pressa = Math.max(calmo ? suave(2.6, 4.6, falta / m.A) : suave(0.6, 2.4, falta / m.A), suave(1.2, 3.4, mao), pressa * Math.exp(-dt / (calmo ? 2 : 4)));
      // Arrancada longa: o passo das cenas dá lugar ao tempo de chegada
      pico = Math.max(corre ? pico : 0, falta / m.A); corre ||= pico > CORRIDA.telas[0]; prazo = corre && parada > 0 ? Math.max(prazo - dt, 0.25) : mistura(...CORRIDA.chega, suave(...CORRIDA.telas, pico));
      passada += ((corre ? Math.max(1, duracao(alvo) / prazo) : 1) - passada) * (1 - Math.exp(-dt / 0.25));
      const v = Math.min(teto(onde, falta) * passada, CORRIDA.voa * m.A), fim = m.depois?.de ?? Infinity; let anda = Math.min(falta, v * (1 - Math.exp(-falta / (v * ATRASO))) * dt);
      if (passada < 1.2 && rumo > 0 && onde < fim && onde + anda > fim) anda = fim - onde + 0.01; // o embalo da cena anterior não invade a primeira do trecho calmo
      if (!corre) anda = Math.min(anda, (Math.max(embalo * rumo, 0) + (repouso !== null ? ARRANQUE[1] : onde < fim && onde > 0.15 * m.A ? PARTIDA : ARRANQUE[0]) * m.A * dt) * dt);
      embalo = rumo * anda / dt; onde += rumo * anda; chegar(); return onde;
    },
    limitar(alvo, quanto) {
      pedido += Math.abs(quanto); if (!(onde >= 0) || onde >= m.solta - 0.5 && quanto > 0 || !m.repousos) return quanto;
      if (alvo > m.solta + 1) return quanto; // a página já rola de verdade: ali quem mede é js/assento.js
      const h = alvo + desvio, rumo = Math.sign(quanto), de = (h - onde) * rumo < 0 ? onde : h, z = m.repousos[casa]; // trocou de sentido: conta de onde a história está
      if (z && casa < m.repousos.length - 1 && !(segura > 0)) { // dentro do repouso cada volta da roda rende mais; dali para fora, o normal
        const rende = Math.max(1, (z[1] - z[0]) / (ATRAVESSA * m.A)), resta = Math.max((rumo > 0 ? z[1] - de : de - z[0]), 0), pede = Math.abs(quanto); quanto = rumo * (pede * rende <= resta ? pede * rende : resta + pede - resta / rende);
      }
      const vai = rumo > 0 ? Math.min(de + quanto, Math.max(ate(1), onde), onde < m.segura ? m.solta : Infinity) : Math.max(de + quanto, Math.min(ate(-1), onde), 0); return vai - h;
    },
  };
}
