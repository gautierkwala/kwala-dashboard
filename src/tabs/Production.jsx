// ─── ONGLET PRODUCTION ───────────────────────────────────────────────────────
// Ce qui est en cours de livraison : les accompagnements signés, qui les porte,
// quand ils s'arrêtent. Lu sur les opportunités gagnées (date de début, date de
// fin calculée, CA signé) — aucune autre table n'est interrogée.
//
// Le prototype montre en plus le temps passé par couleur d'agenda. Cette
// mesure-là n'existe pas encore dans la base : elle demande la remontée des
// couleurs Google Agenda par l'extension. La carte en bas de page le dit.

import { useMemo } from 'react';
import { toJSDate, fmtDateFR } from '../airtable';
import { C, COACH_COLORS } from '../theme';
import { Badge, CoachDot, Empty, MiniBar, Tile, fmtCA, fmtEUR, MOIS_COURTS } from '../ui';

const JOUR = 24 * 60 * 60 * 1000;

export default function Production({ data, coach, year, month, monthLabel }) {
  const vue = useMemo(() => {
    const rows = data?._rows || [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const actifs = [], aVenir = [], termines = [];
    let sansDebut = 0;
    const parCoach = {};
    const finsParMois = {};

    rows.forEach(r => {
      if (r.resultat !== 'Gagné') return;
      const porteur = r.rdvFaitPar || r.prisPar || '—';
      if (coach !== 'tous' && porteur !== coach) return;

      const debut = toJSDate(r.dateDebut);
      const fin   = toJSDate(r.dateFin);
      if (!debut) { sansDebut++; return; }

      const ca = Number(r.caSigne) || 0;
      const ligne = {
        entreprise: r.entreprise, contact: r.contact, coach: porteur, offre: r.offre,
        debut, fin, ca, opco: r.opco,
        debutFR: fmtDateFR(r.dateDebut), finFR: fmtDateFR(r.dateFin),
        joursRestants: fin ? Math.ceil((fin - today) / JOUR) : null,
        dureeMois: fin ? Math.max(1, Math.round((fin - debut) / JOUR / 30.4)) : null,
      };

      if (fin && fin < today)        termines.push(ligne);
      else if (debut > today)        aVenir.push(ligne);
      else                           actifs.push(ligne);

      // Échéancier : les fins de l'année affichée, tous statuts confondus.
      if (fin && fin.getFullYear() === year) {
        const k = fin.getMonth();
        if (!finsParMois[k]) finsParMois[k] = { nb: 0, ca: 0 };
        finsParMois[k].nb++;
        finsParMois[k].ca += ca;
      }
    });

    actifs.forEach(l => {
      if (!parCoach[l.coach]) parCoach[l.coach] = { nb: 0, ca: 0 };
      parCoach[l.coach].nb++;
      parCoach[l.coach].ca += l.ca;
    });

    actifs.sort((a, b) => (a.joursRestants ?? 99999) - (b.joursRestants ?? 99999));
    aVenir.sort((a, b) => a.debut - b.debut);

    const caActif  = actifs.reduce((s, l) => s + l.ca, 0);
    const durees   = actifs.filter(l => l.dureeMois).map(l => l.dureeMois);
    const dureeMoy = durees.length ? Math.round(durees.reduce((s, d) => s + d, 0) / durees.length) : null;
    const fin30    = actifs.filter(l => l.joursRestants != null && l.joursRestants <= 30).length;
    const demarragesMois = [...actifs, ...termines, ...aVenir].filter(
      l => l.debut.getFullYear() === year && l.debut.getMonth() === month).length;
    const sansFin = actifs.filter(l => !l.fin).length;

    return { actifs, aVenir, termines, sansDebut, sansFin, parCoach, finsParMois,
             caActif, dureeMoy, fin30, demarragesMois };
  }, [data, coach, year, month]);

  const coachs = Object.entries(vue.parCoach).sort((a, b) => b[1].ca - a[1].ca);
  const maxCA  = coachs.length ? coachs[0][1].ca : 0;

  return (
    <>
      {/* ── Les chiffres de la production ──────────────────────────────── */}
      <div className="g5">
        <Tile label="Accompagnements actifs" value={vue.actifs.length}
              sub={vue.aVenir.length ? `${vue.aVenir.length} démarrage${vue.aVenir.length > 1 ? 's' : ''} à venir` : 'aucun démarrage à venir'} />
        <Tile label="CA en production" value={fmtCA(vue.caActif)} sub="signé sur les accompagnements actifs" />
        <Tile label="Durée moyenne" value={vue.dureeMoy != null ? `${vue.dureeMoy} mois` : '—'} sub="début → fin" />
        <Tile label="Fins sous 30 jours" value={vue.fin30}
              sub={vue.fin30 ? 'renouvellements à préparer' : 'rien à préparer'} />
        <Tile label={`Démarrages · ${monthLabel}`} value={vue.demarragesMois} sub="date de début dans le mois" />
      </div>

      {/* ── Charge par coach ──────────────────────────────────────────── */}
      <div className="g2">
        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">La charge, par coach</h2>
            <span className="note">accompagnements actifs</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Coach</th><th className="r">Actifs</th><th className="r">CA porté</th><th style={{ width: '30%' }}>Part</th></tr></thead>
              <tbody>
                {coachs.map(([c, v]) => (
                  <tr key={c}>
                    <td className="b"><CoachDot coach={c} />{c}</td>
                    <td className="r">{v.nb}</td>
                    <td className="r b">{fmtEUR(v.ca)}</td>
                    <td><MiniBar value={v.ca} max={maxCA} color={COACH_COLORS[c] || C.accent} /></td>
                  </tr>
                ))}
                {!coachs.length && <Empty cols={4}>Aucun accompagnement actif</Empty>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Les fins de {year}, mois par mois</h2>
            <span className="note">pour anticiper les renouvellements</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Mois</th><th className="r">Fins</th><th className="r">CA concerné</th><th style={{ width: '30%' }}>Poids</th></tr></thead>
              <tbody>
                {(() => {
                  const entries = Object.entries(vue.finsParMois).sort((a, b) => Number(a[0]) - Number(b[0]));
                  const max = entries.reduce((m, [, v]) => Math.max(m, v.ca), 0);
                  if (!entries.length) return <Empty cols={4}>Aucune fin d'accompagnement en {year}</Empty>;
                  return entries.map(([m, v]) => (
                    <tr key={m}>
                      <td className="b">{MOIS_COURTS[Number(m)]}</td>
                      <td className="r">{v.nb}</td>
                      <td className="r b">{fmtEUR(v.ca)}</td>
                      <td><MiniBar value={v.ca} max={max} /></td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ── Les accompagnements actifs ────────────────────────────────── */}
      <section className="card tight">
        <div className="card-hdr">
          <h2 className="h2">Les accompagnements en cours</h2>
          <span className="note">triés par date de fin · {vue.actifs.length} ligne{vue.actifs.length > 1 ? 's' : ''}</span>
        </div>
        <div className="tbl-wrap">
          <table style={{ minWidth: 720 }}>
            <thead>
              <tr>
                <th>Client</th><th>Coach</th><th>Offre</th>
                <th className="r">Début</th><th className="r">Fin</th>
                <th className="r">Reste</th><th className="r">CA signé</th>
              </tr>
            </thead>
            <tbody>
              {vue.actifs.map((l, i) => (
                <tr key={i}>
                  <td>
                    <span className="b">{l.entreprise || l.contact || '—'}</span>
                    {l.opco && <span className="tag" style={{ marginLeft: 8, background: C.softViolet, height: 22, fontSize: 11 }}>OPCO</span>}
                  </td>
                  <td><CoachDot coach={l.coach} />{l.coach}</td>
                  <td><Badge offre={l.offre} /></td>
                  <td className="r" style={{ color: C.muted }}>{l.debutFR || '—'}</td>
                  <td className="r" style={{ color: C.muted }}>{l.finFR || '—'}</td>
                  <td className="r b" style={{ color: l.joursRestants == null ? C.muted : l.joursRestants <= 7 ? C.red : l.joursRestants <= 30 ? C.amber : C.ink }}>
                    {l.joursRestants != null ? `${l.joursRestants} j` : 'fin inconnue'}
                  </td>
                  <td className="r b">{fmtEUR(l.ca)}</td>
                </tr>
              ))}
              {!vue.actifs.length && <Empty cols={7}>Aucun accompagnement actif pour ce filtre</Empty>}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Démarrages à venir ───────────────────────────────────────── */}
      {vue.aVenir.length > 0 && (
        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Démarrages à venir</h2>
            <span className="note">deals signés dont l'accompagnement n'a pas commencé</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Client</th><th>Coach</th><th>Offre</th><th className="r">Début</th><th className="r">CA signé</th></tr></thead>
              <tbody>
                {vue.aVenir.map((l, i) => (
                  <tr key={i}>
                    <td className="b">{l.entreprise || l.contact || '—'}</td>
                    <td><CoachDot coach={l.coach} />{l.coach}</td>
                    <td><Badge offre={l.offre} /></td>
                    <td className="r">{l.debutFR}</td>
                    <td className="r b">{fmtEUR(l.ca)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── Ce que cet onglet ne sait pas encore ─────────────────────── */}
      <section className="card-soft" style={{ background: C.softBlue }}>
        <span className="lbl" style={{ color: C.ink }}>CE QUE CET ONGLET NE MESURE PAS ENCORE</span>
        <p style={{ marginTop: 8 }}>
          Le temps passé — par couleur d'agenda et par client — demande la remontée des couleurs
          Google Agenda par l'extension. Tant qu'elle n'est pas branchée, la production se lit en
          accompagnements et en CA, pas en heures. Le CA par heure du prototype en dépend aussi.
        </p>
        {(vue.sansDebut > 0 || vue.sansFin > 0) && (
          <p style={{ marginTop: 10 }}>
            <b>{vue.sansDebut}</b> deal{vue.sansDebut > 1 ? 's' : ''} gagné{vue.sansDebut > 1 ? 's' : ''} sans date de début
            {vue.sansFin > 0 && <> et <b>{vue.sansFin}</b> accompagnement{vue.sansFin > 1 ? 's' : ''} actif{vue.sansFin > 1 ? 's' : ''} sans date de fin</>}
            {' '}: ils manquent dans les chiffres ci-dessus.
          </p>
        )}
      </section>
    </>
  );
}
