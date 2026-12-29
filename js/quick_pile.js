// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Saisie rapide, dessin de la pile de plaques à goupille (co-auteur : Claude) : trois plaques de face, cadre et goupille
// fixes, les plaques glissent sous le doigt (ou toucher une plaque, ou flèches du clavier).
const QuickPile = (() => {
  const Q = QuickLogic;
  const fr = v => String(Math.round(v * 100) / 100);              // point décimal, comme le reste du volet
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const F = 'font-family="Saira Semi Condensed" font-weight="700" fill="#E8C93A"';
  const PITCH = 37, GAP = 18;                                   // pas entre deux plaques ; vide sous la plaque choisie
  const yOf = (n, s) => 47 + (n - s) * PITCH + GAP * clamp(n - s, 0, 1);
  const DEFS = '<defs><linearGradient id="qs-slab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E2E33"/><stop offset="1" stop-color="#161619"/></linearGradient><linearGradient id="qs-rod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#84848F"/><stop offset=".45" stop-color="#F7F7FA"/><stop offset="1" stop-color="#84848F"/></linearGradient><radialGradient id="qs-pin" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="#FF8A80"/><stop offset=".55" stop-color="#E0342B"/><stop offset="1" stop-color="#6E0F0A"/></radialGradient></defs>';
  const rod = (cx, w) => `<rect x="${cx - w / 2}" y="0" width="${w}" height="148" fill="url(#qs-rod)"/>`;
  function slab(cfg, n, y) {
    const v = Q.stackPlate(cfg, n), lb = cfg.u === 'lb';
    const other = lb ? Math.round(v / Q.LB_PER_KG * 10) / 10 : Math.floor(v * Q.LB_PER_KG);
    return `<g class="qs-slab" data-n="${n}"><rect x="4" y="${y}" width="140" height="36" rx="4" fill="url(#qs-slab)"/><rect x="7" y="${y + 1.5}" width="134" height="1.2" fill="#fff" opacity=".25"/><text x="44" y="${y + 25}" text-anchor="end" ${F} font-size="20">${n}</text><rect x="58" y="${y + 3}" width="32" height="30" rx="2" fill="#E8C93A"/><circle cx="74" cy="${y + 18}" r="7.5" fill="#0B0B0E" stroke="#8d7a1e" stroke-width="1.5"/><text x="100" y="${y + 17}" ${F} font-size="17">${fr(v)}<tspan font-size="9" dx="2">${lb ? 'LB' : 'KG'}</tspan></text><text x="100" y="${y + 31}" ${F} font-size="11.5" opacity=".8">${fr(other)}<tspan font-size="8" dx="2">${lb ? 'KG' : 'LB'}</tspan></text></g>`;
  }
  function svg(cfg, s) {
    let o = DEFS + rod(18, 7) + rod(74, 9) + rod(130, 7);
    for (let n = 1; n <= Q.STACK_PLATES; n++) { const y = yOf(n, s); if (y > -40 && y < 150) o += slab(cfg, n, y); }
    o += '<rect class="qs-frame" x="1.75" y="44.5" width="144.5" height="41" rx="7" fill="none" stroke="#E0342B" stroke-width="3.5"/><ellipse cx="77" cy="69" rx="11" ry="10" fill="#000" opacity=".45"/><circle cx="74" cy="65" r="11.5" fill="url(#qs-pin)"/>';
    return `<svg viewBox="0 0 148 148" aria-hidden="true">${o}</svg>`;
  }

  // box : élément .qs-stack ; live(n) pendant le mouvement, set(n) quand la plaque choisie change
  function mount(box, cfg, start, live, set) {
    let s = start, target = start, anim = 0, drag = null;
    const paint = () => {
      box.innerHTML = svg(cfg, s);
      box.dataset.n = target;
      box.setAttribute('aria-valuenow', target);
      box.setAttribute('aria-valuetext', `Plaque ${target}`);
    };
    const go = n => {
      target = clamp(n, 1, Q.STACK_PLATES);
      set(target);
      cancelAnimationFrame(anim);
      const from = s, t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const frame = t => {
        const p = still ? 1 : clamp((t - t0) / 360, 0, 1);
        s = from + (target - from) * (1 - Math.pow(1 - p, 3));
        paint();
        if (p < 1 && box.isConnected) anim = requestAnimationFrame(frame);
      };
      anim = requestAnimationFrame(frame);
    };
    const unit = () => box.firstElementChild.getBoundingClientRect().height / 148;   // px par unité du dessin
    box.addEventListener('pointerdown', e => {
      cancelAnimationFrame(anim);
      try { box.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà parti */ }
      drag = { y: e.clientY, s, moved: false, hist: [[e.timeStamp, e.clientY]] };
    });
    box.addEventListener('pointermove', e => {
      if (!drag) return;
      const dy = e.clientY - drag.y;
      if (Math.abs(dy) > 5) drag.moved = true;
      if (!drag.moved) return;
      s = clamp(drag.s - dy / (PITCH * unit()), 1, Q.STACK_PLATES);
      target = Math.round(s);
      drag.hist.push([e.timeStamp, e.clientY]);
      if (drag.hist.length > 5) drag.hist.shift();
      paint(); live(target);
    });
    box.addEventListener('pointerup', e => {
      if (!drag) return;
      const d = drag; drag = null;
      const r = box.firstElementChild.getBoundingClientRect(), u = unit();
      if (!d.moved) {                                           // toucher : la plaque touchée vient sous le cadre
        const y = (e.clientY - r.top) / u;
        let hit = null;
        for (let n = 1; n <= Q.STACK_PLATES; n++) { const top = yOf(n, s); if (y >= top && y < top + PITCH) hit = n; }
        go(hit ?? Math.round(s));
        return;
      }
      const [t0, y0] = d.hist[0], speed = (e.clientY - y0) / Math.max(1, e.timeStamp - t0);   // élan
      go(Math.round(s - clamp(speed * 120 / (PITCH * u), -3, 3)));
    });
    box.addEventListener('pointercancel', () => { if (drag) { drag = null; go(Math.round(s)); } });
    box.addEventListener('keydown', e => {
      const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (d) { e.preventDefault(); go(target + d); }
    });
    box.setAttribute('aria-valuemin', 1);
    box.setAttribute('aria-valuemax', Q.STACK_PLATES);
    paint();
  }
  return { mount };
})();
