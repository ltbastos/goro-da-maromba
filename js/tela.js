// Duas ajudas das cenas 4 a 9.
/** Mostra ou esconde um pedaço da página. Só escreve quando muda. alvo: tem links, então continua alcançável pelo teclado mesmo invisível */
export function ver(el, op, alvo = false) {
  op = op < 0.004 ? 0 : op > 0.996 ? 1 : +op.toFixed(3); if (el.op === op) return; el.op = op; el.style.opacity = op; if (!alvo) el.style.visibility = op ? 'visible' : 'hidden'; el.style.pointerEvents = op > 0.6 ? 'auto' : 'none';
}
/** Copia x, y e altura de uma pose para outra, no meio do caminho. */
export function levar(pose, a, b, k, kx = k, ka = k) { pose.x = a.x + (b.x - a.x) * kx; pose.y = a.y + (b.y - a.y) * k; pose.alt = a.alt + (b.alt - a.alt) * ka; }
