// ─── ONGLET COMMERCIAL ───────────────────────────────────────────────────────
// Le tableau de bord historique, repeint à la charte Kwala. Les calculs sont
// ceux d'avant : jauges CA et RDV face aux objectifs du mois, cinq chiffres
// secondaires, pipe, entonnoir, offres, fins d'accompagnement.

import { useMemo, useState } from 'react';
import { estChaud, estEnCours, estPipeActif } from '../airtable';
import { C, COACH_COLORS } from '../theme';
import {
  ArcGauge, Badge, Bar, CoachDot, Delta, Empty, MiniBar, StatutBadge, Tag, Tile,
  fmtCA, fmtDelta, fmtEUR, fmtPct,
} from '../ui';

function DealsEnCoursTable({ data }) {
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState(1);

  const cols = [
    { label: 'Statut',     key: 'priorite' },
    { label: 'Contact',    key: 'contact' },
    { label: 'Entreprise', key: 'entreprise' },
    { label: 'Coach',      key: 'coach' },
    { label: 'Date RDV',   key: 'date' },
    { label: 'Offre',      key: 'offre' },
    { label: 'CA est.',    key: 'caEst', right: true },
  ];

  const sorted = useMemo(() => {
    const arr = [...(data || [])];
    if (sortCol === null) return arr; // tri par défaut : priorité du pipe
    return arr.sort((a, b) => {
      const k = cols[sortCol].key;
      if (k === 'caEst' || k === 'priorite') return (Number(a[k] ?? 0) - Number(b[k] ?? 0)) * sortDir;
      return String(a[k] ?? '').localeCompare(String(b[k] ?? '')) * sortDir;
    });
  }, [data, sortCol, sortDir]);

  const onSort = (i) => { if (sortCol === i) setSortDir(d => -d); else { setSortCol(i); setSortDir(1); } };

  return (
    <div className="tbl-wrap">
      <table style={{ minWidth: 640 }}>
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={i} onClick={() => onSort(i)}
                  style={{ cursor: 'pointer', textAlign: c.right ? 'right' : 'left',
                           color: sortCol === i ? C.ink : undefined }}>
                {c.label} <span style={{ fontSize: 9, opacity: 0.45 }}>{sortCol === i ? (sortDir === 1 ? '↑' : '↓') : '⇅'}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((d, i) => (
            <tr key={i} style={estChaud(d.statut) ? { background: '#FFF8F1' } : undefined}>
              <td><StatutBadge statut={d.statut} /></td>
              <td className="b">{d.contact || '—'}</td>
              <td>{d.entreprise || '—'}</td>
              <td><CoachDot coach={d.coach} />{d.coach}</td>
              <td style={{ color: C.muted }}>{d.date || '—'}</td>
              <td><Badge offre={d.offre} /></td>
              <td className="r b">{fmtCA(d.caEst)}</td>
            </tr>
          ))}
          {sorted.length === 0 && <Empty cols={7}>Aucun deal en cours</Empty>}
        </tbody>
      </table>
    </div>
  );
}

export default function Commercial({
  data, stats, precStats, obj, objAnnuel, objYTD,
  coach, isApporteur, year, estAnneeEnCours, trustfolio,
}) {
  const caRealise   = (isApporteur ? stats?.caApporte : stats?.ca)     || 0;
  const rdvRealise  = (isApporteur ? stats?.rdvPris   : stats?.rdv)    || 0;
  const rdvTous     = stats?.rdvTous || 0;
  const dealsGagnes = (isApporteur ? stats?.gagnesPris : stats?.gagnes) || 0;
  const perdus      = stats?.perdus || 0;
  const panierMoyen = dealsGagnes > 0 ? Math.round(caRealise / dealsGagnes) : 0;
  const tauxConv    = fmtPct(dealsGagnes, dealsGagnes + perdus);

  const resteCA    = Math.max(0, obj.ca - caRealise);
  const resteRDV   = Math.max(0, obj.rdv - rdvRealise);
  const resteDeals = Math.max(0, obj.deals - dealsGagnes);

  const precCA    = isApporteur ? precStats?.caApporte  : precStats?.ca;
  const precRDV   = isApporteur ? precStats?.rdvPris    : precStats?.rdv;
  const precDeals = isApporteur ? precStats?.gagnesPris : precStats?.gagnes;

  const deltaCA    = fmtDelta(caRealise, precCA, true);
  const deltaRDV   = fmtDelta(rdvRealise, precRDV, false);
  const deltaDeals = fmtDelta(dealsGagnes, precDeals, false);
  const deltaConv  = precStats ? (() => {
    const curr = dealsGagnes / ((dealsGagnes + perdus) || 1) * 100;
    const prev = (precStats.gagnes || 0) / (((precStats.gagnes || 0) + (precStats.perdus || 0)) || 1) * 100;
    const diff = Math.round(curr - prev);
    if (!precStats.gagnes && !precStats.perdus) return null;
    return { label: `${diff >= 0 ? '+' : ''}${diff}pts vs période préc.`, up: diff >= 0 };
  })() : null;

  // Cycle de vente : délai moyen RDV → signature des deals gagnés de la
  // période. Une flèche verte signale un cycle qui RACCOURCIT — l'inverse
  // des autres indicateurs.
  const cycleMoyen = stats?.delaiNb ? Math.round(stats.delaiSum / stats.delaiNb) : null;
  const cyclePrec  = precStats?.delaiNb ? Math.round(precStats.delaiSum / precStats.delaiNb) : null;
  const deltaCycle = (cycleMoyen != null && cyclePrec != null) ? (() => {
    const diff = cycleMoyen - cyclePrec;
    if (diff === 0) return { label: 'stable vs période préc.', up: true };
    return { label: `${diff > 0 ? '+' : ''}${diff}j vs période préc.`, up: diff < 0 };
  })() : null;

  // Pipe — tout-temps, filtré par coach. Froid exclu partout.
  const pipe = useMemo(() => {
    const vide = { closingCA: 0, closingNb: 0, encoursCA: 0, encoursNb: 0 };
    if (!data?._dealsEnCours) return vide;
    const deals = coach === 'tous' ? data._dealsEnCours : data._dealsEnCours.filter(d => d.coach === coach);
    return deals.reduce((acc, d) => {
      const ca = d.caEst || 0;
      if (estChaud(d.statut))        { acc.closingCA += ca; acc.closingNb++; }
      else if (estEnCours(d.statut)) { acc.encoursCA += ca; acc.encoursNb++; }
      return acc;
    }, vide);
  }, [data, coach]);

  const dealsEnCoursFiltres = useMemo(() => {
    if (!data?._dealsEnCours) return [];
    const deals = coach === 'tous' ? data._dealsEnCours : data._dealsEnCours.filter(d => d.coach === coach);
    return deals.filter(d => estPipeActif(d.statut));
  }, [data, coach]);

  const finAccompFiltres = useMemo(() => {
    if (!data?._finAccompagnement) return [];
    return coach === 'tous' ? data._finAccompagnement : data._finAccompagnement.filter(d => d.coach === coach);
  }, [data, coach]);

  // Origines, offres et deals signés suivent le coach sélectionné, comme le
  // pipe et les fins d'accompagnement plus haut. Sur « tous » on lit le total
  // d'équipe ; sur un coach, sa ventilation — calculée dans airtable.js, qui
  // seul sait à qui revient un deal (RDV fait par, à défaut pris par).
  const origines = useMemo(() => {
    if (!data?._origines) return [];
    const vide = { pris: 0, realises: 0, gagnes: 0, ca: 0 };
    return Object.entries(data._origines)
      .map(([nom, o]) => ({ nom, ...(coach === 'tous' ? o : (o.parCoach?.[coach] || vide)) }))
      .filter(o => o.pris > 0)   // une origine sans RDV du coach n'a rien à dire
      .sort((a, b) => b.pris - a.pris);
  }, [data, coach]);

  const offres = useMemo(() => {
    const map = data?._offres || {};
    const vide = { rdv: 0, gagnes: 0, perdus: 0, ca: 0 };
    // Les deux offres restent affichées même à zéro : leur absence chez un
    // coach est une information.
    return ['Equipe', 'Dirigeant'].map(offre => {
      const brut = map[offre] || vide;
      const o = coach === 'tous' ? brut : (brut.parCoach?.[coach] || vide);
      const taux   = o.gagnes + o.perdus > 0 ? Math.round((o.gagnes / (o.gagnes + o.perdus)) * 100) : null;
      const panier = o.gagnes > 0 ? Math.round(o.ca / o.gagnes) : 0;
      return { offre, rdv: o.rdv, gagnes: o.gagnes, taux, ca: o.ca, panier };
    });
  }, [data, coach]);

  const dealsGagnes3mFiltres = useMemo(() => {
    const deals = data?._dealsGagnes3m || [];
    return coach === 'tous' ? deals : deals.filter(d => d.coach === coach);
  }, [data, coach]);

  // Cap de l'année : le CA signé des douze mois face à la somme des objectifs
  // mensuels. Calculé sur les lignes brutes, donc indépendant de la période
  // affichée par les jauges.
  const annee = useMemo(() => {
    const rows = data?._rows || [];
    let ca = 0, deals = 0;
    rows.forEach(r => {
      if (r.resultat !== 'Gagné') return;
      const ref = r.dateSign || r.dateRDV;
      if (!ref || Number(String(ref).slice(0, 4)) !== year) return;
      const porteur = isApporteur ? r.prisPar : (r.rdvFaitPar || r.prisPar);
      if (coach !== 'tous' && porteur !== coach) return;
      ca += Number(r.caSigne) || 0;
      deals++;
    });
    return { ca, deals };
  }, [data, coach, isApporteur, year]);

  const pctAnnee = objAnnuel.ca > 0 ? Math.round((annee.ca / objAnnuel.ca) * 100) : 0;
  const ecartRythme = estAnneeEnCours ? annee.ca - objYTD.ca : null;

  const titreCA    = isApporteur ? 'CA généré — RDV apportés'   : 'CA signé — RDV réalisés';
  const titreRDV   = isApporteur ? 'RDV apportés & réalisés'     : 'RDV réalisés';
  const titreDeals = isApporteur ? 'Deals signés — RDV apportés' : 'Deals signés';
  const qui = coach === 'tous' ? "l'équipe" : coach;

  return (
    <>
      {/* ── Cap de l'année ─────────────────────────────────────────────── */}
      <div className="g3">
        <div className="card-dark span2" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="lbl">OBJECTIF {year} · {qui}</span>
          <span className="num-xl">
            {fmtEUR(objAnnuel.ca)} de CA{' '}
            <span className="script">soit {fmtCA(Math.round(objAnnuel.ca / 11))} par mois travaillé</span>
          </span>
          <Bar pct={pctAnnee} />
          <span style={{ fontSize: 13, color: '#D9D7D2' }}>
            {fmtEUR(annee.ca)} signés · {pctAnnee} % · {annee.deals} deal{annee.deals > 1 ? 's' : ''}
            {ecartRythme != null && (
              <> · {ecartRythme >= 0 ? 'en avance de ' : 'en retard de '}{fmtCA(Math.abs(ecartRythme))} sur le rythme attendu ({fmtEUR(objYTD.ca)} à ce jour)</>
            )}
          </span>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="lbl">CE QUI RESTE À FAIRE</span>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column',
                       gap: 7, fontSize: 14.5, lineHeight: 1.35 }}>
            <li>{resteCA > 0 ? <>Signer encore <b>{fmtEUR(resteCA)}</b> ce mois</> : <>Objectif du mois atteint, <b>+{fmtCA(caRealise - obj.ca)}</b></>}</li>
            <li>{resteRDV > 0 ? <>Tenir encore <b>{resteRDV} RDV</b></> : <>Objectif RDV atteint</>}</li>
            <li>{Math.max(0, objAnnuel.ca - annee.ca) > 0
                  ? <>Reste <b>{fmtEUR(objAnnuel.ca - annee.ca)}</b> sur l'année</>
                  : <>Objectif annuel atteint</>}</li>
          </ul>
        </div>
      </div>

      {/* ── Jauges du mois ─────────────────────────────────────────────── */}
      <div className="g2">
        <div className="card gauge">
          <div className="card-hdr" style={{ width: '100%', marginBottom: 0 }}>
            <h2 className="h3">{titreCA}</h2>
            <span className="note">objectif {fmtCA(obj.ca)}</span>
          </div>
          <ArcGauge value={caRealise} max={obj.ca} />
          <span className="num">{fmtCA(caRealise)}</span>
          <span className="note">sur {fmtCA(obj.ca)}</span>
          <span className="note" style={{ marginTop: 4 }}><Delta d={deltaCA} /></span>
          <span style={{ marginTop: 8 }}>
            {caRealise >= obj.ca
              ? <Tag bg={C.softGreen}>Dépassé de {fmtCA(caRealise - obj.ca)}</Tag>
              : <Tag bg={C.softBlue}>Reste à signer : {fmtCA(resteCA)}</Tag>}
          </span>
        </div>

        <div className="card gauge">
          <div className="card-hdr" style={{ width: '100%', marginBottom: 0 }}>
            <h2 className="h3">{titreRDV}</h2>
            <span className="note">objectif {obj.rdv} RDV</span>
          </div>
          <ArcGauge value={rdvRealise} max={obj.rdv} />
          <span className="num">{rdvRealise} RDV</span>
          <span className="note">sur {obj.rdv}</span>
          <span className="note" style={{ marginTop: 4 }}><Delta d={deltaRDV} /></span>
          <span style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {rdvRealise >= obj.rdv
              ? <Tag bg={C.softGreen}>Dépassé de {rdvRealise - obj.rdv} RDV</Tag>
              : <Tag bg={C.softBlue}>Plus que {resteRDV} RDV</Tag>}
            <Tag>{rdvTous} RDV pris · {stats?.noshow || 0} no show</Tag>
          </span>
        </div>
      </div>

      {/* ── Cinq chiffres ──────────────────────────────────────────────── */}
      <div className="g5">
        <Tile label={titreDeals} value={dealsGagnes}
              sub={resteDeals > 0 ? `encore ${resteDeals} sur ${obj.deals}` : `objectif ${obj.deals} atteint`}>
          <span className="tile-sub"><Delta d={deltaDeals} /></span>
        </Tile>
        <Tile label="Taux de conv." value={tauxConv} sub="signés / deals tranchés">
          <span className="tile-sub"><Delta d={deltaConv} /></span>
        </Tile>
        <Tile label="Cycle de vente" value={cycleMoyen != null ? `${cycleMoyen} j` : '—'}
              sub={cycleMoyen == null ? 'aucun deal signé' : 'du RDV à la signature'}>
          {cycleMoyen != null && <span className="tile-sub"><Delta d={deltaCycle} /></span>}
        </Tile>
        <Tile label="Panier moyen" value={fmtCA(panierMoyen)} sub="sur les deals gagnés" />
        <Tile label="Pipe en closing" value={fmtCA(pipe.closingCA)}
              sub={`${fmtCA(pipe.encoursCA)} en cours · hors froid`} />
      </div>

      {/* ── Deals en cours ────────────────────────────────────────────── */}
      <section className="card tight">
        <div className="card-hdr">
          <h2 className="h2">Deals en cours</h2>
          <span className="note">
            {pipe.closingNb} en closing {fmtCA(pipe.closingCA)} · {pipe.encoursNb} en cours {fmtCA(pipe.encoursCA)} · tous mois
          </span>
        </div>
        <DealsEnCoursTable data={dealsEnCoursFiltres} />
      </section>

      {/* ── Deals récents + entonnoir ─────────────────────────────────── */}
      <div className="g2">
        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Deals signés récents</h2>
            <span className="note">3 derniers mois</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Entreprise</th><th>Coach</th><th>Offre</th><th className="r">Délai</th><th className="r">CA</th></tr>
              </thead>
              <tbody>
                {dealsGagnes3mFiltres.slice(0, 10).map((d, i) => (
                  <tr key={i}>
                    <td className="b">{d.entreprise || '—'}</td>
                    <td><CoachDot coach={d.coach} />{d.coach}</td>
                    <td><Badge offre={d.offre} /></td>
                    <td className="r" style={{ color: C.muted }}>{d.delai != null ? `${d.delai} j` : '—'}</td>
                    <td className="r b">{fmtCA(d.ca)}</td>
                  </tr>
                ))}
                {dealsGagnes3mFiltres.length === 0 && <Empty cols={5}>Aucun deal signé ces 3 derniers mois</Empty>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Entonnoir par origine</h2>
            <span className="note">toutes périodes</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Origine</th><th className="r">Pris</th><th className="r">Réal.</th><th className="r">Signés</th><th className="r">CA</th><th className="r">Conv.</th></tr>
              </thead>
              <tbody>
                {origines.map((o, i) => {
                  const conv = o.realises ? Math.round((o.gagnes / o.realises) * 100) : 0;
                  const col  = conv >= 40 ? C.green : conv >= 25 ? C.amber : C.red;
                  return (
                    <tr key={i}>
                      <td style={o.nom === 'Non renseigné' ? { color: C.muted, fontStyle: 'italic' } : undefined}>{o.nom}</td>
                      <td className="r">{o.pris}</td>
                      <td className="r">{o.realises}</td>
                      <td className="r b">{o.gagnes}</td>
                      <td className="r b">{fmtCA(o.ca)}</td>
                      <td className="r b" style={{ color: col }}>{conv} %</td>
                    </tr>
                  );
                })}
                {origines.length === 0 && <Empty cols={6}>Aucune origine renseignée</Empty>}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ── Fins d'accompagnement + offres ───────────────────────────── */}
      <div className="g2">
        {finAccompFiltres.length > 0 ? (
          <section className="card-soft" style={{ background: C.softOrange }}>
            <div className="card-hdr">
              <h2 className="h2">Fins d'accompagnement proches</h2>
              <span className="note" style={{ color: C.ink }}>
                {finAccompFiltres.length} client{finAccompFiltres.length > 1 ? 's' : ''} · 30 jours
              </span>
            </div>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr><th>Entreprise</th><th>Coach</th><th>Offre</th><th className="r">Fin</th><th className="r">Reste</th><th className="r">CA</th></tr>
                </thead>
                <tbody>
                  {finAccompFiltres.map((d, i) => (
                    <tr key={i}>
                      <td className="b">{d.entreprise || '—'}</td>
                      <td><CoachDot coach={d.coach} />{d.coach}</td>
                      <td><Badge offre={d.offre} /></td>
                      <td className="r">{d.dateFin}</td>
                      <td className="r b" style={{ color: d.joursRestants <= 7 ? C.red : d.joursRestants <= 14 ? C.amber : C.ink }}>
                        {d.joursRestants} j
                      </td>
                      <td className="r b">{fmtCA(d.ca)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="note">Aucune fin d'accompagnement dans les 30 jours</span>
          </section>
        )}

        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Performance par offre</h2>
            <span className="note">toutes périodes</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Offre</th><th className="r">RDV</th><th className="r">Signés</th><th className="r">Conv.</th><th className="r">CA</th><th className="r">Panier</th></tr>
              </thead>
              <tbody>
                {offres.map((r, i) => {
                  const col = r.taux == null ? C.muted : r.taux >= 40 ? C.green : r.taux >= 25 ? C.amber : C.red;
                  return (
                    <tr key={i}>
                      <td><Badge offre={r.offre} /></td>
                      <td className="r">{r.rdv || '—'}</td>
                      <td className="r b">{r.gagnes || '—'}</td>
                      <td className="r b" style={{ color: col }}>{r.taux != null ? r.taux + ' %' : '—'}</td>
                      <td className="r b">{fmtCA(r.ca)}</td>
                      <td className="r" style={{ color: C.muted }}>{fmtCA(r.panier)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ── Témoignages ───────────────────────────────────────────────── */}
      {trustfolio?.objectif ? (() => {
        const pct   = Math.min(100, Math.round((trustfolio.actuel / trustfolio.objectif) * 100));
        const reste = Math.max(0, trustfolio.objectif - trustfolio.actuel);
        return (
          <section className="card-dark" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card-hdr" style={{ marginBottom: 0 }}>
              <span className="lbl">TÉMOIGNAGES CLIENTS · TRUSTFOLIO</span>
              <span className="b">{trustfolio.actuel} / {trustfolio.objectif}</span>
            </div>
            <Bar pct={pct} />
            <span style={{ fontSize: 13, color: '#D9D7D2' }}>
              {reste > 0 ? `Encore ${reste} témoignage${reste > 1 ? 's' : ''} pour atteindre l'objectif` : 'Objectif atteint'}
            </span>
          </section>
        );
      })() : null}

      {/* Part de chaque coach — seulement en vue équipe */}
      {coach === 'tous' && (
        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Qui porte le CA de {year}</h2>
            <span className="note">CA signé de l'année, par coach qui réalise le RDV</span>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Coach</th><th className="r">Deals</th><th className="r">CA signé</th><th style={{ width: '32%' }}>Part</th></tr></thead>
              <tbody>
                {(() => {
                  const rows = data?._rows || [];
                  const parCoach = {};
                  rows.forEach(r => {
                    if (r.resultat !== 'Gagné') return;
                    const ref = r.dateSign || r.dateRDV;
                    if (!ref || Number(String(ref).slice(0, 4)) !== year) return;
                    const c = r.rdvFaitPar || r.prisPar || '—';
                    if (!parCoach[c]) parCoach[c] = { ca: 0, deals: 0 };
                    parCoach[c].ca += Number(r.caSigne) || 0;
                    parCoach[c].deals++;
                  });
                  const liste = Object.entries(parCoach).sort((a, b) => b[1].ca - a[1].ca);
                  const max = liste.length ? liste[0][1].ca : 0;
                  if (!liste.length) return <Empty cols={4}>Aucun deal signé en {year}</Empty>;
                  return liste.map(([c, v]) => (
                    <tr key={c}>
                      <td className="b"><CoachDot coach={c} />{c}</td>
                      <td className="r">{v.deals}</td>
                      <td className="r b">{fmtEUR(v.ca)}</td>
                      <td><MiniBar value={v.ca} max={max} color={COACH_COLORS[c] || C.accent} /></td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
