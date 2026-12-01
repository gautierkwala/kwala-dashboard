// ─── BRIQUES D'INTERFACE PARTAGÉES ──────────────────────────────────────────
// Tout ce que les quatre onglets réutilisent : formats de nombres, jauge,
// tuiles, pastilles, mini-barres. Les styles vivent dans theme.js.

import { C, COACH_COLORS, OFFRE_BADGE, STATUT_BADGE } from './theme';

/* ── Formats ──────────────────────────────────────────────────────────────── */

export function fmtCA(v) {
  if (!v || v === 0) return '—';
  // Le signe est sorti de la valeur : sans ça, un écart de −3 000 € tombait
  // sous le seuil des milliers et s'affichait « -3000 € » au lieu de « −3 k€ ».
  const abs = Math.abs(v);
  const signe = v < 0 ? '−' : '';
  if (abs >= 1000) return signe + (abs / 1000).toFixed(1).replace('.0', '').replace('.', ',') + ' k€';
  return signe + Math.round(abs) + ' €';
}
export function fmtEUR(v) {
  if (v == null) return '—';
  return Math.round(v).toLocaleString('fr-FR') + ' €';
}
export function fmtPct(num, den) {
  if (!den) return '—';
  return Math.round((num / den) * 100) + ' %';
}
export function fmtDelta(curr, prev, isCA = false) {
  if (prev == null || prev === 0) return null;
  const diff = curr - prev;
  const pct  = Math.round((diff / prev) * 100);
  const sign = diff >= 0 ? '+' : '';
  if (isCA) return { label: `${sign}${fmtCA(diff)} vs période préc.`, up: diff >= 0 };
  return { label: `${sign}${diff} (${sign}${pct}%) vs période préc.`, up: diff >= 0 };
}
export const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin',
                            'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

// Vert au-dessus de l'objectif, puis bleu, ambre, rouge. Même échelle que
// l'ancien tableau de bord, repeinte avec les couleurs de la charte.
export function gaugeColor(pct) {
  if (pct >= 1)   return C.green;
  if (pct >= 0.8) return C.accent;
  if (pct >= 0.5) return C.amber;
  return C.red;
}

/* ── Jauge en demi-cercle ─────────────────────────────────────────────────── */

export function ArcGauge({ value, max, size = 220 }) {
  const rawPct = value / (max || 1);
  const pct    = Math.min(Math.max(rawPct, 0), 1);
  const color  = gaugeColor(rawPct);
  const h   = Math.round(size * 0.58);
  const r   = size / 2 - 18;
  const cx  = size / 2;
  const cy  = h - 13;
  const arc = Math.PI * r;
  return (
    <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`} aria-hidden="true">
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none" stroke={C.ground} strokeWidth="16" strokeLinecap="round" />
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none" stroke={color} strokeWidth="16" strokeLinecap="round"
            strokeDasharray={arc} strokeDashoffset={arc * (1 - pct)}
            style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(.4,0,.2,1)' }} />
      <text x={cx} y={cy - 8} textAnchor="middle"
            style={{ fill: rawPct >= 1 ? color : C.ink, fontSize: 32, fontWeight: 800,
                     fontStyle: 'italic', fontFamily: 'Asap, sans-serif' }}>
        {Math.round(rawPct * 100)}%
      </text>
    </svg>
  );
}

/* ── Tuiles et pastilles ──────────────────────────────────────────────────── */

export function Tile({ label, value, sub, children }) {
  return (
    <div className="tile">
      <span className="lbl">{label}</span>
      <span className="num">{value}</span>
      {sub && <span className="tile-sub">{sub}</span>}
      {children}
    </div>
  );
}

export function Tag({ children, bg }) {
  return <span className="tag" style={bg ? { background: bg } : undefined}>{children}</span>;
}

export function Badge({ offre }) {
  return <Tag bg={OFFRE_BADGE[offre] || C.ground}>{offre || '—'}</Tag>;
}

export function StatutBadge({ statut }) {
  return <Tag bg={STATUT_BADGE[statut] || C.ground}>{statut || '—'}</Tag>;
}

export function CoachDot({ coach }) {
  return (
    <span style={{ width: 9, height: 9, borderRadius: '50%', display: 'inline-block',
                   marginRight: 7, verticalAlign: 'middle',
                   background: COACH_COLORS[coach] || '#9A958E' }} />
  );
}

export function Bar({ pct, color = C.accent }) {
  return (
    <div className="bar-bg">
      <div className="bar-fill" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }} />
    </div>
  );
}

// Barre de comparaison dans une cellule de tableau.
export function MiniBar({ value, max, color = C.accent }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="minibar-bg">
      <div className="minibar" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Delta({ d }) {
  if (!d) return <span className="neu">— pas de données préc.</span>;
  return <span className={d.up ? 'up' : 'dn'}>{d.up ? '↑' : '↓'} {d.label}</span>;
}

export function Empty({ cols, children }) {
  return <tr><td className="empty" colSpan={cols}>{children}</td></tr>;
}

/* ── Icônes de navigation ─────────────────────────────────────────────────── */

const svg = (d) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

export const ICONS = {
  commercial: svg(<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />),
  production: svg(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  analyse:    svg(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-4.3-4.3" /></>),
  formations: svg(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9l5 3-5 3z" /></>),
  appel:      svg(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>),
};
