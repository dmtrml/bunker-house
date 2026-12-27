/* Стройка на глазах: участок, котлован, бетон, вещи, крыша бункера, земля, свет, фундамент, стены, мебель, крыша дома.
   Работает поверх разреза (srez.js), паузу, шаги и подписи даёт pokaz.js.
   Стены и бетон растут по высоте в программе материалов (uSt), вещи опускаются сверху, здесь двигаются их матрицы. Размеры и порядок это эскиз для ролика. */
const Stroyka = (() => {
  const SHAGI = [
    { n: 'Пустой участок', p: 'Обычная поляна в лесу. Здесь будет дом с бункером', t: 4, c: { az: 26, el: 17, d: 30, t: [8, 0, -.6] } },
    { n: 'Роем котлован', p: 'Глубина больше трёх с половиной метров', t: 6.5, c: { az: 16, el: 26, d: 27, t: [10, -1.5, -1.6] } },
    { n: 'Льём бетон', p: 'Сначала пол, потом стены. Толщина 30 сантиметров', t: 7, c: { az: 4, el: 27, d: 22, t: [10.2, -2, -2.2] } },
    { n: 'Заносим всё для жизни', p: 'Кровати, вода, еда и фильтр для воздуха', t: 9.5, c: { az: -10, el: 24, d: 17.5, t: [11, -3, -2.3] } },
    { n: 'Закрываем бункер', p: 'Бетонная крыша, лестница в дом и шахта запасного выхода', t: 5, c: { az: 8, el: 25, d: 22, t: [10, -2, -1.8] } },
    { n: 'Засыпаем землёй', p: 'Сверху ложатся 75 сантиметров земли и трава', t: 6, c: { az: 18, el: 18, d: 25, t: [9.4, -1.5, -1.6] } },
    { n: 'Включаем свет', p: 'Внизу уже можно жить', t: 5.5, c: { az: 8, el: 9, d: 15.5, t: [11, -3, -2.2] } },
    { n: 'Фундамент дома', p: 'Щебень, утеплитель и бетон с тёплым полом', t: 4.5, c: { az: 14, el: 17, d: 25, t: [7.5, 0, -.4] } },
    { n: 'Стены', p: 'Деревянный каркас, внутри утеплитель', t: 7, c: { az: 24, el: 24, d: 23, t: [6.2, 2, .5] } },
    { n: 'Мебель', p: 'Гостиная, кухня, спальня и детская', t: 8.5, c: { az: 6, el: 33, d: 19.5, t: [5.6, 2.6, .7] } },
    { n: 'Крыша', p: 'Деревянные фермы, утеплитель и металл', t: 6, c: { az: 20, el: 17, d: 25, t: [6.2, 1.5, 1.4] } },
    { n: 'Снаружи обычный дом', p: 'Бункер выдают только люк и трубы', t: 7.5, c: { az: -24, el: 8, d: 27, t: [6.4, 1, 1.2] } },
    { n: 'А под ним бункер', p: 'Дом и бункер готовы', t: 6.5, c: { az: 14, el: 13, d: 25, t: [7.1, -1.5, -.35] } },
  ];

  function start(THREE, W, S) {
    const { G, obsh, HEAD, VS, TOUT } = S.vn, { srU, uOut, R, B, U, rd, hid } = W, uSt = srU.uSt.value, uKo = obsh.uKo.value, Z = Bunker.ZB, rad = Math.PI / 180, SUN = new THREE.Vector3(...Walk.SUN).normalize();
    const { cl, pl } = Pokaz, mix = (a, b, k) => a + (b - a) * k;

    /* ---- яма, куча земли, бетон снаружи ---- */
    const mat = (vid, x = {}) => new THREE.ShaderMaterial({ uniforms: obsh, defines: { VID: vid }, side: THREE.DoubleSide, ...x, vertexShader: VS.replace('void main(){', 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal);'), fragmentShader: HEAD + `varying vec3 vN;
void main(){ if (srez0(vW)) discard; vec3 q = vec3(vW.x, -vW.z, vW.y), n = normalize(vN), c; if (!gl_FrontFacing && VID != 3) n = -n; float dep = -.3 - q.z, lv = max(uKo.x, uKo.y), L = .5 + .8 * max(0., dot(n, vec3(${SUN.toArray().map(v => v.toFixed(4)).join(', ')})));
#if VID == 0
  if (uKo.x > 90. || !kotl(q + vec3(0., 0., .02)) || q.z < uSt.x && (beton(q, 0.) || vozduh(q))) discard; c = grunt(q.xy, max(dep, .34), 0.) * (1. - .3 * smoothstep(0., 3.6, dep)); c *= .72 + .5 * fb(q.xy * 1.7);
#elif VID == 1
  if (uKo.x > 90. || q.z < lv) discard; vec2 p = abs(n.x) > abs(n.z) ? q.yz : q.xz; c = grunt(p, dep, 1.) * (1. - .42 * smoothstep(0., 3.6, dep)) * (.8 + .35 * fb(p * vec2(6., 1.3)));
#elif VID == 2
  c = grunt(q.xy * 1.2 + q.z, 1.3 + 1.4 * fb(q.xy * .8), 0.) * (.7 + .5 * fb(q.xy * 2.3 + q.z));
#elif VID == 5
  // фундамент слоями: щебень, утеплитель плитами, арматура и бетон; каждый слой расходится от террасы к лестнице
  if (q.x < -.33 || q.x > 13.13 || q.y < -.33 || q.y > 7.63 || q.x > 10.3 && q.x < 12.92 && q.y > 3.14 && q.y < 4.16) discard; vec3 f = clamp(vec3(uFu * 3.6, uFu * 3.6 - 1.1, uFu * 3.6 - 2.3), 0., 1.) * 14.6 - .7; float x = q.x + .25 * fb(q.xy * 2.); if (x > f.x) discard;
  vec4 k = kam(q.xy * 16., 1.); c = mix(vec3(.2, .19, .18), vec3(.42, .41, .39), k.y) * (.65 + .5 * k.w);
  if (q.x < f.y) { vec2 e = abs(fract(q.xy / vec2(1.2, .6) + vec2(floor(q.y / .6) * .5, 0.)) - .5) * vec2(1.2, .6); c = vec3(.42, .56, .62) * (.94 + .1 * fb(q.xy * 9.)) * (1. - .5 * smoothstep(.01, .0, min(.6 - e.x, .3 - e.y))); vec2 r = abs(mod(q.xy, .2) - .1); if (q.x < f.y - 1.2) c = mix(c, vec3(.3, .13, .06), step(min(r.x, r.y), .009)); }
  if (x < f.z) c = cBeton(q.xy) * .62;
#else
  if (q.z > uSt.x + .001 || vozduh(q)) discard;
 #if VID == 4
  if (!beton(q, 0.)) discard;
 #endif
  vec2 p = abs(n.y) > .6 ? q.xy : abs(n.x) > abs(n.z) ? q.yz : q.xz; c = cBeton(p) * (abs(n.y) > .6 ? 1. : 1. - .5 * smoothstep(.012, 0., min(mod(p.y, 1.2), mod(p.x, 2.4))) * .5); // швы опалубки
  c *= 1. - .25 * smoothstep(.0, 3.6, dep);
#endif
  gl_FragColor = vec4(c * L, 1.); ${TOUT} }` });
    const ob = new THREE.Group(); ob.visible = false; G.add(ob); const add = (g, m) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; ob.add(x); return x; };
    const dno = add(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2).translate(10, 0, 1.475), mat(0));
    { const m = z => .7 + (z + 3.95) * .28, U4 = z => [[3.3 - m(z), -7.4 - m(z)], [16.7 + m(z), -7.4 - m(z)], [16.7 + m(z), 4.45 + m(z)], [3.3 - m(z), 4.45 + m(z)]], a = U4(-3.95), b = U4(-.302), P = [], V = (q, z) => [q[0], z, -q[1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.push(...V(a[i], -3.95), ...V(b[j], -.302), ...V(a[j], -3.95), ...V(a[i], -3.95), ...V(b[i], -.302), ...V(b[j], -.302)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); add(g, mat(1)); }
    const kucha = (() => { const g = new THREE.CircleGeometry(1, 48, 0, 6.2832).toNonIndexed(), N = 26, P = []; const h = (x, y) => { const r = Math.hypot(x, y), s = Math.sin(x * 5.1 + 1) * Math.cos(y * 4.3) * .09 + Math.sin(x * 11.3 + y * 7.7) * .035; return r >= 1 ? -.03 : (1 - r) ** .9 * (1 + s * 2) - .03; }; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = (a, b) => { const x = a / N * 2 - 1, y = b / N * 2 - 1; return [x, h(x, y), y]; }, A = v(i, j), Bq = v(i + 1, j), C = v(i + 1, j + 1), D = v(i, j + 1); P.push(...A, ...C, ...Bq, ...A, ...D, ...C); } g.deleteAttribute('uv'); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.deleteAttribute('normal'); g.computeVertexNormals(); const m = add(g, mat(2)); m.position.set(22.6, -.3, -2.2); return m; })();
    { // бетон снаружи: коробки комнат, раздутые на толщину стенки, и наклонная лестница
      const g = [], bx = (x0, y0, z0, x1, y1, z1) => g.push(new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0).translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2).toNonIndexed()); for (const q of Srez.POL) bx(q[0] - .3, q[1] - .3, q[2] - .3, q[3] + .3, q[4] + .3, Math.min(q[5] + .35, .05));
      const { Y0, Y1, X0, XB } = Bunker, C = Z + 2.2, lo = x => Math.max(Z, -Math.max(0, x - X0) * .8 - .2) - .3, hi = x => x < 12.785 ? -.02 : Math.min(-.28, (x < 12.9 ? .35 : x < XB ? .35 + (C - .35) * (x - 12.9) / (XB - 12.9) : C) + .3), X = [10.32]; for (let x = 10.5; x < 16.7; x += .2) X.push(x); X.push(16.7); const P = [], V = (x, y, z) => [x, z, -y]; for (let i = 0; i < X.length - 1; i++) { const a = X[i], b = X[i + 1], y0 = Y0 - .3, y1 = Y1 + .3; for (const [p, q, r, s] of [[V(a, y0, lo(a)), V(b, y0, lo(b)), V(b, y0, hi(b)), V(a, y0, hi(a))], [V(b, y1, lo(b)), V(a, y1, lo(a)), V(a, y1, hi(a)), V(b, y1, hi(b))], [V(a, y0, hi(a)), V(b, y0, hi(b)), V(b, y1, hi(b)), V(a, y1, hi(a))]]) P.push(...p, ...q, ...r, ...p, ...r, ...s); }
      { const a = X[0], b = X[X.length - 1], y0 = Y0 - .3, y1 = Y1 + .3; for (const [p, q, r, s] of [[V(a, y1, lo(a)), V(a, y0, lo(a)), V(a, y0, hi(a)), V(a, y1, hi(a))], [V(b, y0, lo(b)), V(b, y1, lo(b)), V(b, y1, hi(b)), V(b, y0, hi(b))]]) P.push(...p, ...q, ...r, ...p, ...r, ...s); }
      const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.computeVertexNormals(); g.push(s); const m = mat(3, { side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 20 }); for (const q of g) add(q, m);
    }
    const fuU = { value: 0 }, plita = add(new THREE.PlaneGeometry(14, 8.4).rotateX(-Math.PI / 2).translate(6.4, 0, -3.65), (() => { const m = mat(5); m.uniforms = { ...obsh, uFu: fuU }; m.fragmentShader = 'uniform float uFu;\n' + m.fragmentShader; return m; })());
    const verh = add(new THREE.PlaneGeometry(16, 14).rotateX(-Math.PI / 2).translate(10.5, 0, 1.4), mat(4, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -10 }));

    /* ---- вещи: каждая знает, когда опускаться ---- */
    const VB = [], VD = [], DB = [], DD = [], ST = [], box = new THREE.Box3(), T = new THREE.Matrix4(), prosto = m => { m.geometry.boundingBox || m.geometry.computeBoundingBox(); return box.copy(m.geometry.boundingBox).applyMatrix4(m.matrix); };
    let gotov = null; const zid = i => Bunker.ZONES[i].id;
    function sobrat() { // порядок: комнаты по очереди, в комнате сначала то, что стоит на полу
      const est = W.K?.()?.all || 0; if (gotov === est) return; gotov = est; for (const a of [VB, VD, DB, DD, ST]) a.length = 0; /* новая комната может догрузиться позже */ const kom = { bma: 0, bwc: .28, bte: .34, bob: .66, bsh: .8 }, gr = new Map(), grp = (k, m, a) => { const b = prosto(m), g = gr.get(k) || { m: [], y: 9, x: 99, a }; g.m.push({ m, b: m.matrix.clone() }); g.y = Math.min(g.y, b.min.y); g.x = Math.min(g.x, b.min.x); gr.set(k, g); };
      for (const m of B.list) { if (m.userData.kind !== 'V') continue; const id = zid(m.userData.room - W.nH); if (m.userData.g || kom[id] === undefined) { (m.userData.g ? DB : ST).push(m); continue; } grp('b' + m.name, m, kom[id]); }
      const K = W.K?.(); if (K?.all) for (const m of K.all) { if (/^(belo|stup|oak|wood|polosy)$/.test(m.userData.mat) && !m.userData.g) continue; if (m.userData.g) { DB.push(m); continue; } grp('k' + m.name.split('|')[0], m, 0); }
      const L = [...gr.values()], po = {}; for (const g of L) (po[g.a] ||= []).push(g); const okna = Object.keys(po).map(Number).sort((a, b) => a - b); okna.forEach((a, i) => { const q = po[a].sort((x, y) => x.y - y.y || x.x - y.x), kon = (okna[i + 1] ?? 1) - .1; q.forEach((g, j) => { g.t0 = a + (kon - a) * j / Math.max(1, q.length); VB.push(g); }); });
      gr.clear(); for (const m of R.list) { if (m.userData.kind !== 'V' || m.userData.skip || m.userData.house && !m.userData.tkan) continue; if (m.parent !== R.root) { DD.push(m); continue; } grp('d' + (m.userData.item ?? m.name), m, 0); }
      const D = [...gr.values()].sort((a, b) => a.x + Math.max(0, a.y) * 5 - b.x - Math.max(0, b.y) * 5); D.forEach((g, j) => { g.t0 = .88 * j / D.length; VD.push(g); });
    }
    const padat = (g, k, H, dl) => { const e = cl((k - g.t0) / dl), y = e < .72 ? H * (1 - (e / .72) ** 2) : e < 1 ? .1 * Math.sin((e - .72) / .28 * Math.PI) : 0; for (const { m, b } of g.m) { m.visible = e > 0 && vis.get(m) !== false; m.userData.vpolete = e < 1; m.matrix.copy(b); if (y) m.matrix.premultiply(T.makeTranslation(0, y, 0)); m.matrixWorldNeedsUpdate = true; } };
    const site = Object.fromEntries(W.S.groups.site.children.map(m => [m.name.split('|')[1], m])), pozzhe = ['pave', 'conc', 'leaf2', 'straw'].map(k => site[k]).filter(Boolean);

    /* ---- состояние в момент t ---- */
    let ten = -1, vis = new Map(), svet = [], tenA = [];
    function sost({ i, k, l, s }) {
      const trava = s(1, 0, .14), ryt = s(1, .03, .95), pol = s(2, 0, .22), stB = s(2, .26, .97), kr1 = s(4, 0, .4), kr2 = s(4, .4, .95), zas = s(5, .04, .72), trB = s(5, .72, .98), fu = s(7, .05, .85), stD = s(8, .03, .93), kr = s(10, .03, .93), uk = s(10, .75, 1);
      uKo.set(trava > 0 && trB < 1 ? mix(-.304, -3.95, ryt) : 99, mix(-3.97, -.303, zas));
      uSt.set(kr1 > 0 ? mix(mix(-1.42, -1.03, kr1), 1.7, kr2) : stB > 0 ? mix(-3.6, -1.42, stB) : mix(-3.97, -3.6, pol), kr > 0 ? mix(2.79, 6.4, kr) : stD > 0 ? mix(.013, 2.79, stD) : mix(-.2995, .013, fu), trava * (1 - trB), kr1 > 0 ? 2 : 1);
      srU.uPol.value = mix(.16, .8, pol * (1 - l(3)) + (i === 3 ? .35 * k : 0)); if (site.gravel) site.gravel.visible = fu > 0;
      dno.position.y = Math.max(uKo.x, uKo.y) + .001; verh.position.y = uSt.x; verh.visible = uSt.x > -3.96 && uSt.x < .1; ob.visible = trB < 1 || fu > 0 && stD <= 0; fuU.value = fu; plita.visible = fu > 0 && stD <= 0; plita.position.y = Math.min(uSt.y, -.006) + .004;
      const ku = Math.cbrt(Math.max(0, ryt - zas)); kucha.visible = ku > .02; kucha.scale.set(4.1 * ku, 2.3 * ku, 4.1 * ku);
      const vb = l(3), vd = l(9); for (const g of VB) padat(g, vb, 5.5, .1); for (const g of VD) padat(g, vd, 7, .12);
      const v2 = (L, x) => { for (const m of L) m.visible = x && vis.get(m) !== false; }; v2(DB, stB >= 1); v2(ST, kr1 >= 1); v2(DD, stD >= 1); if (W.S.groups.glass) W.S.groups.glass.visible = stD > .05;
      for (const m of pozzhe) { m.visible = uk > 0; m.position.y = -.4 * (1 - uk); m.updateMatrix(); }
      // свет: пока нет крыши, вниз светит день, потом темно, потом лампы загораются по одной
      U.forEach((u, j) => { if (u.uK === uOut || j < W.nH) return; const p = { bma: 0, bwc: .14, bte: .26, bob: .4, bsh: .5, bst: .6, btu: .7, bsk: .78 }[zid(j - W.nH)] ?? 0, a = l(6, p + .06, p + .16), mig = a > 0 && a < 1 ? (Math.sin(a * 26) > -.2 ? .8 : .12) : a; u.uK.value = svet[j] * Math.max(mix(.5, .09, Math.max(kr1, zas)), mig); });
      const h = cl((uSt.y + .3) / 8); if (Math.abs(h - ten) > .004 || h !== ten && (h === 0 || h === 1)) { ten = h; hid.visible = h > .02; hid.scale.y = Math.max(.001, h); hid.position.y = -.3 * (1 - h); hid.updateMatrixWorld(); rd.shadowMap.needsUpdate = true; }
      // в конце дом закрывается и снова открывается
      const za = l(11, .02, .4) * (1 - l(12, .02, .5)), q = S.vn.mesto(), A = Math.min(q.a[2], q.b[2]); S.st.a = S.goal.a = mix(A, q.a[0] + .9, pl(za * 1.7)); S.st.b = S.goal.b = mix(q.b[2], 30, (s(8, 0, .3) * (1 - l(12, .02, .6))) ** 1.6);
    }
    function begin() {
      sobrat(); vis = new Map(); W.sc.traverse(m => { if (m.isMesh) vis.set(m, m.visible); }); svet = U.map((u, j) => j < W.nH ? 1 : W.svetZ(j) / 2.5); ten = -1; tenA = []; W.sc.traverse(m => { if (m.castShadow && m !== hid) { tenA.push(m); m.castShadow = false; } });
    }
    function end() {
      uSt.set(9, 9, 0, 0); uKo.set(99, 99); ob.visible = false; for (const g of [...VB, ...VD]) for (const { m, b } of g.m) { m.userData.vpolete = false; m.matrix.copy(b); m.matrixWorldNeedsUpdate = true; } for (const [m, v] of vis) m.visible = v; ob.children.forEach(m => { m.visible = true; }); if (W.S.groups.glass) W.S.groups.glass.visible = true;
      srU.uPol.value = .16; if (site.gravel) site.gravel.visible = true; for (const m of pozzhe) { m.position.y = 0; m.updateMatrix(); } for (const m of tenA) m.castShadow = true; hid.visible = true; hid.scale.y = 1; hid.position.y = 0; hid.updateMatrixWorld(); rd.shadowMap.needsUpdate = true; U.forEach((u, j) => { if (u.uK !== uOut && j >= W.nH) u.uK.value = svet[j]; });
    }
    return Object.assign(Pokaz.start(THREE, W, S).novyi({ SHAGI, klav: 'B', begin, end, sost, metki: (lv, { t, i, NACH }) => lv ? i >= 6 && i !== 11 && t > NACH[6] + 4.5 : i === 9 && t > NACH[10] - 1.2 || t > NACH[12] + 3 }), { VB, VD });
  }
  return { start, SHAGI };
})();
