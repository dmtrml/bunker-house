/* Дом с бункером в разрезе: камера летает вокруг, передняя часть дома и земли убрана, внутри видно комнаты.
   Срезает сама программа материалов (srU и SREZ в progulka.js), здесь камера, закраска срезов, слои земли, подписи и кнопки.
   Две плоскости с одним направлением: одна режет дом, другая землю с бункером. Дом всегда срезан не мельче земли, иначе он повиснет в воздухе.
   Слои стен, пола и потолка взяты из draw.js (PIE). Толщина бетона вокруг бункера и слои грунта это эскиз. Координаты как в house.js. */
const Srez = (() => {
  const Z = Bunker.ZB, HC = 2.2, C = Z + HC, H = h => Z + h;
  /* воздух бункера: коробки x0 y0 z0 x1 y1 z1, лестница отдельно */
  const POL = [[15.1, 1.25, Z, 16.4, 2.75, C], [15.1, -1.45, Z, 16.4, .96, C], [13.1, -5, Z, 16.4, -1.7, C], [7.2, -5, Z, 12.85, -2.98, C], [8.48, -2.98, Z, 12.85, -1.7, C], [7.2, -2.9, Z, 8.4, -1.7, C],
    [15.35, 2.75, Z, 16.15, 3.16, H(1.88)], [15.35, .96, Z, 16.15, 1.25, H(1.88)], [15.35, -1.7, Z, 16.15, -1.45, H(1.88)], [12.85, -3.1, Z, 13.1, -2.3, H(1.9)], [8.4, -2.72, Z, 8.48, -2.02, H(1.95)],
    [6.8, -4.6, H(.05), 7.2, -3.9, H(1.25)], [3.6, -4.7, Z, 6.8, -3.8, H(1.3)], [3.6, -6.2, Z, 4.5, -4.7, H(1.3)], [3.6, -7.1, Z, 4.5, -6.2, .1]];
  const { Y0, Y1, X0, XB } = Bunker, F = v => v.toFixed(4);
  /* стороны: куда смотрит срез. a дом, b земля: [снаружи, вглубь, обычно], числа вдоль направления на зрителя */
  const SIDES = [
    { n: [0, 1], a: [.6, -7.5, -.34], b: [5.6, -4.3, 4.68] },
    { n: [1, 0], a: [13.4, .3, 12.79], b: [17, 3.4, 16.3] },
    { n: [0, -1], a: [7.9, .3, 4.09], b: [4.8, -7.3, 4.1] },
    { n: [-1, 0], a: [.6, -12.7, -4.05], b: [-3.2, -16.3, -4.05] },
  ];
  const VIDY = [
    { id: 'dom', n: 'Дом и бункер', side: 0, az: 14, el: 13, d: 25, t: [7.1, -1.5, -.35] },
    { id: 'shlyuz', n: 'Вход и шлюз', side: 1, az: 78, el: 12, d: 19, t: [14.5, -.4, -1.1] },
    { id: 'lest', n: 'Лестница', side: 2, az: 163, el: 14, d: 17, t: [11.6, 3.6, -.5] },
    { id: 'zapas', n: 'Запасной выход', side: 3, az: 285, el: 15, d: 15, t: [4.4, -4.4, -1.1] },
    { id: 'planb', n: 'Бункер сверху', h: H(1.86), az: 0, el: 66, d: 21, t: [9.6, -2.1, -2.6] },
    { id: 'pland', n: 'Дом сверху', h: 1.42, az: 0, el: 62, d: 20, t: [5, 3.2, .3] },
  ];

  const NW = House.V.A.walls.length, GL = `
uniform vec4 uWl[${NW}]; uniform vec3 uP0[${POL.length}], uP1[${POL.length}];
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 57.31)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
float fb(vec2 p){ return vn(p) * .5 + vn(p * 2.03 + 7.1) * .27 + vn(p * 4.1 + 3.3) * .15 + vn(p * 8.3 + 1.7) * .08; }
// котлован для стройки: внизу шире бункера на 0,7 м, стенки наклонные; uKo: до какой глубины вырыт и до какой засыпан
uniform vec2 uKo; bool kotl(vec3 q){ float m = .7 + (q.z + 3.95) * .28; return q.x > 3.3 - m && q.x < 16.7 + m && q.y > -7.4 - m && q.y < 4.45 + m; }
// камешки: x близость к середине камня, y его номер, zw наклон поверхности
vec4 kam(vec2 p, float dens){ vec2 i = floor(p), f = fract(p); vec4 r = vec4(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), o = h2(i + g); float id = h1(i + g + 19.7); if (id > dens) continue; vec2 e = g + o * .7 + .15 - f; float a = id * 40., R = .2 + .24 * h1(i + g + 5.3); e = vec2(e.x * cos(a) - e.y * sin(a), e.x * sin(a) + e.y * cos(a)); e.y *= 1.45; float q = 1. - length(e) / R; if (q > r.x) r = vec4(q, id / dens, -e / R); } return r; }
bool vstairs(vec3 q){ return q.y > ${F(Y0)} && q.y < ${F(Y1)} && q.x > 10.62 && q.x < 16.4; }
float stPol(float x){ return x < ${F(X0)} ? 0. : max(${F(Z)}, -(floor((x - ${F(X0)}) / .25) + 1.) * .2); }
float stVerh(float x){ return x < 12.785 ? 2.78 : x < 12.9 ? .35 : x < ${F(XB)} ? mix(.35, ${F(C)}, (x - 12.9) / ${F(XB - 12.9)}) : ${F(C)}; }
bool vozduh(vec3 q){ for (int i = 0; i < ${POL.length}; i++) if (all(greaterThan(q, uP0[i])) && all(lessThan(q, uP1[i]))) return true; return vstairs(q) && q.z > stPol(q.x) && q.z < stVerh(q.x); }
bool beton(vec3 q, float e){
  if (q.z > -.3) { float s = .22 - e; if (q.x > 3.6 - s && q.x < 4.5 + s && q.y > -7.1 - s && q.y < -6.2 + s && q.z < .1 - e) return true; float top = q.x < 13.44 ? .62 : mix(.62, -.24, q.x - 13.44); if (q.x > 13.12 && q.x < 14.44 - e && q.y > 2.85 + e && q.y < 4.45 - e && q.z < top - e) return true; }
  if (q.z < -.02 - e) { float w = .3 - e, x = clamp(q.x, 10.62, 16.4); if (q.x > 10.62 - w && q.x < 16.4 + w && q.y > ${F(Y0)} - w && q.y < ${F(Y1)} + w) { float lo = max(${F(Z)}, -max(0., x - ${F(X0)}) * .8 - .2) - w, hi = (x < 12.785 ? 9. : stVerh(x) + w); if (q.z > lo && q.z < hi) return true; } }
  for (int i = 0; i < ${POL.length}; i++) if (q.z < -.3 - e && all(greaterThan(q, uP0[i] - .3 + e)) && all(lessThan(q, uP1[i] + vec3(.3, .3, .35) - e))) return true; return false; }
// расстояние до воздуха и вдоль чего идёт стенка
vec2 doStenki(vec3 q, vec2 p){ float d = 9.; float along = 0.; for (int i = 0; i < ${POL.length}; i++) { vec3 e = max(max(uP0[i] - q, q - uP1[i]), 0.); float l = length(e); if (l < d) { d = l; along = e.z > max(e.x, e.y) ? p.x : (uGor > .5 ? (e.x > e.y ? p.y : p.x) : p.y); } } return vec2(d, along); }
vec3 cBeton(vec2 p){ vec4 k = kam(p * 26., .62); float n = fb(p * 9.); vec3 c = vec3(.40, .385, .355) * (.82 + .36 * n); return mix(c, mix(vec3(.22, .21, .2), vec3(.5, .46, .4), k.y) * (.75 + .4 * k.x), smoothstep(.0, .18, k.x) * .75); }
vec3 cVata(vec2 p){ float w = sin(p.y * 90. + 6. * fb(p * 14.)) * .5 + .5; return vec3(.62, .43, .17) * (.72 + .3 * w + .2 * vn(p * 60.)); }
vec3 cDoska(vec2 p){ return vec3(.42, .24, .11) * (.75 + .4 * vn(vec2(p.x * 40., p.y * 5.))); }
// земля в разрезе: p место на картинке среза, dep глубина от травы, ver 1 для отвесного среза с корнями
vec3 grunt(vec2 p, float dep, float ver){
    float n = fb(p * 1.1), m = fb(p * vec2(2.2, 7.)), g = vn(p * 34.), w = dep + (n - .5) * .34; vec4 k = kam(p * 2.9, .13), k2 = kam(p * 9.5 + 3.7, .22); vec3 c;
    vec3 a = vec3(.046, .028, .016), s1 = vec3(.20, .108, .052), s2 = vec3(.34, .205, .098), s3 = vec3(.20, .135, .092);
    c = mix(a, s1, smoothstep(.20, .46, w)); c = mix(c, s2, smoothstep(1.3, 2.1, w)); c = mix(c, s3, smoothstep(4.2, 5.2, w)); c *= .66 + .5 * m + .2 * g;
    if (dep > .3) { vec3 st = mix(vec3(.17, .16, .15), vec3(.42, .37, .30), k.y); float e = smoothstep(.0, .12, k.x); c = mix(c * mix(1., .6, smoothstep(-.0, .02, k.x)), st * (.62 + .6 * clamp(k.z * -.3 + k.w * .75 + .5, 0., 1.)) * (.85 + .3 * g), e); }
    if (dep > .12) c = mix(c, mix(vec3(.2, .18, .16), vec3(.44, .38, .30), k2.y) * (.7 + .5 * clamp(k2.w + .5, 0., 1.)), smoothstep(.05, .2, k2.x) * .8);
    if (dep < .55 && ver > .5) { float r = abs(vn(vec2(p.x * 5.5, p.y * 1.4 + 4.)) - .5); c = mix(c, vec3(.17, .11, .06), (1. - smoothstep(.0, .022, r)) * (1. - smoothstep(.12, .55, dep)) * .8); c = mix(c, vec3(.035, .06, .014), 1. - smoothstep(.015, .06, dep + (g - .5) * .05)); }
    return c; }
`;

  function start(THREE, W, o = {}) {
    const { sc, rd, cv, R, B, S, uOut, uEx, uTM, srU } = W, v = House.V.A, D = Draw, t = House.WALL.mo, L = v.L, WW = House.W, rad = Math.PI / 180, cam = new THREE.PerspectiveCamera(34, 1, 1.2, 900), G = new THREE.Group(); G.visible = false; G.matrixAutoUpdate = false;
    const uP0 = { value: POL.map(q => new THREE.Vector3(q[0], q[1], q[2])) }, uP1 = { value: POL.map(q => new THREE.Vector3(q[3], q[4], q[5])) }, uSv = { value: 1 }, uGor = { value: 0 }, walls = v.walls.map(w => new THREE.Vector4(...w)), obsh = { ...srU, uWl: { value: walls }, uTM, uEx, uK: uOut, uP0, uP1, uSv, uGor, uKo: { value: new THREE.Vector2(99, 99) } };
    const HEAD = W.TONE + W.SREZ + 'uniform float uK, uSv, uGor; varying vec3 vW;\n' + GL, TOUT = 'gl_FragColor.rgb *= uK; if (uTM > .5) gl_FragColor.rgb = film(gl_FragColor.rgb);', VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

    /* ---- земля и бетон на плоскости среза ---- */
    const zem = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: obsh, vertexShader: VS, fragmentShader: HEAD + `void main(){
  if (vW.y > uSh + .01 || vdome(vW)) discard; vec3 q = vec3(vW.x, -vW.z, vW.y); bool sb = uSt.w > .5; float zB = sb ? uSt.x : 99., zF = sb ? mix(-.47, 0., clamp((uSt.y + .295) / .307, 0., 1.)) : 99.; if (q.z < zB && vozduh(q)) discard;
  bool b = q.z < zB && beton(q, 0.), f = q.z < zF && q.x > -.32 && q.x < 13.13 && q.y > -.32 && q.y < 7.62; if (f ? q.z > -.012 : (!b && q.z > -.3)) discard; if (sb && !b && !f && q.z > uKo.x && q.z > uKo.y && kotl(q)) discard;
  vec2 p = uGor > .5 ? q.xy : vec2(dot(vW.xz, vec2(uSr.y, -uSr.x)), q.z); vec3 c; float dep = -.3 - q.z;
  if (b) { c = cBeton(p); if (!beton(q, .018) && q.z < -.35) c = vec3(.03, .03, .032); vec2 s = doStenki(q, p); float y = mod(s.y, .2) - .1; for (int i = 0; i < 2; i++) { float r = length(vec2(s.x - (i == 0 ? .055 : .245), y)); c = mix(c, vec3(.13, .075, .05), 1. - smoothstep(.010, .015, r)); } }
  else if (f && q.z > -.46) { if (q.z > -.112) { c = cBeton(p); float y = mod(p.x, .2) - .1; c = mix(c, vec3(.55, .12, .06), 1. - smoothstep(.011, .015, length(vec2(y, q.z + .06)))); } else if (q.z > -.262) { vec4 k = kam(p * 60., 1.); c = vec3(.30, .47, .58) * (.86 + .2 * k.x); if (mod(q.z + .262, .05) < .004) c *= .7; } else { vec4 k = kam(p * 17., .95); c = mix(vec3(.30, .23, .15), mix(vec3(.24, .23, .22), vec3(.46, .42, .37), k.y), smoothstep(0., .15, k.x)) * (.7 + .5 * k.x); } }
  else {
    c = grunt(p, dep, uGor > .5 ? 0. : 1.);
    c *= exp(-max(0., dep - 4.6) * .3); if (uGor > .5) { c *= 1. - .55 * smoothstep(9., 24., length(q.xy - vec2(9., 0.))); vec2 e = max(vec2(-.35) - q.xy, q.xy - vec2(13.15, 7.65)); float s = abs(max(e.x, e.y) + .06), l = s < .06 && mod(q.x + q.y, .5) < .32 ? .75 : 0.; for (int i = 0; i < ${NW}; i++) { vec4 r = uWl[i]; if (q.x > r.x && q.x < r.z && q.y > r.y && q.y < r.w) l = max(l, .3); } c = mix(c, vec3(.62, .60, .54), l); }
  }
  gl_FragColor = vec4(c * uSv, 1.); ${TOUT} }` });
    const pv = new THREE.Mesh(new THREE.PlaneGeometry(240, 46).translate(0, -22, 0), zem), ph = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), zem); for (const m of [pv, ph]) { m.frustumCulled = false; G.add(m); }

    /* ---- чердак: утеплитель и фермы, видны только на срезе ---- */
    const zr = D.ridge(v, t), tn = D.tan(v), m0 = WW / 2, plain = (p, k = '1.') => { const x = new THREE.MeshStandardMaterial(p); x.onBeforeCompile = s => { s.uniforms.uK = uOut; s.fragmentShader = 'uniform float uK;\n' + s.fragmentShader.replace('#include <output_fragment>', 'outgoingLight = (outgoingLight + diffuseColor.rgb * uPol * 2.) * uK * uTo * ' + k + ';\n#include <output_fragment>'); W.tone(s); }; x.customProgramCacheKey = () => 'srez' + k; return x; };
    const solid = polys => { const P = []; for (const [x0, x1, q] of polys) { const n = q.length, V = (x, i) => [x, q[i % n][1], -q[i % n][0]]; for (let i = 1; i < n - 1; i++) { P.push(...V(x1, 0), ...V(x1, i), ...V(x1, i + 1), ...V(x0, 0), ...V(x0, i + 1), ...V(x0, i)); } for (let i = 0; i < n; i++) P.push(...V(x0, i), ...V(x0, i + 1), ...V(x1, i + 1), ...V(x0, i), ...V(x1, i + 1), ...V(x1, i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
    const verh = y => zr - Math.abs(y - m0) * tn, tx = -t - v.terrace.d, fer = []; for (const k of [-1, 1]) { const e = m0 + k * (m0 + t - .02), q = [[e, verh(e) - .126], [m0, zr - .126], [m0, zr - .101], [e, verh(e) - .101]]; fer.push([tx + .04, L + t - .05, k > 0 ? q.reverse() : q]); }
    for (let x = -3.35; x < L; x += 1.2) { if (x < -t) fer.push([x, x + .045, [[-t + .05, 2.9], [WW + t - .05, 2.9], [WW + t - .05, 3.02], [-t + .05, 3.02]]]); for (const k of [-1, 1]) { const e = m0 + k * (m0 + t - .06), q = [[e, verh(e) - .27], [m0, zr - .27], [m0, zr - .13], [e, verh(e) - .13]]; fer.push([x, x + .045, k > 0 ? q.reverse() : q]); } for (const [y0, z0, y1, z1] of [[m0, 3.0, m0, zr - .2], [m0, 3.05, m0 - 1.9, verh(m0 - 1.9) - .2], [m0, 3.05, m0 + 1.9, verh(m0 + 1.9) - .2], [m0 - 1.9, 3.0, m0 - 1.9, verh(m0 - 1.9) - .2], [m0 + 1.9, 3.0, m0 + 1.9, verh(m0 + 1.9) - .2]]) { const l = Math.hypot(y1 - y0, z1 - z0), a = -(z1 - z0) / l * .045, c = (y1 - y0) / l * .045; fer.push([x + .002, x + .043, [[y0 - a, z0 - c], [y1 - a, z1 - c], [y1 + a, z1 + c], [y0 + a, z0 + c]]]); } }
    const vata = new THREE.Mesh(solid([[0, L, [[0, 2.831], [WW, 2.831], [WW, 3.13], [0, 3.13]]]]), plain({ color: '#c9a45c', roughness: 1 })), ferm = new THREE.Mesh(solid(fer), plain({ color: '#c39a66', roughness: .8 }, 'exp(-max(0., (uSr.z < 25. ? uSr.z - dot(vSr.xz, uSr.xy) : uSh - vSr.y)) * .55)')); for (const m of [vata, ferm]) { m.receiveShadow = true; G.add(m); }

    /* ---- закраска срезов: где видно изнанку цельного предмета, там был материал ---- */
    const KAP = {}, kap = (k, c, nr) => KAP[k + (c || '') + (nr ? 'n' : '')] ||= new THREE.ShaderMaterial({ side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -24, uniforms: { ...obsh, uC: { value: new THREE.Color(...(c || [1, 1, 1])) }, uB: { value: nr ? 2 : k === 'b' ? 1 : 0 } }, defines: { VID: { c: 0, sloi: 1, vata: 2, doska: 3, beton: 4, b: 0 }[k] }, vertexShader: VS, fragmentShader: HEAD + `uniform vec3 uC; uniform float uB;\nvoid main(){
  if (srezan(vW)) discard; bool nr = uB > 1.5; if (nr && uSt.w > .5 && vW.y > uSt.x) discard; if ((uB < .5 || nr) && (${W.dyra('vW')})) discard; float vys = uSt.w < .5 || uSt.w > 2.5 || uB == 1. ? uSh : min(uSh, nr ? uSt.x : uSt.y); vec3 o = cameraPosition, d = vW - o; float e = dot(d.xz, uSr.xy), a = (uSr.z - dot(o.xz, uSr.xy)) / e, z = (uSr.w - dot(o.xz, uSr.xy)) / e, h = (vys - o.y) / d.y, tt = 0.; vec3 P = o + d * a; tt = a > 0. && a < 1. && vdome(P + vec3(uSr.x, 0., uSr.y) * -.01) ? a : z; if (tt < 0. || tt > 1.) tt = 0.; if (h > 0. && h < 1.) tt = max(tt, h); if (tt <= 0.) { if (uSt.w < 2.5 || uB > .5 || vW.y < .02 || vW.x > uUd || !vdome(vW)) discard; gl_FragColor = vec4(vec3(.02, .015, .012) * uSv, 1.); ${TOUT} return; } P = o + d * tt; if (uSt.w > 2.5 && uB < .5 && vdome(P) && stroit(P)) { gl_FragColor = vec4(vec3(.02, .015, .012) * uSv, 1.); ${TOUT} return; } // над обломком стены среза нет, видно её нутро
  vec2 p = uGor > .5 ? vec2(P.x, -P.z) : vec2(dot(P.xz, vec2(uSr.y, -uSr.x)), P.y); vec3 c = uC; float x = P.x, y = -P.z;
#if VID == 1
  float s = max(max(-x, x - ${F(L)}), max(-y, y - ${F(WW)})), al = max(-x, x - ${F(L)}) > max(-y, y - ${F(WW)}) ? y : x; bool st = mod(al + .02, .6) < .045; c = vec3(.66, .64, .6);
  if (s > .0005) { c = s < .014 ? vec3(.7, .69, .66) : s < .064 ? cVata(p.yx) : s < .264 ? (st ? cDoska(p) : cVata(p)) : s < .277 ? vec3(.40, .23, .10) : vec3(.05, .05, .055); }
  else for (int i = 0; i < ${walls.length}; i++) { vec4 w = uWl[i]; if (x < w.x || y < w.y || x > w.z || y > w.w) continue; bool gz = w.z - w.x > w.w - w.y; float g = gz ? min(y - w.y, w.w - y) : min(x - w.x, w.z - x); c = g < .0135 ? vec3(.7, .69, .66) : mod((gz ? x : y) + .02, .6) < .045 ? cDoska(p) : cVata(p) * 1.05; break; }
#elif VID == 2
  c = cVata(p);
#elif VID == 3
  c = cDoska(p);
#elif VID == 4
  c = cBeton(p);
#endif
  if (uB < .5 && vdome(P)) c *= mix(vec3(1.), min(uTd * 1.15, vec3(3.)), uVe * .75); if (uB == 1.) c *= uTb; gl_FragColor = vec4(c * uSv, 1.); ${TOUT} }` });
    const vidy = { paint: ['sloi'], conc: ['beton'], larch: ['doska'], larch2: ['doska'], deck: ['doska'], wood: ['doska'], oak: ['doska'], metal: ['c', [.05, .055, .06]], roof: ['c', [.045, .05, .055]], trim: ['c', [.03, .033, .036]], black: ['c', [.02, .02, .02]] }, kapy = [];
    const nakl = (m, k, c, nr) => { const x = new THREE.Mesh(m.geometry, kap(k, c, nr)); x.matrixAutoUpdate = false; x.userData.ot = m; G.add(x); kapy.push(x); }, pix = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), lin = q => (q / 255) ** 2.2, srd = new Map();
    // цвет среза: средний цвет самой вещи
    const sred = i => { if (!srd.has(i)) { let r = [.45, .45, .45]; try { pix.clearRect(0, 0, 1, 1); pix.drawImage(i, 0, 0, 1, 1); const d = pix.getImageData(0, 0, 1, 1).data; if (d[3] > 200) r = [lin(d[0]), lin(d[1]), lin(d[2])]; } catch (e) { /* нет картинки, берём средний серый */ } srd.set(i, r); } return srd.get(i); }, tsvet = m => { const c = m.color, s = m.map ? sred(m.map.image) : [1, 1, 1]; return [c.r * s[0], c.g * s[1], c.b * s[2]].map(q => +Math.max(.012, Math.min(.55, q * .72)).toFixed(2)); };
    for (const g of ['shell', 'ceil', 'roof']) for (const m of S.groups[g].children) { const q = vidy[m.name.split('|')[1]] || ['c', [.62, .61, .58]]; if (S.M[m.name.split('|')[1]]?.side !== THREE.DoubleSide) nakl(m, ...q); }
    nakl(vata, 'vata'); nakl(ferm, 'doska'); for (const m of R.list) if (m.userData.house) { const q = vidy[m.userData.mat] || ['c', [.62, .61, .58]]; if (!/paint|oak|tile|conc|ceil|sage|clay|blue|mural|glass|curt|duv|mir/.test(m.userData.mat) && m.material.side !== THREE.DoubleSide) nakl(m, ...q); } else if ((m.userData.item !== undefined || m.userData.key || (m.userData.g && m.userData.g !== 'house')) && !m.userData.skip && m.material.side !== THREE.DoubleSide) nakl(m, 'c', tsvet(m.material));
    for (const m of B.list) if (m.userData.kind === 'V' && m.material.side !== THREE.DoubleSide && !/^(l_|t_)/.test(m.userData.mat || '')) nakl(m, 'b', tsvet(m.material)); for (const m of W.nar.vse.children) nakl(m, m.material.map || m.material.metalness < .2 ? 'beton' : 'c', [.05, .055, .06], true);

    // новая картинка жилой комнаты догружается позже
    let est = false; const izKino = () => { const k = W.K?.(); if (est || !k?.all) return; est = true; for (const m of k.all) if ((m.material.side !== THREE.DoubleSide || /-(linen|duv|thr)/.test(m.name)) && !/-(t_|:|steklo|og)/.test(m.name)) nakl(m, 'b', tsvet(m.material)); }, viden = m => { if (m.userData.vpolete) return false; for (let q = m; q; q = q.parent) if (!q.visible) return false; return true; };

    /* ---- лес для вида издалека ---- */
    let les = null; if (W.les) { les = Walk.around(THREE, W.les, S.M.grass); for (const m of les.children) { const x = m.material; if (x.isShaderMaterial) { Object.assign(x.uniforms, { uTM, uEx, uK: uOut, uTo: srU.uTo, uGa: srU.uGa }); x.fragmentShader = W.TONE + 'uniform float uK, uGa; uniform vec3 uTo; vec3 gar(vec3 c){ return mix(c, vec3(dot(c, vec3(.35, .5, .15))) * vec3(1.05, .76, .56) * .72, uGa); }\n' + x.fragmentShader.replace('vec4(r, c.a', 'vec4(gar(r) * uTo, c.a').replace('#include <tonemapping_fragment>', TOUT).replace('#include <encodings_fragment>', ''); } else { x.onBeforeCompile = s => { s.uniforms.uK = uOut; s.fragmentShader = 'uniform float uK;\n' + s.fragmentShader.replace('#include <output_fragment>', 'outgoingLight = gar(outgoingLight) * uK * uTo;\n#include <output_fragment>'); W.tone(s); }; x.customProgramCacheKey = () => 'srezles'; } } G.add(les); }
    sc.add(G); const progl = sc.children.filter(m => /^les-/.test(m.name));

    /* ---- что в точке: комната, воздух или стена ---- */
    const komn = [...R.zones.map((z, i) => ({ i, lv: 0, id: z.id, n: Walk.NAMES[z.id], q: z.q })), ...B.zones.map((z, i) => ({ i: W.nH + i, lv: 1, id: z.id, n: z.n, r: z.r }))], KB = Object.fromEntries(komn.map(k => [k.id, k]));
    const IDB = ['bsh', 'bob', 'bte', 'bma', 'bma', 'bwc', 'bsh', 'bob', 'bte', 'bma', 'bwc', 'btu', 'btu', 'btu', 'bsk'], stup = x => x < X0 ? 0 : Math.max(Z, -(Math.floor((x - X0) / .25) + 1) * .2), sver = x => x < 12.785 ? 2.78 : x < 12.9 ? .35 : x < XB ? .35 + (C - .35) * (x - 12.9) / (XB - 12.9) : C;
    function chto(x, y, z) {
      if (y > Y0 && y < Y1 && x > 10.62 && x < 16.4 && z > stup(x) && z < sver(x)) return KB.bst; for (let i = 0; i < POL.length; i++) { const q = POL[i]; if (x > q[0] && x < q[3] && y > q[1] && y < q[4] && z > q[2] && z < q[5]) return KB[IDB[i]]; }
      if (x > -t && x < L + t && y > -t && y < WW + t) { if (z > 2.8) return z < verh(y) ? 'stena' : null; if (z > 0) return komn.find(k => k.q && k.id !== 'ter' && k.id !== 'sto' && x > k.q[0] && x < k.q[2] && y > k.q[1] && y < k.q[3]) || 'stena'; return 'stena'; }
      if (z < -.3) return 'stena'; if (x > -3.35 && x < -t && y > -t && y < WW + t && z < 2.8 && z > 0) return KB.ter; return null;
    }
    const st = { s: 0, th: 0, a: 26, b: 26, h: 7, vert: 1 }, ub = (x, y, z) => { if (z > st.h) return true; const n = srU.uSr.value, dm = z > (x > 13.125 || y < -.32 || y > 7.62 ? -.085 : .012) && (z > .64 || x < 13.26 && (x < 13.125 || Math.abs(y - 3.65) > .81)) && x > -4.3 && x < 14 && y > -1.1 && y < 8.5; return x * n.x - y * n.y > (dm ? n.z : n.w); };

    /* ---- камера ---- */
    const kam = { az: 0, el: 12, d: 30, x: 7, y: 0, z: 0 }, cel = { ...kam }, V = new THREE.Vector3(); const mod = { sv: 1, dx: 0, dy: 0 }; let shag = null, propusk = null, tempo = 5.5, on = false, dirty = 0, vid = VIDY[0], krut = false, own = null, nadp = true, tick = 0, dl = null;
    const ug = (a, b) => ((b - a + 540) % 360 + 360) % 360 - 180, blizh = (a, b, k) => a + (b - a) * k;
    const goal = { a: 26, b: 26, h: 7 };
    function stor(s, keep) { st.s = s; const q = SIDES[s]; if (!keep) { goal.b = q.b[2]; goal.a = Math.min(q.a[2], goal.b); } polz(); }
    function vybr(id, now) { vid = VIDY.find(q => q.id === id); const c = vid; cel.el = c.el; cel.d = c.d * shir(); [cel.x, cel.y, cel.z] = c.t; cel.az = kam.az + ug(kam.az, c.az); krut = false; if (c.h !== undefined) { st.vert = 0; goal.h = c.h; goal.a = goal.b = 26; } else { st.vert = 1; goal.h = 7; stor(c.side); } if (now) { Object.assign(kam, cel); Object.assign(st, goal, { th: st.s * 90 }); } knop(); polz(); dirty = 3; }
    const shir = () => Math.max(1, 1.5 / (cv.clientWidth / Math.max(1, cv.clientHeight)));
    function frame(dt) {
      if (shag && shag(dt)) dirty = Math.max(dirty, 2);
      const k = 1 - Math.exp(-dt * tempo), kp = 1 - Math.exp(-dt * 3.4); let mv = false; if (krut) { cel.az += dt * 7; mv = true; }
      for (const q in kam) { const e = cel[q] - kam[q]; if (Math.abs(e) > 1e-4) { kam[q] += e * k; mv = true; } }
      if (st.vert && Math.abs(ug(st.s * 90, cel.az)) > 52) stor(((Math.round(cel.az / 90) % 4) + 4) % 4);
      const e = ug(st.th, st.s * 90); if (Math.abs(e) > .01) { st.th += e * kp; mv = true; } else st.th = st.s * 90; for (const q of ['a', 'b', 'h']) { const e = goal[q] - st[q]; if (Math.abs(e) > 4e-4) { st[q] += e * kp; mv = true; } else st[q] = goal[q]; }
      if (W.K?.()?.pyl) W.K().pyl.visible = false; if (mv) dirty = Math.max(dirty, 2); if (!dirty) return false; dirty--; if (!mv || shag || tick % 30 === 0) for (const m of kapy) m.visible = viden(m.userData.ot);
      const n = [Math.sin(st.th * rad), Math.cos(st.th * rad)], a = Math.min(st.a, st.b); srU.uSr.value.set(n[0], n[1], a, st.b); srU.uSh.value = st.h > 6.9 ? 1e9 : st.h; uGor.value = st.vert ? 0 : 1; pv.visible = !!st.vert || st.b < 25; ph.visible = st.h < .7; if (pv.visible && ph.visible) pv.visible = false;
      pv.position.set(n[0] * st.b, 0, n[1] * st.b); pv.rotation.y = st.th * rad; ph.position.y = st.h; const s = new THREE.Vector3(...Walk.SUN).normalize(); uSv.value = (.62 + .75 * Math.max(0, st.vert ? s.x * n[0] + s.z * n[1] : s.y)) * mod.sv;
      cam.aspect = cv.clientWidth / Math.max(1, cv.clientHeight); cam.updateProjectionMatrix(); const el = kam.el * rad, az = kam.az * rad; V.set(kam.x + mod.dx, kam.z + mod.dy, -kam.y); cam.position.set(V.x + Math.sin(az) * Math.cos(el) * kam.d, V.y + Math.sin(el) * kam.d, V.z + Math.cos(az) * Math.cos(el) * kam.d); if (cam.position.y < .5) cam.position.y = .5; cam.lookAt(V); cam.updateMatrixWorld();
      uEx.value = 2.5; uTM.value = 1; rd.setRenderTarget(null); rd.render(sc, cam); if (tick++ % 8 === 0 || !mv) nadpisi(true); else nadpisi(false); return mv;
    }

    /* ---- нажатие: в какую комнату попали ---- */
    const luch = new THREE.Raycaster();
    function popal(px, py) { const b = cv.getBoundingClientRect(); luch.setFromCamera(new THREE.Vector2((px - b.left) / b.width * 2 - 1, 1 - (py - b.top) / b.height * 2), cam); const o = luch.ray.origin, d = luch.ray.direction; let r = null, p = null; for (let s = 1; s < 70; s += .06) { const x = o.x + d.x * s, y = -(o.z + d.z * s), z = o.y + d.y * s; if (ub(x, y, z)) continue; const c = chto(x, y, z); if (!c) { if (r) break; continue; } if (c === 'stena') break; if (r && c !== r) break; r = c; p = [x, y, z]; } return r && { k: r, p }; }
    const vidno = (x, y, z) => { const o = cam.position, d = [o.x - x, -o.z - y, o.y - z], l = Math.hypot(...d), n = Math.ceil(l / .12); if (ub(x, y, z)) return false; for (let i = 1; i < n; i++) { const X = x + d[0] * i / n, Y = y + d[1] * i / n, q = z + d[2] * i / n; if (ub(X, Y, q)) return true; if (chto(X, Y, q) === 'stena') return false; } return true; };

    /* ---- кнопки, ползунки, подписи ---- */
    const css = document.createElement('style'); css.textContent = `#srez{position:fixed;inset:0;display:none;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;outline:none;overflow:hidden}#srez.on{display:block}#srez:active{cursor:grabbing}body.srez #niz,body.srez #help,body.srez #gde{display:none!important}
#srez .pan{position:absolute;left:0;right:0;bottom:0;padding:44px 16px 14px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;background:linear-gradient(transparent,rgba(10,13,12,.62))}#srez .pan{pointer-events:none}body:not(.chisto) #srez .pan button{pointer-events:auto}#srez .pol{position:absolute;left:18px;top:16px;width:250px;background:rgba(18,22,21,.78);border:1px solid rgba(238,240,236,.18);border-radius:10px;padding:12px 14px;font-size:14px}#srez .pol b{display:block;font-size:19px;margin-bottom:6px}#srez label{display:block;margin-top:8px}#srez input{width:100%;margin:5px 0 0;accent-color:#e2ad16;cursor:pointer}#srez label[hidden]{display:none}#srez .pod{margin:10px 0 0;opacity:.8;font-size:13px}
#srez .nad{position:absolute;left:0;top:0;pointer-events:none;transition:opacity .25s;opacity:0;font-size:14px;font-weight:600;white-space:nowrap;background:rgba(18,22,21,.8);color:#eef0ec;border-radius:7px;padding:3px 9px;will-change:transform}#srez .nad.vi{opacity:1}#srez .nad.niz{background:#e2ad16;color:#17181a}#srez button.vy{background:#e2ad16;border-color:#e2ad16;color:#17181a;font-weight:600}body.chisto #srez .pan,body.chisto #srez .pol{opacity:0;pointer-events:none}body.tiho #srez{cursor:none}#srezt{position:fixed;inset:0;background:#0b0d0c;opacity:0;pointer-events:none;transition:opacity .22s}@media(max-width:760px){#srez .pol{width:auto;right:18px}#srez .pod{display:none}}`; document.head.append(css);
    const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; }, ov = el('div', '', document.body); ov.id = 'srez'; ov.tabIndex = 0; const tma = el('div', '', document.body); tma.id = 'srezt';
    const nads = el('div', '', ov), pol = el('div', 'pol ui', ov), pan = el('div', 'pan ui', ov); el('b', '', pol, 'Дом в разрезе'); const mkp = n => { const l = el('label', '', pol, n), i = el('input', '', l); i.type = 'range'; i.min = 0; i.max = 1000; return { l, i }; }, pa = mkp('Срез дома'), pb = mkp('Срез земли и бункера'), phh = mkp('Высота среза'); el('p', 'pod', pol, 'Тяните мышью, чтобы повернуть. Колесо приближает. Нажмите на комнату, чтобы войти.');
    const HR = { planb: [H(.4), -.1], pland: [.4, 5.4] }, vp = (q, i) => blizh(q[0], q[1], i / 1000), pv1 = (q, z) => Math.round((z - q[0]) / (q[1] - q[0]) * 1000);
    function polz() { const q = SIDES[st.s]; pa.l.hidden = pb.l.hidden = !st.vert; phh.l.hidden = !!st.vert; if (st.vert) { pa.i.value = pv1(q.a, goal.a); pb.i.value = pv1(q.b, goal.b); } else phh.i.value = pv1(HR[vid.id] || HR.pland, goal.h); }
    pa.i.oninput = () => { const q = SIDES[st.s]; goal.a = vp(q.a, pa.i.value); if (goal.b < goal.a) { goal.b = goal.a; polz(); } dirty = 2; }; pb.i.oninput = () => { const q = SIDES[st.s]; goal.b = vp(q.b, pb.i.value); if (goal.a > goal.b) { goal.a = goal.b; polz(); } dirty = 2; }; phh.i.oninput = () => { goal.h = vp(HR[vid.id] || HR.pland, phh.i.value); dirty = 2; };
    const kn = {}, bt = (k, n, f, c) => { const b = kn[k] = el('button', c, pan, n); b.onclick = () => { f(); ov.focus({ preventScroll: true }); }; return b; }; for (const q of VIDY) bt(q.id, q.n, () => vybr(q.id)); bt('krut', 'Вращать', () => krutit()); bt('nadp', 'Подписи (L)', () => podp()); bt('nazad', 'Вернуться в дом (R)', () => o.vyhod?.());
    function knop() { for (const q of VIDY) kn[q.id].classList.toggle('vy', q === vid); kn.krut.textContent = krut ? 'Остановить' : 'Вращать'; }
    const krutit = x => { krut = x ?? !krut; dirty = 2; knop(); }, podp = x => { nadp = x ?? !nadp; dirty = 2; };
    const TOCH = { liv: [2.3, 2.6, 1.75], kit: [1.4, 5.7, 1.75], mas: [7.2, 1.6, 1.9], b2: [11.1, 1.5, 1.9], b3: [11.1, 5.8, 1.9], hal: [3.5, 5.3, 1.9], wc: [4.75, 6.4, 1.9], tec: [6.4, 5.8, 1.9], bat: [8.4, 5.8, 1.9], cor: [7.6, 3.65, 2.2], ter: [-1.8, 3.6, 1.9], bst: [13.6, 3.65, -1.15], bsh: [15.75, 2, H(1.7)], bob: [15.75, -.3, H(1.7)], bte: [14.7, -3.4, H(1.75)], bwc: [7.8, -2.3, H(1.7)], bma: [10.3, -3.3, H(1.75)], btu: [5.4, -4.25, H(.75)], bsk: [4.05, -6.65, -1.6] };
    const NP = Object.keys(TOCH).map(id => ({ id, p: TOCH[id], e: el('div', 'nad' + (KB[id].lv ? ' niz' : ''), nads, KB[id].n), v: false })), pr = new THREE.Vector3();
    // подпись стоит сразу за плоскостью среза, если она проходит через комнату
    function mesto({ id, p: [x, y, z] }) { if (!st.vert) return [x, y, Math.min(z, st.h - .06)]; const n = SIDES[st.s].n, q = komn.filter(k => k.id === id).flatMap(k => k.r || [k.q]), c = q.flatMap(r => [r[0] * n[0] - r[1] * n[1], r[2] * n[0] - r[3] * n[1]]), s = Math.max(Math.min(...c) + .12, Math.min(Math.max(...c) - .12, (KB[id].lv ? st.b : Math.min(st.a, st.b)) - .12)); if (n[0]) x = s * n[0]; else y = -s * n[1]; if (id === 'bst') z = Math.min(z, sver(x) - .25); return [x, y, z]; }
    function nadpisi(full) { const w = cv.clientWidth, h = cv.clientHeight, zan = [], pk = document.body.classList.contains('chisto') ? [0, 0] : [pol.offsetLeft + pol.offsetWidth, pol.offsetTop + pol.offsetHeight]; for (const q of NP) { if (full) { q.at = mesto(q); q.v = nadp && (!propusk || propusk(KB[q.id].lv)) && chto(...q.at) === KB[q.id] && vidno(...q.at); } if (!q.v) { q.e.classList.remove('vi'); continue; } pr.set(q.at[0], q.at[2], -q.at[1]).project(cam); const x = (pr.x * .5 + .5) * w, y = (.5 - pr.y * .5) * h, W2 = q.e.offsetWidth / 2 + 4, bad = zan.some(z => Math.abs(z[0] - x) < z[2] + W2 && Math.abs(z[1] - y) < 26); if (bad || x - W2 < pk[0] && y - 14 < pk[1] || x < 0 || x > w || y < 0 || y > h) { q.e.classList.remove('vi'); continue; } zan.push([x, y, W2]); q.e.classList.add('vi'); q.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; } }

    /* ---- мышь и клавиши ---- */
    const pt = new Map(); let dn = null, raz = 0; const vnut = e => e.target.closest?.('.pol,.pan');
    ov.addEventListener('pointerdown', e => { if (vnut(e)) return; pt.set(e.pointerId, [e.clientX, e.clientY]); ov.setPointerCapture(e.pointerId); dn = pt.size > 1 ? null : { x: e.clientX, y: e.clientY, m: 0, t: performance.now(), p: e.button === 2 || e.shiftKey }; raz = 0; });
    ov.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const [a, b] = [...pt.values()], r = Math.hypot(a[0] - b[0], a[1] - b[1]); if (raz) cel.d = Math.max(6, Math.min(34, cel.d * raz / r)); raz = r; dirty = 2; return; } if (!dn) return; const dx = e.clientX - dn.x, dy = e.clientY - dn.y; dn.m += Math.abs(dx) + Math.abs(dy); dn.x = e.clientX; dn.y = e.clientY; if (dn.m < 5) return; if (dn.p) sdvig(dx, dy); else { krut && krutit(false); o.ruka?.(); cel.az -= dx * .28; cel.el = Math.max(6, Math.min(84, cel.el + dy * .22)); } dirty = 2; });
    const sdvig = (dx, dy) => { const k = cel.d * 2 * Math.tan(17 * rad) / cv.clientHeight, a = cel.az * rad; cel.x = Math.max(-4, Math.min(18, cel.x - dx * k * Math.cos(a))); cel.y = Math.max(-9, Math.min(9, cel.y - dx * k * Math.sin(a))); cel.z = Math.max(-4, Math.min(4, cel.z + dy * k)); };
    const up = e => { pt.delete(e.pointerId); if (dn && e.type === 'pointerup' && dn.m < 6 && performance.now() - dn.t < 500 && !dn.p && !shag) { const h = popal(e.clientX, e.clientY); if (h) voiti(h); } dn = null; raz = 0; }; ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up); ov.addEventListener('contextmenu', e => e.preventDefault());
    ov.addEventListener('wheel', e => { if (vnut(e)) return; e.preventDefault(); cel.d = Math.max(6, Math.min(34, cel.d * Math.exp(e.deltaY * .0011))); dirty = 2; }, { passive: false });
    ov.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.type === 'range') return; const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] }[e.code]; if (s) { e.preventDefault(); cel.az += s[0] * 5; cel.el = Math.max(6, Math.min(84, cel.el + s[1] * 3)); } else if (e.code === 'Equal' || e.code === 'NumpadAdd') cel.d = Math.max(6, cel.d * .93); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') cel.d = Math.min(34, cel.d * 1.07); else if (e.code === 'KeyL') podp(); else if (e.code === 'Space') { e.preventDefault(); krutit(); } else return; dirty = 2; });
    // где встать в выбранной комнате: готовая точка, а если её нет, то конец самой длинной линии взгляда
    const zid = (lv, x, y) => lv ? Bunker.ZONES[Bunker.zoneAt(x, y)].id : R.zones[Walk.near(R.zones, x, y)].id;
    function vstat(k) {
      const s = [...Scene3D.SPOTS, ...Bunker.SPOTS].find(s => (s.lv || 0) === k.lv && zid(k.lv, ...s.p) === k.id); if (s) return W.go(s.id, true);
      const g = W.setka(k.lv), P = []; for (const r of k.r || komn.filter(q => q.id === k.id).map(q => q.q)) for (let x = r[0] + .2; x < r[2]; x += .3) for (let y = r[1] + .2; y < r[3]; y += .3) if (g.ok(x, y)) P.push([x, y]); if (!P.length) P.push(TOCH[k.id]);
      let b = [-1]; const c = [-Math.sin(kam.az * rad), Math.cos(kam.az * rad)]; for (const p of P) for (const q of P) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = d + .15 * ((q[0] - p[0]) * c[0] + (q[1] - p[1]) * c[1]); if (e > b[0]) b = [e, p, q]; }
      W.vstat(b[1][0], b[1][1], k.lv, b[2] === b[1] ? Math.atan2(c[0], c[1]) : Math.atan2(b[2][0] - b[1][0], b[2][1] - b[1][1]), -.2);
    }
    function voiti(h) { tma.style.opacity = 1; setTimeout(() => { o.vyhod?.(); vstat(h.k); setTimeout(() => { tma.style.opacity = 0; }, 120); }, 240); }

    /* ---- вход и выход ---- */
    let ks = null; new ResizeObserver(() => { dirty = 3; }).observe(cv);
    function vkl(x, id = 'dom', now) {
      if (x === on) { if (x) vybr(id, now); return; } on = x; G.visible = x; for (const m of progl) m.visible = !x; ov.classList.toggle('on', x); document.body.classList.toggle('srez', x);
      if (x) { ks = { uo: uOut.value, uk: W.U.map(u => u.uK.value) }; W.U.forEach((u, i) => { if (u.uK !== uOut) u.uK.value = W.svetZ(i) / 2.5; }); uOut.value = .36; srU.uPol.value = .16; izKino(); for (const m of kapy) { m.userData.ot.updateWorldMatrix(true, false); m.matrix.copy(m.userData.ot.matrixWorld); } G.updateMatrixWorld(true); Object.assign(st, { th: 0, a: 26, b: 26, h: 7 }); Object.assign(kam, { az: -28, el: 24, d: 34, x: 6, y: 1, z: .5 }); vybr(id, false); if (now) { Object.assign(kam, cel); Object.assign(st, goal, { th: st.s * 90 }); } dirty = 4; W.vid(frame); ov.focus({ preventScroll: true }); }
      else { W.vid(null); W.U.forEach((u, i) => { if (u.uK !== uOut) u.uK.value = ks.uk[i]; }); uOut.value = ks.uo; srU.uSr.value.set(0, 1, 1e9, 1e9); srU.uSh.value = 1e9; srU.uPol.value = 0; W.paint(); cv.focus({ preventScroll: true }); }
    }
    return { vkl, vybr, krutit, podp, voiti, popal, komn, get on() { return on; }, vn: { G, mod, obsh, HEAD, VS, TOUT, SIDES, shir, pan, pol, ov, el, uSv, knop, mesto: () => SIDES[st.s], hook(f, p, t = 5.5) { shag = f; propusk = p; tempo = t; dirty = 3; }, o }, kam, cel, st, goal, cam, kapy, VIDY, paint: () => { dirty = 3; }, frame };
  }
  return { start, VIDY, POL };
})();
