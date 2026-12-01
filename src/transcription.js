// ─── LECTURE D'UNE TRANSCRIPTION ─────────────────────────────────────────────
// Un export Plaud (ou de n'importe quel enregistreur qui étiquette les voix)
// suffit à calculer ce que l'audio seul ne donne pas : la répartition du temps
// de parole et le plus long monologue. Deux formats :
//
//   · SRT / VTT — horodaté. C'est le bon : les durées sont exactes.
//     1
//     00:00:04,120 --> 00:00:09,880
//     Speaker 1: Vous me confirmez qu'on a bien une heure ensemble ?
//
//   · TXT — pas d'horodatage. On retombe sur un comptage de mots, qui est une
//     approximation du temps de parole, et le monologue devient incalculable.
//     C'est dit à l'écran, pas caché.
//
// Rien ne sort du navigateur : le fichier est lu en local.

const BLOC = /(?:^|\n)\s*(?:\d+\s*\n)?(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}|\d{1,2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}|\d{1,2}:\d{2}[,.]\d{1,3})[^\n]*\n([\s\S]*?)(?=\n\s*\n|$)/g;

// « 00:12:34,560 » comme « 12:34.5 » : secondes depuis le début.
function enSecondes(h) {
  const parts = h.replace(',', '.').split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(h) || 0;
}

// « Speaker 1: », « Gautier : », « [Speaker 2] » en tête de réplique.
function separerLocuteur(texte) {
  const t = texte.replace(/\s+/g, ' ').trim();
  const m = t.match(/^\[?([^:[\]\n]{1,40}?)\]?\s*:\s*(.*)$/);
  if (m && !/^\d+$/.test(m[1])) return { locuteur: m[1].trim(), dit: m[2].trim() };
  return { locuteur: '', dit: t };
}

export function parseTranscription(brut) {
  const texte = String(brut || '').replace(/\r\n/g, '\n');
  const cues = [];
  let m;
  BLOC.lastIndex = 0;
  while ((m = BLOC.exec(texte)) !== null) {
    const { locuteur, dit } = separerLocuteur(m[3]);
    const debut = enSecondes(m[1]), fin = enSecondes(m[2]);
    if (fin >= debut) cues.push({ debut, fin, locuteur, dit });
  }

  if (cues.length) {
    const locuteurs = [...new Set(cues.map(c => c.locuteur).filter(Boolean))];
    return { format: 'srt', cues, locuteurs, lignes: cues.length };
  }

  // Pas d'horodatage : on garde les répliques dans l'ordre, sans durée.
  const repliques = [];
  texte.split('\n').forEach(l => {
    if (!l.trim()) return;
    const { locuteur, dit } = separerLocuteur(l);
    if (!dit) return;
    if (locuteur) repliques.push({ debut: null, fin: null, locuteur, dit });
    else if (repliques.length) repliques[repliques.length - 1].dit += ' ' + dit;
  });
  const locuteurs = [...new Set(repliques.map(r => r.locuteur).filter(Boolean))];
  return { format: repliques.length ? 'txt' : 'inconnu', cues: repliques, locuteurs, lignes: repliques.length };
}

const mots = (s) => (s.match(/[\p{L}\p{N}'’-]+/gu) || []).length;

// `moi` est l'étiquette du commercial. Tout le reste est compté comme
// l'interlocuteur : à trois autour de la table, le prospect reste « l'autre
// côté », ce qui est la lecture utile pour la règle Kwala du temps de parole.
export function statsTranscription(tr, moi) {
  if (!tr || !tr.cues.length) return null;
  const horodate = tr.format === 'srt';

  let duree = null;
  if (horodate) duree = Math.max(...tr.cues.map(c => c.fin));

  let aMoi = 0, aLui = 0;
  tr.cues.forEach(c => {
    const poids = horodate ? (c.fin - c.debut) : mots(c.dit);
    if (c.locuteur === moi) aMoi += poids; else aLui += poids;
  });

  // Monologue : suite de répliques consécutives d'un même locuteur, mesurée du
  // début de la première à la fin de la dernière — les respirations comprises,
  // puisque c'est bien ce que vit l'interlocuteur.
  let monologueMoi = null, monologueMax = null;
  if (horodate) {
    let i = 0;
    while (i < tr.cues.length) {
      let j = i;
      while (j + 1 < tr.cues.length && tr.cues[j + 1].locuteur === tr.cues[i].locuteur) j++;
      const d = tr.cues[j].fin - tr.cues[i].debut;
      const qui = tr.cues[i].locuteur;
      if (!monologueMax || d > monologueMax.duree) monologueMax = { duree: d, qui, debut: tr.cues[i].debut };
      if (qui === moi && (!monologueMoi || d > monologueMoi.duree)) monologueMoi = { duree: d, qui, debut: tr.cues[i].debut };
      i = j + 1;
    }
  }

  const total = aMoi + aLui;
  return {
    horodate, duree,
    pctLui: total > 0 ? Math.round((aLui / total) * 100) : null,
    aMoi, aLui, unite: horodate ? 'secondes' : 'mots',
    monologueMoi, monologueMax,
    motsTotal: tr.cues.reduce((s, c) => s + mots(c.dit), 0),
  };
}

// Le texte envoyé au modèle : horodaté quand on l'a, pour qu'il puisse citer
// le moment d'un verbatim.
export function texteLisible(tr) {
  if (!tr) return '';
  return tr.cues.map(c => {
    const h = c.debut != null ? `[${Math.floor(c.debut / 60)}:${String(Math.round(c.debut % 60)).padStart(2, '0')}] ` : '';
    return `${h}${c.locuteur ? c.locuteur + ' : ' : ''}${c.dit}`;
  }).join('\n');
}
