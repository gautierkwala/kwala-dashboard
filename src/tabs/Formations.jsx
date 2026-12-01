// ─── ONGLET FORMATIONS ───────────────────────────────────────────────────────
// Le versant formation de l'activité : les dossiers financés par un OPCO, qui
// sont ceux que l'audit Qualiopi regardera. Lu sur la case OPCO des
// opportunités — la seule donnée de formation présente dans la base à ce jour.
//
// Vocabulaire : dans tout ce qui relève de la formation on écrit « formateur »
// et « point individuel », pas « coach » ni « coaching ». C'est la règle du
// dossier Qualiopi, et elle vaut aussi pour les écrans.

import { useMemo } from 'react';
import { toJSDate, fmtDateFR } from '../airtable';
import { C } from '../theme';
import { Badge, Bar, CoachDot, Empty, StatutBadge, Tile, fmtCA, fmtEUR } from '../ui';

// Date de l'audit Qualiopi. À corriger ici si elle bouge : c'est le seul
// endroit où elle est écrite.
const AUDIT_QUALIOPI = '2027-01-20';
const JOUR = 24 * 60 * 60 * 1000;

// Ce que l'audit demande de pouvoir produire pour chaque dossier. Aucune de
// ces pièces n'est suivie dans la base aujourd'hui : la liste sert de repère,
// pas d'état d'avancement.
const PIECES = [
  'Convention de formation signée',
  'Livret d\'accueil remis',
  'Questionnaire de positionnement',
  'Feuilles d\'émargement par demi-journée',
  'Points individuels horodatés',
  'Questionnaire de satisfaction stagiaire, formateur, client',
  'Évaluation finale des acquis',
];

export default function Formations({ data, coach, year }) {
  const vue = useMemo(() => {
    const rows = data?._rows || [];
    const today = new Date();
    const dossiers = [];
    let caOPCO = 0, caTotalAnnee = 0, pipeNb = 0, pipeCA = 0, actifs = 0;

    rows.forEach(r => {
      const formateur = r.rdvFaitPar || r.prisPar || '—';
      const ca = Number(r.caSigne) || 0;
      const anSigne = r.dateSign || r.dateRDV;
      const dansAnnee = anSigne && Number(String(anSigne).slice(0, 4)) === year;

      if (r.resultat === 'Gagné' && dansAnnee && (coach === 'tous' || formateur === coach)) {
        caTotalAnnee += ca;
      }
      if (!r.opco) return;
      if (coach !== 'tous' && formateur !== coach) return;

      const debut = toJSDate(r.dateDebut);
      const fin   = toJSDate(r.dateFin);
      const gagne = r.resultat === 'Gagné';

      if (gagne && dansAnnee) caOPCO += ca;
      if (!gagne && r.resultat !== 'Perdu') { pipeNb++; pipeCA += Number(r.caEst) || 0; }
      if (gagne && debut && debut <= today && (!fin || fin >= today)) actifs++;

      dossiers.push({
        client: r.entreprise || r.contact || '—',
        formateur, offre: r.offre, resultat: r.resultat,
        debutFR: fmtDateFR(r.dateDebut), finFR: fmtDateFR(r.dateFin),
        ca: gagne ? ca : (Number(r.caEst) || 0), gagne,
        tri: r.dateDebut || r.dateSign || r.dateRDV || '',
      });
    });

    dossiers.sort((a, b) => String(b.tri).localeCompare(String(a.tri)));
    const joursAudit = Math.ceil((new Date(AUDIT_QUALIOPI) - today) / JOUR);
    const part = caTotalAnnee > 0 ? Math.round((caOPCO / caTotalAnnee) * 100) : 0;

    return { dossiers, caOPCO, caTotalAnnee, part, pipeNb, pipeCA, actifs, joursAudit };
  }, [data, coach, year]);

  const dateAuditFR = new Date(AUDIT_QUALIOPI).toLocaleDateString('fr-FR',
    { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      {/* ── L'échéance qui commande ───────────────────────────────────── */}
      <section className="card-dark" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="lbl">AUDIT QUALIOPI</span>
        <span className="num-xl">
          {dateAuditFR}{' '}
          <span className="script">dans {vue.joursAudit} jours</span>
        </span>
        <p style={{ fontSize: 14.5, lineHeight: 1.5, color: '#D9D7D2', margin: 0 }}>
          D'ici là, chaque dossier de formation doit pouvoir produire ses pièces. Le suivi des
          étapes n'est pas encore dans la base : il vit dans le Drive et dans les Docs. Cet onglet
          ne montre donc que les dossiers, pas leur avancement.
        </p>
      </section>

      {/* ── Les chiffres OPCO ─────────────────────────────────────────── */}
      <div className="g4">
        <Tile label={`Dossiers OPCO · ${year}`} value={vue.dossiers.filter(d => d.gagne).length}
              sub={`${vue.actifs} en cours aujourd'hui`} />
        <Tile label="CA financé" value={fmtCA(vue.caOPCO)} sub={`sur ${fmtEUR(vue.caTotalAnnee)} signés`} />
        <Tile label="Part du CA" value={`${vue.part} %`} sub="du CA signé de l'année">
          <div style={{ width: '100%', marginTop: 6 }}><Bar pct={vue.part} /></div>
        </Tile>
        <Tile label="Dans le pipe" value={vue.pipeNb} sub={`${fmtCA(vue.pipeCA)} estimés, pas encore tranchés`} />
      </div>

      {/* ── Les dossiers ─────────────────────────────────────────────── */}
      <section className="card tight">
        <div className="card-hdr">
          <h2 className="h2">Les dossiers de formation</h2>
          <span className="note">opportunités cochées OPCO · {vue.dossiers.length} dossier{vue.dossiers.length > 1 ? 's' : ''}</span>
        </div>
        <div className="tbl-wrap">
          <table style={{ minWidth: 680 }}>
            <thead>
              <tr>
                <th>Client</th><th>Formateur</th><th>Offre</th><th>Résultat</th>
                <th className="r">Début</th><th className="r">Fin</th><th className="r">CA</th>
              </tr>
            </thead>
            <tbody>
              {vue.dossiers.map((d, i) => (
                <tr key={i}>
                  <td className="b">{d.client}</td>
                  <td><CoachDot coach={d.formateur} />{d.formateur}</td>
                  <td><Badge offre={d.offre} /></td>
                  <td><StatutBadge statut={d.resultat} /></td>
                  <td className="r" style={{ color: C.muted }}>{d.debutFR || '—'}</td>
                  <td className="r" style={{ color: C.muted }}>{d.finFR || '—'}</td>
                  <td className="r b">{fmtEUR(d.ca)}{!d.gagne && <span className="note"> est.</span>}</td>
                </tr>
              ))}
              {!vue.dossiers.length && (
                <Empty cols={7}>
                  Aucune opportunité cochée OPCO pour ce filtre. La case se trouve sur la table
                  Opportunités, dans Airtable.
                </Empty>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Ce qu'il reste à brancher ────────────────────────────────── */}
      <div className="g2">
        <section className="card tight">
          <div className="card-hdr">
            <h2 className="h2">Les pièces attendues par dossier</h2>
            <span className="note">liste de référence, pas un état d'avancement</span>
          </div>
          <ul style={{ margin: '4px 0 0 0', padding: 0, listStyle: 'none',
                       display: 'flex', flexDirection: 'column' }}>
            {PIECES.map(p => (
              <li key={p} style={{ display: 'flex', alignItems: 'center', gap: 10,
                                   padding: '9px 0', borderTop: `1px solid ${C.rule}`, fontSize: 14.5 }}>
                <span style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                               border: `1.5px solid ${C.line}`, background: '#fff' }} />
                {p}
              </li>
            ))}
          </ul>
        </section>

        <section className="card-soft" style={{ background: C.softBlue }}>
          <span className="lbl" style={{ color: C.ink }}>CE QUI MANQUE POUR QUE CET ONGLET SERVE VRAIMENT</span>
          <ul style={{ margin: '8px 0 0 18px', display: 'flex', flexDirection: 'column', gap: 7 }}>
            <li>Une table des <b>sessions et des points individuels</b>, horodatés, pour prouver la réalisation.</li>
            <li>L'<b>état des pièces</b> par dossier : convention, livret, émargements, questionnaires.</li>
            <li>Le <b>statut du paiement OPCO</b> : dossier envoyé, accepté, payé, à relancer.</li>
          </ul>
          <p style={{ marginTop: 10 }}>
            C'est le bloc « Suivi OPCO » de la cartographie, celui qui reste entièrement à
            construire. Tant qu'il n'existe pas, cet onglet compte les dossiers et rien de plus.
          </p>
        </section>
      </div>
    </>
  );
}
