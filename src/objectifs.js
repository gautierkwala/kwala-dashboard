// ─── OBJECTIFS ───────────────────────────────────────────────────────────────
// Extrait de App.jsx sans changement de calcul : seuls les mots-clés export
// ont été ajoutés. C'est le seul endroit où se règlent les objectifs.

export const OBJ_CA_EQUIPE    = 30000;
export const OBJ_RDV_EQUIPE   = 20;
export const OBJ_DEALS_EQUIPE = 8;
export const OBJ_CA_COACH    = { Mathilde: 15000, Jenny: 15000, Gautier: 10000, Alexis: 20000 };
export const OBJ_RDV_COACH   = { Jenny: 10, Mathilde: 10, Gautier: 10, Alexis: 20 };
export const OBJ_DEALS_COACH = { Jenny: 4, Mathilde: 4, Gautier: 2, Alexis: 4 };

// Objectifs mensuels dérogatoires, issus des plans d'action de rentrée 2026.
// Une entrée écrase l'objectif mensuel par défaut pour ce coach et ce mois-là.
// Les mois absents retombent sur OBJ_*_COACH.
//
// Les ventes du plan sont fractionnaires (Mathilde vise 3,9 puis 4,68 ventes,
// c'est un taux de transfo appliqué au nombre de RDV). On les arrondit : la
// jauge compte des deals entiers, et « il reste 0,9 vente » n'aide personne.
export const OBJ_MENSUELS = {
  // Équipe : objectif annuel 2026 de 300 000 € HT. Seuls les trois mois qui
  // dérogent sont listés ; les neuf autres retombent sur OBJ_CA_EQUIPE.
  //   9 × 30 000  +  février 15 000  +  mars 15 000  +  août 0  =  300 000 €
  // Août est à zéro sur les trois jauges : viser 20 RDV pour 0 € de CA n'aurait
  // pas de sens. Février et mars sont divisés par deux partout — CA, RDV et
  // deals — pour que les trois jauges racontent la même histoire.
  tous: {
    '2026-02': { ca: 15000, rdv: 10, deals: 4 },
    '2026-03': { ca: 15000, rdv: 10, deals: 4 },
    '2026-08': { ca:     0, rdv:  0, deals: 0 },
  },
  // Mathilde : objectif annuel 2026 de 150 000 € de signé.
  // Les douze mois sont listés explicitement. Sans ça, les mois absents
  // retombaient sur son objectif par défaut de 15 000 € et l'annuel valait
  // 179 280 € — le commentaire précédent annonçait 107 300 €, ce qui ne
  // correspondait ni au calcul ni à l'objectif réel.
  //
  // Janvier à mars à 10 000 €, le reste à 15 000 €, août à zéro comme pour
  // l'équipe et pour Jenny.
  //   3 × 10 000  +  8 × 15 000  +  août 0  =  150 000 €
  //
  // RDV et ventes suivent le CA au prorata sur le premier trimestre (deux
  // tiers de 15 000 €, soit 7 RDV et 3 ventes), pour que les trois jauges
  // racontent la même histoire. Cela remplace la forme du plan de rentrée
  // sur septembre-décembre (14 820 / 17 784 / 17 784 / 8 892).
  Mathilde: {
    '2026-01': { ca: 10000, rdv:  7, deals: 3 },
    '2026-02': { ca: 10000, rdv:  7, deals: 3 },
    '2026-03': { ca: 10000, rdv:  7, deals: 3 },
    '2026-04': { ca: 15000, rdv: 10, deals: 4 },
    '2026-05': { ca: 15000, rdv: 10, deals: 4 },
    '2026-06': { ca: 15000, rdv: 10, deals: 4 },
    '2026-07': { ca: 15000, rdv: 10, deals: 4 },
    '2026-08': { ca:     0, rdv:  0, deals: 0 },
    '2026-09': { ca: 15000, rdv: 10, deals: 4 },
    '2026-10': { ca: 15000, rdv: 10, deals: 4 },
    '2026-11': { ca: 15000, rdv: 10, deals: 4 },
    '2026-12': { ca: 15000, rdv: 10, deals: 4 },
  },
  // Jenny a pris son poste en mai 2026, pour un objectif annuel de 90 000 €.
  // Les douze mois sont listés explicitement : sans ça, les mois absents
  // retombaient sur son objectif par défaut de 15 000 € et la jauge annuelle
  // affichait 193 000 € au lieu de 90 000 €. C'est ce qui faussait son taux
  // d'atteinte — en YTD novembre elle était comparée à 178 000 €.
  //
  // Janvier à avril à zéro : elle n'était pas encore là. Vérifié dans Airtable,
  // son premier deal gagné est daté du 21/05/2026, rien avant.
  // Août à zéro sur les trois jauges, comme pour l'équipe.
  // Mai à juillet à son objectif courant de 15 000 €, soit 45 000 €.
  // Septembre à décembre : les 45 000 € restants, répartis au prorata du plan
  // de rentrée (20/16/22/15) pour en garder la forme. Les cibles de RDV et de
  // ventes du plan sont inchangées : ce sont des objectifs d'activité, ils ne
  // suivent pas mécaniquement le CA.
  //   45 000 (mai-juil) + 0 (août) + 45 000 (sept-déc) = 90 000 €
  Jenny: {
    '2026-01': { ca:     0, rdv:  0, deals: 0 },
    '2026-02': { ca:     0, rdv:  0, deals: 0 },
    '2026-03': { ca:     0, rdv:  0, deals: 0 },
    '2026-04': { ca:     0, rdv:  0, deals: 0 },
    '2026-05': { ca: 15000, rdv: 10, deals: 4 },
    '2026-06': { ca: 15000, rdv: 10, deals: 4 },
    '2026-07': { ca: 15000, rdv: 10, deals: 4 },
    '2026-08': { ca:     0, rdv:  0, deals: 0 },
    '2026-09': { ca: 12330, rdv: 16, deals: 5 },
    '2026-10': { ca:  9860, rdv: 13, deals: 4 },
    '2026-11': { ca: 13560, rdv: 15, deals: 3 },
    '2026-12': { ca:  9250, rdv: 10, deals: 3 },
  },
};

export function objectifMois(coach, year, month) {
  const cle = `${year}-${String(month + 1).padStart(2, '0')}`;
  const derogation = OBJ_MENSUELS[coach] && OBJ_MENSUELS[coach][cle];
  if (derogation) return derogation;
  return {
    ca:    coach !== 'tous' ? (OBJ_CA_COACH[coach]    ?? OBJ_CA_EQUIPE)    : OBJ_CA_EQUIPE,
    rdv:   coach !== 'tous' ? (OBJ_RDV_COACH[coach]   ?? OBJ_RDV_EQUIPE)   : OBJ_RDV_EQUIPE,
    deals: coach !== 'tous' ? (OBJ_DEALS_COACH[coach] ?? OBJ_DEALS_EQUIPE) : OBJ_DEALS_EQUIPE,
  };
}

// L'objectif d'une période est la SOMME des objectifs de ses mois — et non
// plus un objectif mensuel multiplié. C'est ce qui permet à un trimestre
// contenant des mois à cibles différentes de tomber juste.
export function getObjectifs(granularite, coach, year, month) {
  const mois = [];
  if (granularite === 'trimestre') {
    const premier = Math.floor(month / 3) * 3;
    for (let m = premier; m < premier + 3; m++) mois.push(m);
  } else if (granularite === 'annee') {
    for (let m = 0; m < 12; m++) mois.push(m);
  } else if (granularite === 'ytd') {
    for (let m = 0; m <= new Date().getMonth(); m++) mois.push(m);
  } else {
    mois.push(month);
  }

  return mois.reduce((acc, m) => {
    const o = objectifMois(coach, year, m);
    return { ca: acc.ca + o.ca, rdv: acc.rdv + o.rdv, deals: acc.deals + o.deals };
  }, { ca: 0, rdv: 0, deals: 0 });
}
