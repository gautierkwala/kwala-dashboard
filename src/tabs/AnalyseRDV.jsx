// ─── ONGLET ANALYSE RDV ──────────────────────────────────────────────────────
// Le rendez-vous comme objet d'étude, pas le CA : combien on en prend, combien
// tiennent, combien de temps avant qu'ils aient lieu, et ce qu'ils deviennent.
//
// Trois dates différentes, à ne pas confondre :
//   · « pris »   → Date Prise de RDV
//   · « tenu »   → Date de RDV, statut Réalisé
//   · « signé »  → Date décision, résultat Gagné
// Chaque colonne dit laquelle elle utilise.

import { useMemo } from 'react';
import { toJSDate } from '../airtable';
import { C, COACH_COLORS } from '../theme';
import { CoachDot, Empty, MiniBar, Tile, fmtCA, fmtEUR, MOIS_COURTS } from '../ui';

const JOUR = 24 * 60 * 60 * 1000;
const TOMBES = ['No show', 'Annulé', 'Reporté']; // RDV qui n'ont pas eu lieu

function anneeDe(iso) {
  return iso ? Number(String(iso).slice(0, 4)) : null;
}

export default function AnalyseRDV({ data, coach, year }) {
  const vue = useMemo(() => {
    const rows = data?._rows || [];
    const mois = Array.from({ length: 12 }, () => ({
      pris: 0, tenus: 0, tombes: 0, signes: 0, ca: 0,
    }));
    const tot = { pris: 0, tenus: 0, tombes: 0, noshow: 0, signes: 0, perdus: 0, ca: 0,
                  delaiSum: 0, delaiNb: 0 };
    const origines = {};
    const matrice = {};      // prisPar → { rdvFaitPar → { nb, ca } }
    const apport  = {};      // prisPar → { nb, ca } quand un autre réalise

    rows.forEach(r => {
      const preneur  = r.prisPar || '—';
      const faiseur  = r.rdvFaitPar || '';
      const porteur  = faiseur || preneur;
      const isTenu   = r.statut === 'Réalisé';
      const isTombe  = TOMBES.includes(r.statut);
      const isGagne  = r.resultat === 'Gagné';
      const ca       = Number(r.caSigne) || 0;

      const anPris  = anneeDe(r.datePrise || r.dateRDV);
      const anRDV   = anneeDe(r.dateRDV);
      const anSigne = anneeDe(r.dateSign || r.dateRDV);

      // Matrice et apport : sur l'année des rendez-vous, toute l'équipe.
      if (anRDV === year && faiseur) {
        if (!matrice[preneur]) matrice[preneur] = {};
        if (!matrice[preneur][faiseur]) matrice[preneur][faiseur] = { nb: 0, ca: 0 };
        matrice[preneur][faiseur].nb++;
        if (isGagne) matrice[preneur][faiseur].ca += ca;
        if (faiseur !== preneur) {
          if (!apport[preneur]) apport[preneur] = { nb: 0, ca: 0, gagnes: 0 };
          apport[preneur].nb++;
          if (isGagne) { apport[preneur].ca += ca; apport[preneur].gagnes++; }
        }
      }

      // Le reste suit le filtre coach : « pris » se juge sur le preneur,
      // « tenu » et « signé » sur celui qui porte le rendez-vous.
      const concernePris = coach === 'tous' || preneur === coach;
      const concernePorte = coach === 'tous' || porteur === coach;

      if (concernePris && anPris === year) {
        const m = new Date(String(r.datePrise || r.dateRDV).slice(0, 10)).getMonth();
        if (!Number.isNaN(m)) mois[m].pris++;
        tot.pris++;
        const d1 = toJSDate(r.datePrise), d2 = toJSDate(r.dateRDV);
        if (d1 && d2 && d2 >= d1) { tot.delaiSum += Math.round((d2 - d1) / JOUR); tot.delaiNb++; }
      }

      if (concernePorte && anRDV === year) {
        const m = new Date(String(r.dateRDV).slice(0, 10)).getMonth();
        if (isTenu)  { if (!Number.isNaN(m)) mois[m].tenus++;  tot.tenus++; }
        if (isTombe) { if (!Number.isNaN(m)) mois[m].tombes++; tot.tombes++; }
        if (r.statut === 'No show') tot.noshow++;

        const o = r.origine || 'Non renseigné';
        if (!origines[o]) origines[o] = { pris: 0, tenus: 0, tombes: 0, signes: 0, ca: 0, delaiSum: 0, delaiNb: 0 };
        origines[o].pris++;
        if (isTenu)  origines[o].tenus++;
        if (isTombe) origines[o].tombes++;
        const d1 = toJSDate(r.datePrise), d2 = toJSDate(r.dateRDV);
        if (d1 && d2 && d2 >= d1) { origines[o].delaiSum += Math.round((d2 - d1) / JOUR); origines[o].delaiNb++; }
        if (isGagne) { origines[o].signes++; origines[o].ca += ca; }
      }

      if (concernePorte && isGagne && anSigne === year) {
        const m = new Date(String(r.dateSign || r.dateRDV).slice(0, 10)).getMonth();
        if (!Number.isNaN(m)) { mois[m].signes++; mois[m].ca += ca; }
        tot.signes++; tot.ca += ca;
      }
      if (concernePorte && r.resultat === 'Perdu' && anSigne === year) tot.perdus++;
    });

    return { mois, tot, origines, matrice, apport };
  }, [data, coach, year]);

  const { tot } = vue;
  const tauxHonore = (tot.tenus + tot.tombes) > 0 ? Math.round((tot.tenus / (tot.tenus + tot.tombes)) * 100) : null;
  const tauxConv   = (tot.signes + tot.perdus) > 0 ? Math.round((tot.signes / (tot.signes + tot.perdus)) * 100) : null;
  const delaiMoy   = tot.delaiNb ? Math.round(tot.delaiSum / tot.delaiNb) : null;
  const caParRDV   = tot.tenus ? Math.round(tot.ca / tot.tenus) : null;

  const maxCAMois = Math.max(...vue.mois.map(m => m.ca), 0);
  const preneurs  = Object.keys(vue.matrice).sort();
  const faiseurs  = Array.from(new Set(
    Object.values(vue.matrice).flatMap(l => Object.keys(l)))).sort();

  const qui = coach === 'tous' ? "l'équipe" : coach;

  return (
    <>
      {/* ── Les six chiffres du rendez-vous ───────────────────────────── */}
      <div className="g3">
        <Tile label={`RDV pris · ${year}`} value={tot.pris} sub="date de prise de RDV" />
        <Tile label="RDV tenus" value={tot.tenus} sub={`${tot.tombes} tombés à l'eau · ${tot.noshow} no show`} />
        <Tile label="Taux d'honoré" value={tauxHonore != null ? `${tauxHonore} %` : '—'}
              sub="tenus / (tenus + tombés), hors RDV à venir" />
        <Tile label="Délai prise → RDV" value={delaiMoy != null ? `${delaiMoy} j` : '—'}
              sub={`moyenne sur ${tot.delaiNb} RDV datés`} />
        <Tile label="Taux de conversion" value={tauxConv != null ? `${tauxConv} %` : '—'}
              sub={`${tot.signes} signés · ${tot.perdus} perdus`} />
        <Tile label="CA par RDV tenu" value={caParRDV != null ? fmtCA(caParRDV) : '—'}
              sub={`${fmtEUR(tot.ca)} signés sur l'année`} />
      </div>

      {/* ── Le mois par mois ──────────────────────────────────────────── */}
      <section className="card tight">
        <div className="card-hdr">
          <h2 className="h2">Mois par mois · {qui}</h2>
          <span className="note">RDV pris et tenus aux dates du rendez-vous, CA à la date de décision</span>
        </div>
        <div className="tbl-wrap">
          <table style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th>Mois</th><th className="r">Pris</th><th className="r">Tenus</th>
                <th className="r">Tombés</th><th className="r">Honoré</th>
                <th className="r">Signés</th><th className="r">CA signé</th>
                <th style={{ width: '18%' }}>Poids CA</th>
              </tr>
            </thead>
            <tbody>
              {vue.mois.map((m, i) => {
                const h = (m.tenus + m.tombes) > 0 ? Math.round((m.tenus / (m.tenus + m.tombes)) * 100) : null;
                const vide = !m.pris && !m.tenus && !m.signes && !m.tombes;
                return (
                  <tr key={i} style={vide ? { color: C.muted } : undefined}>
                    <td className="b">{MOIS_COURTS[i]}</td>
                    <td className="r">{m.pris || '—'}</td>
                    <td className="r">{m.tenus || '—'}</td>
                    <td className="r">{m.tombes || '—'}</td>
                    <td className="r" style={{ color: h == null ? C.muted : h >= 85 ? C.green : h >= 70 ? C.amber : C.red }}>
                      {h != null ? `${h} %` : '—'}
                    </td>
                    <td className="r b">{m.signes || '—'}</td>
                    <td className="r b">{m.ca ? fmtEUR(m.ca) : '—'}</td>
                    <td>{m.ca ? <MiniBar value={m.ca} max={maxCAMois} /> : null}</td>
                  </tr>
                );
              })}
              <tr style={{ borderTop: `2px solid ${C.ink}` }}>
                <td className="b">Total</td>
                <td className="r b">{tot.pris}</td>
                <td className="r b">{tot.tenus}</td>
                <td className="r b">{tot.tombes}</td>
                <td className="r b">{tauxHonore != null ? `${tauxHonore} %` : '—'}</td>
                <td className="r b">{tot.signes}</td>
                <td className="r b">{fmtEUR(tot.ca)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Qui prend, qui réalise ────────────────────────────────────── */}
      {/* Pleine largeur : à deux colonnes, la matrice perdait sa dernière
          colonne de coach et son total passait hors cadre. */}
      <div className="stack">
        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Qui prend, qui réalise</h2>
            <span className="note">RDV {year} · toute l'équipe, le filtre coach surligne sa ligne</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pris par ↓ · réalisé par →</th>
                  {faiseurs.map(f => <th key={f} className="r">{f}</th>)}
                  <th className="r">Total</th>
                </tr>
              </thead>
              <tbody>
                {preneurs.map(p => {
                  const ligne = vue.matrice[p];
                  const total = Object.values(ligne).reduce((s, v) => s + v.nb, 0);
                  const surligne = coach !== 'tous' && p === coach;
                  return (
                    <tr key={p} style={surligne ? { background: C.softBlue } : undefined}>
                      <td className="b"><CoachDot coach={p} />{p}</td>
                      {faiseurs.map(f => {
                        const v = ligne[f];
                        const propre = f === p;
                        return (
                          <td key={f} className="r"
                              style={{ color: v ? (propre ? C.ink : C.muted) : '#C9C4BD',
                                       fontWeight: v && propre ? 600 : 400 }}>
                            {v ? v.nb : '·'}
                          </td>
                        );
                      })}
                      <td className="r b">{total}</td>
                    </tr>
                  );
                })}
                {!preneurs.length && <Empty cols={2 + faiseurs.length}>Aucun RDV daté en {year}</Empty>}
              </tbody>
            </table>
          </div>
          <p className="note" style={{ marginTop: 10 }}>
            La diagonale, en noir, ce sont les RDV que la personne prend et réalise elle-même.
            Tout le reste est un apport.
          </p>
        </section>

        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">L'apport</h2>
            <span className="note">RDV pris pour quelqu'un d'autre · {year}</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Apporteur</th><th className="r">RDV apportés</th><th className="r">Signés</th><th className="r">CA généré</th><th style={{ width: '24%' }}>Poids</th></tr>
              </thead>
              <tbody>
                {(() => {
                  const liste = Object.entries(vue.apport).sort((a, b) => b[1].ca - a[1].ca);
                  const max = liste.length ? liste[0][1].ca : 0;
                  if (!liste.length) return <Empty cols={5}>Aucun apport en {year}</Empty>;
                  return liste.map(([p, v]) => (
                    <tr key={p} style={coach !== 'tous' && p === coach ? { background: C.softBlue } : undefined}>
                      <td className="b"><CoachDot coach={p} />{p}</td>
                      <td className="r">{v.nb}</td>
                      <td className="r">{v.gagnes}</td>
                      <td className="r b">{fmtEUR(v.ca)}</td>
                      <td><MiniBar value={v.ca} max={max} color={COACH_COLORS[p] || C.accent} /></td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
          <p className="note" style={{ marginTop: 10 }}>
            Le CA généré est celui des deals gagnés issus de ces rendez-vous. Il est porté par
            celui qui réalise, pas par l'apporteur — ne l'additionne pas aux deux.
          </p>
        </section>
      </div>

      {/* ── Par origine ──────────────────────────────────────────────── */}
      <section className="card tight">
        <div className="card-hdr">
          <h2 className="h2">Par origine du lead</h2>
          <span className="note">RDV {year} · {qui}</span>
        </div>
        <div className="tbl-wrap">
          <table style={{ minWidth: 680 }}>
            <thead>
              <tr>
                <th>Origine</th><th className="r">RDV</th><th className="r">Tenus</th>
                <th className="r">Honoré</th><th className="r">Délai moy.</th>
                <th className="r">Signés</th><th className="r">Conv.</th><th className="r">CA</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(vue.origines)
                .sort((a, b) => b[1].pris - a[1].pris)
                .map(([nom, o]) => {
                  const h    = (o.tenus + o.tombes) > 0 ? Math.round((o.tenus / (o.tenus + o.tombes)) * 100) : null;
                  const conv = o.tenus ? Math.round((o.signes / o.tenus) * 100) : null;
                  const d    = o.delaiNb ? Math.round(o.delaiSum / o.delaiNb) : null;
                  return (
                    <tr key={nom}>
                      <td style={nom === 'Non renseigné' ? { color: C.muted, fontStyle: 'italic' } : { fontWeight: 600 }}>{nom}</td>
                      <td className="r">{o.pris}</td>
                      <td className="r">{o.tenus}</td>
                      <td className="r" style={{ color: h == null ? C.muted : h >= 85 ? C.green : h >= 70 ? C.amber : C.red }}>
                        {h != null ? `${h} %` : '—'}
                      </td>
                      <td className="r" style={{ color: C.muted }}>{d != null ? `${d} j` : '—'}</td>
                      <td className="r b">{o.signes || '—'}</td>
                      <td className="r b" style={{ color: conv == null ? C.muted : conv >= 40 ? C.green : conv >= 25 ? C.amber : C.red }}>
                        {conv != null ? `${conv} %` : '—'}
                      </td>
                      <td className="r b">{o.ca ? fmtEUR(o.ca) : '—'}</td>
                    </tr>
                  );
                })}
              {!Object.keys(vue.origines).length && <Empty cols={8}>Aucun RDV en {year}</Empty>}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Les conventions de lecture ───────────────────────────────── */}
      <section className="card-soft" style={{ background: C.softYellow }}>
        <span className="lbl" style={{ color: C.ink }}>COMMENT CES CHIFFRES SONT COMPTÉS</span>
        <ul style={{ margin: '8px 0 0 18px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li><b>Pris</b> : à la date de prise de RDV, au nom de celui qui l'a pris.</li>
          <li><b>Tenus</b> et <b>tombés</b> : à la date du rendez-vous, au nom de celui qui le réalise. Les RDV encore à venir ne comptent pas comme tombés.</li>
          <li><b>Signés</b> et <b>CA</b> : à la date de décision, au nom de celui qui réalise le rendez-vous.</li>
          <li>L'interface Airtable « Apport RDV Alexis » rattache le CA au <b>coach attribué</b> et non à celui qui réalise le RDV. Sur un deal de 2026 — un rendez-vous réalisé par Alexis mais accompagné par Jenny — les deux lectures diffèrent de 3 500 €.</li>
        </ul>
      </section>
    </>
  );
}
