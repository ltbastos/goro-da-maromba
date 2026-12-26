// A garrafa em 3D. As quinze têm a mesma forma: um modelo só, e o que muda é o rótulo, a cor e a luz. Em algumas o desenho cobre também o corpo: é a "pele".
//
// criarGarrafa(canvas, sabores)  ->  promessa de {
//   medir(L, A)          a tela, em pixels
//   sabor(i)             troca rótulo, corpo, tampa e luz
//   por({ x, y, alt, giro, tomba, inclina, estica })   x, y: o meio dela, de 0 a 1 da tela | alt: altura dela em alturas de tela | giro, tomba (para o lado) e inclina (para a frente): radianos | estica: 1 é o normal; conserva o volume | perto: quanto ela vem para a frente dos outros objetos, sem mudar de tamanho na tela
//   entre(a, b, k, sentido)   no meio de uma volta inteira, do rótulo a para o b: cada pedaço troca quando passa por trás, então nada se vê
//   render, cena, camera, ALTURA, copia(), mostrar(sim)   para as outras cenas em 3D, que usam a mesma placa e a mesma luz
//   tampa({ sobe, lado, gira, tomba, inclina }), boca()   a tampa sai e volta, e o gargalo aparece; onde está a boca, na tela
//   desenhar({ limpa, corta }), esmaecer(k), limpar(), aquecer(i), perdida
// }  Rejeita se não houver WebGL.
import * as T from 'three';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three/meshopt_decoder.module.js';
import { criarGargalo, BOCA, MEIO } from './gargalo.js';

const ALTURA = 0.981, RAIO = 0.15445, ROTULO = { meio: -0.082, alto: 0.466 }, FRENTE = 0.245, CAMPO = 20, PEQUENA = Math.min(screen.width, screen.height) < 600; // PEQUENA: no celular, rótulo com metade do tamanho, que ali não se nota e poupa memória | FRENTE: em que ponto da arte do rótulo está o meio da frente

/** Um relevo pronto, da altura para a direção da luz. h: a altura de cada ponto. */
function relevo(h, L, A, fundo) {
  const px = new Uint8ClampedArray(L * A * 4);
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) { const a = h[y * L + (x + L - 1) % L] - h[y * L + (x + 1) % L], b = h[((y + A - 1) % A) * L + x] - h[((y + 1) % A) * L + x], n = Math.hypot(a, b, fundo), k = (y * L + x) * 4; px[k] = (a / n * 0.5 + 0.5) * 255; px[k + 1] = (b / n * 0.5 + 0.5) * 255; px[k + 2] = (fundo / n * 0.5 + 0.5) * 255; px[k + 3] = 255; }
  const t = new T.DataTexture(px, L, A); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** Gotas de água gelada: um relevo que só o verniz enxerga, então o rótulo continua legível por baixo. Muitas miúdas, poucas grandes, algumas escorrendo. */
function gotas(N = 1024) {
  const h = new Float32Array(N * N); let semente = 7; const r = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const R = 3.2 + 12 * r() ** 5, x0 = r() * N, y0 = r() * N, e = 0.92 + r() * 0.35 + (R > 9 ? r() * 0.7 : 0);
    for (let y = Math.floor(-R * e); y <= R * e; y++) for (let x = Math.floor(-R); x <= R; x++) { const pinga = y / (R * e), d = (x / (R * (1 + 0.16 * pinga))) ** 2 + pinga ** 2; if (d < 1) { const k = ((y0 + y + N) % N | 0) * N + ((x0 + x + N) % N | 0); h[k] = Math.max(h[k], (1 - d) ** 1.25 * R * 0.5); } }
  }
  return relevo(h, N, N, 2);
}
/** O corpo vem sem coordenadas de textura: aqui ele ganha as de um cilindro, sem emenda à vista. */
function embrulhar(g) {
  const s = g.toNonIndexed(), p = s.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) { const u = [0, 1, 2].map(k => Math.atan2(p.getX(i + k), p.getZ(i + k)) / (2 * Math.PI) + 0.5), m = Math.max(...u); for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = (m - u[k] > 0.5 ? u[k] + 1 : u[k]) * 2; uv[(i + k) * 2 + 1] = p.getY(i + k) * 2.06; } }
  s.setAttribute('uv', new T.BufferAttribute(uv, 2)); return s;
}
/** O estúdio: dois painéis altos de luz, que viram os brilhos verticais da garrafa, e o resto na cor do sabor. */
function estudio(cor, meio) {
  // Cada luz tem um difusor: forte no meio, some nas bordas. É o que faz o brilho parecer de estúdio, e não um risco.
  const N = 64, px = new Uint8ClampedArray(N * N * 4), cume = v => Math.sin(Math.PI * (v + 0.5) / N); for (let i = 0; i < N * N; i++) { const v = 255 * cume(i % N) ** 1.5 * Math.min(1, cume(i / N | 0) * 1.7); px.set([v, v, v, 255], i * 4); } const difusor = new T.DataTexture(px, N, N); difusor.magFilter = T.LinearFilter; difusor.needsUpdate = true;
  const c = new T.Scene(); c.background = new T.Color(meio).multiplyScalar(0.55);
  const painel = (x, y, z, l, a, f, tom = '#ffffff') => { const m = new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ map: difusor, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: new T.Color(tom).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); c.add(m); };
  painel(-4.2, 0.6, 2.6, 2.3, 8, 13); painel(4.6, 0.4, 1.2, 1.3, 8, 11); painel(-2.6, 0, -4.4, 1.6, 8, 5, cor); painel(3.2, 0, -4, 2.2, 8, 6, cor); painel(0, 5, 0.5, 5, 3, 3.2); painel(0, -5, 1, 7, 5, 1.3, cor); painel(1.1, 0.8, 6, 1.2, 2.6, 0.5);
  return c;
}

export async function criarGarrafa(canvas, sabores, { andar = () => {} } = {}) {
  const render = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  render.toneMapping = T.NeutralToneMapping; render.toneMappingExposure = 1.08; render.setClearColor(0, 0); render.debug.checkShaderErrors = false;
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(CAMPO, 1, 0.1, 20); camera.position.z = 0.5 / Math.tan(T.MathUtils.degToRad(CAMPO / 2)); // assim, uma unidade em z = 0 é a altura da tela
  const frente = new T.DirectionalLight('#ffffff', 1.1), borda = [new T.DirectionalLight('#ffffff', 3), new T.DirectionalLight('#ffffff', 3)]; frente.position.set(-1.2, 1.4, 3); borda[0].position.set(-3, 0.6, -2); borda[1].position.set(3, 0.4, -2); cena.add(frente, ...borda);
  const carregador = new GLTFLoader(); carregador.setMeshoptDecoder(MeshoptDecoder);
  let feito = 0; const passo = p => p.then(v => { andar(++feito / (sabores.length + 1)); return v; });
  // A imagem é aberta fora da linha principal: a tela de entrada continua andando.
  const trazer = async id => { const r = await fetch(new URL(`../img/rotulos/${id}.webp`, import.meta.url)); if (!r.ok) throw new Error(`rótulo ${id}: ${r.status}`); const t = new T.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(PEQUENA && { resizeWidth: 1024, resizeHeight: 512, resizeQuality: 'high' }) })); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, render.capabilities.getMaxAnisotropy()); t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t; }, respira = () => new Promise(ok => setTimeout(ok, 0));
  const [[glb, ...rotulos], peles] = await Promise.all([Promise.all([passo(carregador.loadAsync(new URL('../modelos/garrafa.glb', import.meta.url).href)), ...sabores.map(s => passo(trazer(s.id)))]), Promise.all(sabores.map(s => (s.pele ? trazer(`${s.id}-pele`) : null)))]), semPele = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); semPele.needsUpdate = true;

  await respira(); const agua = gotas(), verniz = { clearcoat: 1, clearcoatRoughness: 0.07, clearcoatNormalMap: agua, clearcoatNormalScale: new T.Vector2(0.42, 0.42) };
  const corpo = new T.MeshPhysicalMaterial({ roughness: 0.34, ...verniz }), rotulo = new T.MeshPhysicalMaterial({ roughness: 0.6, ...verniz, specularIntensity: 0.22, clearcoat: 0.8 }), tampa = new T.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 }), plastico = new T.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }); plastico.color = corpo.color; // o gargalo é do mesmo plástico do corpo, sem as gotas, para a rosca se ler
  const aguaDoRotulo = agua.clone(); aguaDoRotulo.repeat.set(2, 0.96); aguaDoRotulo.needsUpdate = true; rotulo.clearcoatNormalMap = aguaDoRotulo;
  // O corte entre um rótulo e outro fica sempre no ponto mais escondido da garrafa, do lado oposto à câmera.
  const outro = { corte: { value: 0 }, sentido: { value: 1 }, mapaB: { value: null }, corB: { value: new T.Color() }, pele: { value: semPele }, peleB: { value: semPele }, tem: { value: new T.Vector2() } }; // tem: se a garrafa de agora e a que chega têm pele
  const vestir = (i, chega) => { outro[chega ? 'peleB' : 'pele'].value = peles[i] ?? semPele; outro.tem.value[chega ? 'y' : 'x'] = +!!peles[i]; };
  const dividir = (m, dentro, depois) => { m.onBeforeCompile = c => {
    Object.assign(c.uniforms, { uCorte: outro.corte, uSentido: outro.sentido, uMapaB: outro.mapaB, uCorB: outro.corB, uPele: outro.pele, uPeleB: outro.peleB, uTem: outro.tem });
    c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    c.fragmentShader = c.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal; uniform float uCorte, uSentido; uniform sampler2D uMapaB, uPele, uPeleB; uniform vec3 uCorB; uniform vec2 uTem;\nvec3 daPele(sampler2D t) { vec2 r = vLocal.xz, a = dFdx(r), b = dFdy(r); float q = max(dot(r, r), 1e-5) * 6.2831853; return textureGrad(t, vec2(atan(r.x, r.y) / 6.2831853 + 0.5, (vLocal.y + 0.4905) / 0.8451), vec2((r.y * a.x - r.x * a.y) / q, dFdx(vLocal.y) / 0.8451), vec2((r.y * b.x - r.x * b.y) / q, dFdy(vLocal.y) / 0.8451)).rgb; }\nfloat ehNovo() { return uCorte <= 0.0 ? 0.0 : step(3.14159265 - uCorte, uSentido * atan(vLocal.x, vLocal.z)); }').replace(dentro, depois);
  }; };
  dividir(rotulo, '#include <map_fragment>', 'diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uMapaB, vMapUv), ehNovo());');
  for (const m of [corpo, plastico]) dividir(m, '#include <color_fragment>', 'if (uTem.x > 0.5) diffuseColor.rgb = daPele(uPele); diffuseColor.rgb = mix(diffuseColor.rgb, uTem.y > 0.5 ? daPele(uPeleB) : uCorB, ehNovo());');
  const peca = new T.Group(), eixo = new T.Group(); peca.add(eixo); cena.add(peca);
  glb.scene.updateMatrixWorld(true);
  glb.scene.traverse(m => { if (!m.isMesh) return; const g = m.geometry.clone().applyMatrix4(m.matrixWorld); for (const n of ['position', 'normal']) { const a = g.attributes[n]; if (!(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) f.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); g.setAttribute(n, new T.BufferAttribute(f, 3)); } } eixo.add(new T.Mesh(embrulhar(g), corpo)); });
  const { peca: rosca, forro, ombro, gola: gargalo } = criarGargalo(plastico, tampa); forro.name = gargalo.name = 'aberta'; rosca.position.y = MEIO; eixo.add(ombro, gargalo, rosca); // a tampa gira e sai do lugar sozinha; o que só se vê com ela aberta fica escondido
  const cinta = new T.CylinderGeometry(RAIO, RAIO, ROTULO.alto, 128, 1, true); cinta.rotateY(-FRENTE * 2 * Math.PI); cinta.translate(0, ROTULO.meio, 0); eixo.add(new T.Mesh(cinta, rotulo));

  const pmrem = new T.PMREMGenerator(render), luzes = []; for (const s of sabores) { await respira(); luzes.push(pmrem.fromScene(estudio(s.luz, s.fundo[1]), 0.015).texture); } pmrem.dispose();
  const ponto = new T.Vector3(), medida = new T.Vector2(), cenaDoVeu = new T.Scene(), veu = new T.Mesh(new T.PlaneGeometry(9, 3), new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor })); cenaDoVeu.add(veu);
  let aspecto = 1, atual = -1, par = '', perdida = false; const mista = new T.Color(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); perdida = true; canvas.dispatchEvent(new CustomEvent('perdida', { bubbles: true })); });
  const api = {
    get perdida() { return perdida; }, render, cena, camera, ALTURA,
    /** Outra garrafa igual, fechada, com a mesma forma e os mesmos materiais: muda de sabor junto com a principal. */
    copia() { const c = eixo.clone(true), fora = []; c.traverse(o => { if (o.name === 'aberta') fora.push(o); }); for (const o of fora) o.removeFromParent(); return c; },
    /** Mostra ou esconde a garrafa principal. */
    mostrar(sim) { peca.visible = sim; },
    medir(L, A) { aspecto = L / A; render.setPixelRatio(Math.min(devicePixelRatio, L < 800 ? 2 : 1.75, Math.sqrt(4.2e6 / (L * A)))); render.setSize(L, A, false); camera.aspect = aspecto; camera.updateProjectionMatrix(); },
    sabor(i) { if (i === atual) return; atual = i; const s = sabores[i]; corpo.color.set(s.corpo); tampa.color.set(s.tampa); rotulo.map = rotulos[i]; cena.environment = luzes[i]; for (const b of borda) b.color.set(s.luz); vestir(i); vestir(i, true); outro.corte.value = 0; outro.mapaB.value = rotulos[i]; outro.corB.value.set(s.corpo); par = ''; },
    entre(a, b, k, sentido = 1) {
      if (k <= 0 || k >= 1) return api.sabor(k <= 0 ? a : b); if (par !== `${a}>${b}`) { api.sabor(a); par = `${a}>${b}`; atual = -1; outro.mapaB.value = rotulos[b]; outro.corB.value.set(sabores[b].corpo); vestir(b, true); }
      outro.corte.value = k * 2 * Math.PI; outro.sentido.value = sentido; cena.environment = luzes[k < 0.5 ? a : b]; for (const l of borda) l.color.set(sabores[a].luz).lerp(mista.set(sabores[b].luz), k);
    },
    por({ x, y, alt, giro = 0, tomba = 0, inclina = 0, estica = 1, perto = 0 }) { const f = 1 - perto / camera.position.z; peca.position.set((x - 0.5) * aspecto * f, (0.5 - y) * f, perto); const e = alt / ALTURA * f, g = 1 / Math.sqrt(estica); peca.scale.set(e * g, e * estica, e * g); peca.rotation.set(inclina, 0, tomba, 'ZXY'); eixo.rotation.y = giro; },
    /** A tampa fora do lugar, em alturas de garrafa. Sem nada, ela volta a fechar. */
    tampa({ sobe = 0, lado = 0, gira = 0, tomba = 0, inclina = 0 } = {}) { rosca.position.set(lado * ALTURA, MEIO + sobe * ALTURA, 0); rosca.rotation.set(inclina, gira, tomba, 'ZXY'); forro.visible = gargalo.visible = sobe > 0.0005; },
    /** Onde está a boca da garrafa, de 0 a 1 da tela. */
    boca() { eixo.updateWorldMatrix(true, false); ponto.set(0, BOCA, 0).applyMatrix4(eixo.matrixWorld).project(camera); return { x: ponto.x / 2 + 0.5, y: 0.5 - ponto.y / 2 }; },
    /** limpa: false desenha por cima do que já está na tela | corta: abaixo desta altura, de 0 a 1 da tela, a garrafa não aparece (ela está dentro da água) */
    desenhar({ limpa = true, corta = 1 } = {}) {
      if (perdida) return; if (limpa && corta >= 1) return render.render(cena, camera); render.autoClear = limpa; if (!limpa) render.clearDepth(); const { x, y } = render.getSize(medida); if (corta < 1) { render.setScissorTest(true); render.setScissor(0, y * (1 - corta), x, y * corta); }
      render.render(cena, camera); render.autoClear = true; if (corta < 1) render.setScissorTest(false);
    },
    limpar() { if (!perdida) render.clear(); },
    /** O que já está desenhado fica com esta opacidade: é como uma cena em 3D some e deixa ver a página. */
    esmaecer(k) { if (perdida || k >= 1) return; veu.material.opacity = k; render.autoClear = false; render.render(cenaDoVeu, camera); render.autoClear = true; },
    aquecer(i) { api.sabor(i); render.initTexture(rotulos[i]); if (peles[i]) render.initTexture(peles[i]); api.desenhar(); },
  };
  api.sabor(0); await respira(); await render.compileAsync(cena, camera); api.tampa(); return api; // compila sem travar a página
}
