/* Показ по шагам поверх разреза: время, пауза, шаги, подписи, кнопки, камера. Им пользуются stroyka.js и trevoga.js, пригодится и для других домов.
   Показ описывают так: { SHAGI: [{ n заголовок, p подпись, t секунд, c: { az, el, d, t } камера, v скорость поворота }], klav: буква, begin(), sost(q), end(), metki(lv, q), dop: [[текст(), дело()]], klavishi: { код: дело } }.
   У шага может быть вторая камера c2: { k доля шага, az, el, d, t }. derzhat: true значит, что в конце последний кадр живёт, пока человек сам не закончит.
   sost получает { t, i, k, l, s, dt, igra } и целиком строит картинку из числа времени t, поэтому шаг назад и повтор точные. */
const Pokaz = (() => {
  let P = null; const cl = x => Math.max(0, Math.min(1, x)), pl = x => { x = cl(x); return x * x * (3 - 2 * x); };
  function start(THREE, W, S) {
    if (P) return P; const { pan, ov, el, shir } = S.vn, fok = () => ov.focus({ preventScroll: true }); let A = null, nadpis = true, posh = false, skor = 1, tm = 0;
    const css = document.createElement('style'); css.textContent = `#stp{position:absolute;left:50%;top:5vh;transform:translateX(-50%);text-align:center;pointer-events:none;opacity:0;transition:opacity .35s;max-width:min(92vw,900px);padding:.6em 3.4em 1em;background:radial-gradient(closest-side,rgba(8,12,9,.5),rgba(8,12,9,.26) 60%,transparent);text-shadow:0 2px 14px rgba(0,0,0,.8),0 0 3px rgba(0,0,0,.7)}#stp b{display:block;font-size:clamp(26px,3.3vw,58px);line-height:1.1;font-weight:700}#stp span{display:block;margin-top:.45em;font-size:clamp(15px,1.45vw,26px)}body.pokaz #stp.vi{opacity:1}
#stk{display:none;width:100%;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center}body.pokaz #stk{display:flex}body.pokaz #srez .pan>button{display:none}body.pokaz #srez .pol{display:none}#stk .lin{flex:0 0 100%;box-sizing:border-box;display:flex;gap:4px;padding:0 max(0px,calc(50% - 460px)) 4px}#stk .lin i{flex:1;height:7px;border-radius:4px;background:rgba(238,240,236,.28);overflow:hidden;cursor:pointer;pointer-events:auto;padding:0;position:relative}#stk .lin i:hover{background:rgba(238,240,236,.5)}#stk .lin u{position:absolute;left:0;top:0;bottom:0;width:0;background:#e2ad16}body.chisto #stk .lin i{pointer-events:none}`; document.head.append(css);
    const stp = el('div', '', ov); stp.id = 'stp'; const zag = el('b', '', stp), tx = el('span', '', stp), stk = el('div', '', pan); stk.id = 'stk'; const lin = el('div', 'lin', stk);
    const kn = f => { const b = el('button', '', stk, ''); b.onclick = () => { f(); fok(); }; return b; }, kz = kn(() => A?.kshag(-1)), kp = kn(() => A?.play()), kd = kn(() => A?.dalshe()), kw = kn(() => { posh = !posh; knopki(); }), ks = kn(() => { skor = skor === 1 ? .5 : skor === .5 ? 2 : 1; knopki(); }), kt = kn(() => tekst()), dop = [0, 1].map(j => kn(() => { A?.o.dop?.[j]?.[1](); knopki(); })), kk = kn(() => A?.stop(true)); kz.textContent = '◀ Назад'; kd.textContent = 'Дальше ▶';
    const tekst = () => { nadpis = !nadpis; stp.classList.toggle('vi', nadpis); knopki(); };
    function knopki() { if (!A) return; kp.textContent = A.igra ? 'Пауза' : 'Дальше'; kp.classList.toggle('vy', !A.igra); kw.textContent = posh ? 'Ждёт меня на каждом шаге' : 'Идёт без остановок'; ks.textContent = 'Скорость ' + String(skor).replace('.', ',') + '×'; kt.textContent = nadpis ? 'Убрать текст (L)' : 'Показать текст (L)'; dop.forEach((b, j) => { const d = A.o.dop?.[j]; b.style.display = d ? '' : 'none'; if (d) b.textContent = d[0](); }); kk.textContent = `Закончить (${A.o.klav})`; }
    function podpis(q) { stp.classList.remove('vi'); clearTimeout(tm); tm = setTimeout(() => { zag.textContent = q.n; tx.textContent = q.p; if (nadpis) stp.classList.add('vi'); }, 260); }
    ov.addEventListener('keydown', e => { if (!A || e.ctrlKey || e.metaKey || e.altKey) return; const f = { Space: () => A.play(), ArrowRight: () => A.dalshe(), ArrowLeft: () => A.kshag(-1), KeyL: tekst, ...A.o.klavishi }[e.code]; if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); knopki(); } }, true);
    S.vn.o.ruka = () => A?.vzyal();

    function novyi(o) {
      const SHAGI = o.SHAGI, NACH = SHAGI.reduce((a, s) => [...a, a[a.length - 1] + s.t], [0]), VSEGO = NACH[NACH.length - 1]; let t = 0, igra = false, zhdu = false, on = false, ruka = false, bylo = -1;
      const seg = SHAGI.map((s, i) => { const e = document.createElement('i'), u = document.createElement('u'); e.append(u); e.title = s.n; e.style.flexGrow = s.t; e.onclick = () => { kshag(0, i); fok(); }; return u; });
      const nomer = x => { let i = 0; while (i < SHAGI.length - 1 && x >= NACH[i + 1] - 1e-6) i++; return i; };
      function sost(dt = 0) {
        const i = nomer(t), k = cl((t - NACH[i]) / SHAGI[i].t), l = (j, a = 0, b = 1) => i > j ? 1 : i < j ? 0 : cl((k - a) / (b - a)), s = (j, a, b) => pl(l(j, a, b)); o.sost({ t, i, k, l, s, dt, igra, NACH });
        const c2 = SHAGI[i].c2, nk = i + (c2 && k >= c2.k ? .5 : 0); if (nk !== bylo) { if (Math.floor(bylo) !== i) podpis(SHAGI[i]); bylo = nk; if (!ruka) { const c = nk > i ? c2 : SHAGI[i].c, K = S.cel; K.az = S.kam.az + (((c.az - S.kam.az + 540) % 360 + 360) % 360 - 180); K.el = c.el; K.d = c.d * shir(); [K.x, K.y, K.z] = c.t; } } seg.forEach((u, j) => { u.style.width = (j < i ? 100 : j > i ? 0 : k * 100).toFixed(1) + '%'; });
      }
      function shag(dt) {
        if (igra) { const i = nomer(t), n = NACH[i + 1]; t += dt * skor; if (posh && t >= n - 1e-3 && i < SHAGI.length - 1) { t = n - 1e-4; igra = false; zhdu = true; knopki(); } if (t >= VSEGO && !o.derzhat) { t = VSEGO; stop(true); return true; } if (!ruka && t < VSEGO) S.cel.az += dt * skor * (SHAGI[i].v ?? .7); }
        sost(igra ? dt * skor : 0); return igra;
      }
      function begin() {
        if (on) return; if (A) A.stop(); A = Q; on = true; o.begin(); document.body.classList.add('pokaz'); lin.replaceChildren(...seg.map(u => u.parentElement)); t = 0; igra = true; zhdu = false; ruka = false; bylo = -1; S.krutit(false); S.vybr('dom'); S.vn.hook(shag, lv => o.metki(lv, { t, i: nomer(t), NACH }), o.tempo || 1.25); sost(); knopki(); fok();
      }
      function stop(gotovo) {
        if (!on) return; on = false; igra = false; A = null; S.vn.hook(null, null); o.end(); document.body.classList.remove('pokaz'); if (gotovo) { const a = S.cel.az; S.vybr('dom'); if (Math.abs(a - S.cel.az) < 40) S.cel.az = a; } S.paint();
      }
      function zanovo(f) { const a = on && { t, igra, ruka, bylo }; if (a) stop(); f(); if (!a) return; const cel = { ...S.cel }, kam = { ...S.kam }; begin(); t = a.t; igra = a.igra; ruka = a.ruka; bylo = a.bylo; Object.assign(S.cel, cel); Object.assign(S.kam, kam); knopki(); S.paint(); } // сменить вещи посреди показа и продолжить с того же места
      const play = x => { if (!on) return; igra = x ?? !igra; if (igra && zhdu) { t = NACH[nomer(t) + 1]; zhdu = false; } knopki(); S.paint(); };
      const kshag = (d, abs) => { if (!on) return; const i = nomer(t); if (d > 0 && i === SHAGI.length - 1) return stop(true); let j = abs ?? (d < 0 && t - NACH[i] > 1.6 ? i : i + d); j = Math.max(0, Math.min(SHAGI.length - 1, j)); t = NACH[j]; bylo = -1; ruka = false; zhdu = false; igra = true; knopki(); S.paint(); };
      const Q = { o, start: begin, stop, zanovo, play, kshag, dalshe: () => zhdu ? play(true) : kshag(1), vzyal: () => { ruka = true; }, SHAGI, NACH, VSEGO, sost, pauza(x) { igra = !x; }, get on() { return on; }, get igra() { return igra; }, get zhdu() { return zhdu; }, get t() { return t; }, set t(x) { t = x; bylo = -1; S.paint(); }, get posh() { return posh; }, set posh(x) { posh = x; knopki(); } };
      return Q;
    }
    return P = { novyi, zanovo(f) { A ? A.zanovo(f) : f(); }, stop() { A?.stop(); }, get tek() { return A; } };
  }
  return { start, zanovo(f) { P ? P.zanovo(f) : f(); }, stop() { P?.stop(); }, get tek() { return P?.tek || null; }, cl, pl };
})();
