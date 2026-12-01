// ─── CHARTE KWALA ────────────────────────────────────────────────────────────
// Reprise du Prototype Kwala V0 : fond Alabaster, encre Onyx, accent Wisteria,
// titres en Asap italic 800, mots d'accent en Kaushan Script, texte en DM Sans.
// Les cartes sont blanches, rayon 20, sans ombre ni bordure.

export const C = {
  ground: '#EAE7E4',
  surface: '#FFFFFF',
  ink: '#12130F',
  accent: '#8093F1',
  line: '#DAD6D1',
  rule: '#EAE7E4',
  muted: '#5B5C57',
  green: '#1E8C55',
  red: '#C0392B',
  amber: '#A86B00',
  yellow: '#F6BF26',
  softBlue: '#E3E8FC',
  softGreen: '#D6F0E2',
  softYellow: '#FCEFC7',
  softOrange: '#FFD7B5',
  softViolet: '#E4E0F7',
  softRed: '#FDE6D8',
};

// Les couleurs de coach restent distinctes de la charte : elles servent à
// identifier une personne dans un tableau, pas à décorer.
export const COACH_COLORS = {
  Alexis: '#3F51B5', Rémi: '#7F77DD', Mathilde: '#C0392B',
  Jenny: '#A86B00', Gautier: '#1E8C55',
};

// Pastilles d'offre et de statut : fonds doux de la charte, encre en texte.
export const OFFRE_BADGE = {
  'Equipe':       C.softGreen,
  'Dirigeant':    C.softYellow,
  'Prescripteur': C.softViolet,
};
export const STATUT_BADGE = {
  'Closing':  C.softOrange,
  'Chaud':    C.softOrange,
  'En cours': C.softBlue,
  'Froid':    C.ground,
  'Gagné':    C.softGreen,
  'Perdu':    C.softRed,
};

export const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Asap:ital,wght@0,400..800;1,400..800&family=DM+Sans:opsz,wght@9..40,400..700&family=Kaushan+Script&display=swap');

  :root {
    --ground: ${C.ground}; --surface: ${C.surface}; --ink: ${C.ink};
    --accent: ${C.accent}; --line: ${C.line}; --rule: ${C.rule}; --muted: ${C.muted};
    --green: ${C.green}; --red: ${C.red}; --amber: ${C.amber}; --yellow: ${C.yellow};
    --soft-blue: ${C.softBlue}; --soft-green: ${C.softGreen}; --soft-yellow: ${C.softYellow};
    --soft-orange: ${C.softOrange}; --soft-violet: ${C.softViolet}; --soft-red: ${C.softRed};
    color-scheme: light;
  }
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: var(--ground);
    font-family: 'DM Sans', system-ui, sans-serif;
    color: var(--ink);
    -webkit-font-smoothing: antialiased;
  }
  :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }

  /* ── Coquille ─────────────────────────────────────────────────────────── */
  .app { display: flex; min-height: 100vh; }
  .sb {
    width: 248px; flex-shrink: 0; background: var(--surface);
    border-right: 1px solid var(--line); padding: 26px 16px;
    display: flex; flex-direction: column; gap: 14px;
    position: sticky; top: 0; height: 100vh; overflow-y: auto;
  }
  .sb-logo { width: 112px; height: auto; margin-left: 12px; }
  .sb-grp { margin: 12px 0 2px 14px; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; color: var(--muted); }
  .sb-nav { display: flex; flex-direction: column; gap: 2px; }
  .sb-grow { flex-grow: 1; }
  .nv {
    display: flex; align-items: center; gap: 12px; min-height: 38px;
    padding: 6px 14px; border-radius: 12px; font-size: 14.5px; font-weight: 500;
    border: none; background: transparent; color: var(--ink);
    font-family: inherit; text-align: left; width: 100%; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .nv:hover { background: var(--ground); }
  .nv.on { background: var(--ink); color: #fff; font-weight: 600; }
  .nv svg { flex-shrink: 0; }
  .sb-foot { font-size: 12px; color: var(--muted); padding: 0 14px; line-height: 1.45; }
  .sb-foot a { color: var(--ink); font-weight: 600; }

  .main { flex-grow: 1; min-width: 0; padding: 32px 36px 56px; display: flex; flex-direction: column; gap: 22px; }
  .head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap; }
  .head-txt { display: flex; flex-direction: column; gap: 6px; }

  /* ── Typographie ──────────────────────────────────────────────────────── */
  .h1 { font-family: Asap, sans-serif; font-style: italic; font-weight: 800; font-size: 38px; line-height: 1.05; }
  .script { font-family: 'Kaushan Script', cursive; font-weight: 400; font-style: normal; color: var(--accent); font-size: 0.9em; }
  .lede { font-size: 15px; color: var(--muted); line-height: 1.5; }
  .h2 { font-family: Asap, sans-serif; font-style: italic; font-weight: 800; font-size: 22px; }
  .h3 { font-size: 15px; font-weight: 700; }
  .num { font-family: Asap, sans-serif; font-style: italic; font-weight: 800; font-size: 30px; line-height: 1; }
  .num-xl { font-family: Asap, sans-serif; font-style: italic; font-weight: 800; font-size: 34px; line-height: 1; }
  .lbl { font-size: 11.5px; font-weight: 600; letter-spacing: 0.06em; color: var(--muted); text-transform: uppercase; }
  .note { font-size: 13px; color: var(--muted); line-height: 1.5; }
  .up { color: var(--green); } .dn { color: var(--red); } .neu { color: var(--muted); }

  /* ── Cartes et grilles ────────────────────────────────────────────────── */
  .card { background: var(--surface); border-radius: 20px; padding: 22px 24px; }
  .card.tight { padding: 18px 20px; }
  .card-dark { background: var(--ink); color: #fff; border-radius: 20px; padding: 24px 26px; }
  .card-dark .lbl { color: var(--accent); }
  .card-soft { border-radius: 20px; padding: 18px 20px; font-size: 14px; line-height: 1.5; }
  .card-hdr { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 10px; flex-wrap: wrap; }
  .g2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
  .g3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
  .g4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
  .g5 { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; }
  .span2 { grid-column: span 2; }
  .stack { display: flex; flex-direction: column; gap: 20px; }

  /* ── Tuile de chiffre ─────────────────────────────────────────────────── */
  .tile { background: var(--surface); border-radius: 20px; padding: 18px; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  .tile .num { font-size: 28px; }
  .tile-sub { font-size: 12.5px; color: var(--muted); line-height: 1.35; }

  /* ── Jauges ───────────────────────────────────────────────────────────── */
  .gauge { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .bar-bg { height: 10px; border-radius: 999px; background: var(--ground); overflow: hidden; }
  .card-dark .bar-bg { background: #34352F; }
  .bar-fill { height: 10px; border-radius: 999px; background: var(--accent); }

  /* ── Pastilles et boutons ─────────────────────────────────────────────── */
  .tag { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 12px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; background: var(--ground); color: var(--ink); }
  .btn-pill { height: 36px; padding: 0 16px; border-radius: 999px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: 600 13px 'DM Sans', sans-serif; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .btn-pill:hover { border-color: var(--ink); }
  .btn-pill.on { border-color: var(--ink); background: var(--ink); color: #fff; }
  .btn-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .stepper { display: flex; align-items: center; height: 38px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); overflow: hidden; }
  .stepper button { width: 36px; height: 36px; border: none; background: transparent; font-size: 17px; cursor: pointer; color: var(--ink); }
  .stepper button:hover { background: var(--ground); }
  .stepper span { padding: 0 14px; font-weight: 600; font-size: 14px; border-left: 1px solid var(--line); border-right: 1px solid var(--line); line-height: 36px; white-space: nowrap; }
  .link { font-size: 13px; color: var(--ink); font-weight: 600; text-decoration: none; border-bottom: 1px solid var(--line); }

  /* ── Tableaux ─────────────────────────────────────────────────────────── */
  .tbl-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { text-align: left; padding: 10px 12px; font-size: 11.5px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap; }
  td { padding: 11px 12px; border-top: 1px solid var(--rule); }
  .r { text-align: right; }
  .b { font-weight: 600; }
  tbody tr:hover td { background: #FBFAF9; }
  .empty { padding: 22px; text-align: center; color: var(--muted); font-size: 13.5px; }

  /* ── Mini-barres dans les tableaux ────────────────────────────────────── */
  .minibar { height: 8px; border-radius: 999px; background: var(--accent); min-width: 2px; }
  .minibar-bg { height: 8px; border-radius: 999px; background: var(--ground); width: 100%; }

  /* ── Analyse d'un rendez-vous ─────────────────────────────────────────── */
  .drop {
    border: 2px dashed var(--line); border-radius: 16px; padding: 26px 20px;
    display: flex; flex-direction: column; align-items: center; gap: 10px;
    text-align: center; cursor: pointer; background: #FCFBFA;
  }
  .drop:hover, .drop.over { border-color: var(--accent); background: #F6F6FE; }
  .drop input { display: none; }

  .field { display: flex; flex-direction: column; gap: 6px; }
  .field > span { font-size: 13px; font-weight: 600; color: var(--muted); }
  input.k, textarea.k, select.k {
    font-family: inherit; font-size: 14.5px; color: var(--ink); background: #fff;
    border: 1.5px solid var(--line); border-radius: 12px; padding: 10px 12px; width: 100%;
  }
  input.k:focus, textarea.k:focus { border-color: var(--accent); outline: none; }
  textarea.k { resize: vertical; min-height: 40px; }

  .seg { display: inline-flex; gap: 4px; flex-shrink: 0; }
  .seg button {
    width: 38px; height: 34px; border-radius: 10px; border: 1.5px solid var(--line);
    background: #fff; color: var(--ink); font: 700 14px 'DM Sans', sans-serif; cursor: pointer;
  }
  .seg button:hover { border-color: var(--ink); }
  .seg button.on { border-color: var(--ink); background: var(--ink); color: #fff; }

  .crit { display: flex; align-items: flex-start; gap: 14px; padding: 12px 0; border-top: 1px solid var(--rule); }
  .crit-txt { flex-grow: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .crit-nom { font-size: 14.5px; font-weight: 600; }
  .crit-rep { font-size: 13px; color: var(--muted); line-height: 1.45; }

  .frise { display: flex; gap: 8px; align-items: stretch; }
  .frise-step {
    flex: 1 1 0; min-width: 0; border-radius: 14px; padding: 12px 10px;
    display: flex; flex-direction: column; gap: 6px; background: var(--ground);
  }
  .frise-n { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; opacity: 0.7; }
  .frise-t { font-size: 13.5px; font-weight: 600; line-height: 1.2; }
  .frise-s { font-size: 12px; opacity: 0.8; margin-top: auto; }

  .accord { border-top: 1px solid var(--rule); }
  .accord summary { cursor: pointer; padding: 12px 0; font-size: 15px; font-weight: 600; list-style: none; display: flex; gap: 10px; align-items: center; }
  .accord summary::-webkit-details-marker { display: none; }
  .accord summary::before { content: '+'; width: 20px; height: 20px; border-radius: 6px; background: var(--ground); display: inline-flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
  .accord[open] summary::before { content: '−'; }
  .accord-body { padding: 0 0 14px 30px; display: flex; flex-direction: column; gap: 12px; }

  /* ── Le Parcours, côté coaché ─────────────────────────────────────────── */
  .pc { display: flex; min-height: 100vh; }
  .pc-nav {
    width: 300px; flex-shrink: 0; background: var(--surface);
    border-right: 1px solid var(--line); padding: 26px 14px 40px;
    position: sticky; top: 0; height: 100vh; overflow-y: auto;
  }
  .pc-main { flex-grow: 1; min-width: 0; padding: 36px 44px 72px; max-width: 920px; }
  .pc-mod { border-radius: 12px; padding: 8px 12px; cursor: pointer; }
  .pc-mod:hover { background: var(--ground); }
  .pc-mod.on { background: var(--ground); }
  .pc-mod-t { font-size: 14.5px; font-weight: 600; display: flex; gap: 10px; align-items: baseline; }
  .pc-mod-n { font-size: 11px; font-weight: 700; color: var(--muted); flex-shrink: 0; }
  .pc-chap { display: block; width: 100%; text-align: left; border: none; background: transparent;
             font-family: inherit; font-size: 13.5px; color: var(--muted); cursor: pointer;
             padding: 6px 12px 6px 34px; border-radius: 10px; line-height: 1.35; }
  .pc-chap:hover { background: var(--ground); color: var(--ink); }
  .pc-chap.on { background: var(--ink); color: #fff; font-weight: 600; }
  .pc-video { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 18px;
              overflow: hidden; background: var(--ink); }
  .pc-video iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }

  /* Le texte repris de Notion : on le laisse respirer. */
  .pc-txt { font-size: 16px; line-height: 1.65; }
  .pc-txt h2 { font-family: Asap, sans-serif; font-style: italic; font-weight: 800; font-size: 24px; margin: 34px 0 10px; }
  .pc-txt h3 { font-size: 17px; font-weight: 700; margin: 24px 0 6px; }
  .pc-txt p { margin: 12px 0; }
  .pc-txt ul, .pc-txt ol { margin: 12px 0 12px 22px; display: flex; flex-direction: column; gap: 6px; }
  .pc-txt blockquote { margin: 16px 0; padding: 12px 18px; border-left: 3px solid var(--accent);
                       background: #FBFAF9; border-radius: 0 12px 12px 0; font-style: italic; }
  .pc-txt img { max-width: 100%; border-radius: 14px; margin: 16px 0; }
  .pc-txt table { margin: 16px 0; font-size: 14.5px; }
  .pc-txt td { vertical-align: top; }
  .pc-txt a { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }

  .pc-echelle { display: flex; gap: 6px; flex-wrap: wrap; }
  .pc-echelle button { width: 40px; height: 40px; border-radius: 12px; border: 1.5px solid var(--line);
                       background: #fff; font: 700 15px 'DM Sans', sans-serif; cursor: pointer; }
  .pc-echelle button:hover { border-color: var(--ink); }
  .pc-echelle button.on { background: var(--ink); color: #fff; border-color: var(--ink); }

  @media print {
    .pc-nav, .pc-video, .btn-pill, .btn-row, .no-print { display: none !important; }
    .pc, .pc-main { display: block; padding: 0; max-width: none; }
    body { background: #fff; }
    .card, .card-soft { background: #fff; padding: 0; }
    .pc-txt { font-size: 11pt; line-height: 1.5; }
    .pc-txt h2 { font-size: 15pt; margin-top: 18pt; page-break-after: avoid; }
    .pc-txt h3 { font-size: 12pt; page-break-after: avoid; }
    .pc-txt blockquote { background: #fff; border-left: 2px solid #999; }
    .pc-txt img, .pc-txt table, .pc-txt blockquote { page-break-inside: avoid; }
    a[href]::after { content: ""; }
  }

  @media (max-width: 900px) {
    .app { flex-direction: column; }
    .sb {
      width: auto; height: auto; position: sticky; top: 0; z-index: 20;
      flex-direction: row; align-items: center; gap: 6px;
      overflow-x: auto; padding: 10px 12px;
      border-right: none; border-bottom: 1px solid var(--line);
    }
    .sb-logo { width: 78px; margin: 0 6px 0 2px; }
    .sb-grp, .sb-grow, .sb-foot { display: none; }
    .sb-nav { flex-direction: row; gap: 6px; }
    .nv { min-height: 34px; padding: 6px 12px; font-size: 13.5px; white-space: nowrap; }
    .main { padding: 18px 14px 40px; gap: 18px; }
    .h1 { font-size: 27px; }
    .h2 { font-size: 19px; }
    .num-xl { font-size: 26px; }
    .g2, .g3 { grid-template-columns: 1fr; gap: 12px; }
    .g4, .g5 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .span2 { grid-column: auto; }
    .card { padding: 18px; border-radius: 16px; }
    .tile { padding: 14px 10px; }
    .tile .num { font-size: 23px; }
    .frise { flex-wrap: wrap; }
    .frise-step { flex: 1 1 42%; }
    .crit { flex-direction: column; gap: 8px; }
    .pc { flex-direction: column; }
    .pc-nav { width: auto; height: auto; position: static; border-right: none;
              border-bottom: 1px solid var(--line); padding: 14px; }
    .pc-main { padding: 20px 16px 48px; }
  }
  @media (max-width: 560px) {
    .g2, .g3 { grid-template-columns: 1fr; }
    .g4, .g5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`;
