// Ejecutar: node prueba.js
const assert = require('assert');
const J = require('./juego.js');
const c = (v, p = '♠') => ({ v, p });
const vs = t => t.map(x => x.v);

assert.deepStrictEqual(vs(J.captura(c(5, '♥'), [c(5), c(6), c(7), c(9)])), [5, 6, 7]); // igual + escalera
assert.deepStrictEqual(vs(J.captura(c(5), [c(2), c(3), c(6), c(1)])), [2, 3, 6]);     // suma + escalera
assert.deepStrictEqual(J.captura(c(8), [c(3), c(5)]), []);                             // J no suma
assert.deepStrictEqual(vs(J.captura(c(7), [c(7, '♥'), c(8)])), [7, 8]);               // 7 sigue con J
assert.equal(J.puntosCarton(19), 0);
assert.equal(J.puntosCarton(20), 6);
assert.equal(J.puntosCarton(21), 8); // cuenta 7, impar: uno más
assert.equal(J.puntosCarton(23), 10);
assert.equal(J.puntosCarton(24), 10);

// caída + limpia = 4
const st = J.nuevaPartida(() => 0.5);
st.mesa = [c(4)]; st.ultima = { carta: st.mesa[0], j: 1 }; st.manos = [[c(4, '♥')], [c(9)]]; st.pts = [0, 0]; st.fin = null;
const r = J.jugar(st, 0, 0);
assert(r.caida && r.limpia);
assert.equal(st.pts[0], 4);

// levantar la última del rival por suma es limpia, no caída
const s2 = J.nuevaPartida(() => 0.5);
s2.mesa = [c(2), c(5)]; s2.ultima = { carta: s2.mesa[1], j: 1 }; s2.manos = [[c(7)], [c(9)]]; s2.pts = [0, 0]; s2.fin = null;
const r2 = J.jugar(s2, 0, 0);
assert(!r2.caida && r2.limpia);
assert.equal(s2.pts[0], 2);

// la última carta de la ronda anterior no da caída en la ronda nueva (la limpia sí cuenta)
const s3 = J.nuevaPartida(() => 0.5);
s3.mesa = []; s3.manos = [[], [c(4)]]; s3.mazo = [1, 2, 3, 5, 6, 7, 8, 9, 10, 1].map(v => c(v)); s3.pts = [0, 0]; s3.fin = null; s3.n = 2;
J.jugar(s3, 1, 0); // el rival cierra la ronda botando un 4
s3.manos[0] = [c(4, '♥')];
const r3 = J.jugar(s3, 0, 0);
assert(!r3.caida && r3.limpia);
assert.equal(s3.pts[0], 2);

// En 38 solo se sale con caída: la limpia no suma, la caída sí gana.
const s4 = J.nuevaPartida(() => 0.5);
s4.mesa = [c(2), c(5)]; s4.ultima = { carta: s4.mesa[1], j: 1 }; s4.manos = [[c(7)], [c(9)]]; s4.pts = [38, 0]; s4.fin = null;
assert(J.jugar(s4, 0, 0).limpia);
assert.equal(s4.pts[0], 38); assert.equal(s4.fin, null);
const s5 = J.nuevaPartida(() => 0.5);
s5.mesa = [c(4), c(6)]; s5.ultima = { carta: s5.mesa[0], j: 1 }; s5.manos = [[c(4, '♥')], [c(9)]]; s5.pts = [38, 0]; s5.fin = null;
assert(J.jugar(s5, 0, 0).caida);
assert.equal(s5.pts[0], 40); assert.equal(s5.fin, 0);
// En 38 la ronda tampoco suma.
const s6 = J.nuevaPartida(() => 0.5);
s6.pts = [38, 0]; s6.fin = null; s6.manos = [[], []]; s6.rondas = [];
s6.mazo = [c(3), c(3, '♥'), c(3, '♦'), c(1), c(2), c(4), c(5), c(6), c(7), c(8)];
s6.repartidor = 1; s6.n = 2;
J.jugar(Object.assign(s6, { manos: [[c(9)], []], turno: 0, mesa: [] }), 0, 0);
assert.equal(s6.pts[0], 38); assert.equal(s6.rondas.length, 0);
console.log('OK en 38 solo caída');

// Todo 2: ronda vale 2 y desde 30 el cartón no cuenta; en clásico a 30 sí cuenta.
for (const [modo, esperado] of [['clasico', 4], ['todo2', 2]]) {
  const p = J.nuevaPartida(() => 0.5, modo);
  p.pts = [0, 0]; p.fin = null; p.mesa = [];
  p.mazo = [c(3), c(3, '♥'), c(3, '♦'), c(9), c(10), c(1), c(2), c(4), c(5), c(6)];
  p.manos = [[c(7)], []];
  J.jugar(p, 0, 0); // manos vacías: reparte y quien es mano recibe la ronda de 3
  assert.equal(Math.max(...p.pts), 0, modo); // la ronda no suma hasta reclamarla
  assert(J.cantarRonda(p, p.turno) && !J.cantarRonda(p, p.turno));
  assert.equal(Math.max(...p.pts), esperado, modo);
}
{ // si lanza sin reclamar, la pierde
  const p = J.nuevaPartida(() => 0.5);
  p.pts = [0, 0]; p.fin = null; p.mesa = []; p.rondaPend = { 0: 3 }; p.manos = [[c(7), c(9)], [c(1)]];
  J.jugar(p, 0, 0);
  assert(!J.cantarRonda(p, 0)); assert.equal(p.pts[0], 0);
}
console.log('OK reclamar ronda');
{ // quien reparte no parte: 2 para la pareja rival
  const p = J.nuevaPartida(Math.random, 'clasico', 4);
  p.pts = [0, 0]; p.repartidor = 1; J.noParte(p);
  assert.deepStrictEqual(p.pts, [2, 0]);
}
console.log('OK no parte');
for (const [modo, cuenta] of [['clasico', true], ['todo2', false]]) {
  const p = J.nuevaPartida(() => 0.5, modo);
  p.pts = [30, 0]; p.fin = null; p.carton = [22, 18]; p.mazo = []; p.manos = [[], []];
  J.finDeMazo(p);
  assert.equal(p.pts[0], cuenta ? 38 : 30, modo);
}

// 300 partidas IA contra IA: siempre terminan y no se pierden cartas.
let semilla = 1;
const rnd = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
// 4 jugadores: el compañero no te hace caída (su carta no es "del rival") y reparte 5 a cada uno.
const q = J.nuevaPartida(() => 0.5, 'clasico', 4);
assert.deepStrictEqual(q.manos.map(m => m.length), [5, 5, 5, 5]);
assert.equal(q.mazo.length, 20);
q.ultima = { carta: c(4), j: 2 };
assert.equal(J.ultimaRival(q, 0), null);
assert.equal(J.ultimaRival(q, 1).v, 4);

for (let g = 0; g < 600; g++) {
  const p = J.nuevaPartida(rnd, 'clasico', g % 2 ? 4 : 2);
  let n = 0;
  while (p.fin === null) {
    J.jugar(p, p.turno, J.elegir(p, p.turno));
    const total = p.manos.flat().length + p.mesa.length + p.mazo.length + p.carton[0] + p.carton[1];
    assert.equal(total, 40);
    assert(++n < 5000, 'partida sin fin');
  }
  assert.equal(p.pts[p.fin], 40);
}
console.log('OK');

// Varias formas de levantar: con un 7 y en la mesa 7, 2, 5, 3, 4 y J hay tres opciones (igual, 2+5, 3+4), todas llevan la J.
{
  const m = [c(7, '♥'), c(2), c(5), c(3), c(4), c(8)];
  const ops = J.opciones(c(7), m);
  assert.deepStrictEqual(ops.map(vs), [[7, 8], [2, 5, 8], [3, 4, 8]]);
  const p = J.nuevaPartida(() => 0.5);
  p.pts = [0, 0]; p.fin = null; p.mesa = m; p.ultima = null; p.manos = [[c(7)], [c(9)]];
  const r = J.jugar(p, 0, 0, ops[2]);
  assert.deepStrictEqual(vs(r.tomadas), [3, 4, 8]);
  assert.deepStrictEqual(vs(p.mesa), [7, 2, 5]);
  console.log('OK formas');
}

// 4 iguales al repartir: gana la partida.
{
  const p = J.nuevaPartida(() => 0.5);
  p.pts = [12, 30]; p.fin = null; p.mesa = [];
  p.mazo = [c(6), c(6, '♥'), c(6, '♦'), c(6, '♣'), c(10), c(1), c(2), c(4), c(5), c(9)];
  p.manos = [[c(7)], []];
  J.jugar(p, 0, 0);
  assert.equal(p.fin, p.cuatroIguales % 2);
  assert.equal(p.pts[p.fin], 40);
  console.log('OK cuatro iguales');
}

// 4 iguales en un reparto a mitad de partida (no el primero): 40 inmediato.
{
  const p = J.nuevaPartida(() => 0.5, 'clasico', 4);
  p.pts = [8, 22]; p.fin = null; p.mesa = []; p.repartidor = 3;
  p.mazo = [c(9), c(9, '♥'), c(9, '♦'), c(9, '♣'), c(1), ...Array.from({ length: 15 }, (_, k) => c(1 + k % 7, '♦'))];
  p.manos = [[c(7)], [], [], []];
  J.jugar(p, 0, 0); // se vacían las manos y reparte: el jugador 0 recibe las cuatro Q
  assert.equal(p.cuatroIguales, 0);
  assert.equal(p.fin, 0);
  assert.equal(p.pts[0], 40);
  console.log('OK cuatro iguales a mitad de partida');
}

// Dificultad: cada nivel le gana al de abajo (partidas con semilla fija, siempre da lo mismo).
{
  let s = 11; const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const torneo = (a, b, n = 200) => {
    let gana = 0;
    for (let g = 0; g < n; g++) {
      const p = J.nuevaPartida(r), nivel = j => (j % 2 === g % 2 ? a : b);
      while (p.fin === null) { const [i, t] = J.decidir(p, p.turno, nivel(p.turno)); J.jugar(p, p.turno, i, t); }
      if (p.fin === g % 2) gana++;
    }
    return gana / n;
  };
  const mf = torneo('medio', 'facil'), dm = torneo('dificil', 'medio');
  assert(mf > .75, 'medio debe ganarle a fácil: ' + mf);
  assert(dm > .6, 'difícil debe ganarle a medio: ' + dm);
  console.log(`OK niveles (medio vs fácil ${Math.round(mf * 100)}%, difícil vs medio ${Math.round(dm * 100)}%)`);
}

// En línea: 4 navegadores con la misma semilla, cada uno girado a su asiento, deben ver la misma partida.
{
  const semilla = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (let g = 0; g < 50; g++) {
    const todos = [0, 1, 2, 3].map(s => J.nuevaPartida(semilla(g), 'clasico', 4, s));
    todos.forEach(p => { const u = p.sorteo.at(-1).filter(Boolean), max = Math.max(...u.map(c => c.v)); assert.equal(p.sorteo.at(-1)[p.repartidor].v, max); assert.equal(u.filter(c => c.v === max).length, 1); }); // reparte quien sacó la más alta, sin empate
    const [a] = todos;
    for (let n = 0; a.fin === null && n < 5000; n++) {
      const j = a.turno, [i, t] = J.decidir(a, j, 'medio'), e = t.map(c => a.mesa.indexOf(c)), mano = [...a.manos[j]];
      todos.forEach((p, s) => {
        const l = (j - s + 4) % 4;
        assert.equal(p.turno, l);
        assert.deepStrictEqual(p.manos[l], mano);
        J.jugar(p, l, i, e.map(k => p.mesa[k]));
      });
    }
    todos.forEach((p, s) => assert.deepStrictEqual(s % 2 ? [...p.pts].reverse() : p.pts, a.pts));
  }
  console.log('OK en línea');
}
