// A LOJA DE DEMONSTRAÇÃO, por cima do filme: a busca do topo, "Ver todos", a sacola, a conta e o checkout. Nada é vendido, cobrado nem enviado: sacola, conta e pedidos ficam só no localStorage deste aparelho, e por isso não se pede senha nem número de cartão.
//
// Cada tela é um <dialog>. O endereço ganha #busca, #todas, #sacola, #conta ou #checkout, então o "voltar" do navegador fecha a tela em vez de sair do site.
//   Na página: data-abre="todas|busca|sacola|conta|checkout" abre uma tela | data-leva="id" põe a garrafa na sacola e vai ao checkout (vazio: a garrafa do filme) | data-ver="id" abre "Ver todos" nela
//   Avisa a página com 'loja:abriu' e 'loja:fechou' (js/main.js prende a rolagem) e marca .loja-cheia no <html> quando a tela cobre tudo (o filme nem é desenhado).
import { SABORES } from './sabores.js';
import { escolha } from './escolha.js';
import { sacola, reais } from './sacola.js';

const raiz = document.documentElement, um = (s, em = document) => em.querySelector(s), todos = (s, em = document) => [...em.querySelectorAll(s)];
const limpo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), seguro = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const guardar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} }, ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${d}"/></svg>`, X = svg('M5 5l14 14M19 5 5 19'), LUPA = svg('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13m4.8 11.3L20.5 20.5');
const ALIEN = um('.en-cabeca, .fi-cabeca').getAttribute('d'), OLHOS = um('.fi-vazio').getAttribute('d'), alien = c => `<svg class="${c}" viewBox="157 8 429 468" aria-hidden="true"><path d="${ALIEN}"/><path class="olho" d="${OLHOS}"/></svg>`;
const cores = s => `--a:${s.fundo[0]};--b:${s.fundo[1]};--c:${s.fundo[2]};--l:${s.letra}`, mini = (s, resto = '') => `<img src="img/mini/${s.id}.webp" alt="" width="178" height="560" decoding="async" ${resto}>`;
const caixas = n => `${n} ${n === 1 ? 'caixa' : 'caixas'}`, NOTA = 'Loja de demonstração: nada é cobrado e nada sai do seu aparelho.';
/** O contador de caixas. Zerado, é o botão "Adicionar"; com algo na sacola, vira menos, número e mais. */
const passo = s => `<div class="passo" data-passo-de="${s.id}" role="group" aria-label="Caixas de ${s.titulo}"><button type="button" data-d="-1" aria-label="Tirar uma caixa de ${s.titulo}">−</button><output>0</output><button type="button" data-d="1" aria-label="Pôr uma caixa de ${s.titulo} na sacola"><span class="so-zero">Adicionar</span><span class="so-tem">+</span></button></div>`;

// ---------- procurar ----------
const APELIDOS = { whisky: 'wisky whiskey uisque', vodka: 'vodca', maca: 'verde', tigrinho: 'tropical manga maracuja', zero: 'preta', energetico: 'saboor sabor' };
const ACHA = new Map(SABORES.map(s => { const t = limpo(`${s.titulo} ${s.curto} ${s.nome.join(' ')} ${s.frase} ${s.linha === 'sem' ? 'sem alcool energetico' : 'com alcool combo'}`); return [s.id, `${t} ${Object.entries(APELIDOS).filter(([k]) => t.includes(k)).map(([, v]) => v).join(' ')}`.split(/[^a-z0-9]+/)]; }));
const pedacos = texto => limpo(texto).split(/[^a-z0-9]+/).filter(Boolean);
/** Todo pedaço digitado tem de começar alguma palavra da garrafa: "gin" acha gin, e não ori-gin-al. */
const serve = (id, partes) => partes.every(p => ACHA.get(id).some(w => w.startsWith(p)));
/** As garrafas que servem, primeiro as que têm o texto no próprio nome. */
function achar(texto) { const partes = pedacos(texto), noNome = s => (partes.every(p => limpo(s.titulo).split(/[^a-z0-9]+/).some(w => w.startsWith(p))) ? 0 : 1); return partes.length ? SABORES.filter(s => serve(s.id, partes)).sort((a, b) => noNome(a) - noNome(b)) : []; }
/** O nome com o pedaço digitado aceso. */
function acender1(titulo, partes) { return titulo.split(/(\s+)/).map(w => { const p = partes.filter(q => limpo(w).startsWith(q)).sort((a, b) => b.length - a.length)[0]; return p ? `<mark>${seguro(w.slice(0, p.length))}</mark>${seguro(w.slice(p.length))}` : seguro(w); }).join(''); }

// ---------- as telas ----------
const casa = document.createElement('div'); casa.className = 'loja'; document.body.append(casa);
casa.innerHTML = `
<dialog class="lo lo-busca" id="lo-busca" aria-label="Procurar um sabor">
  <div class="busca-linha"><label class="busca">${LUPA}<span class="fora">Procurar um sabor</span><input type="text" role="combobox" aria-expanded="false" aria-controls="busca-lista" aria-autocomplete="list" placeholder="Qual sabor?" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label><button type="button" class="ico" data-fecha aria-label="Fechar a busca">${X}</button></div>
  <div class="busca-dicas"><span>Tenta:</span>${['Whisky', 'Gin', 'Melancia', 'Tropical', 'Zero'].map(t => `<button type="button" data-dica="${t}">${t}</button>`).join('')}</div>
  <ul class="busca-lista" id="busca-lista" role="listbox" aria-label="Sabores encontrados"></ul>
  <p class="busca-nada" hidden><b>Não achei esse, felas.</b> <button type="button" data-abre="todas">Ver todos os sabores</button></p>
  <p class="fora" role="status" data-busca-n></p>
</dialog>
<dialog class="lo lo-cheia lo-todas" id="lo-todas" aria-labelledby="todas-t">
  <header class="lo-topo"><h2 id="todas-t">Todos os sabores</h2><button type="button" class="ico" data-abre="sacola" aria-label="Abrir a sacola">${um('[data-abre=sacola] svg').outerHTML}<b class="conta" hidden></b></button><button type="button" class="ico" data-fecha aria-label="Fechar">${X}</button></header>
  <div class="lo-filtros"><label class="busca">${LUPA}<span class="fora">Procurar</span><input type="search" placeholder="Procurar: melancia, whisky, zero…" autocomplete="off" enterkeyhint="search"></label>
    <div class="filtro" role="group" aria-label="Quais garrafas mostrar"><button type="button" data-so="" aria-pressed="true">Todas</button><button type="button" data-so="com" aria-pressed="false">Com álcool</button><button type="button" data-so="sem" aria-pressed="false">Sem álcool</button></div></div>
  <p class="fora" role="status" data-achou></p>
  <ul class="vitrine">${SABORES.map(s => `<li class="ficha-g" data-id="${s.id}" data-linha="${s.linha}" style="${cores(s)}"><button type="button" class="ficha-foto" data-mais="${s.id}" tabindex="-1" aria-hidden="true">${mini(s, 'loading="lazy"')}</button><div class="ficha-t"><h3>${s.titulo.replace(' + ', ' <i class="mais">+</i> ')}</h3><p>${s.linha === 'com' ? `Com álcool, ${s.teor} vol.` : 'Sem álcool nem cafeína'}</p><p class="ficha-p"><b>${s.preco}</b> 6 garrafas de 1 litro</p>${passo(s)}</div></li>`).join('')}</ul>
  <div class="nada" hidden>${alien('nada-et')}<p><b>Não achei esse, felas.</b> Tenta whisky, gin, melancia ou zero.</p><button type="button" class="liso" data-limpa>Mostrar todos</button></div>
  <p class="nota">${NOTA} Beba com moderação.</p>
  <div class="lo-pe" hidden><p><b data-caixas></b> <span data-total></span></p><button type="button" class="botao" data-abre="checkout"><span>Fechar pedido</span></button></div>
</dialog>
<dialog class="lo lo-lado" id="lo-sacola" aria-labelledby="sacola-t">
  <header class="lo-topo"><h2 id="sacola-t" tabindex="-1">Sua sacola</h2><button type="button" class="ico" data-fecha aria-label="Fechar">${X}</button></header>
  <ul class="linhas"></ul>
  <div class="nada">${alien('nada-et')}<p><b>Sacola vazia, felas.</b> Escolhe um sabor para começar.</p><button type="button" class="botao" data-abre="todas"><span>Ver todos</span></button></div>
  <div class="lo-soma"><p><span>Total</span> <b data-total></b></p><button type="button" class="botao" data-abre="checkout"><span>Fechar pedido</span></button><button type="button" class="liso" data-abre="todas">Pôr mais um sabor</button></div>
</dialog>
<dialog class="lo lo-meio" id="lo-conta" aria-labelledby="conta-t">
  <header class="lo-topo"><h2 id="conta-t">Sua conta</h2><button type="button" class="ico" data-fecha aria-label="Fechar">${X}</button></header>
  <div class="conta-corpo"></div>
  <p class="nota">Conta de demonstração: fica só neste aparelho e não tem senha.</p>
</dialog>
<dialog class="lo lo-cheia lo-checkout" id="lo-checkout" aria-labelledby="checkout-t">${alien('fundo-et')}
  <header class="lo-topo"><h2 id="checkout-t">Fecha o pedido, felas.</h2><button type="button" class="ico" data-fecha aria-label="Fechar e voltar ao site">${X}</button></header>
  <form class="checkout" novalidate>
    <div class="palquinho" aria-hidden="true"><div class="fila"></div></div>
    <div class="blocos">
      <section><h3><i>1</i> As garrafas</h3><ul class="linhas"></ul><p class="leva">Leva mais um sabor?</p><ul class="outras"></ul></section>
      <section><h3><i>2</i> Pra quem e pra onde</h3><button type="button" class="liso" data-exemplo>Preencher com dados de exemplo</button><div class="campos">
        ${[['nome', 'Nome', 'name', 'text', 3], ['email', 'E-mail', 'email', 'email', 3], ['cep', 'CEP', 'postal-code', 'text', 2, 'numeric'], ['rua', 'Rua e número', 'street-address', 'text', 4], ['cidade', 'Cidade e estado', 'address-level2', 'text', 6]].map(([n, t, ac, tipo, w, im]) => `<label class="campo" style="--w:${w}"><span>${t}</span><input name="${n}" type="${tipo}" autocomplete="${ac}" ${im ? `inputmode="${im}"` : ''} aria-describedby="erro-${n}"><small id="erro-${n}"></small></label>`).join('')}</div></section>
      <section><h3><i>3</i> Como paga</h3><div class="pagar" role="radiogroup" aria-label="Forma de pagamento"><label><input type="radio" name="paga" value="pix" checked><span>Pix</span></label><label><input type="radio" name="paga" value="cartao"><span>Cartão</span></label></div>
        <div class="paga-pix"><canvas class="codigo" width="25" height="25" role="img" aria-label="Código de brincadeira, com a cabeça do alien. Não é um Pix de verdade."></canvas><p><b>Esse código é de mentira.</b> É a cabeça do alien em quadradinhos. Numa loja de verdade, aqui entra o Pix do pedido.</p></div>
        <div class="paga-cartao" hidden><div class="cartao">${alien('cartao-et')}<b>Goro da Mansão</b><span class="cartao-n">0000 0000 0000 0000</span><span class="cartao-q">Seu nome</span><span class="cartao-v">12/27</span></div><p><b>Cartão de exemplo, já preenchido.</b> Aqui ninguém digita número de verdade.</p></div></section>
    </div>
    <aside class="resumo"><h3>Resumo</h3><ul class="contas"></ul><p class="resumo-l"><span>Frete</span> <span>a calcular</span></p><p class="resumo-t"><span>Total</span> <b data-total></b></p>
      <label class="maior" hidden><input type="checkbox" name="maior" aria-describedby="erro-maior"><span>Tenho 18 anos ou mais.</span></label><small id="erro-maior"></small>
      <button type="submit" class="botao"><span>Finalizar pedido</span></button><p class="nota">${NOTA} Beba com moderação.</p></aside>
  </form>
  <div class="nada checkout-vazio" hidden>${alien('nada-et')}<p><b>Falta escolher a garrafa.</b> A sacola está vazia.</p><button type="button" class="botao" data-abre="todas"><span>Ver todos</span></button></div>
  <div class="feito" hidden><div class="feito-cena" aria-hidden="true"><img class="feito-feixe" src="img/soltos/feixe.webp" alt="" loading="lazy"><div class="feito-g"></div><img class="feito-disco" src="img/soltos/disco.webp" alt="" loading="lazy"></div><h3 tabindex="-1">Pedido abduzido!</h3><p data-feito></p><p class="nota">Foi só demonstração: nada foi cobrado e nada vai chegar.</p><div class="feito-b"><button type="button" class="botao" data-fecha><span>Voltar para o site</span></button><button type="button" class="liso" data-abre="todas">Ver todos os sabores</button></div></div>
</dialog>`;
const T = Object.fromEntries(['busca', 'todas', 'sacola', 'conta', 'checkout'].map(n => [n, um(`#lo-${n}`)]));

/** A luz que corre pela borda dos botões de ação. Gira por transform, que não custa quadro ao filme. */
const acender = em => todos('.botao', em).forEach(b => { if (!um('.luz', b)) b.insertAdjacentHTML('afterbegin', '<i class="luz" aria-hidden="true"></i>'); });

// ---------- abrir, fechar e o endereço ----------
let aberta = null, deOnde = null, cobre = 0;
const fundura = () => history.state?.loja ?? 0;
function mostrar(nome) {
  if (aberta === nome) return; const antes = aberta; aberta = nome; if (antes) { T[antes].close(); }
  raiz.classList.remove('loja-cheia'); clearTimeout(cobre); if (nome && T[nome].matches('.lo-cheia')) cobre = setTimeout(() => raiz.classList.add('loja-cheia'), 460); // só depois que a tela terminou de subir
  if (!nome) { raiz.classList.remove('loja-aberta'); document.dispatchEvent(new CustomEvent('loja:fechou')); const volta = deOnde; deOnde = null; setTimeout(() => { if (!aberta) volta?.focus?.({ preventScroll: true }); }, 30); return; } // o navegador ainda está saindo do endereço: o foco pedido na hora se perde
  if (!antes) { deOnde = document.activeElement; raiz.classList.add('loja-aberta'); document.dispatchEvent(new CustomEvent('loja:abriu')); }
  const t = T[nome]; if (nome === 'checkout') { feito(null); preencher(); } if (nome === 'conta') pintarConta(); if (nome === 'busca') { digita.value = ''; sugerir(); } t.showModal(); t.scrollTop = 0; atualizar('');
}
export function abrir(nome) { if (nome === aberta) return; history.pushState({ loja: fundura() + 1 }, '', `#${nome}`); mostrar(nome); }
export function fechar() { const n = fundura(); if (n) history.go(-n); else { history.replaceState(null, '', location.pathname + location.search); mostrar(null); } }
addEventListener('popstate', () => mostrar(T[location.hash.slice(1)] ? location.hash.slice(1) : null));
for (const t of Object.values(T)) { t.addEventListener('cancel', ev => { ev.preventDefault(); fechar(); }); t.addEventListener('click', ev => { if (ev.target === t && !t.matches('.lo-cheia')) fechar(); }); } // clicar fora fecha a sacola e a conta

document.addEventListener('click', ev => {
  const b = ev.target.closest?.('[data-abre],[data-fecha],[data-leva],[data-ver],[data-mais],[data-d]'); if (!b) return; const d = b.dataset; if (b.tagName === 'A') ev.preventDefault();
  if ('fecha' in d) return fechar(); if (d.mais) return sacola.somar(d.mais); if (d.d) return sacola.somar(b.closest('[data-passo-de]').dataset.passoDe, +d.d);
  if ('leva' in d) { sacola.garantir(d.leva || escolha.sabor.id); return abrir('checkout'); }
  if (d.ver) { abrir('todas'); filtrar('', ''); const f = um(`[data-id="${d.ver}"]`, T.todas); f.scrollIntoView({ block: 'center' }); f.classList.remove('olha'); void f.offsetWidth; return f.classList.add('olha'); }
  abrir(d.abre);
});

// ---------- a busca do topo: digitou, aparecem foto e nome; escolher leva ao checkout com a garrafa, como clicar nela na abertura ----------
const digita = um('input', T.busca), listaB = um('.busca-lista'); let vez = 0;
function sugerir() {
  const texto = digita.value, partes = pedacos(texto), acha = achar(texto); vez = 0;
  listaB.innerHTML = acha.map((s, i) => `<li role="option" id="op-${s.id}" data-leva="${s.id}" aria-selected="${!i}" style="${cores(s)}"><span class="linha-foto">${mini(s)}</span><span class="op-t"><b>${acender1(s.titulo, partes)}</b><span>${s.linha === 'com' ? `Com álcool, ${s.teor} vol.` : 'Sem álcool'}</span></span><span class="op-p">${s.preco}</span></li>`).join('');
  um('.busca-dicas').hidden = partes.length > 0; um('.busca-nada').hidden = !partes.length || acha.length > 0; digita.setAttribute('aria-expanded', String(acha.length > 0)); um('[data-busca-n]').textContent = partes.length ? (acha.length === 1 ? '1 sabor' : `${acha.length} sabores`) : ''; apontar(0); listaB.scrollTop = 0;
}
function apontar(n) { const ops = [...listaB.children]; if (!ops.length) return digita.removeAttribute('aria-activedescendant'); vez = (n + ops.length) % ops.length; ops.forEach((o, i) => o.setAttribute('aria-selected', String(i === vez))); digita.setAttribute('aria-activedescendant', ops[vez].id); ops[vez].scrollIntoView({ block: 'nearest' }); }
digita.addEventListener('input', sugerir);
digita.addEventListener('keydown', ev => { const d = { ArrowDown: 1, ArrowUp: -1 }[ev.key]; if (d) { ev.preventDefault(); apontar(vez + d); } else if (ev.key === 'Enter') { ev.preventDefault(); listaB.children[vez]?.click(); } });
listaB.addEventListener('pointermove', ev => { const o = ev.target.closest('li'); if (o && ev.pointerType === 'mouse' && o.getAttribute('aria-selected') !== 'true') apontar([...listaB.children].indexOf(o)); });
T.busca.addEventListener('click', ev => { const b = ev.target.closest('[data-dica]'); if (b) { digita.value = b.dataset.dica; sugerir(); digita.focus(); } });
// no celular o teclado cobre a tela: a lista só usa o que sobra
{ const vv = window.visualViewport, cabe = () => T.busca.style.setProperty('--vv', `${Math.round(vv.height)}px`); if (vv) { vv.addEventListener('resize', cabe); cabe(); } }

// ---------- ver todos ----------
const campo = um('.busca input', T.todas), fichas = todos('.ficha-g', T.todas); let so = '';
function filtrar(linha = so, texto = campo.value) {
  so = linha; if (campo.value !== texto) campo.value = texto; const partes = pedacos(texto); let n = 0; for (const f of fichas) { const sim = (!so || f.dataset.linha === so) && serve(f.dataset.id, partes); f.hidden = !sim; n += sim; }
  for (const b of todos('[data-so]', T.todas)) b.setAttribute('aria-pressed', String(b.dataset.so === so)); um('.nada', T.todas).hidden = n > 0; um('[data-achou]', T.todas).textContent = n === 1 ? '1 sabor' : `${n} sabores`;
}
campo.addEventListener('input', () => filtrar()); T.todas.addEventListener('click', ev => { const b = ev.target.closest('[data-so]'); if (b) filtrar(b.dataset.so); if (ev.target.closest('[data-limpa]')) { filtrar('', ''); campo.focus(); } });

// ---------- a sacola em todo lugar ----------
const linha = s => `<li data-id="${s.id}" style="${cores(s)}"><span class="linha-foto">${mini(s)}</span><div><b>${s.titulo}</b><span>${s.preco} a caixa com 6</span></div>${passo(s)}</li>`;
let listados = '';
function atualizar(id) {
  const { itens } = sacola, n = sacola.caixas, chave = itens.map(({ s }) => s.id).join();
  for (const c of todos('.conta')) { c.hidden = !n; c.textContent = n; } for (const b of todos('.nav-lado [data-abre=sacola]')) { b.setAttribute('aria-label', n ? `Abrir a sacola, ${caixas(n)}` : 'Abrir a sacola'); if (id && n) { b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula'); } }
  if (chave !== listados) {
    listados = chave; for (const ul of todos('.linhas', casa)) { const tinha = new Set([...ul.children].map(li => li.dataset.id)), foco = ul.contains(document.activeElement); for (const li of [...ul.children]) if (!sacola.quantas(li.dataset.id)) li.remove(); for (const { s } of itens) if (!tinha.has(s.id)) ul.insertAdjacentHTML('beforeend', linha(s)); if (foco && !ul.contains(document.activeElement)) (um('button', ul) ?? um('h2', ul.closest('dialog')))?.focus(); }
    um('.outras').innerHTML = SABORES.filter(s => !sacola.quantas(s.id)).map(s => `<li style="${cores(s)}"><button type="button" data-mais="${s.id}" aria-label="Pôr uma caixa de ${s.titulo}, ${s.preco}">${mini(s, 'loading="lazy"')}<span>${s.linha === 'sem' ? `${s.curto} s/ álcool` : s.curto}</span></button></li>`).join('');
  }
  for (const p of todos('.passo')) { const q = sacola.quantas(p.dataset.passoDe); p.dataset.n = q; um('output', p).textContent = q; } for (const f of fichas) f.classList.toggle('na-sacola', sacola.quantas(f.dataset.id) > 0);
  for (const e of todos('[data-total]')) e.textContent = reais(sacola.total); for (const e of todos('[data-caixas]')) e.textContent = `${caixas(n)}, ${n * 6} garrafas`;
  um('.lo-pe').hidden = !n; T.sacola.classList.toggle('vazia', !n);
  // o checkout: a fila de garrafas, uma por caixa até doze, e as contas
  const fila = um('.fila'), quero = itens.flatMap(({ s, n: k }) => Array.from({ length: k }, (_, i) => `${s.id}:${i}`)).slice(0, 12), tenho = new Set([...fila.children].map(e => e.dataset.k)); for (const e of [...fila.children]) if (!quero.includes(e.dataset.k)) e.remove();
  quero.forEach((k, i) => { let e = [...fila.children].find(x => x.dataset.k === k); if (!e) { e = document.createElement('span'); e.dataset.k = k; e.innerHTML = mini(SABORES.find(s => s.id === k.split(':')[0])); } if (fila.children[i] !== e) fila.insertBefore(e, fila.children[i] ?? null); }); fila.style.setProperty('--n', quero.length); const cor = itens.at(-1)?.s; if (cor) um('.palquinho').style.cssText = cores(cor);
  um('.contas').innerHTML = itens.map(({ s, n: k }) => `<li><span>${k} × ${s.titulo}</span> <span>${reais(s.valor * k)}</span></li>`).join(''); const maior = um('.maior'); maior.hidden = !sacola.temAlcool; if (maior.hidden) erro('maior', '');
  const fim = !um('.feito').hidden; form.hidden = fim || !n; um('.checkout-vazio').hidden = fim || !!n;
}

// ---------- a conta ----------
const CONTA = 'goro-conta', PEDIDOS = 'goro-pedidos', email = v => /^\S+@\S+\.\S+$/.test(v); let aba = 'cadastro';
function pintarConta(recado = '') {
  const c = ler(CONTA), corpo = um('.conta-corpo'), entrou = c?.entrou; for (const b of todos('.nav-lado [data-abre=conta]')) { b.dataset.inicial = entrou ? c.nome.trim()[0].toUpperCase() : ''; b.setAttribute('aria-label', entrou ? `Sua conta, ${c.nome}` : 'Entrar ou cadastrar'); }
  if (entrou) { const p = ler(PEDIDOS) ?? []; corpo.innerHTML = `<p class="oi">Fala, <b>${seguro(c.nome.split(' ')[0])}</b>!</p><p>${seguro(c.email)}</p><h3>Seus pedidos de demonstração</h3>${p.length ? `<ul class="contas">${p.slice(-5).reverse().map(x => `<li><span>${seguro(x.numero)}, ${caixas(x.caixas)}</span> <span>${reais(x.total)}</span></li>`).join('')}</ul>` : '<p>Nenhum ainda.</p>'}<button type="button" class="liso" data-sai>Sair</button>`; return; }
  const cad = aba === 'cadastro'; corpo.innerHTML = `<div class="filtro" role="group" aria-label="Entrar ou cadastrar"><button type="button" data-aba="entrar" aria-pressed="${!cad}">Entrar</button><button type="button" data-aba="cadastro" aria-pressed="${cad}">Cadastrar</button></div><form novalidate>${cad ? '<label class="campo"><span>Nome</span><input name="c-nome" autocomplete="name" aria-describedby="erro-c-nome"><small id="erro-c-nome"></small></label>' : ''}<label class="campo"><span>E-mail</span><input name="c-email" type="email" autocomplete="email" aria-describedby="erro-c-email"><small id="erro-c-email">${recado}</small></label><button type="submit" class="botao"><span>${cad ? 'Criar conta' : 'Entrar'}</span></button></form>`; acender(corpo);
}
T.conta.addEventListener('click', ev => { const b = ev.target.closest('[data-aba]'); if (b) { aba = b.dataset.aba; pintarConta(); um('input', T.conta).focus(); } if (ev.target.closest('[data-sai]')) { guardar(CONTA, { ...ler(CONTA), entrou: false }); aba = 'entrar'; pintarConta(); } });
T.conta.addEventListener('submit', ev => {
  ev.preventDefault(); const f = ev.target, e = f['c-email'].value.trim(), n = f['c-nome']?.value.trim(); const ruim = [erro('c-email', email(e) ? '' : 'Confere o e-mail.'), n !== undefined && erro('c-nome', n ? '' : 'Como te chamam?')].some(Boolean); if (ruim) return um('[aria-invalid=true]', f)?.focus();
  if (n !== undefined) guardar(CONTA, { nome: n, email: e, entrou: true }); else { const c = ler(CONTA); if (c?.email.toLowerCase() !== e.toLowerCase()) return erro('c-email', 'Não achei esse e-mail neste aparelho. Cadastra, é rapidinho.'); guardar(CONTA, { ...c, entrou: true }); } pintarConta(); um('[data-sai]').focus();
});
/** Escreve o recado embaixo do campo. Devolve true se há erro. */
function erro(nome, texto) { const el = document.getElementsByName(nome)[0], r = um(`#erro-${nome}`); if (r) r.textContent = texto; if (el) { if (texto) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); } return !!texto; }

// ---------- o checkout ----------
const form = um('.checkout'), EXEMPLO = { nome: 'Fela da Silva', email: 'fela@exemplo.com', cep: '00000-000', rua: 'Rua do Sabor Energético, 2027', cidade: 'Mansão, BR' };
const noCartao = () => { um('.cartao-q').textContent = form.nome.value.trim() || 'Seu nome'; };
function preencher() { const c = ler(CONTA); if (c?.entrou) { form.nome.value ||= c.nome; form.email.value ||= c.email; } noCartao(); }
form.addEventListener('input', ev => { const { name } = ev.target; if (name === 'cep') { const v = ev.target.value.replace(/\D/g, '').slice(0, 8); ev.target.value = v.length > 5 ? `${v.slice(0, 5)}-${v.slice(5)}` : v; } if (name === 'nome') noCartao(); if (name === 'paga') { um('.paga-pix').hidden = form.paga.value !== 'pix'; um('.paga-cartao').hidden = form.paga.value !== 'cartao'; } else if (ev.target.getAttribute('aria-invalid')) erro(name, ''); });
um('[data-exemplo]').addEventListener('click', () => { for (const [k, v] of Object.entries(EXEMPLO)) { form[k].value = v; erro(k, ''); } noCartao(); });
form.addEventListener('submit', ev => {
  ev.preventDefault(); const v = k => form[k].value.trim(); const ruim = [erro('nome', v('nome') ? '' : 'Falta o nome.'), erro('email', email(v('email')) ? '' : 'Confere o e-mail.'), erro('cep', v('cep').length === 9 ? '' : 'São 8 números.'), erro('rua', v('rua') ? '' : 'Falta a rua.'), erro('cidade', v('cidade') ? '' : 'Falta a cidade.'), erro('maior', !sacola.temAlcool || form.maior.checked ? '' : 'Com álcool, só para maiores de 18.')].some(Boolean);
  if (ruim) return um('[aria-invalid=true]', form).focus(); const pedido = { numero: `GDM-${Date.now().toString(36).slice(-5).toUpperCase()}`, caixas: sacola.caixas, total: sacola.total }; guardar(PEDIDOS, [...(ler(PEDIDOS) ?? []), pedido].slice(-20)); feito(pedido, sacola.itens); sacola.limpar(); T.checkout.scrollTop = 0; um('.feito h3').focus();
});
/** O disco leva o pedido. */
function feito(p, itens = []) { const el = um('.feito'); el.hidden = !p; if (!p) return; um('.feito-g', el).innerHTML = itens.flatMap(({ s, n }) => Array(n).fill(s)).slice(0, 6).map((s, i) => `<span style="--i:${i}">${mini(s)}</span>`).join(''); um('[data-feito]', el).textContent = `Pedido ${p.numero}: ${caixas(p.caixas)}, ${reais(p.total)}.`; }
// O "Pix": a cabeça do alien em quadradinhos. De propósito não é um QR Code: nenhum leitor abre.
{ const c = um('.codigo'), g = c.getContext('2d'); if (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 25, 25); g.fillStyle = '#0b060b'; const n = document.createElement('canvas'); n.width = n.height = 25; const t = n.getContext('2d', { willReadFrequently: true }); t.setTransform(21 / 468, 0, 0, 21 / 468, 2.9 - 157 * 21 / 468, 2 - 8 * 21 / 468); t.fillStyle = '#f00'; t.fill(new Path2D(ALIEN)); t.fillStyle = '#00f'; t.fill(new Path2D(OLHOS)); const px = t.getImageData(0, 0, 25, 25).data; for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) { const i = (y * 25 + x) * 4, dentro = px[i + 3] > 110, olho = px[i + 2] > 110; if (dentro ? !olho : Math.sin(x * 12.9 + y * 78.2) * 43758.5 % 1 > 0.35 && x % 24 && y % 24) g.fillRect(x, y, 1, 1); } } }

acender(document); pintarConta(); sacola.ouvir(atualizar);
{ const n = location.hash.slice(1); if (T[n]) { const ir = () => mostrar(n); if (raiz.classList.contains('entrando')) document.addEventListener('entrada:abriu', () => setTimeout(ir, 1500), { once: true }); else ir(); } } // chegou por um endereço com #checkout: abre depois da entrada
