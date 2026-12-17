// Lógica pura del Cuarenta para 2 jugadores (1 contra 1) o 4 (parejas). Sin DOM para poder probarla con node (prueba.js).
// Jugadores 0..n-1 en orden de turno; el equipo de j es j % 2 (con 4: 0 y 2 contra 1 y 3). Puntos y cartón van por equipo.
const PALOS = ['♠', '♥', '♦', '♣'];
const nombre = v => ({ 1: 'A', 8: 'J', 9: 'Q', 10: 'K' })[v] || String(v);
// Cartón como se cuenta en la mesa: pasado el 19 se sigue desde el 6 (20 cartas = 6, 21 = 7…)
// y si la cuenta termina en impar se suma uno más (21 cartas = 8 puntos).
const puntosCarton = n => n >= 20 ? 2 * Math.ceil((n - 14) / 2) : 0;
// Clásico: ronda 4 y en 38 el cartón no cuenta. Todo 2: ronda 2 y desde 30 el cartón no cuenta.
// En 38 solo se sale con caída: la limpia y la ronda ya no suman (el cartón tampoco, ver sinCarton).
const SOLO_CAIDA = 38;
const REGLAS = { clasico: { ronda: 4, sinCarton: 38 }, todo2: { ronda: 2, sinCarton: 30 } };

function barajar(rnd) {
  const m = [];
  for (const p of PALOS) for (let v = 1; v <= 10; v++) m.push({ v, p }); // 8,9,10 = J,Q,K
  for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
  return m;
}

// Todas las formas de levantar con esta carta: igual valor y cada suma distinta de dos cartas (solo A-7),
// cada una seguida de su escalera ascendente. La primera es la de igual valor si la hay.
function opciones(carta, mesa, preferida) {
  const bases = [];
  const igual = preferida && preferida.v === carta.v && mesa.includes(preferida) ? preferida : mesa.find(c => c.v === carta.v);
  if (igual) bases.push([igual]);
  if (carta.v <= 7)
    for (let i = 0; i < mesa.length; i++)
      for (let j = i + 1; j < mesa.length; j++) {
        const [x, y] = [mesa[i].v, mesa[j].v].sort((p, q) => p - q);
        if (x + y === carta.v && !bases.some(b => b.length === 2 && Math.min(b[0].v, b[1].v) === x)) bases.push([mesa[i], mesa[j]]);
      }
  return bases.map(base => {
    const tomadas = [...base];
    for (let v = carta.v + 1; v <= 10; v++) {
      const c = mesa.find(x => x.v === v && !tomadas.includes(x));
      if (!c) break;
      tomadas.push(c);
    }
    return tomadas;
  });
}

// Lo que levanta por defecto (la primera forma).
const captura = (carta, mesa, preferida) => opciones(carta, mesa, preferida)[0] || [];

// rot: en línea cada navegador se ve como jugador 0; rot es su asiento y gira quién reparte para que todos vean el mismo reparto.
function nuevaPartida(rnd = Math.random, modo = 'clasico', n = 2, rot = 0) {
  const st = {
    rnd, n, reglas: REGLAS[modo] || REGLAS.clasico,
    nombres: n === 4 ? ['Tú', 'Rival 1', 'Compañero', 'Rival 2'] : ['Tú', 'PC'],
    equipos: n === 4 ? ['Nosotros', 'Ellos'] : ['Tú', 'PC'],
    pts: [0, 0], carton: [0, 0], mazo: [], mesa: [], manos: Array.from({ length: n }, () => []),
    ultima: null, turno: 0, repartidor: 0, fin: null, log: [], rondas: [], rondaPend: {}
  };
  // Sorteo como en la mesa: cada uno saca una carta, la más alta (K) reparte; si empatan, vuelven a sacar los empatados.
  // Se sortea por asiento global con rnd para que en línea todos vean lo mismo; sorteo[r][j] es la carta del jugador j (local).
  let quedan = [...Array(n).keys()];
  st.sorteo = [];
  while (quedan.length > 1) {
    const m = barajar(rnd), ronda = Array(n).fill(null);
    quedan.forEach((g, k) => { ronda[((g - rot) % n + n) % n] = m[k]; });
    st.sorteo.push(ronda);
    const max = Math.max(...quedan.map(g => ronda[((g - rot) % n + n) % n].v));
    quedan = quedan.filter(g => ronda[((g - rot) % n + n) % n].v === max);
  }
  const rep = ((quedan[0] - rot) % n + n) % n;
  st.repartidor = (rep - 1 + n) % n; // nuevoMazo pasa el reparto al siguiente
  st.log.push(`Sorteo: ${st.nombres[rep]} saca la carta más alta y reparte; corta ${st.nombres[(rep - 1 + n) % n]}`);
  nuevoMazo(st);
  return st;
}

// La carta que dejó el rival justo antes (para la caída), o null.
const ultimaRival = (st, j) => st.ultima && st.ultima.j % 2 !== j % 2 ? st.ultima.carta : null;

function sumar(st, j, n, motivo, quien = st.nombres[j]) {
  if (st.fin !== null) return;
  const eq = j % 2;
  st.pts[eq] = Math.min(40, st.pts[eq] + n);
  st.log.push(`${quien}: ${motivo} +${n}`);
  if (st.pts[eq] >= 40) { st.fin = eq; st.log.push(eq === 0 ? (st.n === 4 ? '¡Ganamos!' : '¡Ganaste!') : `¡${st.equipos[eq]} ${st.n === 4 ? 'ganan' : 'gana'}!`); }
}

function nuevoMazo(st) {
  st.mazo = barajar(st.rnd); st.mesa = []; st.carton = [0, 0]; st.ultima = null; st.vistos = {}; st.repartos = 0; // vistos: cartas lanzadas por número
  st.repartidor = (st.repartidor + 1) % st.n;
  st.log.push(`Mazo nuevo, reparte ${st.nombres[st.repartidor]}`);
  repartir(st);
}

function repartir(st) {
  st.repartos++;
  st.ultima = null; // ronda nueva: la última carta de la ronda anterior ya no da caída
  const mano = (st.repartidor + 1) % st.n;
  for (let k = 0; k < st.n; k++) {
    const j = (mano + k) % st.n;
    st.manos[j] = st.mazo.splice(0, 5);
    const cuenta = {};
    for (const c of st.manos[j]) cuenta[c.v] = (cuenta[c.v] || 0) + 1;
    const r = Object.keys(cuenta).find(v => cuenta[v] >= 3);
    if (r && cuenta[r] === 4) { st.cuatroIguales = j; sumar(st, j, 40 - st.pts[j % 2], `Cuatro ${nombre(+r)} (gana)`); } // 4 iguales: gana la partida
    else if (r && st.pts[j % 2] >= SOLO_CAIDA) st.log.push(`${st.nombres[j]}: ronda de ${nombre(+r)} no cuenta, en ${st.pts[j % 2]} solo se sale con caída`);
    else if (r) st.rondaPend[j] = +r; // como en la mesa: hay que reclamarla en el primer turno o se pierde (ver cantarRonda)
  }
  st.turno = mano;
}

function finDeMazo(st) {
  // La interfaz usa esto para mostrar el conteo del cartón carta por carta.
  st.ultimoCarton = [...st.carton]; st.cartonPuntos = [0, 0]; st.mazosTerminados = (st.mazosTerminados || 0) + 1;
  for (const eq of [0, 1]) {
    const n = st.carton[eq], p = puntosCarton(n);
    if (p && st.pts[eq] >= st.reglas.sinCarton) st.log.push(`${st.equipos[eq]}: en ${st.pts[eq]} el cartón (${n}) no cuenta`);
    else if (p) { const antes = st.pts[eq]; sumar(st, eq, p, `Cartón de ${n} cartas`, st.equipos[eq]); st.cartonPuntos[eq] = st.pts[eq] - antes; } // lo que de verdad sumó (tope 40); jugadores 0 y 1 son de equipos distintos
  }
  if (st.fin === null) nuevoMazo(st);
}

// Si quien reparte no parte (no corta) el mazo, la pareja rival gana 2 (en 38 tampoco cuenta: solo se sale con caída).
function noParte(st) {
  const r = (st.repartidor + 1) % st.n, eq = r % 2;
  if (st.pts[eq] >= SOLO_CAIDA) st.log.push(`${st.nombres[st.repartidor]} no partió; en ${st.pts[eq]} no cuenta para ${st.equipos[eq]}`);
  else sumar(st, r, 2, `${st.nombres[st.repartidor]} no partió el mazo`, st.equipos[eq]);
}

// El jugador j dice "¡ronda!" en su turno, antes de lanzar su primera carta del reparto.
function cantarRonda(st, j) {
  const v = st.rondaPend[j];
  if (v === undefined) return false;
  delete st.rondaPend[j];
  if (st.pts[j % 2] >= SOLO_CAIDA) st.log.push(`${st.nombres[j]}: ronda de ${nombre(v)} no cuenta, en ${st.pts[j % 2]} solo se sale con caída`);
  else { st.rondas.push(j); sumar(st, j, st.reglas.ronda, `Ronda de ${nombre(v)}`); }
  return true;
}

// eleccion: las cartas que el jugador decidió levantar (una de opciones()); sin ella, la forma por defecto.
function jugar(st, j, idx, eleccion) {
  if (st.rondaPend[j] !== undefined) { st.log.push(`${st.nombres[j]}: se olvidó de reclamar la ronda, la pierde`); delete st.rondaPend[j]; }
  const carta = st.manos[j].splice(idx, 1)[0];
  st.vistos[carta.v] = (st.vistos[carta.v] || 0) + 1;
  const ult = ultimaRival(st, j);
  const tomadas = eleccion || captura(carta, st.mesa, ult);
  const jugada = { j, carta, tomadas, caida: false, limpia: false };
  if (tomadas.length) {
    st.mesa = st.mesa.filter(c => !tomadas.includes(c));
    st.carton[j % 2] += tomadas.length + 1;
    jugada.caida = ult !== null && ult.v === carta.v && tomadas.includes(ult); // por suma o escalera no es caída
    jugada.limpia = st.mesa.length === 0;
    if (jugada.caida) sumar(st, j, 2, `Caída con ${nombre(carta.v)}`);
    if (jugada.limpia && st.pts[j % 2] >= SOLO_CAIDA) { if (st.fin === null) st.log.push(`${st.nombres[j]}: limpia no cuenta, en ${st.pts[j % 2]} solo se sale con caída`); }
    else if (jugada.limpia) sumar(st, j, 2, 'Limpia');
    st.ultima = null;
  } else {
    st.mesa.push(carta);
    st.ultima = { carta, j };
  }
  st.turno = (j + 1) % st.n;
  if (st.fin === null && st.manos.every(m => !m.length)) st.mazo.length ? repartir(st) : finDeMazo(st); // se juega todo el mazo: 4 rondas con 2 jugadores, 2 con 4
  return jugada;
}

// La forma de levantar que más conviene: caída, luego limpia, luego más cartas.
function mejorOpcion(st, j, carta) {
  const ult = ultimaRival(st, j);
  let mejor = [], max = -1;
  for (const t of opciones(carta, st.mesa, ult)) {
    const s = t.length + (ult && ult.v === carta.v && t.includes(ult) ? 100 : 0) + (t.length === st.mesa.length ? 50 : 0);
    if (s > max) { max = s; mejor = t; }
  }
  return mejor;
}

// shortcut: la IA solo mira su jugada inmediata; mejorarla simulando la respuesta del rival.
function elegir(st, j) {
  const ult = ultimaRival(st, j);
  const mano = st.manos[j];
  let mejor = 0, max = -Infinity;
  mano.forEach((carta, i) => {
    const t = mejorOpcion(st, j, carta);
    const s = t.length
      ? 10 * (t.length + 1) + (ult && ult.v === carta.v ? 100 : 0) + (t.length === st.mesa.length ? 50 : 0)
      : -carta.v / 10 - (mano.filter(c => c.v === carta.v).length > 1 ? 0 : 5); // bota repetidas: menos riesgo de caída
    if (s > max) { max = s; mejor = i; }
  });
  return mejor;
}

// Probabilidad de que otro jugador (por defecto el siguiente, siempre rival) tenga al menos una carta de esos números,
// contando solo las que aún no se ven: ni lanzadas en este mazo ni en mi mano.
function probTiene(st, j, numeros, otro = (j + 1) % st.n) {
  const h = st.manos[otro].length, mano = st.manos[j];
  const quedan = v => Math.max(0, 4 - (st.vistos[v] || 0) - mano.filter(c => c.v === v).length);
  let total = 0;
  for (let v = 1; v <= 10; v++) total += quedan(v);
  let buenas = 0;
  for (const v of new Set(numeros)) buenas += quedan(v);
  if (!h || !buenas) return 0;
  let ninguna = 1;
  for (let i = 0; i < h; i++) ninguna *= Math.max(0, total - buenas - i) / (total - i);
  return 1 - ninguna;
}

// "Avispado": por cada carta y cada forma de levantar suma lo que gana (caída, limpia, cartón)
// y resta lo que arriesga: que el rival le caiga a la carta botada o se lleve la mesa limpia.
function jugadaSabia(st, j) {
  const ult = ultimaRival(st, j), eq = j % 2;
  // El cartón vale menos cerca del final: en sinCarton ya no cuenta, ni el mío ni el del rival.
  const miCarton = st.pts[eq] >= st.reglas.sinCarton ? 0 : 0.15, suCarton = st.pts[1 - eq] >= st.reglas.sinCarton ? 0 : 0.15;
  const miLimpia = st.pts[eq] >= SOLO_CAIDA ? 0 : 2, suLimpia = st.pts[1 - eq] >= SOLO_CAIDA ? 0 : 2;
  let mejor = [0, []], max = -Infinity;
  st.manos[j].forEach((carta, i) => {
    const ops = opciones(carta, st.mesa, ult);
    for (const t of ops.length ? ops : [[]]) {
      const queda = st.mesa.filter(c => !t.includes(c));
      let s = 0;
      if (t.length) {
        if (ult && ult.v === carta.v && t.includes(ult)) s += 2;
        if (!queda.length) s += miLimpia;
        s += (t.length + 1) * miCarton; // cartón: unos 2 puntos por cada 14 cartas
      } else queda.push(carta);
      if (queda.length) {
        const limpian = [];
        for (let v = 1; v <= 10; v++) if (opciones({ v }, queda).some(o => o.length === queda.length)) limpian.push(v);
        s -= suLimpia * probTiene(st, j, limpian);
        if (!t.length) s -= 2 * probTiene(st, j, [carta.v]); // caída sobre la carta que boto
        // Lo que el rival se llevaría para su cartón: la mejor captura que le dejo, por la chance de tener esa carta.
        let lleva = 0;
        for (let v = 1; v <= 10; v++) { const o = opciones({ v }, queda); if (o.length) lleva = Math.max(lleva, (Math.max(...o.map(x => x.length)) + 1) * probTiene(st, j, [v])); }
        s -= lleva * suCarton;
        if (st.n === 4) s += ayuda(st, j, queda, limpian, miCarton, miLimpia);
      }
      if (s > max) { max = s; mejor = [i, t]; }
    }
  });
  return mejor;
}

// Con 4 jugadores, después del rival juega mi compañero: lo que le dejo en la mesa para él.
// Conteo: probabilidad de que el compañero tenga la carta que levanta, por la de que el rival
// no se lo lleve antes (no tenga esa misma carta).
function ayuda(st, j, queda, limpian, miCarton, miLimpia) {
  const comp = (j + 2) % st.n;
  let s = miLimpia * probTiene(st, j, limpian, comp) * (1 - probTiene(st, j, limpian)); // limpia para el compañero
  let lleva = 0;
  for (let v = 1; v <= 10; v++) {
    const o = opciones({ v }, queda);
    if (o.length) lleva = Math.max(lleva, (Math.max(...o.map(x => x.length)) + 1) * probTiene(st, j, [v], comp) * (1 - probTiene(st, j, [v])));
  }
  return s + lleva * miCarton;
}

// "Mushpo": casi siempre lanza cualquier carta; a veces sí ve la buena jugada.
function jugadaFacil(st, j) {
  const mano = st.manos[j];
  const i = Math.random() < .35 ? elegir(st, j) : Math.floor(Math.random() * mano.length); // no st.rnd: en línea ese azar es solo del mazo y debe ser igual en todos
  return [i, captura(mano[i], st.mesa, ultimaRival(st, j))];
}

// Nivel de la PC: 'facil' (Mushpo), 'medio' (Entrenadito te veo) o 'dificil' (Avispado).
// Devuelve [índice de la carta, cartas que levanta].
function decidir(st, j, nivel = 'medio') {
  if (nivel === 'facil') return jugadaFacil(st, j);
  if (nivel === 'dificil') return jugadaSabia(st, j);
  const i = elegir(st, j);
  return [i, mejorOpcion(st, j, st.manos[j][i])];
}

if (typeof module !== 'undefined') module.exports = { captura, opciones, mejorOpcion, puntosCarton, nuevaPartida, jugar, cantarRonda, noParte, elegir, decidir, nombre, finDeMazo, ultimaRival };
