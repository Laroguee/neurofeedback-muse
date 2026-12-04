/* Cuadro de progresión · muñequito de pesas  (Proyecto 4 → dashboard de P3)
 *
 * Dentro del cuadro "Focused!" muestra a un muñequito levantando pesas. Cuántos platos levanta
 * indica cómo será la PRÓXIMA sesión: más platos = más difícil ("SUBIR EL PESO"), menos platos =
 * más fácil ("BAJAR EL PESO"). El peso de hoy son 3 platos por lado.
 *
 * Los datos los deja Proyecto 4 en Supabase (tabla progresion_sesion). El dashboard los lee con la
 * función pública leer_progresion_p3(p_sesion_id), que devuelve solo lo necesario para el dibujo:
 *   { sesion_id, estado: 'ok'|'por_definir'|'referencia'|'pendiente',
 *     direccion: 'subir'|'bajar'|'mantener'|null, dificultad_pct, platos_hoy, platos_proxima, generado_en }
 *
 * Uso (lo llama app.js desde updateThrivingBadge):
 *   ProgresionPesas.actualizar(sesionIdDeLaNube | null, (id) => <promesa con el JSON de arriba>)
 * Con null (sesión local, sin id en la nube) o ante un error, se oculta y queda la ilustración original.
 */
(function () {
  'use strict';
    const BASE = 3, MAX = 6;                       // platos por lado: peso de hoy y máximo dibujable
  const ALTO = [70, 64, 58, 52, 46, 40];         // alto de cada plato (de dentro hacia fuera)
  const NS = "http://www.w3.org/2000/svg";

  const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };

  /* Brazo de dos huesos: codo hacia afuera */
  function codo(S, H, L, lado) {
    const dx = H.x - S.x, dy = H.y - S.y, d0 = Math.hypot(dx, dy), d = Math.min(d0, 2 * L - .01);
    const h = Math.sqrt(L * L - (d / 2) ** 2), mx = S.x + dx / 2, my = S.y + dy / 2, nx = -dy / d0, ny = dx / d0;
    const a = { x: mx + nx * h, y: my + ny * h }, b = { x: mx - nx * h, y: my - ny * h };
    return (a.x * lado > b.x * lado) ? a : b;
  }

  function construirSVG(contenedor, nextPlatos) {
    const svg = el("svg", { viewBox: "-150 0 300 270", role: "img" });
    const desc = el("title", {}, svg);
    const defs = el("defs", {}, svg);
    const grad = (id, tipo, stops, attrs) => { const g = el(tipo, Object.assign({ id }, attrs), defs); stops.forEach(([o, c, op]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": op == null ? 1 : op }, g)); };
    grad("ppGlow", "radialGradient", [[0, "#38bdf8", .28], [1, "#38bdf8", 0]], { cx: .5, cy: .5, r: .5 });
    grad("ppCapa", "linearGradient", [[0, "#ef4444"], [1, "#991b1b"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad("ppCamisa", "linearGradient", [[0, "#38bdf8"], [1, "#0369a1"]], { x1: 0, y1: 0, x2: 1, y2: 1 });
    grad("ppShort", "linearGradient", [[0, "#1d4ed8"], [1, "#172554"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad("ppBase", "linearGradient", [[0, "#6b7ea3"], [1, "#35435f"]], { x1: 0, y1: 0, x2: 1, y2: 0 });
    grad("ppMas", "linearGradient", [[0, "#bae6fd"], [.5, "#38bdf8"], [1, "#0284c7"]], { x1: 0, y1: 0, x2: 1, y2: 0 });
    grad("ppBarra", "linearGradient", [[0, "#f1f5f9"], [.5, "#94a3b8"], [1, "#64748b"]], { x1: 0, y1: 0, x2: 0, y2: 1 });

    const PIEL = "#f2b48c", PIEL_SOMBRA = "#d98f62", TINTA = "#0a1224";
    el("circle", { cx: 0, cy: 138, r: 112, fill: "url(#ppGlow)" }, svg);                               // resplandor
    el("ellipse", { cx: 0, cy: 258, rx: 62, ry: 5.5, fill: "#000", opacity: .35 }, svg);              // sombra en el suelo

    // capa que ondea
    const capa = el("g", { class: "pp-capa" }, svg);
    el("path", { d: "M-25 110 Q-52 170 -42 218 Q-21 202 0 218 Q21 202 42 218 Q52 170 25 110 Z", fill: "url(#ppCapa)", stroke: TINTA, "stroke-width": 2.5, "stroke-linejoin": "round" }, capa);
    el("path", { d: "M-8 120 Q-20 170 -14 208 M8 120 Q20 170 14 208", stroke: "#fff", "stroke-opacity": .18, "stroke-width": 2.5, fill: "none", "stroke-linecap": "round" }, capa);

    // piernas (piel con contorno) y tenis
    const miembro = (a, grosor) => { const g = el("g", {}, svg); const o = el("polyline", { stroke: TINTA, "stroke-width": grosor + 4.5, "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" }, g); const p = el("polyline", { stroke: PIEL, "stroke-width": grosor, "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" }, g); return [o, p]; };
    [[-1, "-10,196 -15,246"], [1, "10,196 15,246"]].forEach(([l, pts]) => { const [o, p] = miembro(null, 10); o.setAttribute("points", pts); p.setAttribute("points", pts); });
    [-1, 1].forEach(l => {
      const x = l * 15, q = v => x + l * v;                       // l = -1 espeja el tenis hacia afuera
      el("path", { d: `M${q(-8)} 244 L${q(6)} 244 Q${q(15)} 246 ${q(15)} 252 L${q(15)} 255 L${q(-10)} 255 Q${q(-11)} 247 ${q(-8)} 244 Z`, fill: "#f8fapp", stroke: TINTA, "stroke-width": 2.5, "stroke-linejoin": "round" }, svg);
      el("rect", { x: Math.min(q(-10), q(15)), y: 252.5, width: 25, height: 3, rx: 1.5, fill: "#38bdf8" }, svg);
    });

    // torso: camiseta de tirantes con rayo
    el("rect", { x: -5.5, y: 96, width: 11, height: 12, rx: 4, fill: PIEL_SOMBRA, stroke: TINTA, "stroke-width": 2.5 }, svg);                  // cuello
    el("path", { d: "M-28 114 Q-30 102 -17 101 L17 101 Q30 102 28 114 L20 192 Q0 198 -20 192 Z", fill: "url(#ppCamisa)", stroke: TINTA, "stroke-width": 3, "stroke-linejoin": "round" }, svg);
    el("path", { d: "M-7 101 Q0 112 7 101", fill: PIEL_SOMBRA, stroke: TINTA, "stroke-width": 2 }, svg);                                           // escote
    el("circle", { cx: 0, cy: 144, r: 12, fill: "#082f49", opacity: .55 }, svg);
    el("path", { d: "M2.5 133 L-5.5 146 L-0.5 146 L-3 156 L6 142 L1 142 Z", fill: "#fde047", stroke: "#facc15", "stroke-width": .8, "stroke-linejoin": "round" }, svg); // rayo
    // short
    el("path", { d: "M-21 186 L21 186 L26 222 L5 222 L0 205 L-5 222 L-26 222 Z", fill: "url(#ppShort)", stroke: TINTA, "stroke-width": 3, "stroke-linejoin": "round" }, svg);
    el("rect", { x: -21, y: 186, width: 42, height: 6, rx: 2, fill: "#facc15", stroke: TINTA, "stroke-width": 1.5 }, svg);                           // cinturilla

    // brazos y manos (se animan)
    const brazos = [-1, 1].map(() => miembro(null, 9));
    const manos = [-1, 1].map(() => { const g = el("g", {}, svg); el("circle", { r: 8, fill: PIEL, stroke: TINTA, "stroke-width": 3 }, g); return g; });

    // cabeza
    const cab = el("g", {}, svg);
    el("path", { d: "M-19 80 Q-23 58 -6 56 Q0 48 6 56 Q23 58 19 80 Q10 70 0 71 Q-10 70 -19 80 Z", fill: "#1e293b", stroke: TINTA, "stroke-width": 2.5, "stroke-linejoin": "round" }, cab);   // pelo
    el("ellipse", { cx: -19, cy: 88, rx: 3.5, ry: 5, fill: PIEL, stroke: TINTA, "stroke-width": 2.2 }, cab);
    el("ellipse", { cx: 19, cy: 88, rx: 3.5, ry: 5, fill: PIEL, stroke: TINTA, "stroke-width": 2.2 }, cab);
    el("path", { d: "M-18 80 Q-19 68 0 68 Q19 68 18 80 L17 96 Q0 108 -17 96 Z", fill: PIEL, stroke: TINTA, "stroke-width": 3, "stroke-linejoin": "round" }, cab);
    el("path", { d: "M-18.5 75 L18.5 75 L18 81 L-18 81 Z", fill: "#ef4444", stroke: TINTA, "stroke-width": 2 }, cab);                               // cinta
    el("path", { d: "M18 76 L30 72 M18 79 L31 80", stroke: "#ef4444", "stroke-width": 3.5, "stroke-linecap": "round" }, cab);
    el("circle", { cx: -10, cy: 93, r: 3, fill: "#fb7185", opacity: .45 }, cab);
    el("circle", { cx: 10, cy: 93, r: 3, fill: "#fb7185", opacity: .45 }, cab);
    const cara = el("g", {}, cab);
    const gota = el("path", { d: "M24 70 Q28 77 24 80 Q20 77 24 70 Z", fill: "#7dd3pp", stroke: "#0284c7", "stroke-width": 1, class: "pp-gota", style: "display:none" }, cab);

    // barra y platos (se mueven juntos)
    const barra = el("g", {}, svg);
    el("rect", { x: -144, y: -3.5, width: 288, height: 7, rx: 3.5, fill: "url(#ppBarra)", stroke: TINTA, "stroke-width": 1.5 }, barra);
    for (const lado of [-1, 1]) {
      for (let i = 0; i < MAX; i++) {
        let estado = null;
        if (i < Math.min(BASE, nextPlatos)) estado = "hoy";
        else if (nextPlatos > BASE && i >= BASE && i < nextPlatos) estado = "mas";
        else if (nextPlatos < BASE && i >= nextPlatos && i < BASE) estado = "menos";
        if (!estado) continue;
        const w = 9, x = 58 + i * (w + 2), h = ALTO[i], rx = lado === 1 ? x : -x - w;
        const g = el("g", {}, barra);
        const p = el("rect", { x: rx, y: -h / 2, width: w, height: h, rx: 3 }, g);
        if (estado === "hoy") { p.setAttribute("fill", "url(#ppBase)"); p.setAttribute("stroke", TINTA); p.setAttribute("stroke-width", 1.6); }
        if (estado === "mas") { p.setAttribute("fill", "url(#ppMas)"); p.setAttribute("stroke", "#e0f2fe"); p.setAttribute("stroke-width", 1.4); g.style.filter = "drop-shadow(0 0 5px rgba(56,189,248,.85))"; }
        if (estado === "menos") { p.setAttribute("fill", "none"); p.setAttribute("stroke", "#94a3b8"); p.setAttribute("stroke-width", 1.5); p.setAttribute("stroke-dasharray", "3 3"); }
        if (estado !== "menos") el("rect", { x: rx + 1.8, y: -h / 2 + 4, width: 1.8, height: h - 8, rx: .9, fill: "#fff", opacity: .38 }, g);   // brillo
      }
      el("rect", { x: lado === 1 ? 49 : -57, y: -8.5, width: 8, height: 17, rx: 2.5, fill: "url(#ppBarra)", stroke: TINTA, "stroke-width": 1.6 }, barra);   // collarín
    }
    contenedor.appendChild(svg);

    // expresiones: subir = concentrado y sudando, bajar = sonrisa grande, resto = sonrisa tranquila
    function expresion(cls) {
      cara.innerHTML = "";
      const ojo = (x, mirada) => { const g = el("g", {}, cara); el("ellipse", { cx: x, cy: 88, rx: 4.2, ry: cls === "subir" ? 4.4 : 5.2, fill: "#fff", stroke: TINTA, "stroke-width": 1.6 }, g); el("circle", { cx: x + mirada, cy: 88, r: 2.4, fill: TINTA }, g); };
      ojo(-8, 0); ojo(8, 0);
      const ceja = cls === "subir" ? ["M-13 80 L-4 84", "M13 80 L4 84"] : ["M-12.5 80 Q-8 77.5 -4 80", "M12.5 80 Q8 77.5 4 80"];
      ceja.forEach(d => el("path", { d, stroke: TINTA, "stroke-width": 2.6, "stroke-linecap": "round", fill: "none" }, cara));
      if (cls === "bajar") { el("path", { d: "M-7 97 Q0 108 7 97 Z", fill: "#7f1d1d", stroke: TINTA, "stroke-width": 1.8, "stroke-linejoin": "round" }, cara); el("path", { d: "M-4.5 98 Q0 101 4.5 98", fill: "#fff" }, cara); }
      else if (cls === "subir") el("path", { d: "M-7 99 L7 99 M-4 96.5 L-4 101.5 M0 96.5 L0 101.5 M4 96.5 L4 101.5", stroke: TINTA, "stroke-width": 1.8, "stroke-linecap": "round", fill: "none" }, cara);
      else el("path", { d: "M-6 98 Q0 103 6 98", stroke: TINTA, "stroke-width": 2.2, "stroke-linecap": "round", fill: "none" }, cara);
      gota.style.display = cls === "subir" ? "" : "none";
    }

    // pose: p = 0 (barra a la cadera) … 1 (barra sobre la cabeza)
    function pose(p, esfuerzo) {
      const yBarra = 168 - 126 * p, temblor = esfuerzo * Math.sin(p * 60) * (p > .85 ? 1.4 : 0);
      barra.setAttribute("transform", `translate(0 ${yBarra + temblor})`);
      [-1, 1].forEach((lado, i) => {
        const S = { x: 25 * lado, y: 119 }, H = { x: 40 * lado, y: yBarra + temblor }, E = codo(S, H, 44, lado);
        const pts = `${S.x},${S.y} ${E.x},${E.y} ${H.x},${H.y}`;
        brazos[i][0].setAttribute("points", pts); brazos[i][1].setAttribute("points", pts);
        manos[i].setAttribute("transform", `translate(${H.x} ${H.y})`);
      });
      cab.setAttribute("transform", `translate(0 ${-3 * p})`);
    }
    return { svg, desc, expresion, pose };
  }

  /* ------------------------------------------------------------ textos y estados */

  const GRADOS = { 1: 'un poco', 2: '', 3: 'mucho' };

  function validar(d) {
    if (!d || typeof d !== 'object') return null;
    const estado = d.estado;
    if (!['ok', 'por_definir', 'referencia', 'pendiente'].includes(estado)) return null;
    if (estado !== 'ok') return { estado };
    const platos = Math.max(0, Math.min(MAX, Math.round(Number(d.platos_proxima))));
    if (!Number.isFinite(platos) || !['subir', 'bajar', 'mantener'].includes(d.direccion)) return null;
    return { estado, direccion: d.direccion, platos, pct: Math.abs(Number(d.dificultad_pct) || 0) };
  }

  /* Qué se dibuja y qué se dice según los datos (función pura, fácil de probar). */
  function vista(d) {
    if (d.estado === 'pendiente') {
      return { cls: 'neutro', txt: 'CALCULANDO…', platos: BASE, pose: 'reposo', cara: 'neutro',
               det: 'Estamos preparando la recomendación de tu próxima sesión.' };
    }
    if (d.estado === 'por_definir') {
      return { cls: 'neutro', txt: 'AJUSTE POR DEFINIR', platos: BASE, pose: 'arriba', cara: 'neutro',
               det: 'Tu entrenador definirá cómo será tu próxima sesión.' };
    }
    if (d.estado === 'referencia') {
      return { cls: 'neutro', txt: 'SESIÓN MUY CORTA', platos: BASE, pose: 'arriba', cara: 'neutro',
               det: 'Esta sesión fue muy corta para calcular el ajuste: tu próxima sesión mantiene el mismo peso.' };
    }
    const paso = Math.max(1, Math.min(3, Math.abs(d.platos - BASE)));
    const pct = Math.round(d.pct);
    if (d.direccion === 'subir') {
      return { cls: 'subir', txt: '▲ SUBIR EL PESO', platos: d.platos, pose: 'arriba', cara: 'subir',
               det: `Tu próxima sesión será ${GRADOS[paso] ? GRADOS[paso] + ' ' : ''}más exigente (≈ ${pct} % más difícil en promedio).` };
    }
    if (d.direccion === 'bajar') {
      return { cls: 'bajar', txt: '▼ BAJAR EL PESO', platos: d.platos, pose: 'arriba', cara: 'bajar',
               det: `Tu próxima sesión será ${GRADOS[paso] ? GRADOS[paso] + ' ' : ''}más suave (≈ ${pct} % más fácil en promedio).` };
    }
    return { cls: 'mantener', txt: '● MANTENER EL PESO', platos: BASE, pose: 'arriba', cara: 'neutro',
             det: 'Tu próxima sesión tendrá una exigencia muy parecida a la de hoy.' };
  }

  /* ------------------------------------------------------------ pintado */

  let contador = 0;            // descarta respuestas viejas si el usuario cambia de sesión rápido
  let ultimo = { id: null, firma: null };
  let raf = 0;

  function nodos() {
    return { raiz: document.getElementById('progresion-pesas'),
             viejo: document.querySelector('#thriving-illustration > svg') };
  }

  function ocultar() {
    cancelAnimationFrame(raf);
    clearTimeout(sondeo.timer);
    const n = nodos();
    if (n.raiz) { n.raiz.hidden = true; n.raiz.innerHTML = ''; }
    if (n.viejo) n.viejo.style.display = '';       // vuelve la ilustración original
    ultimo = { id: null, firma: null };
  }

  function pintar(sesionId, datos) {
    const n = nodos();
    if (!n.raiz) return;
    const v = vista(datos);
    const firma = JSON.stringify([v.cls, v.txt, v.platos, v.det]);
    if (ultimo.id === sesionId && ultimo.firma === firma && !n.raiz.hidden) return;   // sin cambios: no reiniciar
    ultimo = { id: sesionId, firma };

    n.raiz.innerHTML = '';
    const escena = document.createElement('div');
    escena.className = 'pp-escena';
    n.raiz.appendChild(escena);
    const s = construirSVG(escena, v.platos);
    s.desc.textContent = `Muñequito levantando ${v.platos} platos por lado. ${v.det}`;
    s.expresion(v.cara);

    const leyenda = document.createElement('div');
    leyenda.className = 'pp-leyenda';
    leyenda.innerHTML = '<span class="pp-ley pp-ley-hoy"><i></i>peso de hoy</span>' +
      (v.platos > BASE ? '<span class="pp-ley pp-ley-mas"><i></i>se añade</span>' : '') +
      (v.platos < BASE ? '<span class="pp-ley pp-ley-menos"><i></i>se quita</span>' : '');
    n.raiz.appendChild(leyenda);

    const pastilla = document.createElement('div');
    pastilla.className = `pp-pastilla pp-${v.cls}`;
    pastilla.textContent = v.txt;
    n.raiz.appendChild(pastilla);

    const detalle = document.createElement('p');
    detalle.className = 'pp-detalle';
    detalle.textContent = v.det;
    n.raiz.appendChild(detalle);

    n.raiz.hidden = false;
    if (n.viejo) n.viejo.style.display = 'none';

    const esfuerzo = Math.max(0, v.platos - BASE);
    const quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meta = v.pose === 'reposo' ? 0.3 : 1;
    const levantar = () => {
      cancelAnimationFrame(raf);
      if (quieto) { s.pose(meta, 0); return; }
      const dur = 1300 + 280 * v.platos, t0 = performance.now();      // más platos → levanta más despacio
      const paso = (t) => {
        const x = Math.min(1, (t - t0) / dur), p = (1 - Math.pow(1 - x, 3)) * meta;
        s.pose(p, esfuerzo);
        if (x < 1) raf = requestAnimationFrame(paso); else s.pose(meta, 0);
      };
      s.pose(0, 0);
      raf = requestAnimationFrame(paso);
    };
    s.svg.addEventListener('click', levantar);
    levantar();
  }

  /* ------------------------------------------------------------ API */

  // app.js repinta el cuadro varias veces por sesión: se reutiliza la misma consulta unos segundos.
  let lectura = { id: null, t: 0, promesa: null };
  const VIGENCIA_MS = 15000;

  // Mientras P4 calcula (estado 'pendiente' → "CALCULANDO…") se vuelve a preguntar cada ESPERA_MS, sin refrescar
  // la página. La ingesta tarda ~1-2 min tras subir la sesión; se deja de preguntar a los ~5 min.
  const ESPERA_MS = 4000, MAX_ESPERAS = 75;
  let sondeo = { id: null, n: 0, timer: 0 };

  function seguirEsperando(id, leer, token) {
    if (sondeo.id !== id) sondeo = { id, n: 0, timer: 0 };
    clearTimeout(sondeo.timer);
    if (sondeo.n >= MAX_ESPERAS) return;
    sondeo.timer = setTimeout(() => {
      if (token !== contador) return;              // ya hay una llamada más nueva (que sigue esperando por su cuenta)
      sondeo.n += 1;
      lectura = { id: null, t: 0, promesa: null }; // no reutilizar la respuesta 'pendiente'
      actualizar(id, leer);
    }, ESPERA_MS);
  }

  function actualizar(sesionId, leer) {
    const token = ++contador;
    if (!sesionId || typeof leer !== 'function') { ocultar(); return; }
    const id = String(sesionId);
    if (!(lectura.id === id && lectura.promesa && Date.now() - lectura.t < VIGENCIA_MS)) {
      const promesa = Promise.resolve().then(() => leer(id));
      lectura = { id, t: Date.now(), promesa };
      promesa.catch(() => { if (lectura.promesa === promesa) lectura = { id: null, t: 0, promesa: null }; });
    }
    lectura.promesa
      .then((respuesta) => {
        if (token !== contador) return;
        const datos = validar(respuesta);
        if (!datos) { ocultar(); return; }
        pintar(String(sesionId), datos);
        if (datos.estado === 'pendiente') seguirEsperando(id, leer, token);
        else clearTimeout(sondeo.timer);
      })
      .catch((err) => {
        if (token !== contador) return;
        console.warn('[Progresión] No se pudo leer la progresión de la sesión', sesionId, err);
        ocultar();
      });
  }

  window.ProgresionPesas = { actualizar, ocultar, _validar: validar, _vista: vista };
})();
