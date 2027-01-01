// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Saisie rapide, volet (1.8.92, co-auteur : Claude) : sur téléphone, un appui sur un champ de série de Séance ouvre ce volet
// au lieu du clavier. Barre, barre courte, machine chargée de disques, haltères, machine et poulie, poids du corps, répétitions,
// durée et cardio. « Remplir la série » remplit la ligne sans la cocher et recopie la charge sur les séries
// suivantes non cochées qui avaient la même charge.
// Calculs dans js/quick_logic.js ; dessins repris de la maquette (planches 40 à 40j) ; spec : SPEC_SAISIE_RAPIDE.md du projet.
// Pavé numérique (1.8.122) : le bouton en bas à gauche passe des pastilles à un pavé qui tient dans le volet (plus de clavier
// du téléphone), puis l'icône haltère ramène aux pastilles ; le dernier choix est gardé par exercice (state.quickMemory).
const QuickInput = (() => {
  const Q = QuickLogic;
  // Mémoire par exercice (barre, machine à vide, disques) : dans l'état, donc dans la sauvegarde (1.8.107)
  const mem = Q.memoryStore(() => (typeof state !== 'undefined' ? state : null),
    typeof localStorage !== 'undefined' ? localStorage : { getItem: () => null, setItem() {} },
    () => { if (typeof saveState === 'function') saveState(); });
  const ROWS = {"bar": [["0 0 132 40", "<rect x=\"42\" y=\"17.5\" width=\"54\" height=\"5\" fill=\"url(#qs-chr)\"></rect><rect x=\"48\" y=\"17.5\" width=\"42\" height=\"5\" fill=\"url(#qs-knurl)\"></rect><rect x=\"96\" y=\"12\" width=\"5\" height=\"16\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"101\" y=\"13\" width=\"31\" height=\"14\" rx=\"2\" fill=\"url(#qs-chr)\"></rect>"], ["0 0 132 40", "<rect x=\"30\" y=\"17.5\" width=\"66\" height=\"5\" fill=\"url(#qs-chr)\"></rect><rect x=\"36\" y=\"17.5\" width=\"54\" height=\"5\" fill=\"url(#qs-knurl)\"></rect><rect x=\"96\" y=\"12\" width=\"5\" height=\"16\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"101\" y=\"13\" width=\"31\" height=\"14\" rx=\"2\" fill=\"url(#qs-chr)\"></rect>"], ["0 0 132 40", "<rect x=\"18\" y=\"16.0\" width=\"78\" height=\"8\" fill=\"url(#qs-chr)\"></rect><rect x=\"24\" y=\"16.0\" width=\"66\" height=\"8\" fill=\"url(#qs-knurl)\"></rect><rect x=\"96\" y=\"12\" width=\"5\" height=\"16\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"101\" y=\"13\" width=\"31\" height=\"14\" rx=\"2\" fill=\"url(#qs-chr)\"></rect>"], ["0 0 132 40", "<rect x=\"18\" y=\"14.5\" width=\"78\" height=\"11\" fill=\"url(#qs-chr)\"></rect><rect x=\"24\" y=\"14.5\" width=\"66\" height=\"11\" fill=\"url(#qs-knurl)\"></rect><rect x=\"96\" y=\"12\" width=\"5\" height=\"16\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"101\" y=\"13\" width=\"31\" height=\"14\" rx=\"2\" fill=\"url(#qs-chr)\"></rect>"]], "short": [["0 0 132 46", "<rect x=\"26.0\" y=\"13\" width=\"80.0\" height=\"4\" fill=\"url(#qs-chr)\"></rect><rect x=\"40.0\" y=\"13\" width=\"52.0\" height=\"4\" fill=\"url(#qs-knurl)\"></rect><rect x=\"6.0\" y=\"11.5\" width=\"17\" height=\"7\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"23.0\" y=\"9.5\" width=\"3\" height=\"11\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"109.0\" y=\"11.5\" width=\"17\" height=\"7\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"106.0\" y=\"9.5\" width=\"3\" height=\"11\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><path d=\"M6.0 27 V39 M126.0 27 V39 M6.0 33 H45.0 M87.0 33 H126.0\" class=\"qs-cote\" stroke-width=\"1\" fill=\"none\"></path><path d=\"M6.0 33 l4 -2.5 v5 z M126.0 33 l-4 -2.5 v5 z\" class=\"qs-cote-f\"></path><text x=\"66.0\" y=\"37.5\" text-anchor=\"middle\" font-family=\"Figtree, sans-serif\" font-size=\"13\" font-weight=\"600\" class=\"qs-cote-f\">120 cm</text>"], ["0 0 132 46", "<path d=\"M26.0 15 L40.4 15 L46.8 10 L54.8 20 L61.2 15 L70.8 15 L77.2 20 L85.2 10 L91.6 15 L106.0 15\" fill=\"none\" stroke=\"#5C5C66\" stroke-width=\"4.6\" stroke-linejoin=\"round\"></path><path d=\"M26.0 15 L40.4 15 L46.8 10 L54.8 20 L61.2 15 L70.8 15 L77.2 20 L85.2 10 L91.6 15 L106.0 15\" fill=\"none\" stroke=\"#C9C9CF\" stroke-width=\"2.6\" stroke-linejoin=\"round\"></path><path d=\"M26.0 15 L40.4 15 L46.8 10 L54.8 20 L61.2 15 L70.8 15 L77.2 20 L85.2 10 L91.6 15 L106.0 15\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"0.8\" stroke-linejoin=\"round\" transform=\"translate(0 -0.8)\" opacity=\"0.8\"></path><rect x=\"6.0\" y=\"11.5\" width=\"17\" height=\"7\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"23.0\" y=\"9.5\" width=\"3\" height=\"11\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"109.0\" y=\"11.5\" width=\"17\" height=\"7\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"106.0\" y=\"9.5\" width=\"3\" height=\"11\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><path d=\"M6.0 27 V39 M126.0 27 V39 M6.0 33 H45.0 M87.0 33 H126.0\" class=\"qs-cote\" stroke-width=\"1\" fill=\"none\"></path><path d=\"M6.0 33 l4 -2.5 v5 z M126.0 33 l-4 -2.5 v5 z\" class=\"qs-cote-f\"></path><text x=\"66.0\" y=\"37.5\" text-anchor=\"middle\" font-family=\"Figtree, sans-serif\" font-size=\"13\" font-weight=\"600\" class=\"qs-cote-f\">120 cm</text>"], ["0 0 132 46", "<path d=\"M26.0 15 L40.4 15 L46.8 10 L54.8 20 L61.2 15 L70.8 15 L77.2 20 L85.2 10 L91.6 15 L106.0 15\" fill=\"none\" stroke=\"#5C5C66\" stroke-width=\"4.6\" stroke-linejoin=\"round\"></path><path d=\"M26.0 15 L40.4 15 L46.8 10 L54.8 20 L61.2 15 L70.8 15 L77.2 20 L85.2 10 L91.6 15 L106.0 15\" fill=\"none\" stroke=\"#C9C9CF\" stroke-width=\"2.6\" stroke-linejoin=\"round\"></path><path d=\"M26.0 15 L40.4 15 L46.8 10 L54.8 20 L61.2 15 L70.8 15 L77.2 20 L85.2 10 L91.6 15 L106.0 15\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"0.8\" stroke-linejoin=\"round\" transform=\"translate(0 -0.8)\" opacity=\"0.8\"></path><rect x=\"6.0\" y=\"9.0\" width=\"17\" height=\"12\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"23.0\" y=\"7.0\" width=\"3\" height=\"16\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"109.0\" y=\"9.0\" width=\"17\" height=\"12\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"106.0\" y=\"7.0\" width=\"3\" height=\"16\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><path d=\"M6.0 27 V39 M126.0 27 V39 M6.0 33 H45.0 M87.0 33 H126.0\" class=\"qs-cote\" stroke-width=\"1\" fill=\"none\"></path><path d=\"M6.0 33 l4 -2.5 v5 z M126.0 33 l-4 -2.5 v5 z\" class=\"qs-cote-f\"></path><text x=\"66.0\" y=\"37.5\" text-anchor=\"middle\" font-family=\"Figtree, sans-serif\" font-size=\"13\" font-weight=\"600\" class=\"qs-cote-f\">120 cm</text>"], ["0 0 132 46", "<rect x=\"43.0\" y=\"6\" width=\"46.0\" height=\"18\" rx=\"3\" fill=\"none\" stroke=\"#5C5C66\" stroke-width=\"3.6\"></rect><rect x=\"43.0\" y=\"6\" width=\"46.0\" height=\"18\" rx=\"3\" fill=\"none\" stroke=\"#C9C9CF\" stroke-width=\"1.8\"></rect><rect x=\"57.56\" y=\"6\" width=\"4\" height=\"18\" fill=\"url(#qs-chr)\"></rect><rect x=\"57.56\" y=\"9\" width=\"4\" height=\"12\" fill=\"url(#qs-knurl)\"></rect><rect x=\"70.44\" y=\"6\" width=\"4\" height=\"18\" fill=\"url(#qs-chr)\"></rect><rect x=\"70.44\" y=\"9\" width=\"4\" height=\"12\" fill=\"url(#qs-knurl)\"></rect><rect x=\"23.0\" y=\"11.5\" width=\"17\" height=\"7\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"40.0\" y=\"9.5\" width=\"3\" height=\"11\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><rect x=\"92.0\" y=\"11.5\" width=\"17\" height=\"7\" rx=\"1.5\" fill=\"url(#qs-chr)\"></rect><rect x=\"89.0\" y=\"9.5\" width=\"3\" height=\"11\" rx=\"1\" fill=\"url(#qs-chr)\"></rect><path d=\"M23.0 27 V39 M109.0 27 V39 M23.0 33 H45.0 M87.0 33 H109.0\" class=\"qs-cote\" stroke-width=\"1\" fill=\"none\"></path><path d=\"M23.0 33 l4 -2.5 v5 z M109.0 33 l-4 -2.5 v5 z\" class=\"qs-cote-f\"></path><text x=\"66.0\" y=\"37.5\" text-anchor=\"middle\" font-family=\"Figtree, sans-serif\" font-size=\"13\" font-weight=\"600\" class=\"qs-cote-f\">86 cm</text>"]]};
  let st = null;                       // état du volet ouvert
  const $ = id => document.getElementById(id);
  const fr = v => Q.fmtKg(v);
  const touch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  // ── Dessins ───────────────────────────────────────────────────────────────
  const DEFS = `<defs><linearGradient id="qs-chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B6B73"/><stop offset="0.18" stop-color="#F7F7F9"/><stop offset="0.32" stop-color="#FFFFFF"/><stop offset="0.55" stop-color="#9A9AA3"/><stop offset="0.78" stop-color="#4A4A52"/><stop offset="0.9" stop-color="#8C8C96"/><stop offset="1" stop-color="#3A3A42"/></linearGradient><linearGradient id="qs-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A5A1E"/><stop offset="0.25" stop-color="#F2D58A"/><stop offset="0.6" stop-color="#B8862E"/><stop offset="1" stop-color="#5E4314"/></linearGradient><pattern id="qs-knurl" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0l3 3M3 0L0 3" stroke="#3A3A42" stroke-width="0.5" opacity="0.8"/></pattern><linearGradient id="qs-cyl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="0.12" stop-color="#fff" stop-opacity="0.28"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.08"/><stop offset="0.7" stop-color="#000" stop-opacity="0.08"/><stop offset="0.92" stop-color="#000" stop-opacity="0.4"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></linearGradient><radialGradient id="qs-shd"><stop offset="0" stop-color="#000" stop-opacity="0.34"/><stop offset="0.45" stop-color="#000" stop-opacity="0.16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><radialGradient id="qs-shc"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.6" stop-color="#000" stop-opacity="0.2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><filter id="qs-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter><linearGradient id="qs-frame" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1A1A1F"/><stop offset="0.6" stop-color="#3A3A42"/><stop offset="1" stop-color="#202026"/></linearGradient><linearGradient id="qs-dhx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.25"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.1"/><stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></linearGradient><radialGradient id="qs-bolt" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#A8A8B0"/><stop offset="1" stop-color="#4A4A52"/></radialGradient>`;
  // Disques : couleur, épaisseur et hauteur (barre olympique) ; plus petits sur la barre courte
  const PLATE = { 25: ['#C62B35', 17, 104], 20: ['#1B6FD8', 15, 104], 15: ['#E0A800', 13, 104], 10: ['#2E8B5E', 11, 104], 5: ['#E9E9EC', 9, 70], 2.5: ['#2E2E35', 7, 54], 1: ['#B9B9C1', 5, 40] };
  const hex2 = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const shade = (h, f) => '#' + rgb(h).map(c => hex2(c * f)).join('');
  const tint = (h, f) => '#' + rgb(h).map(c => hex2(c + (255 - c) * f)).join('');
  function plateGrad(kg) {
    const c = PLATE[kg][0];
    return `<linearGradient id="qs-pg${String(kg).replace('.', '_')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shade(c, 0.55)}"/><stop offset="0.25" stop-color="${tint(c, 0.25)}"/><stop offset="0.5" stop-color="${c}"/><stop offset="0.85" stop-color="${shade(c, 0.7)}"/><stop offset="1" stop-color="${shade(c, 0.45)}"/></linearGradient>`;
  }
  function plateSvg(kg, x, w, h, i) {
    const y = 59.5 - h / 2, id = `qs-pg${String(kg).replace('.', '_')}`;
    let s = `<g class="qs-plate" data-act="plate-at" data-i="${i}" data-kg="${kg}" data-x="${x}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="url(#${id})"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="url(#qs-cyl)"/>`;
    if (h >= 60) s += `<rect x="${x + 0.5}" y="${y + 1}" width="${w - 1}" height="5" rx="2" fill="#fff" opacity="0.12"/><rect x="${x + 0.5}" y="${y + h - 6}" width="${w - 1}" height="5" rx="2" fill="#000" opacity="0.18"/><rect x="${x + w * 0.3}" y="${y + 18}" width="${w * 0.18}" height="${h - 36}" rx="1" fill="#fff" opacity="0.14"/>`;
    return s + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="0.8"/></g>`;
  }
  // Disques posés dans l'ordre où ils ont été choisis ; resserrés s'ils dépassent le manchon
  function platesSvg(plates, x0, room, small) {
    const sorted = plates;
    const dims = sorted.map(p => { const [, w, h] = PLATE[p]; return small ? [w - 1, Math.round(h * 0.8)] : [w, h]; });
    const total = dims.reduce((s, d) => s + d[0] + 0.8, 0);
    const k = total > room ? room / total : 1;
    let x = x0, out = '';
    sorted.forEach((p, i) => { const w = dims[i][0] * k; out += plateSvg(p, Math.round(x * 10) / 10, Math.round(w * 10) / 10, dims[i][1], i); x += w + 0.8 * k; });
    return { svg: out, end: x };
  }
  const grads = plates => [...new Set([...plates, ...Object.keys(PLATE).map(Number)])].map(plateGrad).join('');
  const SPRING = '<path d="M70.4 49.5 L70.4 69.5" stroke="#1E1E23" stroke-width="1.6" stroke-linecap="round"/><path d="M73.0 49.5 L73.0 69.5" stroke="#1E1E23" stroke-width="1.6" stroke-linecap="round"/><path d="M75.6 49.5 L75.6 69.5" stroke="#1E1E23" stroke-width="1.6" stroke-linecap="round"/><path d="M78.2 49.5 L78.2 69.5" stroke="#1E1E23" stroke-width="1.6" stroke-linecap="round"/><path d="M80.8 49.5 L80.8 69.5" stroke="#1E1E23" stroke-width="1.6" stroke-linecap="round"/><path d="M83.4 49.5 L83.4 69.5" stroke="#1E1E23" stroke-width="1.6" stroke-linecap="round"/>'
    + [69.1, 71.7, 74.3, 76.9, 79.5, 82.1].map(x => `<path d="M${x} 69.5 Q${(x - 1.2).toFixed(1)} 59.5 ${x} 49.5" fill="none" stroke="#2A2A30" stroke-width="2.4" stroke-linecap="round"/><path d="M${(x - 0.5).toFixed(1)} 66.5 Q${(x - 1.4).toFixed(1)} 59.5 ${(x - 0.5).toFixed(1)} 52.5" fill="none" stroke="#9A9AA3" stroke-width="0.7" stroke-linecap="round" opacity="0.9"/>`).join('')
    + '<path d="M69.1 49.5 L83.6 30.5 M82.1 49.5 L67.6 30.5" stroke="#2A2A30" stroke-width="2.2" stroke-linecap="round"/><path d="M69.1 49.5 L83.6 30.5 M82.1 49.5 L67.6 30.5" stroke="#9A9AA3" stroke-width="0.6" stroke-linecap="round" opacity="0.8" transform="translate(-0.5 0)"/><rect x="80.6" y="20.5" width="6" height="12" rx="3" fill="#C62B35" transform="rotate(37.3 83.6 30.5)"/><rect x="81.6" y="22.0" width="1.6" height="8" rx="0.8" fill="#FFFFFF" opacity="0.35" transform="rotate(37.3 83.6 30.5)"/><rect x="64.6" y="20.5" width="6" height="12" rx="3" fill="#C62B35" transform="rotate(-37.3 67.6 30.5)"/><rect x="65.6" y="22.0" width="1.6" height="8" rx="0.8" fill="#FFFFFF" opacity="0.35" transform="rotate(-37.3 67.6 30.5)"/>';

  function loadSvg() {
    const { mode, plates } = st;
    let body;
    if (mode === 'barbell') {
      const grooves = Array.from({ length: 14 }, (_, i) => `<rect x="${134 + i * 3}" y="50" width="0.8" height="19" fill="#3A3A42" opacity="0.35"/>`).join('');
      const p = platesSvg(plates, 60, 113, false);
      body = `<ellipse cx="100" cy="114" rx="88" ry="6" fill="url(#qs-shd)"/><rect x="-96" y="55" width="136" height="9" fill="url(#qs-chr)"/><rect x="-96" y="55" width="134" height="9" fill="url(#qs-knurl)"/><rect x="40" y="51" width="6" height="17" rx="1" fill="url(#qs-chr)"/><rect x="46" y="47" width="4" height="25" rx="1" fill="url(#qs-brass)"/><rect x="50" y="45" width="7" height="29" rx="1.5" fill="url(#qs-chr)"/><rect x="57" y="50" width="118" height="19" rx="2.5" fill="url(#qs-chr)"/>${grooves}<rect x="173" y="51.5" width="7" height="16" rx="3" fill="url(#qs-chr)"/>${p.svg}`;
    } else if (mode === 'shortbar') {
      const ez = st.bar === 'ez' || st.bar === 'ez_olympique';
      const d = ez ? 'M-96 59.5 L-4 59.5 L6 52.5 L18 66.5 L28 59.5 L42 59.5' : 'M-96 59.5 L42 59.5';
      const p = platesSvg(plates, 50, 66, true);
      const clamp = plates.length ? `<g class="qs-clamp" transform="translate(${(p.end - 43.77).toFixed(2)} 19.83) scale(0.6667)">${SPRING}</g>` : '';
      body = `<ellipse cx="80" cy="108" rx="66" ry="5.5" fill="url(#qs-shd)"/><path d="${d}" fill="none" stroke="#4A4A52" stroke-width="9" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#B9B9C1" stroke-width="6.5" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round" opacity="0.85" transform="translate(0 -1.6)"/><rect x="-96" y="55" width="88" height="9" fill="url(#qs-knurl)" opacity="0.8"/><rect x="40" y="48.5" width="7" height="22" rx="1.5" fill="url(#qs-chr)"/><rect x="47" y="53" width="74" height="13" rx="2" fill="url(#qs-chr)"/><rect x="119" y="54.5" width="6" height="10" rx="2.5" fill="url(#qs-chr)"/>${p.svg}${clamp}`;
    } else {
      const p = platesSvg(plates, 61, 109, false)   // 1.8.127 : corne raccourcie de 25 (à sa demande);
      body = `<ellipse cx="30" cy="114" rx="106" ry="6" fill="url(#qs-shd)"/><rect class="qs-block" x="-96" y="8" width="143" height="104" rx="4" fill="url(#qs-frame)"/><rect x="-96" y="8" width="143" height="104" rx="4" fill="url(#qs-cyl)" opacity="0.5"/><circle cx="33" cy="20" r="2.6" fill="#8C8C96"/><circle cx="33" cy="100" r="2.6" fill="#8C8C96"/><rect x="47" y="47" width="10" height="25" rx="2" fill="url(#qs-chr)"/><rect x="57" y="50" width="115" height="19" rx="2.5" fill="url(#qs-chr)"/><rect x="170" y="51.5" width="7" height="16" rx="3" fill="url(#qs-chr)"/>${p.svg}`;
    }
    const dim = st.override != null && st.override < st.base ? ' style="opacity:0.55"' : '';
    return `<svg class="qs-load-svg" viewBox="-96 0 300 120" width="274" height="109" aria-hidden="true"${dim}>${DEFS}${grads(plates)}</defs>${body}</svg>`;
  }

  // 1.8.124 (co-auteur : Claude) : poignée, bagues et échelle du dessin fixes ; seuls les disques (et leurs embouts) grandissent
  // avec le poids. Deux haltères : le second en quinconce, derrière et plus sombre.
  const DB_PX = 0.77, DB_DX = 12, DB_DY = 12, DB_PAD = 16, DB_SMAX = 1.15;  // px par unité ; décalage de l’haltère de derrière ; place à gauche et à droite pour les plus gros disques ;
  // hauteur du dessin réglée sur le plus gros disque (DB_SMAX) pour tenir avec « × 2 » dans les 98 px du fond gris
  function dumbbellSvg(kg, count) {
    // 1.8.128 (à sa demande : « fais varier un peu plus la taille des haltères avec le poids ») : disques à l'échelle du poids,
    // en continu de 2 à 60 kg (racine carrée : les petits poids se distinguent bien), plus larges qu'hauts, la place libérée par
    // les ronds −1 / +1 le permet ; poignée, bagues et échelle du dessin toujours fixes.
    const c = Q.dumbbellColorFor(kg).background, r = Math.sqrt(Math.min(1, Math.max(0, ((Number(kg) || 0.5) - 0.5) / (Q.DUMBBELL_MAX_KG - 0.5))));   // 1.8.129 : dès 0,5 kg
    const s = 0.55 + (DB_SMAX - 0.55) * r, sw = 0.55 + 1.05 * r;                     // hauteur 55 → 115 %, largeur 55 → 160 %
    const grad = (id, col) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col, 0.5)}"/><stop offset="0.14" stop-color="${tint(col, 0.35)}"/><stop offset="0.24" stop-color="${tint(col, 0.15)}"/><stop offset="0.55" stop-color="${col}"/><stop offset="0.86" stop-color="${shade(col, 0.65)}"/><stop offset="1" stop-color="${shade(col, 0.42)}"/></linearGradient>`;
    const hw = 28 * sw, hh = 66 * s, hy = 39 - hh / 2, cw = 7, ch = 34 * s, cy = 39 - ch / 2;
    const head = (x, g) => `<rect x="${x}" y="${hy}" width="${hw}" height="${hh}" rx="${9 * s}" fill="url(#${g})"/><rect x="${x}" y="${hy}" width="${hw}" height="${hh}" rx="${9 * s}" fill="url(#qs-dhx)"/><rect x="${x}" y="${hy}" width="${hw}" height="${hh}" rx="${9 * s}" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="0.8"/><rect x="${x + 6 * sw}" y="${hy + 3 * s}" width="${16 * sw}" height="${3 * s}" rx="${1.5 * s}" fill="#fff" opacity="0.22"/>`;
    const cap = x => `<rect x="${x}" y="${cy}" width="${cw}" height="${ch}" rx="2.5" fill="url(#qs-chr)"/><circle cx="${x + cw / 2}" cy="39" r="${2.6 * s}" fill="url(#qs-bolt)" stroke="#2E2E35" stroke-width="0.5"/>`;
    const lx = 36 - hw, rx = 114;
    const one = (g, dx, dy) => `<g class="qs-db-one" transform="translate(${dx} ${dy})"><rect x="44" y="33" width="62" height="12" rx="2" fill="url(#qs-chr)"/><rect x="50" y="33" width="50" height="12" fill="url(#qs-knurl)"/><rect x="36" y="29" width="8" height="20" rx="2" fill="url(#qs-chr)"/><rect x="106" y="29" width="8" height="20" rx="2" fill="url(#qs-chr)"/>${head(lx, g)}${head(rx, g)}${cap(lx - cw)}${cap(rx + hw)}</g>`;
    const two = count === 2, vw = 150 + 2 * DB_PAD + (two ? DB_DX : 0), vy = Math.floor(39 - 33 * DB_SMAX) - 1, vh = Math.ceil(39 + 33 * DB_SMAX + 6) - vy + (two ? DB_DY : 0);
    // 1.8.127 : ombre posée au sol sous les disques (sol = bas des disques), douce et sans bord : une ombre large
    // (dégradé radial) et une ombre de contact plus sombre sous chaque disque.
    const gy = 39 + hh / 2;
    const shadow = (dx, dy) => `<g transform="translate(${dx} ${dy})"><ellipse cx="75" cy="${gy + 1}" rx="${40 + 30 * sw}" ry="${4 + 2 * s}" fill="url(#qs-shd)"/><ellipse cx="${lx + hw / 2}" cy="${gy + 0.5}" rx="${hw * 0.75}" ry="${1.6 + s}" fill="url(#qs-shc)"/><ellipse cx="${rx + hw / 2}" cy="${gy + 0.5}" rx="${hw * 0.75}" ry="${1.6 + s}" fill="url(#qs-shc)"/></g>`;
    const back = two ? `${shadow(DB_DX, 0)}${one('qs-dh2', DB_DX, 0)}` : '';
    return `<svg class="qs-db-svg" viewBox="${-DB_PAD} ${vy} ${vw} ${vh}" width="${Math.round(vw * DB_PX)}" height="${Math.round(vh * DB_PX)}" aria-hidden="true">${DEFS}${grad('qs-dh', c)}${grad('qs-dh2', shade(c, 0.78))}</defs>${back}${shadow(0, two ? DB_DY : 0)}${one('qs-dh', 0, two ? DB_DY : 0)}</svg>`;
  }

  // ── Icônes et boutons ─────────────────────────────────────────────────────
  const ico = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    kb: ico('<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7.5 14h9"/>'),
    db: ico('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
    del: ico('<path d="M9 5h10.5A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5H9l-6-7z"/><path d="M11.5 9.5l5 5M16.5 9.5l-5 5"/>'),
    close: ico('<path d="M6 6l12 12M18 6L6 18"/>'), down: ico('<path d="M12 5v14M6 13l6 6 6-6"/>'),
    left: ico('<path d="M15 6l-6 6 6 6"/>'), right: ico('<path d="M9 6l6 6-6 6"/>'),
  };
  const MINUS = '−';
  const sign = v => (v > 0 ? '+' : MINUS);
  const rb = (act, val, label, opts = {}) => `<button type="button" class="qs-rb${opts.sm ? ' sm' : ''}" data-act="${act}" data-v="${val}"${opts.dis ? ' disabled' : ''}${opts.aria ? ` aria-label="${opts.aria}"` : ''}${opts.style ? ` style="${opts.style}"` : ''}>${label}</button>`;
  const head = (label, num, unit) => `<div class="qs-zh"><span class="qs-lbl">${label}</span><span class="qs-w"><span class="qs-num">${num}</span>${unit ? `<span class="qs-unit">${unit}</span>` : ''}</span></div>`;
  const repsCol = () => `<div class="qs-zone c">${head('Réps', st.reps)}<div class="qs-col">${[5, 1, -1, -5].map(d => rb('reps', d, sign(d) + Math.abs(d), { dis: d < 0 && st.reps <= 0 })).join('')}</div></div>`;
  const zones = (left, right) => `<div class="qs-zones${right ? '' : ' one'}">${left}${right ? `<span class="qs-sep" aria-hidden="true"></span>${right}` : ''}</div>`;

  // ── Valeurs ───────────────────────────────────────────────────────────────
  const loadTotal = () => (st.override != null ? st.override : Q.totalFromBarPlates(st.base, st.plates, st.sides));
  function chargeText() {
    switch (st.mode) {
      case 'barbell': case 'shortbar': case 'platemachine': return [fr(loadTotal()), 'kg'];
      case 'dumbbell': return [fr(Q.toSetWeightValue(st.unit, st.mult)), 'kg'];
      case 'machine': return [fr(st.weight), 'kg'];
      case 'bw': return st.lest === 0 ? ['PDC', ''] : [`PDC ${st.lest > 0 ? '+' : MINUS} ${fr(Math.abs(st.lest))}`, 'kg'];
      default: return ['', ''];
    }
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────
  // 1.8.323 (co-auteur : Claude) : barres et machines à disques, les disques se glissent comme à la salle : nouveaux depuis le bout du manchon, retirés par le même chemin
  const PLATE_END = { platemachine: 182, barbell: 182, shortbar: 124 };   // bout du manchon
  function slidePlates(sheet, before) {
    if (!PLATE_END[st.mode] || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const svg = sheet.querySelector('.qs-load-svg');
    if (!svg) return;
    const left = before.slice(), fresh = [];
    svg.querySelectorAll('.qs-plate').forEach(g => {
      const i = left.findIndex(o => o.kg === g.dataset.kg);
      if (i < 0) { fresh.push(g); return; }
      const dx = left.splice(i, 1)[0].x - Number(g.dataset.x);
      if (dx) g.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], { duration: 260, easing: 'ease-out' });
    });
    fresh.forEach((g, n) => {
      const dx = PLATE_END[st.mode] - Number(g.dataset.x);
      g.animate([{ transform: `translateX(${dx}px)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'translateX(0)', offset: 0.84, easing: 'ease-out' },
        { transform: 'translateX(2.5px)', offset: 0.92 }, { transform: 'translateX(0)', opacity: 1 }],
        { duration: 460, delay: n * 260, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'backwards' });
    });
    // barre courte : la bague à ressort se pose une fois les disques en place
    const clamp = fresh.length && svg.querySelector('.qs-clamp');
    if (clamp) clamp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: (fresh.length - 1) * 260 + 400, fill: 'backwards' });
    left.forEach(o => {
      const g = o.node; g.style.pointerEvents = 'none'; g.removeAttribute('class'); g.removeAttribute('data-act'); svg.appendChild(g);
      const a = g.animate([{ transform: 'translateX(0)', opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: `translateX(${PLATE_END[st.mode] - o.x}px)`, opacity: 0 }],
        { duration: 340, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
      a.onfinish = () => g.remove();
    });
  }
  function render() {
    const sheet = $('quick-sheet');
    const before = [...sheet.querySelectorAll('.qs-load-svg .qs-plate')].map(g => ({ kg: g.dataset.kg, x: Number(g.dataset.x), node: g }));
    const name = st.exName;
    let main;
    const [num, unit] = chargeText();
    const label = st.mode === 'bw' ? 'Lest' : 'Charge';
    if (st.chooser) main = zones(`<div class="qs-zone">${head(label, num, unit)}${chooserHtml()}</div>`, repsCol());
    else if (['barbell', 'shortbar', 'platemachine'].includes(st.mode)) main = zones(`<div class="qs-zone">${head(label, num, unit)}${loadHtml()}</div>`, repsCol());
    else if (st.mode === 'dumbbell') main = zones(`<div class="qs-zone">${head(label, num, unit)}${dumbbellHtml()}</div>`, repsCol());
    else if (st.mode === 'machine' && st.sub === 'pile') main = zones(`<div class="qs-zone c">${head(label, num, unit)}${pileHtml()}</div>`, repsCol());
    else if (st.mode === 'machine') main = zones(`<div class="qs-zone c">${head(label, num, unit)}<div class="qs-g2">${[-10, 10, -5, 5, -2.5, 2.5, -1, 1].map(d => rb('w', d, sign(d) + fr(Math.abs(d)), { dis: d < 0 && st.weight <= 0 })).join('')}</div></div>`, repsCol());
    else if (st.mode === 'bw') main = zones(`<div class="qs-zone c">${head(label, num, unit)}<div class="qs-g2">${[-5, 5, -2.5, 2.5, -1, 1].map(d => rb('lest', d, sign(d) + fr(Math.abs(d)))).join('')}</div><button type="button" class="qs-pdc${st.lest === 0 ? ' on' : ''}" data-act="pdc">POIDS DU CORPS<br>SEUL</button></div>`, repsCol());
    else if (st.mode === 'reps') main = zones(`<div class="qs-zone c">${head('Réps', st.reps)}<div class="qs-row4">${[-5, -1, 1, 5].map(d => rb('reps', d, sign(d) + Math.abs(d), { dis: d < 0 && st.reps <= 0 })).join('')}</div></div>`);
    else if (st.mode === 'time') main = zones(`<div class="qs-zone c">${head('Durée', formatDurationMS(st.sec))}<div class="qs-g2">${[-30, 30, -15, 15, -5, 5].map(d => rb('sec', d, `${sign(d)}${Math.abs(d)} s`, { dis: d < 0 && st.sec <= 0 })).join('')}</div></div>`);
    else main = zones(cardioDur(), cardioDist());
    if (st.pad) main = padHtml();
    renderSheet(sheet, name, main);
    slidePlates(sheet, before);
  }
  function loadHtml() {
    const machine = st.mode === 'platemachine';
    const lever = machine
      ? `<label class="qs-empty"><input type="text" inputmode="decimal" placeholder="À vide" aria-label="Poids de la machine à vide, en kg" value="${st.empty != null ? fr(st.empty) : ''}"><span>kg</span></label>`
      : `<button type="button" class="qs-bar-btn" data-act="chooser" aria-label="Poids de la barre : ${fr(st.base)} kg">${fr(st.base)} kg</button>`;
    const rack = Q.rackFor(st.mode).map(p => rb('plate', p, fr(p), { style: `box-shadow:inset 0 0 0 3px ${PLATE[p][0]}`, dis: st.plates.length >= Q.MAX_PLATES })).join('');
    const hint = st.sides === 2 ? 'Ajouter un disque de chaque côté' : 'Ajouter un disque';
    return `<div class="qs-col"><div class="qs-load">${loadSvg()}${lever}</div><div class="qs-g4" aria-label="${hint}" role="group">${rack}${rb('unplate', 0, I.down, { aria: 'Retirer le dernier disque', dis: !st.plates.length })}</div></div>`;
  }
  // ── Cadre du volet (co-auteur : Claude) : gélule des façons de saisir propres à l'exercice, croix en haut à droite ──
  const ICON_PILE = ico('<rect x="4" y="3.5" width="16" height="4.5" rx="1.5"/><rect x="4" y="10" width="16" height="4.5" rx="1.5"/><rect x="4" y="16.5" width="16" height="4.5" rx="1.5"/>');
  // Icônes par matériel : la demi-barre et le bloc de la machine partent du bord du rond ; ± là où l'on n'a que des boutons
  const ICON_BAR = ico('<path d="M-10 12h21.5M11.5 4.5v15M15.5 6.5v11M15.5 12h7"/>');
  const ICON_PLATES = ico('<rect x="-16" y="3" width="22" height="18" fill="currentColor" stroke="none"/><path d="M6 12h5.5M11.5 4.5v15M15.5 6.5v11M15.5 12h7"/>');
  const ICON_PM = ico('<path d="M3.5 8h7M7 4.5v7M13.5 16h7M18.5 5l-13 14"/>');
  const KEYS = { barbell: [ICON_BAR, 'Barre et disques'], shortbar: [ICON_BAR, 'Barre et disques'], platemachine: [ICON_PLATES, 'Machine et disques'], dumbbell: [I.db, 'Haltères'] };
  function sheetModes() {
    const [icon, label] = KEYS[st.native] || [ICON_PM, 'Boutons plus et moins'];
    const keys = ['keys', icon, label], pile = ['pile', ICON_PILE, 'Pile de plaques'], pad = ['pad', I.kb, 'Pavé numérique'];
    if (st.native === 'machine') return Q.hasPlatesToo(st.exName) ? [['plates', ...KEYS.platemachine], pile, keys, pad] : [pile, keys, pad];
    return Q.hasStackToo(st.exName) ? [keys, pile, pad] : [keys, pad];
  }
  function renderSheet(sheet, name, main) {
    const cur = st.pad ? 'pad' : st.mode === 'machine' ? st.sub : st.native === 'machine' ? 'plates' : 'keys';
    const pill = `<div class="qs-pill" role="group" aria-label="Façon de saisir">${sheetModes().map(([v, ic, aria]) => `<button type="button" class="${v === cur ? 'on' : ''}" data-act="input-mode" data-v="${v}" aria-label="${aria}" aria-pressed="${v === cur}">${ic}</button>`).join('')}</div>`;
    const top = `<div class="qs-head"><span class="ex-icon-badge">${getIcon(name, true)}</span><b class="qs-name">${escapeHtml(name)}</b>${st.config ? '' : `<button type="button" class="sheet-close" data-act="close" aria-label="Fermer">${I.close}</button>`}</div>`;
    sheet.innerHTML = top + (st.config ? stackForm() : `${main}<div class="qs-act pill">${pill}<button type="button" class="btn qs-fill" data-act="fill">Remplir la série</button></div>`);
    sheet.setAttribute('aria-label', `Saisie rapide : ${name}`);
    const scene = sheet.querySelector('.qs-stack');
    if (scene) QuickPile.mount(scene, st.stack, st.pos.n, n => { sheet.querySelector('.qs-num').textContent = fr(Q.stackTotal(st.stack, n, st.pos.adds)); }, n => {
      st.pos.n = n; st.weight = st.pos.weight = Q.stackTotal(st.stack, n, st.pos.adds);
      sheet.querySelector('.qs-num').textContent = fr(st.weight);
    });
  }
  function pileHtml() {
    if (!st.pos || st.pos.weight !== st.weight) st.pos = { ...Q.stackLocate(st.stack, st.weight), weight: st.weight };
    const apps = ['a1', 'a2'].filter(k => st.stack[k]).map(k => { const on = st.pos.adds.includes(k); return `<button type="button" class="${on ? 'on' : ''}" data-act="stack-add" data-v="${k}" aria-pressed="${on}">+ ${fr(st.stack[k])}</button>`; }).join('');
    return `<div class="qs-apps">${apps}</div><div class="qs-stack" tabindex="0" role="slider" aria-label="Pile de plaques : glisser ou toucher une plaque"></div><button type="button" class="qs-set" data-act="stack-config">Régler la pile</button>`;
  }
  function stackForm() {
    const c = st.stack, u = c.u;
    const field = (k, label) => `<label class="qs-f">${label}<span><input class="set-input" name="${k}" inputmode="decimal" autocomplete="off" value="${c[k] ? fr(c[k]) : ''}"><i>${u}</i></span></label>`;
    return `<form class="qs-config" novalidate><p class="qs-hint">Recopie ce qui est écrit sur la machine. C'est gardé pour cet exercice.</p>
      <div class="qs-f">Unité sur la machine<span class="qs-units" data-unit="${u}">${['kg', 'lb'].map(x => `<button type="button" class="${x === u ? 'on' : ''}" data-act="stack-unit" data-v="${x}">${x}</button>`).join('')}</span></div>
      ${field('first', 'Première plaque')}${field('step', 'Écart entre deux plaques')}${field('a1', 'Appoint 1 (facultatif)')}${field('a2', 'Appoint 2 (facultatif)')}
      <div class="qs-act save"><button type="submit" class="btn qs-fill">Enregistrer</button>${rb('stack-cancel', 0, I.close, { aria: 'Annuler' })}</div></form>`;
  }
  function saveStack(e) {
    const form = e.target.closest('.qs-config');
    if (!form || !st) return;
    e.preventDefault();
    const num = k => { const v = Q.parseQuickNum(form.elements[k].value); return v > 0 && v <= 500 ? v : 0; };
    const old = st.stack, pos = st.pos;
    st.stack = { u: form.querySelector('.qs-units').dataset.unit, first: num('first') || old.first, step: num('step') || old.step, a1: num('a1'), a2: num('a2') };
    Q.rememberStack(mem, st.exName, st.stack);
    // la plaque et les appoints choisis restent : la charge suit les nouvelles valeurs
    if (pos && pos.exact) st.weight = Q.stackTotal(st.stack, pos.n, pos.adds.filter(k => st.stack[k]));
    st.pos = null; st.config = false;
    render();
  }
  function chooserHtml() {
    const short = st.mode === 'shortbar';
    const list = short ? Q.SHORT_BARS : Q.BAR_WEIGHTS;
    const names = { droite: 'Droite', ez: 'EZ', ez_olympique: 'EZ olympique', triceps: 'Triceps' };
    const rows = list.map((b, i) => {
      const [vb, svg] = ROWS[short ? 'short' : 'bar'][i];
      const on = short ? st.bar === b.id : st.bar === b.kg;
      const sub = short ? names[b.id] : `Ø ${b.mm} mm`;
      const hgt = vb.split(' ')[3];
      return `<button type="button" class="qs-choice${short ? ' tall' : ''}${on ? ' on' : ''}" data-act="pick-bar" data-v="${short ? b.id : b.kg}" aria-pressed="${on}"><span class="qs-choice-t"><span class="qs-choice-kg">${fr(b.kg)} kg</span><span class="qs-choice-sub">${sub}</span></span><svg viewBox="${vb}" width="132" height="${hgt}" aria-hidden="true">${DEFS}</defs>${svg}</svg></button>`;
    }).join('');
    return `<div class="qs-col qs-choices"><div class="qs-lbl">Poids de la barre</div>${rows}</div>`;
  }
  function dumbbellHtml() {
    const u = st.unit, rack = Q.buildDumbbellRack(st.rackStart);
    // 1.8.127 : l'anneau du poids choisi est tracé à l'intérieur du rond (56 px tout compris, comme les ronds des disques)
    const keys = rack.map(kg => { const c = Q.dumbbellColorFor(kg); return rb('db-set', kg, fr(kg), { style: `background:${c.background};color:${c.text}${kg === u ? ';box-shadow:inset 0 0 0 3px var(--text),inset 0 0 0 5px var(--card-bg)' : ''}` }); }).join('');
    return `<div class="qs-col"><div class="qs-db"><div class="qs-db-pic">${dumbbellSvg(Math.max(u, 0.5), st.count)}${st.mult === 2 ? `<span class="qs-x2">${st.count === 2 ? '× 2' : '2 côtés'}</span>` : ''}</div></div>
      <div class="qs-rack">${rb('rack', -1, I.left, { aria: 'Plus léger', dis: st.rackStart <= Q.DUMBBELL_RACK[0] })}<div class="qs-g2">${keys}</div>${rb('rack', 1, I.right, { aria: 'Plus lourd', dis: st.rackStart >= Q.DUMBBELL_MAX_KG - 6 })}</div></div>`;
  }
  function cardioDur() {
    return `<div class="qs-zone c">${head('Durée', formatDurationMS(st.sec))}<div class="qs-g2">${[-300, 300, -60, 60, -30, 30].map(d => rb('sec', d, `${sign(d)}${Math.abs(d) >= 60 ? Math.abs(d) / 60 + ' min' : Math.abs(d) + ' s'}`, { sm: true, dis: d < 0 && st.sec <= 0 })).join('')}</div></div>`;
  }
  function cardioDist() {
    const p = st.profile, floors = p.kind === 'floors';
    const lab = (s, i) => (floors ? String(s) : p.labels[i]);
    const keys = [];
    p.steps.forEach((s, i) => { keys.push(rb('dist', -s, MINUS + lab(s, i), { sm: true, dis: st.dist <= 0 })); keys.push(rb('dist', s, '+' + lab(s, i), { sm: true })); });
    // rameur et ski trainer : distance en mètres, comme le champ de la série ; tapis et vélos : en km
    const num = floors ? String(st.dist) : st.km ? Math.round(st.dist * 1000).toLocaleString('fr-FR') : fr(st.dist);
    return `<div class="qs-zone c">${head(floors ? 'Étages' : 'Distance', num, floors ? '' : st.km ? 'm' : 'km')}<div class="qs-g2">${keys.join('')}</div></div>`;
  }

  // ── Pavé numérique (1.8.122) ──────────────────────────────────────────────
  // Les cases du pavé reprennent le texte des champs de la série (comme le clavier du téléphone le faisait) :
  // w = champ Kg / Durée, r = champ Réps / Distance. kind : 'dec' (virgule permise), 'int', 'time' (chiffres → m:ss), 'lest'.
  function padFields() {
    const m = st.mode;
    if (m === 'reps') return [{ k: 'r', label: 'Réps', unit: '', kind: 'int' }];
    if (m === 'time') return [{ k: 'w', label: 'Durée', unit: '', kind: 'time' }];
    if (m === 'cardio') {
      const floors = st.info.mode === 'floors';
      return [{ k: 'w', label: 'Durée', unit: '', kind: 'time' },
        { k: 'r', label: floors ? 'Étages' : 'Distance', unit: floors ? '' : st.km ? 'm' : 'km', kind: floors || st.km ? 'int' : 'dec' }];
    }
    return [{ k: 'w', label: m === 'bw' ? 'Lest' : 'Charge', unit: 'kg', kind: m === 'bw' ? 'lest' : 'dec' },
      { k: 'r', label: 'Réps', unit: '', kind: 'int' }];
  }
  const padField = k => padFields().find(f => f.k === k);
  // Texte des cases à partir des pastilles (mêmes valeurs que « Remplir la série »)
  function padFromQuick() {
    const fs = padFields(), tapped = st.input && st.input.classList.contains('reps-input') ? 'r' : 'w';
    const v = values(), P = { active: fs.some(f => f.k === tapped) ? tapped : fs[0].k, fresh: true, sign: 1 };
    const t = x => (x == null ? '' : String(x));
    P.w = t(v.w); P.r = t(v.r);
    if (st.mode === 'bw') { P.sign = st.lest < 0 ? -1 : 1; P.w = st.lest ? t(Math.abs(st.lest)) : ''; }
    if (st.mode === 'time' || st.mode === 'cardio') P.w = st.sec > 0 ? String(Math.floor(st.sec / 60)) + String(st.sec % 60).padStart(2, '0') : '';
    st.pad = P;
  }
  // Durée : chiffres à la suite lus comme un minuteur (1, 3, 0 → 1:30) ; avec une virgule, minutes puis secondes
  // (15.30 → 15:30 ; 20. → 20:00 ; 1.5 → 1:05) (1.8.123 ; point depuis la 1.8.140)
  function padSec(raw) {
    const t = String(raw || '');
    if (t.includes('.')) { const [m, s] = t.split('.'); return (parseInt(m, 10) || 0) * 60 + (parseInt(s, 10) || 0); }
    const d = t.padStart(3, '0');
    return parseInt(d.slice(0, -2), 10) * 60 + parseInt(d.slice(-2), 10);
  }
  // Texte à écrire dans le champ de la série
  function padOut(k) {
    const P = st.pad, f = padField(k), raw = P[k] || '';
    if (!f) return null;
    if (f.kind === 'time') return formatDurationMS(padSec(raw));
    if (f.kind === 'lest') { const n = Q.parseQuickNum(raw); return n > 0 ? (P.sign < 0 ? '-' : '+') + String(n) : ''; }
    if (f.kind === 'int') return raw.replace(/^0+(?=\d)/, '');
    if (k === 'w') { const n = Q.parseQuickNum(raw); return n == null ? '' : String(n); }
    return raw.replace(/\.$/, '');                                     // distance en km (point décimal depuis la 1.8.140)
  }
  function padShow(f) {
    const P = st.pad, raw = P[f.k] || '';
    if (f.kind === 'time') return [raw.includes('.') ? (raw.split('.')[0] || '0') + ':' + raw.split('.')[1] : formatDurationMS(padSec(raw)), ''];
    if (f.kind === 'lest') { const n = Q.parseQuickNum(raw); return n > 0 || raw ? [`PDC ${P.sign < 0 ? MINUS : '+'} ${raw || '0'}`, 'kg'] : ['PDC', '']; }
    return [raw || '0', f.unit];
  }
  function padHtml() {
    const fs = padFields(), P = st.pad;
    const box = f => { const [n, u] = padShow(f); return `<button type="button" class="qs-pf${P.active === f.k ? ' on' : ''}" data-act="pad-field" data-v="${f.k}" aria-pressed="${P.active === f.k}"><span class="qs-lbl">${f.label}</span><span class="qs-w"><span class="qs-num">${escapeHtml(n)}</span>${u ? `<span class="qs-unit">${u}</span>` : ''}</span></button>`; };
    const f = padField(P.active), key = (v, label, dis, aria) => `<button type="button" class="qs-key" data-act="pad-key" data-v="${v}"${dis ? ' disabled' : ''}${aria ? ` aria-label="${aria}"` : ''}>${label}</button>`;
    const digits = [1, 2, 3, 'del', 4, 5, 6, '.', 7, 8, 9, '+'].map(d => {
      if (d === 'del') return key('del', I.del, !(P[P.active] || '').length, 'Effacer');
      if (d === '.') return key('.', '.', !['dec', 'lest', 'time'].includes(f.kind), f.kind === 'time' ? 'Point : minutes, puis secondes' : 'Point');
      if (d === '+') return key('+', '+', false, f.kind === 'lest' ? 'Lest' : 'Un de plus');
      return key(d, d);
    }).join('');
    return `<div class="qs-pfs${fs.length > 1 ? '' : ' one'}">${fs.map(box).join('')}</div>
      <div class="qs-pad">${digits}<button type="button" class="qs-key zero" data-act="pad-key" data-v="0">0</button>${key('-', MINUS, false, f.kind === 'lest' ? 'Assistance' : 'Un de moins')}</div>`;
  }
  // Touches + et − : ajoutent ou retirent 1 ; pour le lest, elles choisissent lest (+) ou assistance (−)
  function padStep(f, d) {
    const P = st.pad;
    if (f.kind === 'lest') { P.sign = d; P.fresh = false; return; }
    if (f.kind === 'time') {
      const s = Math.max(0, padSec(P[f.k]) + d);
      P[f.k] = `${Math.floor(s / 60)}.${String(s % 60).padStart(2, '0')}`;
    } else P[f.k] = String(Math.max(0, Math.round(((Q.parseQuickNum(P[f.k]) || 0) + d) * 100) / 100));
    P.fresh = true;
  }
  function padKey(v) {
    const P = st.pad, f = padField(P.active);
    let t = P.fresh ? '' : (P[P.active] || '');
    if (v === '+' || v === '-') { padStep(f, v === '+' ? 1 : -1); return; }
    if (v === 'del') { t = (P[P.active] || '').slice(0, -1); P[P.active] = t; P.fresh = false; return; }
    if (v === '.') { if (t.includes('.')) return; t = (t || '0') + '.'; }
    else {
      const dec = t.split('.')[1];
      if (dec != null && dec.length >= 2) return;                  // deux chiffres après le point au plus
      const max = f.kind === 'int' ? (st.mode === 'cardio' ? 6 : 3) : 5;
      if (t.replace('.', '').length >= max) return;
      t = (t === '0' ? '' : t) + v;
    }
    P[P.active] = t; P.fresh = false;
  }
  // Retour aux pastilles : le volet repart des valeurs du pavé, comme s'il s'ouvrait sur ces champs
  function padToQuick() {
    const w = padOut('w'), r = padOut('r');
    setup(w != null ? w : st.wText, r != null ? r : st.rText);
  }

  // ── Ouverture ─────────────────────────────────────────────────────────────
  function ensureDom() {
    if ($('quick-overlay')) return;
    const ov = document.createElement('div');
    ov.id = 'quick-overlay'; ov.className = 'sheet-overlay';
    ov.innerHTML = '<div id="quick-sheet" class="sheet qs" role="dialog" aria-modal="true" aria-label="Saisie rapide"></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    ov.querySelector('#quick-sheet').addEventListener('click', onClick);
    ov.querySelector('#quick-sheet').addEventListener('input', onEmptyInput);
    ov.querySelector('#quick-sheet').addEventListener('submit', saveStack);
  }
  function open(input) {
    const row = input.closest('.set-row'), item = input.closest('.exercise-item');
    if (!row || !item) return;
    ensureDom();
    const exName = item.dataset.ex || input.dataset.ex;
    const info = exInfo(exName), mode = Q.quickMode(exName, info);
    const wIn = row.querySelector('.weight-input'), rIn = row.querySelector('.reps-input');
    st = { row, item, exName, info, mode, input };
    st.native = mode;
    if (mode === 'platemachine' && Q.hasStackToo(exName) && Q.stackModeFor(mem, exName) === 'pile') st.mode = 'machine';
    if (mode === 'machine' && Q.stackModeFor(mem, exName) === 'plates') st.mode = 'platemachine';
    setup(wIn ? wIn.value : '', rIn ? rIn.value : '');
    if (st.mode === 'machine') { st.sub = Q.stackModeFor(mem, exName); if (st.sub === 'pad') padFromQuick(); }
    else if (Q.padFor(mem, exName)) padFromQuick();                   // dernier mode choisi pour cet exercice (1.8.122)
    $('quick-sheet').innerHTML = '';
    render();
    $('quick-overlay').classList.add('open');
    document.body.classList.add('qs-open');
  }
  // Valeurs du volet à partir du texte des champs Kg / Réps (ou Durée / Distance)
  function setup(wText, rText) {
    const { exName, info, mode } = st;                                // mode : 'machine' pendant la pile de Mollets machine, 'platemachine' pendant les disques du Tirage vertical
    const num = v => Q.parseQuickNum(v);
    Object.assign(st, { wText, rText, chooser: false, pad: null, reps: Math.max(0, Math.round(num(rText) || 0)) });
    const w = Math.max(0, num(wText) || 0);
    if (mode === 'barbell' || mode === 'shortbar' || mode === 'platemachine') {
      st.sides = mode === 'platemachine' ? Q.loadedSides(exName) : 2;
      if (mode === 'platemachine') { st.empty = Q.machineEmptyFor(mem, exName); st.base = st.empty || 0; }
      else { st.bar = Q.barWeightFor(mem, exName); st.base = Q.baseWeightFor(mem, exName, mode); }
      const kept = Q.platesFor(mem, exName, w, st.base, st.sides);   // disques posés la dernière fois
      const d = kept ? { plates: kept, rest: 0 } : w > 0 ? Q.computeBarbellLoad(w, st.base, Q.rackFor(mode), st.sides) : { plates: [], rest: 0 };
      st.plates = d.plates;
      st.override = w > 0 && (d.belowBar || Math.abs(d.rest) > 0.001) ? w : null;
    } else if (mode === 'dumbbell') {
      st.mult = Q.weightMultiplierFor(exName);
      st.count = Q.dumbbellCountFor(exName);                         // 1.8.124 : haltères dessinés (2 = quinconce)
      st.unit = Math.min(Q.DUMBBELL_MAX_KG, w);                       // la série garde le poids d'un haltère
      st.rackStart = Q.computeDumbbellRackStart(st.unit, (state && state.lastWeights || {})[exName]);
    } else if (mode === 'machine') { st.weight = w; st.stack = Q.stackFor(mem, exName); st.pos = null; st.config = false; }
    else if (mode === 'bw') { const l = parseLest(wText); st.lest = Number.isFinite(l) ? l : 0; }
    else if (mode === 'time') st.sec = Math.max(0, parseDurationInput(wText) || 0);
    else if (mode === 'cardio') {
      st.sec = Math.max(0, parseDurationInput(wText) || 0);
      st.profile = Q.cardioDistanceProfile(exName, info);
      const a = num(rText) || 0;
      st.km = info.mode !== 'floors' && !distanceInKm(exName);       // champ en mètres : volet en km
      st.dist = st.km ? Math.round(a) / 1000 : a;
    }
  }
  function close() {
    const ov = $('quick-overlay');
    if (ov) ov.classList.remove('open');
    document.body.classList.remove('qs-open');
    st = null;
    if (typeof holdSyncAll === 'function') holdSyncAll();
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  function onEmptyInput(e) {
    if (!st || !e.target.closest('.qs-empty')) return;
    const n = Q.parseQuickNum(e.target.value);
    Q.rememberMachineEmpty(mem, st.exName, e.target.value);
    st.empty = n != null && n >= 0 ? n : null; st.base = st.empty || 0; st.override = null;
    $('quick-sheet').querySelector('.qs-num').textContent = fr(loadTotal());
  }
  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !st || b.disabled) return;
    const act = b.dataset.act, v = b.dataset.v;
    const n = parseFloat(v);
    const plateTouch = () => { st.override = null; };
    switch (act) {
      case 'reps': st.reps = Q.step(st.reps, n, 'reps'); break;
      case 'w': st.weight = Q.step(st.weight, n, 'weight'); break;
      case 'lest': st.lest = Q.step(st.lest, n, 'bw'); break;
      case 'pdc': st.lest = 0; break;
      case 'sec': st.sec = Q.step(st.sec, n, 'time'); break;
      case 'dist': st.dist = Math.max(0, Math.round((st.dist + n) * 1000) / 1000); break;
      case 'plate': plateTouch(); st.plates = Q.addPlate(st.plates, n); break;
      case 'unplate': plateTouch(); st.plates = Q.removeLastPlate(st.plates); break;
      case 'plate-at': {
        plateTouch();
        st.plates = Q.removePlateAt(st.plates, Number(b.dataset.i));
        break;
      }
      case 'chooser': st.chooser = true; break;
      case 'pick-bar': {
        const val = st.mode === 'shortbar' ? v : n;
        Q.rememberBarWeight(mem, st.exName, val);
        st.bar = val; st.base = Q.baseWeightFor(mem, st.exName, st.mode); st.chooser = false;
        if (st.override != null) { const d = Q.computeBarbellLoad(st.override, st.base, Q.rackFor(st.mode), st.sides); if (!d.belowBar && !(Math.abs(d.rest) > 0.001)) { st.plates = d.plates; st.override = null; } }
        break;
      }
      case 'db': st.unit = Math.min(Q.DUMBBELL_MAX_KG, Math.max(0, st.unit + n)); st.rackStart = Q.computeDumbbellRackStart(st.unit); break;
      case 'db-set': st.unit = n; break;
      case 'rack': st.rackStart = Q.shiftDumbbellRackStart(st.rackStart, n); break;
      case 'input-mode': {
        const alt = Q.hasStackToo(st.exName) && st.native === 'platemachine';
        const next = alt && v === 'pile' ? 'machine' : v === 'plates' ? 'platemachine' : st.native;
        if (v !== 'pad' && next !== st.mode) {                        // disques ↔ pile ou boutons : la charge suit
          const now = st.pad ? { w: padOut('w'), r: padOut('r') } : values();
          st.mode = next;
          setup(now.w != null ? now.w : st.wText, now.r != null ? now.r : st.rText);
        } else if (st.pad && v !== 'pad') padToQuick();
        else if (!st.pad && v === 'pad') padFromQuick();
        if (st.mode === 'machine' && v !== 'pad') st.sub = v;
        if (st.native === 'machine' || alt) Q.rememberStackMode(mem, st.exName, v);
        else Q.rememberPad(mem, st.exName, v === 'pad');
        break;
      }
      case 'stack-add': {
        const adds = st.pos.adds.includes(v) ? st.pos.adds.filter(k => k !== v) : [...st.pos.adds, v];
        st.weight = Q.stackTotal(st.stack, st.pos.n, adds); st.pos = { n: st.pos.n, adds, exact: true, weight: st.weight }; break;
      }
      case 'stack-config': st.config = true; break;
      case 'stack-cancel': st.config = false; break;
      case 'stack-unit': {
        const box = b.parentNode; box.dataset.unit = v;
        box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        box.closest('form').querySelectorAll('.qs-f i').forEach(i => { i.textContent = v; });
        return;
      }
      case 'pad-field': st.pad.active = v; st.pad.fresh = true; break;
      case 'pad-key': padKey(v); break;
      case 'close': return close();
      case 'fill': return fill();
      default: return;
    }
    render();
  }

  // Remplit la ligne (sans la cocher) et recopie la charge sur les séries suivantes non cochées qui avaient la même charge
  function setVal(input, value, force) {
    if (!input || input.type === 'hidden' || (!force && input.value === value)) return;
    // 1.8.137 (co-auteur : Claude) : même valeur que la proposition : le champ compte quand même comme saisi
    // (brouillon écrit), sinon la séance était perdue si le téléphone rechargeait l'app
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // Texte des champs de la série pour les valeurs des pastilles (w = Kg / Durée, r = Réps / Distance ; null = champ non touché)
  function values() {
    const { mode } = st;
    let w = null, r = null;
    if (mode === 'barbell' || mode === 'shortbar' || mode === 'platemachine') w = String(loadTotal());
    else if (mode === 'dumbbell') w = String(st.unit);
    else if (mode === 'machine') w = String(st.weight);
    else if (mode === 'bw') w = st.lest === 0 ? '' : (st.lest > 0 ? '+' : '-') + Math.abs(st.lest);
    else if (mode === 'time' || mode === 'cardio') w = formatDurationMS(st.sec);
    if (mode === 'cardio') r = String(st.km ? Math.round(st.dist * 1000) : st.dist);
    else if (mode !== 'time') r = String(st.reps);
    return { w, r };
  }
  function fill() {
    const { row, mode } = st;
    const wIn = row.querySelector('.weight-input'), rIn = row.querySelector('.reps-input');
    const before = parseLest(wIn.value); // charge de la série avant remplissage (vide = 0)
    let w, r;
    if (st.pad) { w = padOut('w'); r = padOut('r'); }
    else {
      ({ w, r } = values());
      if (['barbell', 'shortbar', 'platemachine'].includes(mode) && st.override == null) Q.rememberPlates(mem, st.exName, st.plates);
    }
    if (w !== null) setVal(wIn, w, true);
    if (r !== null) setVal(rIn, r, true);
    if (typeof holdSyncRow === 'function') holdSyncRow(row);
    // 1.8.202 : un temps tenu ne se recopie pas sur les séries suivantes (il vient de leur propre chrono)
    if (w !== null && mode !== 'cardio' && mode !== 'time') {
      let next = row.nextElementSibling;
      for (; next; next = next.nextElementSibling) {
        if (!next.classList.contains('set-row') || next.classList.contains('done')) continue;
        // Montée en charge gardée (co-auteur : Claude) : 60, 60, 60 devient 65, 65, 65 mais 60, 80, 90 devient 65, 80, 90.
        // Sans événement « input » : la charge recopiée reste une proposition (grise) tant qu'elle n'est ni modifiée ni validée
        const nextIn = next.querySelector('.weight-input');
        if (parseLest(nextIn.value) === before) nextIn.value = w;
      }
      saveDraft();
    }
    close();
  }

  // ── Champs de Séance ──────────────────────────────────────────────────────
  function arm(input) {
    if (input.type === 'hidden') return;
    input.readOnly = true;
    input.setAttribute('aria-haspopup', 'dialog');
  }
  function armAll(root) { if (touch()) (root || document).querySelectorAll('#exercises-list .set-input').forEach(arm); }
  function onTap(e) {
    const input = e.target.closest && e.target.closest('#exercises-list .set-input');
    if (!input || !touch() || input.type === 'hidden' || input.classList.contains('hold-go')) return;
    // 1.8.202 : un temps inscrit ouvre son volet (chrono_tenu.js)
    if (input.value !== '' && input.closest('.set-row.hold-row') && input.matches('.weight-input')) return;
    e.preventDefault();
    open(input);
  }
  function init() {
    if (typeof document === 'undefined') return;
    document.addEventListener('click', onTap);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && st) close();
      const input = e.target.closest && e.target.closest('#exercises-list .set-input');
      if (input && input.readOnly && input.tagName === 'INPUT' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(input); }
    });
    const list = $('exercises-list');
    if (list) { armAll(); new MutationObserver(() => armAll()).observe(list, { childList: true, subtree: true }); }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
  return { open, close, fill, armAll, state: () => st };
})();
