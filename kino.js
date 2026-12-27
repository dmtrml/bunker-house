/* kino.js : «киношная» картинка. Жилая комната бункера заново: свет и вещи просчитаны в Blender (папка kino/), подробные материалы с потёртостями,
   поверх всего обработка, как у камеры: свечение ламп, резкость по расстоянию, плёночные цвета, зерно, пылинки. Включается и выключается клавишей K.
   Данные делают instrumenty/kino/*.py. Прежняя картинка остаётся нетронутой. */
const Kino = (() => {
  const WB = [.83, 1, 1.38]; // баланс белого под тёплые лампы
  const FS = 'attribute vec3 position; varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', H = 'precision highp float; varying vec2 v;\n';
  const LUM = 'float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }\n';

  async function start(THREE, W, base = '', step = () => {}) {
    const { rd, sc, cam, B, U, bd, me } = W, R0 = 'bma', zi = B.zones.findIndex(z => z.id === R0), room = U.length - B.zones.length + zi, u0 = U[room], K = { on: false, W };
    const load = f => fetch(base + 'kino/' + f).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return r; }), tl = new THREE.TextureLoader(), J = await load('kino.json').then(r => r.json());
    const pic = (f, c) => tl.loadAsync(base + f).then(x => { if (c) { x.generateMipmaps = false; x.minFilter = x.magFilter = THREE.LinearFilter; } else { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; } x.needsUpdate = true; return x; });
    const names = [...new Set(J.geo.map(g => J.mat[g.mat]?.t).filter(t => t && t !== 'wool'))], T = {}, KR = {}; let n = 0; const tk = p => p.then(x => (step(++n / (names.length * 2 + 7)), x));
    const [bin] = await Promise.all([tk(load('geo.bin').then(r => r.arrayBuffer())), ...names.map(async t => { const [d, m] = await Promise.all([tk(pic(`kino/tex/${t}_d.webp`)), tk(pic(`kino/tex/${t}_n.webp`))]); d.encoding = THREE.sRGBEncoding; T[t] = { d, n: m }; }), ...['obol', 'vesh'].flatMap(a => ['svet', 'nap', 'sled'].map(async k => { KR[a + k] = await tk(pic(`kino/${a}_${k}.webp`, 1)); }))]);
    { const d = B.M.thr.map.clone(), m = B.M.thr.normalMap.clone(); T.wool = { d, n: m, std: 1 }; d.needsUpdate = m.needsUpdate = true; }

    /* шум для рваного края потёртостей */
    const NZ = (() => { const n = 256, o = new Float32Array(n * n); let s = 7, amp = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 5; k++) { const c = 8 << k, g = Float32Array.from({ length: c * c }, rnd), q = c / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x * q, Y = y * q, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), e = (i + 1) % c, f = (j + 1) % c * c; o[y * n + x] += amp * ((g[j * c + i] * (1 - u) + g[j * c + e] * u) * (1 - w) + (g[f + i] * (1 - u) + g[f + e] * u) * w); } amp *= .62; } let lo = 9, hi = -9; for (const x of o) { lo = Math.min(lo, x); hi = Math.max(hi, x); } const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = (o[i] - lo) / (hi - lo) * 255; d[i * 4 + 1] = rnd() * 255; d[i * 4 + 2] = rnd() * 255; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();

    /* отражение в полу: комната, увиденная снизу вверх */
    const FL = Bunker.ZB, rfl = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), rcam = new THREE.PerspectiveCamera(), uR = { value: rfl.texture }, uRk = { value: 0 }, uRes = { value: new THREE.Vector2(1, 1) };

    /* материалы */
    const G = new THREE.Group(), all = [], old = [], uAvg = { value: .1 }, uTep = { value: 0 }; G.visible = false; G.matrixAutoUpdate = false; sc.add(G);
    const dv = g => { const d = bd.find(d => d.g === g.slice(0, 2)); return d && { d, w: g.length > 2 }; };
    function mat(g) {
      const q = J.mat[g.mat], at = g.at, src = g.src >= 0 ? B.list[g.src] : null, m = q ? new THREE.MeshStandardMaterial({ roughness: 1, metalness: q.me || 0 }) : src.material.clone(), pol = g.mat === 'oak';
      if (q) { const t = T[q.t], r = x => { const y = x.clone(); y.wrapS = y.wrapT = THREE.RepeatWrapping; y.repeat.set(1 / q.m[0], 1 / q.m[1]); y.anisotropy = 8; y.needsUpdate = true; return y; }; m.color.setRGB(...q.c); m.map = r(t.d); m.normalMap = r(t.n); m.normalScale.set(q.n ?? 1, q.n ?? 1); } else if (g.mat === 'ogt') { m.emissiveIntensity = 1; m.emissive.setRGB(9, 5.6, 2.3); }
      if (/^(thr|duv|linen)/.test(g.mat) || !q) m.side = THREE.DoubleSide; m.envMapIntensity = 1; m.dithering = false; const D = { PLOTNO: q && !T[q.t].std ? 1 : 0, POL: pol ? 1 : 0, TKAN: /^(thr|duv|linen)/.test(g.mat) ? 1 : 0 };
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uB0: u0.uB0, uB1: u0.uB1, uPos: u0.uPos, uSv: { value: KR[at + 'svet'] }, uNa: { value: KR[at + 'nap'] }, uSl: { value: KR[at + 'sled'] }, uNz: { value: NZ }, uSm: { value: J.max[at] }, uAvg, uKo: u0.uK, uW: { value: q?.w || 0 }, uWc: { value: new THREE.Color(...(q?.wc || [0, 0, 0])) }, uWm: { value: q?.wm || 0 }, uRg: { value: q?.r ?? 1 }, uR, uRk, uRes });
        s.vertexShader = 'attribute vec2 luv; attribute vec4 nr; varying vec2 vL; varying vec3 vW; varying float vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = luv; vR = nr.w; vW = (modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = Object.entries(D).map(([k, v]) => `#define ${k} ${v}\n`).join('') + `varying vec2 vL; varying vec3 vW; varying float vR; uniform vec3 uB0, uB1, uPos, uWc; uniform sampler2D uSv, uNa, uSl, uNz, uR; uniform float uKo, uSm, uAvg, uW, uWm, uRg, uRk; uniform vec2 uRes; vec3 sled; float wear, noz; const float uBox = 1.;\n` + s.fragmentShader
          .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', '{ vec3 w = clamp(vW, uB0 + .02, uB1 - .02), a = (uB1 - w) / reflectVec, b = (uB0 - w) / reflectVec, m = max(a, b); reflectVec = normalize(w + reflectVec * min(min(m.x, m.y), m.z) - uPos); }\nvec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );'))
          .replace('#include <map_fragment>', `#include <map_fragment>
sled = texture2D(uSl, vL).rgb; vec2 nq = (abs(vW.x) + abs(vW.z)) * vec2(1.7, 0.) + vec2(vR * 7.3, vW.y * 1.9 + (vW.x - vW.z) * .8); noz = texture2D(uNz, nq * 1.3).r * .6 + texture2D(uNz, nq * 5.1).r * .4;
wear = uW * smoothstep(.40, .56, sled.r * 1.05 + (noz - .5) * 1.15 - .1 + (vR - .5) * .12);
diffuseColor.rgb = mix(diffuseColor.rgb, uWc * (.8 + .4 * noz), wear);
float gr = (1. - smoothstep(.18, .74, sled.g + (noz - .5) * .24)) * (1. - float(TKAN) * .85); diffuseColor.rgb *= mix(vec3(1.), vec3(.70, .62, .52), gr * ${/^(oak|belo|stup)$/.test(g.mat) ? '.75' : '.45'});
#if PLOTNO == 1
 diffuseColor.rgb *= 1. + (vR - .5) * .14;
#endif`)
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uWm, wear);')
          .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP
 vec4 nt = texture2D(normalMap, vUv); vec3 mN;
 #if PLOTNO == 1
  mN.xy = (nt.xy * 2. - 1.) * normalScale; mN.z = sqrt(max(.04, 1. - dot(mN.xy, mN.xy))); roughnessFactor = clamp(nt.z * uRg, .04, 1.);
 #else
  mN = nt.xyz * 2. - 1.; mN.xy *= normalScale;
 #endif
 normal = perturbNormal2Arb(-vViewPosition, normal, mN, faceDirection);
#endif
roughnessFactor = mix(roughnessFactor, .42 + .2 * noz, wear * step(.5, uWm)); roughnessFactor = min(1., roughnessFactor + gr * .15);`)
          .replace('#include <lights_fragment_maps>', `reflectedLight.directDiffuse = reflectedLight.directSpecular = vec3(0.); // солнце сюда не достаёт
vec3 bk = texture2D(uSv, vL).rgb; bk *= bk * uSm; float bl = dot(bk, vec3(.3, .55, .15));
{ vec3 na = texture2D(uNa, vL).rgb * 3., px = dFdx(vW), py = dFdy(vW), Ng = normalize((vec4(geometryNormal, 0.) * viewMatrix).xyz), Nw = normalize((vec4(normal, 0.) * viewMatrix).xyz); vec2 lx = dFdx(vL), ly = dFdy(vL); float dt = lx.x * ly.y - ly.x * lx.y, sg = dt < 0. ? -1. : 1.; vec3 Tt = (px * ly.y - py * lx.y) * sg, Bb = (py * lx.x - px * ly.x) * sg; float a = dot(Tt, Tt), b = dot(Bb, Bb);
 if (a > 1e-20 && b > 1e-20) { Tt *= inversesqrt(a); Bb *= inversesqrt(b); vec3 q = vec3(dot(Nw, Tt), dot(Nw, Bb), max(0., dot(Nw, Ng))), w = max(vec3(0.), vec3(dot(q, vec3(.81649658, 0., .57735027)), dot(q, vec3(-.40824829, .70710678, .57735027)), dot(q, vec3(-.40824829, -.70710678, .57735027)))); w *= w; w /= max(1e-4, w.x + w.y + w.z); bk *= clamp(dot(w, na), .25, 1.9); } }
irradiance = bk * PI;
#if TKAN == 1
 { float f = pow(1. - saturate(dot(geometry.normal, geometry.viewDir)), 3.); irradiance *= 1. + .55 * f; } // ворс светится по краю
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
 float oc = clamp(bl / uAvg, .06, 1.15) * mix(.45, 1., sled.g);
 vec3 ot = getIBLRadiance(geometry.viewDir, geometry.normal, material.roughness) * oc;
 #if POL == 1
  if (uRk > .5) { vec2 c = gl_FragCoord.xy / uRes; c.x = c.x; vec3 dn = (vec4(normal - geometryNormal, 0.) * viewMatrix).xyz; float zz = length(vViewPosition), lod = clamp(1.2 + material.roughness * 4.2 - zz * .12, 1., 4.5); vec2 e = exp2(lod) / vec2(960., 540.) * .55; vec3 r = vec3(0.); c += dn.xz * vec2(.10, .16); for (int i = 0; i < 5; i++) { float an = float(i) * 1.2566 + noz * 6.; r += texture2D(uR, c + vec2(cos(an), sin(an)) * e, lod - .7).rgb; } ot = mix(ot, r / 5., .85); }
 #endif
 radiance += ot;
#endif`).replace('#include <output_fragment>', 'outgoingLight *= uKo * uTb;\n#include <output_fragment>'); W.tone(s); if (!/^(belo|stup|oak|wood|polosy)$/.test(g.mat)) s.fragmentShader = s.fragmentShader.replace('if (srezan(vSr))', 'if (srez0(vSr))');
      };
      m.customProgramCacheKey = () => 'kino' + JSON.stringify(D) + g.mat; return m;
    }
    for (const g of J.geo) {
      const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, g.p, g.n * 3), 3)); const no = new THREE.BufferAttribute(new Int8Array(bin, g.no, g.n * 4), 4, true); e.setAttribute('normal', no); e.setAttribute('nr', no); e.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, g.u, g.n * 2), 2)); e.setAttribute('luv', new THREE.BufferAttribute(new Uint16Array(bin, g.l, g.n * 2), 2, true)); e.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, g.i, g.t), 1)); e.computeBoundingSphere();
      const m = new THREE.Mesh(e, mat(g)); m.name = 'kino-' + g.mat; m.matrixAutoUpdate = false; m.userData = { g: g.g, mat: g.mat }; all.push(m); const d = g.g && dv(g.g); if (d) { if (d.w) { const c = d.d.wheel.w; m.matrix.makeTranslation(-c[0], -c[2], c[1]); d.d.kol.add(m); } else { m.matrix.makeTranslation(-d.d.x, 0, d.d.y); d.d.p.add(m); } } else G.add(m);
    }
    for (const m of B.list) { const u = m.userData; if ((u.room === room && !/^l_/.test(u.mat || '')) || /^d3/.test(u.g || '')) old.push(m); }

    /* пылинки в воздухе */
    const NP = 420, pp = new Float32Array(NP * 3), pf = new Float32Array(NP); for (let i = 0; i < NP; i++) { pp.set([7.3 + Math.random() * 5.5, FL + .1 + Math.random() * 2.1, 1.8 + Math.random() * 3.1], i * 3); pf[i] = Math.random(); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('f', new THREE.BufferAttribute(pf, 1)); const pyl = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 1080 } }, vertexShader: 'attribute float f; uniform float t, h; varying float a; void main(){ vec3 p = position; float w = f * 40.; p += vec3(sin(t * .11 + w) * .16 + sin(t * .37 + w * 3.) * .03, sin(t * .09 + w * 2.) * .12 + sin(t * .29 + w) * .02, cos(t * .1 + w * 1.7) * .16); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; float d = -q.z, s = h * (.0011 + .0013 * f) / max(d, .3); gl_PointSize = max(s, 1.6); a = smoothstep(.25, .7, d) * (1. - smoothstep(2.2, 4.5, d)) * min(1., s * s / 2.56) * (.35 + .65 * sin(t * (.5 + f) + w) * sin(t * (.5 + f) + w)); }', fragmentShader: 'varying float a; void main(){ vec2 c = gl_PointCoord * 2. - 1.; float k = exp(-dot(c, c) * 3.); gl_FragColor = vec4(vec3(1., .86, .68) * .16 * a * k, 0.); }' })); pyl.frustumCulled = false; G.add(pyl);

    /* проявка */
    const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), null), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad); const NB = 6, hf = o => ({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, ...o });
    const mk = (f, u) => new THREE.RawShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: FS, fragmentShader: H + LUM + f, depthTest: false, depthWrite: false });
    const mDown = mk('uniform sampler2D t; uniform vec2 p; uniform float f; vec3 g(vec2 o){ vec3 c = min(texture2D(t, v + o * p).rgb, vec3(24.)); return f > .5 ? c / (1. + lum(c) * .25) : c; } void main(){ vec3 a = g(vec2(-1., -1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1., 1.)); vec3 b = g(vec2(-2., 0.)) + g(vec2(2., 0.)) + g(vec2(0., 2.)) + g(vec2(0., -2.)); vec3 d = g(vec2(-2., -2.)) + g(vec2(2., -2.)) + g(vec2(-2., 2.)) + g(vec2(2., 2.)); gl_FragColor = vec4(a * .125 + g(vec2(0.)) * .125 + b * .0625 + d * .03125, 1.); }', { t: null, p: new THREE.Vector2(), f: 0 });
    const mUp = mk('uniform sampler2D t, s; uniform vec2 p; uniform float k; vec3 g(vec2 o){ return texture2D(t, v + o * p).rgb; } void main(){ vec3 c = g(vec2(0.)) * .25 + (g(vec2(1., 0.)) + g(vec2(-1., 0.)) + g(vec2(0., 1.)) + g(vec2(0., -1.))) * .125 + (g(vec2(1., 1.)) + g(vec2(-1., 1.)) + g(vec2(1., -1.)) + g(vec2(-1., -1.))) * .0625; gl_FragColor = vec4(texture2D(s, v).rgb + c * k, 1.); }', { t: null, s: null, p: new THREE.Vector2(), k: 1 });
    // резкость: чем дальше от точки, куда смотрит камера, тем мягче
    const DEP = 'float dz(float d){ return n * fr / (fr - d * (fr - n)); } float coc(float z){ float c = (z - fo) / z; return clamp((c > 0. ? max(0., c - .30) * .8 : min(0., c + .42)) * ap, -mx, mx); }\n';
    const mDof = mk('uniform sampler2D t, d; uniform float n, fr, fo, ap, mx, sd; uniform vec2 p;\n' + DEP + 'void main(){ float z0 = dz(texture2D(d, v).r), c0 = coc(z0); vec4 s = vec4(texture2D(t, v).rgb, 1.); float R = mx, a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); for (int i = 1; i <= 26; i++) { float f = float(i), r = sqrt(f / 26.) * R; a += 2.39996; vec2 q = v + vec2(cos(a), sin(a)) * r * p; float z = dz(texture2D(d, q).r), c = abs(coc(z)); if (z > z0) c = min(c, abs(c0) * 1.5); float w = smoothstep(r - .8, r + .2, c); vec3 x = min(texture2D(t, q).rgb, vec3(14.)); s += vec4(x, 1.) * w; } gl_FragColor = vec4(s.rgb / s.a, 1.); }', { t: null, d: null, n: .06, fr: 400, fo: 2, ap: 14, mx: 5, sd: 0, p: new THREE.Vector2() });
    // плёнка: AgX (кривая Troy Sobotka, приближение B. Wrensch), виньетка
    const mFin = mk(W.TONE + 'uniform sampler2D t, b; uniform vec3 wb; uniform float ex, bk, as, kv, ko, na, fi; vec3 agx(vec3 c){ c = mat3(.842479062, .042328242, .042375655, .0784336, .878468636, .0784336, .079223745, .079166127, .879142974) * c; c = clamp((log2(max(c, vec3(1e-7))) + 12.47393) / 16.5, 0., 1.); vec3 x = c * c, y = x * x; c = 15.5 * y * x - 40.14 * y * c + 31.96 * y - 6.868 * x * c + .4298 * x + .1191 * c - .00232; float l = lum(max(c, vec3(0.))); c = pow(max(c, vec3(0.)), vec3(ko)); l = lum(c); c = l + (c - l) * na; c = mat3(1.196879006, -.052896852, -.052971636, -.098020881, 1.151903130, -.098043450, -.099029744, -.098961177, 1.151073673) * c; return clamp(c, 0., 1.); }\nvoid main(){ vec2 q = v - .5; vec2 ca = q * dot(q, q) * .0035 * kv; vec3 c = vec3(texture2D(t, v + ca).r, texture2D(t, v).g, texture2D(t, v - ca).b); c = mix(c, texture2D(b, v).rgb, bk); vec3 c0 = film(c); float r2 = dot(q * vec2(as, 1.), q * vec2(as, 1.)); c *= 1. / pow(1. + r2 * .42, 2.); c = mix(c0, mix(agx(c * wb * ex), film(c * wb * 1.4), fi), kv); gl_FragColor = vec4(c, lum(c)); }', { t: null, b: null, wb: new THREE.Vector3(...WB), ex: 1, bk: .05, as: 1.7, kv: 1, ko: 1.6, na: 1.15, fi: .6 }); mFin.uniforms.uEx = W.uEx; mFin.uniforms.uTM = W.uTM;
    // сгладить ступеньки, чуть заострить, добавить зерно
    const mOut = mk('uniform sampler2D t, nz; uniform vec2 p; uniform vec3 sd; void main(){ vec4 m = texture2D(t, v); float a = texture2D(t, v + vec2(-1., -1.) * p).a, b = texture2D(t, v + vec2(1., -1.) * p).a, c = texture2D(t, v + vec2(-1., 1.) * p).a, d = texture2D(t, v + vec2(1., 1.) * p).a, lo = min(m.a, min(min(a, b), min(c, d))), hi = max(m.a, max(max(a, b), max(c, d))); vec3 o = m.rgb; if (hi - lo > max(.06, hi * .14)) { vec2 g = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float k = 1. / (min(abs(g.x), abs(g.y)) + max((a + b + c + d) * .03125, .0078)); g = clamp(g * k, -6., 6.) * p; vec3 e = .5 * (texture2D(t, v - g * .1667).rgb + texture2D(t, v + g * .1667).rgb), f = e * .5 + .25 * (texture2D(t, v - g * .5).rgb + texture2D(t, v + g * .5).rgb); float l = lum(f); o = l < lo || l > hi ? e : f; } else { vec3 s = texture2D(t, v + vec2(p.x, 0.)).rgb + texture2D(t, v - vec2(p.x, 0.)).rgb + texture2D(t, v + vec2(0., p.y)).rgb + texture2D(t, v - vec2(0., p.y)).rgb; o = clamp(o + (o - s * .25) * .32, 0., 1.); } vec4 g = texture2D(nz, gl_FragCoord.xy / 256. + sd.xy); float l = lum(o), w = (g.g + g.b - 1.) * sd.z * (.25 + 1. - abs(l * 2. - .9)); gl_FragColor = vec4(o + w + (g.b - .5) / 255., 1.); }', { t: null, nz: NZ, p: new THREE.Vector2(), sd: new THREE.Vector3() });
    let rt = null, chain = [], up = [], dof, ldr, w = 0, h = 0; const S2 = new THREE.Vector2(), pass = (m, t) => { quad.material = m; rd.setRenderTarget(t); rd.render(qs, qc); }, V2 = (a, t, k = 1) => a.set(k / t.width, k / t.height);
    function size() { rd.getDrawingBufferSize(S2); if (S2.x === w && S2.y === h) return; w = S2.x; h = S2.y; for (const x of [rt, dof, ldr, ...chain, ...up]) x?.dispose(); const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); rt = new THREE.WebGLRenderTarget(w, h, hf({ depthBuffer: true, samples: 4, depthTexture: dt })); dof = new THREE.WebGLRenderTarget(w, h, hf()); ldr = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, generateMipmaps: false }); chain = []; up = []; for (let i = 0; i < NB; i++) { const a = Math.max(2, w >> i + 1), b = Math.max(2, h >> i + 1); chain.push(new THREE.WebGLRenderTarget(a, b, hf())); up.push(new THREE.WebGLRenderTarget(a, b, hf())); } }

    /* куда смотрит камера: расстояние по середине кадра */
    const ray = new THREE.Raycaster(), cel = new THREE.Vector2(); let fo = 2.2, foT = 2.2, tick = 0, tm = 0;
    const vkl = on => { for (const m of all) m.visible = on; for (const m of old) m.visible = !on; G.visible = on; K.on = on; W.paint(); };
    function fokus(dt) {
      if (tick++ % 6 === 0) { cam.updateMatrixWorld(); const inn = me.lv && zi === Bunker.zoneAt(me.x, me.y); let z = 9; for (const p of [[0, 0], [0, -.12], [.1, -.05], [-.1, -.05]]) { ray.setFromCamera(cel.set(...p), cam); const h = ray.intersectObjects(inn ? K.luch : W.solid, false)[0]; if (h) z = Math.min(z, h.distance); } foT = Math.max(.45, Math.min(9, z)); }
      fo += (foT - fo) * (1 - Math.exp(-dt * 4)); return fo;
    }
    K.luch = old.filter(m => m.userData.kind === 'L' || !/^(l_|t_)/.test(m.userData.mat || ''));

    // новая проявка живёт только в этой комнате: в дверях плавно переходит в обычную, в остальном доме картинка прежняя
    let kv = 0; K.draw = (dt, e) => {
      const tut = !!me.lv && zi === Bunker.zoneAt(me.x, me.y); kv = Math.max(0, Math.min(1, kv + (tut ? 1 : -1) * Math.min(dt, .1) / .7)); if (kv < .002) kv = 0; K.draw.zhiv = kv > 0; pyl.visible = kv > 0; if (!kv) { W.uTM.value = 1; rd.setRenderTarget(null); rd.render(sc, cam); return; }
      size(); tm += dt; W.uTM.value = 0; const inn = me.lv && Math.abs(me.x - 10.2) < 4 && Math.abs(me.y + 3.3) < 2.4; pyl.material.uniforms.t.value = tm; pyl.material.uniforms.h.value = h; uRes.value.set(w, h);
      if (inn) { // пол: вид снизу
        rcam.copy(cam, false); rcam.matrixAutoUpdate = false; cam.updateMatrixWorld(); const M = cam.matrixWorld.elements, q = rcam.matrixWorld.copy(cam.matrixWorld).elements; q[1] = -M[1]; q[5] = -M[5]; q[9] = -M[9]; q[13] = 2 * FL - M[13]; q[4] = -M[4]; q[5] = M[5]; q[6] = -M[6]; // зеркало по высоте, ось «вверх» перевёрнута, чтобы грани не вывернулись
        rcam.matrixWorldInverse.copy(rcam.matrixWorld).invert(); rcam.projectionMatrix.copy(cam.projectionMatrix); rcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rcam.matrixWorldAutoUpdate = false; const pl = all.filter(m => m.userData.mat === 'oak'); for (const m of pl) m.visible = false; pyl.visible = false; uRk.value = 0; rd.setRenderTarget(rfl); rd.render(sc, rcam); for (const m of pl) m.visible = true; pyl.visible = true; uRk.value = 1;
      }
      rd.setRenderTarget(rt); rd.render(sc, cam); uRk.value = 0; const f = fokus(dt);
      mDof.uniforms.t.value = rt.texture; mDof.uniforms.d.value = rt.depthTexture; mDof.uniforms.fo.value = f; mDof.uniforms.ap.value = 4.5 * h / 1080 * kv; mDof.uniforms.mx.value = 3.6 * h / 1080 * kv; V2(mDof.uniforms.p.value, rt); pass(mDof, dof);
      let s = dof; for (let i = 0; i < NB; i++) { mDown.uniforms.t.value = s.texture; V2(mDown.uniforms.p.value, s); mDown.uniforms.f.value = i ? 0 : 1; pass(mDown, chain[i]); s = chain[i]; }
      let c = chain[NB - 1]; for (let i = NB - 2; i >= 0; i--) { mUp.uniforms.t.value = c.texture; mUp.uniforms.s.value = chain[i].texture; mUp.uniforms.k.value = 1.05; V2(mUp.uniforms.p.value, c); pass(mUp, up[i]); c = up[i]; }
      mFin.uniforms.t.value = dof.texture; mFin.uniforms.b.value = c.texture; mFin.uniforms.bk.value = .0065 * kv; mFin.uniforms.kv.value = kv; mFin.uniforms.ex.value = e * K.eks; mFin.uniforms.as.value = w / h; mFin.uniforms.wb.value.set(...WB); pass(mFin, ldr);
      mOut.uniforms.t.value = ldr.texture; V2(mOut.uniforms.p.value, ldr); mOut.uniforms.sd.value.set(Math.random(), Math.random(), .02 * kv); pass(mOut, null); W.uTM.value = 1;
    }; K.eks = 3.5;

    /* отражения комнаты: снимок из её середины уже с новыми материалами */
    function snimok() {
      const t = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), c = new THREE.CubeCamera(.05, 60, t), pm = new THREE.PMREMGenerator(rd), k = bd.map(d => d.p.rotation.y); c.position.copy(u0.uPos.value); sc.add(c); W.uTM.value = 0; for (const d of bd) if (/d[34]/.test(d.g)) { d.p.rotation.y = 0; d.p.updateMatrixWorld(true); }
      pyl.visible = false; for (let i = 0; i < 2; i++) { c.update(rd, sc); const e = pm.fromCubemap(t.texture).texture; for (const m of all) { m.material.envMap = e; if (!i) m.material.needsUpdate = true; } } pyl.visible = true; bd.forEach((d, i) => { d.p.rotation.y = k[i]; d.p.updateMatrixWorld(true); }); sc.remove(c); t.dispose(); pm.dispose(); W.uTM.value = 1;
    }
    uAvg.value = Math.max(.02, u0.uAvg.value * 1.1); sc.updateMatrixWorld(true); vkl(true); snimok(); vkl(false);
    K.set = on => { vkl(on); W.risuy(on ? K.draw : null); }; K.all = all; K.old = old; K.U = { mFin, mDof, mOut, uAvg }; K.G = G; K.WB = WB; K.pyl = pyl; return K;
  }
  return { start };
})();
