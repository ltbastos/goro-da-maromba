// As 15 garrafas da loja oficial, na ordem do carrossel. Nome, preço, teor, estoque e endereço conferidos em 26/12/2026; as descrições resumem as da loja.
//   link e esgotado: o endereço e o estoque na loja oficial naquele dia. A página não manda ninguém para lá: a compra é de demonstração (js/loja.js), com as 15 à venda. Ficam para quando a loja for ligada de verdade; esgotado hoje só decide quais sabores aparecem nos botões da caixa
//   linha: 'com' ou 'sem' álcool, é o que o filtro da abertura usa | nome: as duas palavras gigantes, uma de cada lado da garrafa | curto: o nome nos botões
//   frase: na abertura | diz: na cena 2, o que a loja diz de como fica melhor e onde vai bem. É igual para a linha toda, em DIZ; troca: a primeira frase, quando a garrafa pede outra
//   corpo, tampa: cores da garrafa | pele: o desenho cobre a garrafa inteira, e não só o rótulo (img/rotulos/<id>-pele.webp) | fundo: [centro, meio, borda] | letra: cor do nome | luz: a cor que bate na garrafa | cor: a bolinha, a faixa da caixa e o alien do final
//   soltos: o que voa em volta, na ordem das vagas de js/abertura.js: [imagem, giro em graus]
//   bebida: o filtro que leva a foto do copo e a bebida caindo, que são âmbar, para a cor deste sabor. É ilustração: a loja não mostra a cor de cada bebida
const LOJA = 'https://gorodamansao.com/produtos/', AMBAR = 'none';
const COM = [
  { id: 'whisky', curto: 'Whisky', nome: ['WHISKY', 'COMBO'], titulo: 'Whisky + Combo', frase: 'Whisky com sabor energético, já misturado.', link: 'whisky-combo-1l-6-unidades-848vr/',
    corpo: '#0e0d10', fundo: ['#ff3dae', '#c30d7c', '#2a0621'], letra: '#ffffff', luz: '#ff2aa3', cor: '#ff2aa3', bebida: AMBAR,
    soltos: [['gelo1', -14], ['raio', -16], ['copo', 10], ['raio', 24], ['cabeca', 12], ['copo-alto', 16], ['gelo2', 20]] },
  { id: 'maca-verde', curto: 'Maçã Verde', nome: ['MAÇÃ', 'VERDE'], titulo: 'Whisky + Combo Maçã Verde', frase: 'Whisky com a acidez fresca da maçã verde.', link: 'whisky-combo-maca-verde-1l-6-unidades-rksbx/',
    corpo: '#9cc413', fundo: ['#2f9a2b', '#0f5a1f', '#04200d'], letra: '#e4ff6b', luz: '#d6ff3f', cor: '#a6e01a', bebida: 'hue-rotate(42deg) saturate(.95) brightness(1.08)',
    soltos: [['maca', -20], ['maca-fatia', -24], ['gelo2', 12], ['maca-fatia', 40], ['maca', 14], ['maca', 30], ['gelo1', 20]] },
  { id: 'job', curto: 'Job', nome: ['WHISKY', 'JOB'], titulo: 'Whisky + Combo Job', frase: 'Whisky com o doce da cereja.', link: 'whisky-combo-job-1l-6-unidades-1cru5/',
    corpo: '#a40a55', fundo: ['#d3173c', '#8a0826', '#2a020d'], letra: '#ffc9df', luz: '#ff4fa8', cor: '#e0123f', bebida: 'hue-rotate(-34deg) saturate(1.1)',
    soltos: [['cereja', -18], ['gelo2', -14], ['cereja', 16], ['gelo1', 20], ['cereja', 10], ['cereja', -20], ['cereja', 30]] },
  { id: 'clt', curto: 'CLT', nome: ['COMBO', 'CLT'], titulo: 'Whisky + Combo CLT', frase: 'Combo de Litro do Trabalhador.', link: 'whisky-combo-clt-1l-6-unidades-5xf1z/',
    corpo: '#1a20c4', tampa: '#f2f2f2', fundo: ['#8f9aff', '#3a45f0', '#0a0e66'], letra: '#ffe600', luz: '#7d8bff', cor: '#2a35ff', bebida: AMBAR,
    soltos: [['gelo2', -12], ['raio', -16], ['copo', 8], ['raio', 26], ['cabeca', 12], ['copo-alto', 16], ['gelo1', 20]] },
  { id: 'vodka', curto: 'Vodka', nome: ['VODKA', 'COMBO'], titulo: 'Vodka + Combo', frase: 'Vodka com sabor energético, já misturada.', link: 'vodka-combo-1l-6-unidades-u3hcf/',
    corpo: '#6fbdf0', fundo: ['#2470ff', '#0a3bb8', '#030d3a'], letra: '#d3f0ff', luz: '#7fd4ff', cor: '#5fc0ff', bebida: 'saturate(.42) brightness(1.3) hue-rotate(8deg)',
    soltos: [['gelo1', -12], ['gelo2', 18], ['gelo2', -10], ['gelo1', 30], ['respingo', 10], ['gelo1', 24], ['gelo2', 0]] },
  { id: 'darkness', curto: 'Darkness', nome: ['DOUBLE', 'DARKNESS'], titulo: 'Whisky + Combo Double Darkness', frase: 'O mais encorpado da casa, com 10% de álcool.', teor: '10%', link: 'whisky-combo-darkness-1l-6-unidades-t9icz/',
    corpo: '#141416', tampa: '#09090a', fundo: ['#a9a9b6', '#4a4a55', '#08080b'], letra: '#ffffff', luz: '#ffffff', cor: '#c9c9d6', bebida: 'brightness(.7) saturate(1.15) hue-rotate(-8deg)',
    soltos: [['gelo1', -12], ['gelo2', -18], ['gelo2', 20], ['gelo1', 30], ['cabeca', 14], ['gelo2', 8], ['cabeca', 24]] },
  { id: 'banana', curto: 'Banana', nome: ['WHISKY', 'BANANA'], titulo: 'Whisky + Combo Banana', frase: 'Whisky com o doce da banana.', esgotado: true, link: 'whisky-combo-banana-1l-6-unidades-4l9cd/',
    corpo: '#f2c80c', pele: true, fundo: ['#2fa85a', '#0c6b34', '#04240f'], letra: '#ffe94a', luz: '#ffe14a', cor: '#ffd60a', bebida: 'hue-rotate(12deg) brightness(1.18)',
    soltos: [['banana', -20], ['raio', -16], ['banana', 24], ['gelo1', 24], ['banana', -34], ['banana', 30], ['gelo2', 20]] },
  { id: 'whisky-tigrinho', curto: 'Tigrinho', nome: ['WHISKY', 'TIGRINHO'], titulo: 'Whisky + Combo Tigrinho', frase: 'Whisky com manga e maracujá.', esgotado: true, link: 'whisky-combo-tigrinho-1l-6-unidades-1b41n/',
    corpo: '#c9280f', tampa: '#d3121a', pele: true, fundo: ['#ffab2e', '#d8700a', '#451a02'], letra: '#fff3c4', luz: '#ff7a3a', cor: '#f0351c', bebida: 'hue-rotate(-6deg) brightness(1.08)',
    soltos: [['manga', -18], ['maracuja', -14], ['manga', 12], ['maracuja', 34], ['maracuja', 16], ['manga', 24], ['gelo1', 20]] },
  { id: 'melancia', curto: 'Gin Melancia', nome: ['GIN', 'MELANCIA'], titulo: 'Gin + Combo Melancia', frase: 'Gin leve com o doce da melancia.', esgotado: true, link: 'gin-combo-melancia-1l-6-unidades-1ywmu/',
    corpo: '#cf8fdc', fundo: ['#ff4a63', '#b8133c', '#33041a'], letra: '#ffe6ee', luz: '#ff9bd0', cor: '#d293e0', bebida: 'hue-rotate(-42deg) brightness(1.15)',
    soltos: [['melancia-meia', -20], ['melancia-fatia', -12], ['melancia-cunha', 14], ['melancia-cunha', 34], ['melancia-fatia', 18], ['melancia-meia', 20], ['gelo1', 20]] },
  { id: 'tigrinho', curto: 'Gin Tropical', nome: ['GIN', 'TROPICAL'], titulo: 'Gin + Combo Tigrinho Tropical', frase: 'Gin com o sabor das frutas tropicais.', esgotado: true, link: 'gin-combo-tigrinho-tropical-1l-6-unidades-1jhld/',
    corpo: '#c4960a', fundo: ['#ff7a1a', '#c23c06', '#380d02'], letra: '#ffe98a', luz: '#ffd23f', cor: '#e0ad12', bebida: 'hue-rotate(8deg) brightness(1.12)',
    soltos: [['manga', -18], ['maracuja', -14], ['abacaxi', 12], ['maracuja', 34], ['abacaxi', 16], ['manga', 24], ['gelo1', 20]] },
  { id: 'mago-loko', curto: 'Mago Loko', nome: ['MAGO', 'LOKO'], titulo: 'Combo Gray Mago Loko', frase: 'Combo com extrato de botânicos.', troca: 'Troca por um que já vem pronto, com extrato de botânicos.', esgotado: true, link: 'combo-gray-mago-loko-1l-6-unidades-1bf5m/',
    corpo: '#0a1140', pele: true, fundo: ['#8a4dff', '#4a17b8', '#12043a'], letra: '#ffd94a', luz: '#6f8cff', cor: '#6a4dff', bebida: 'hue-rotate(178deg) saturate(1.2) brightness(1.1)',
    soltos: [['gelo1', -14], ['raio', -16], ['gelo2', 10], ['raio', 24], ['cabeca', 12], ['gelo1', 16], ['gelo2', 20]] },
];
// A linha "Saabooor Energético": sem álcool, sem cafeína e sem taurina.
const SEM = [
  { id: 'sem-zero', curto: 'Zero', nome: ['ORIGINAL', 'ZERO'], titulo: 'Saabooor Energético Zero', frase: 'O clássico, também sem açúcar.', esgotado: true, link: 'sabor-energetico-mansao-maromba-original-zero-1l-6-unidades-qyi24/',
    corpo: '#18171a', tampa: '#0a0a0b', fundo: ['#8a8a99', '#3a3a44', '#08080a'], letra: '#ffe600', luz: '#ffffff', cor: '#8f8f9c', bebida: 'hue-rotate(6deg) brightness(1.15)',
    soltos: [['gelo1', -12], ['raio', -16], ['gelo2', 20], ['raio', 24], ['cabeca', 14], ['gelo2', 8], ['gelo1', 24]] },
  { id: 'sem-melancia', curto: 'Melancia', nome: ['SABOR', 'MELANCIA'], titulo: 'Saabooor Energético Melancia', frase: 'Sabor energético com o doce da melancia.', link: 'sabor-energetico-mansao-maromba-melancia-1l-6-unidades-1rvc5/',
    corpo: '#de141d', fundo: ['#ff4747', '#c80d1c', '#3d0208'], letra: '#ffffff', luz: '#ff6a5a', cor: '#ff3b3b', bebida: 'hue-rotate(-42deg) brightness(1.12)',
    soltos: [['melancia-meia', -20], ['melancia-fatia', -12], ['gelo2', 14], ['melancia-cunha', 34], ['melancia-fatia', 18], ['melancia-meia', 20], ['gelo1', 20]] },
  { id: 'sem-tropical', curto: 'Tropical', nome: ['SABOR', 'TROPICAL'], titulo: 'Saabooor Energético Tropical', frase: 'Sabor energético com um toque tropical.', link: 'sabor-energetico-mansao-maromba-tropical-1l-6-unidades-ldy4m/',
    corpo: '#edb90c', fundo: ['#fb8f14', '#c94f00', '#421402'], letra: '#fff3b0', luz: '#ffd23f', cor: '#ffa51f', bebida: 'hue-rotate(6deg) brightness(1.12)',
    soltos: [['manga', -18], ['abacaxi', -14], ['gelo2', 12], ['maracuja', 34], ['abacaxi', 16], ['manga', 24], ['gelo1', 20]] },
  { id: 'sem-original', curto: 'Original', nome: ['SABOR', 'ORIGINAL'], titulo: 'Saabooor Energético Original', frase: 'O sabor energético clássico.', esgotado: true, link: 'sabor-energetico-mansao-maromba-original-1l-6-unidades-l5j4p/',
    corpo: '#dd0f6b', fundo: ['#ff4fb0', '#c30d7c', '#33051f'], letra: '#ffe600', luz: '#ff5fb0', cor: '#ff4fb0', bebida: 'hue-rotate(6deg) brightness(1.15)',
    soltos: [['gelo1', -14], ['raio', -16], ['gelo2', 10], ['raio', 24], ['cabeca', 12], ['gelo1', 16], ['gelo2', 20]] },
];
const VALOR = { com: 99.9, sem: 59.9 }, POR_CAIXA = { com: 'R$ 99,90', sem: 'R$ 59,90' }, CADA = { com: 'R$ 16,65', sem: 'R$ 9,98' };
const DIZ = {
  com: ['Troca por um que já vem pronto, com sabor energético.', 'Vai bem em festa e encontro com os amigos.'],
  sem: ['Troca por sabor energético bem gelado, com bastante gelo.', 'Vai bem em festa, churrasco e encontro com os amigos.'],
};
const vestir = linha => s => ({ tampa: '#0b0b0d', teor: linha === 'com' ? '8%' : '', ...s, linha, link: LOJA + s.link, preco: POR_CAIXA[linha], valor: VALOR[linha], cada: CADA[linha], diz: DIZ[linha].map((x, i) => (!i && s.troca) || x),
  dose: linha === 'com' ? `1 litro, ${s.teor ?? '8%'} vol.` : '1 litro. Sem cafeína, taurina nem álcool.', provas: linha === 'com' ? ['1 litro', `${s.teor ?? '8%'} vol.`, 'Já vem misturado'] : ['1 litro', 'Sem álcool', 'Sem cafeína nem taurina'] });
export const SABORES = [...COM.map(vestir('com')), ...SEM.map(vestir('sem'))];
