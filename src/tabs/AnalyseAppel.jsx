// ─── ANALYSE D'UN RENDEZ-VOUS ────────────────────────────────────────────────
// Trois temps, dans l'ordre voulu : on dépose l'audio, on regarde l'échange
// dans son ensemble (durée, temps de parole, monologue), puis on passe la
// méthode Kwala — la frise et les 23 critères de la grille.
//
// Ce que la page calcule seule aujourd'hui : la durée, à partir du fichier
// audio lu dans le navigateur. Le découpage du temps de parole et le plus long
// monologue demandent une transcription avec séparation des voix : tant
// qu'elle n'est pas branchée, ces deux-là se saisissent à la main. La carte du
// bas dit ce qu'il faut pour les automatiser.
//
// Rien ne part sur un serveur : l'audio reste dans le navigateur, et la grille
// est gardée en local (localStorage) le temps de la remplir.

import { useEffect, useMemo, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { CRITERES, ETAPES, LIBELLE_NOTE, SCORE_MAX } from '../kwala-methode';
import { parseTranscription, statsTranscription, texteLisible } from '../transcription';
import { C } from '../theme';
import { Bar, Tag, Tile } from '../ui';

const CLE = 'kwala-analyse-rdv';
const SHEET = 'https://docs.google.com/spreadsheets/d/1fePhLocL_hkHxxt5KklDgtP762jsyRHo6pq_GThzBiE/edit';

const vide = () => ({
  contexte: { entreprise: '', interlocuteur: '', date: new Date().toISOString().slice(0, 10) },
  audio: null,              // { nom, dureeSec }
  transcription: null,      // { nom, format, cues, locuteurs, lignes }
  moi: '',                  // l'étiquette du commercial dans la transcription
  tpCom: '', tpPros: '', monologue: '',
  notes: {}, commentaires: {}, synthese: '',
});

function lire() {
  try {
    const brut = window.localStorage.getItem(CLE);
    if (!brut) return vide();
    return { ...vide(), ...JSON.parse(brut) };
  } catch (_) { return vide(); }
}

function mmss(sec) {
  if (sec == null || !isFinite(sec)) return '—';
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return `${m} min ${String(s).padStart(2, '0')}`;
}

export default function AnalyseAppel() {
  const [etat, setEtat] = useState(lire);
  const [survol, setSurvol] = useState(false);
  const [survolTr, setSurvolTr] = useState(false);
  const [copie, setCopie] = useState('');
  const [reponse, setReponse] = useState('');
  const [applique, setApplique] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const [etape, setEtape] = useState('');   // envoi · transcription · analyse
  const [erreur, setErreur] = useState('');
  const [usage, setUsage] = useState(null);
  const inputRef = useRef(null);
  const inputTrRef = useRef(null);

  useEffect(() => {
    try { window.localStorage.setItem(CLE, JSON.stringify(etat)); } catch (_) {}
  }, [etat]);

  const maj = (patch) => setEtat(e => ({ ...e, ...patch }));
  const noter = (id, v) => setEtat(e => ({
    ...e, notes: { ...e.notes, [id]: e.notes[id] === v ? undefined : v },
  }));
  const commenter = (id, v) => setEtat(e => ({ ...e, commentaires: { ...e.commentaires, [id]: v } }));

  // La durée se lit dans le fichier, côté navigateur. Certains conteneurs
  // (webm d'un enregistreur d'écran) ne la déclarent pas : on affiche alors
  // « — » plutôt qu'un chiffre faux.
  const charger = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = new Audio();
    a.preload = 'metadata';
    const suite = (d) => { maj({ audio: { nom: file.name, dureeSec: d } }); URL.revokeObjectURL(url); chaine(file); };
    a.onloadedmetadata = () => suite(isFinite(a.duration) ? a.duration : null);
    a.onerror = () => suite(null);
    a.src = url;
  };

  // Le parcours complet, une fois l'audio déposé : envoi au dépôt transitoire,
  // transcription chez AssemblyAI, puis notation par Claude. Le fichier est
  // effacé par le serveur dès que la transcription est prête.
  const chaine = async (file) => {
    setErreur(''); setApplique(null);
    try {
      setEtape('envoi');
      const blob = await upload(file.name, file, { access: 'public', handleUploadUrl: '/api/blob-upload' });

      setEtape('transcription');
      const lance = await fetch('/api/transcription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blobUrl: blob.url }),
      });
      const depart = await lance.json();
      if (!lance.ok) { setErreur(depart.error || `Erreur ${lance.status}`); setEtape(''); return; }

      // Une heure d'audio demande quelques minutes. On interroge toutes les
      // quatre secondes, et on renonce au bout d'un quart d'heure.
      const params = `?id=${encodeURIComponent(depart.id)}&blobUrl=${encodeURIComponent(blob.url)}`;
      for (let essai = 0; essai < 225; essai++) {
        await new Promise(r => setTimeout(r, 4000));
        const r = await fetch('/api/transcription' + params);
        const json = await r.json();
        if (!r.ok) { setErreur(json.error || `Erreur ${r.status}`); setEtape(''); return; }
        if (json.statut !== 'completed') continue;

        const tr = {
          nom: file.name, format: 'srt', cues: json.cues,
          locuteurs: json.locuteurs || [], lignes: json.cues.length,
        };
        const moi = tr.locuteurs[0] || '';
        maj({ transcription: tr, moi });
        setEtape('analyse');
        await analyser(tr, moi);
        setEtape('');
        return;
      }
      setErreur("La transcription n'est pas revenue au bout d'un quart d'heure. Le fichier est peut-être trop long.");
      setEtape('');
    } catch (e) {
      setErreur(`L'envoi a échoué : ${e.message || e}. En local, le dépôt et la transcription n'existent que sur Vercel.`);
      setEtape('');
    }
  };

  // La transcription, elle, se lit en texte : rien n'est envoyé non plus.
  const lireTranscription = (texte, nom) => {
    const tr = parseTranscription(texte);
    if (tr.format === 'inconnu') { window.alert("Je n'ai rien reconnu dans ce fichier : attendu un .srt, un .vtt, ou un .txt avec « Nom : réplique » à chaque ligne."); return; }
    // Si un seul locuteur porte un nom propre et l'autre non, on ne devine
    // pas : c'est au commercial de se désigner dans la liste.
    maj({ transcription: { nom: nom || 'collée à la main', ...tr }, moi: tr.locuteurs[0] || '' });
  };
  const chargerTranscription = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => lireTranscription(String(r.result), file.name);
    r.readAsText(file);
  };

  const stats = useMemo(() => statsTranscription(etat.transcription, etat.moi), [etat.transcription, etat.moi]);

  const score = useMemo(() => {
    const parEtape = {};
    let total = 0;
    CRITERES.forEach(c => {
      const n = etat.notes[c.id];
      const v = typeof n === 'number' ? n : 0;
      total += v;
      if (!parEtape[c.etape]) parEtape[c.etape] = { obtenu: 0, max: 0, notes: 0 };
      parEtape[c.etape].obtenu += v;
      parEtape[c.etape].max += 2;
      if (typeof n === 'number') parEtape[c.etape].notes++;
    });
    const atteinte = Math.max(0, ...ETAPES.map(e => (parEtape[e.n]?.obtenu > 0 ? e.n : 0)));
    const notes = CRITERES.filter(c => typeof etat.notes[c.id] === 'number').length;
    return { total, pct: Math.round((total / SCORE_MAX) * 100), parEtape, atteinte, notes };
  }, [etat.notes]);

  // Les mesures viennent de la transcription dès qu'elle est là ; les champs
  // saisis à la main ne servent que de secours.
  const tpCom  = Number(etat.tpCom) || 0;
  const tpPros = Number(etat.tpPros) || 0;
  const tpTotal = tpCom + tpPros;
  const pctManuel = tpTotal > 0 ? Math.round((tpPros / tpTotal) * 100) : null;
  const pctLui = stats?.pctLui ?? pctManuel;
  const duree = stats?.duree ?? (etat.audio ? etat.audio.dureeSec : null);
  const monologueMoi = stats?.monologueMoi ? stats.monologueMoi.duree : null;

  const manques = useMemo(() => CRITERES
    .filter(c => typeof etat.notes[c.id] === 'number' && etat.notes[c.id] < 2)
    .sort((a, b) => etat.notes[a.id] - etat.notes[b.id]), [etat.notes]);

  const couleurEtape = (n) => {
    const e = score.parEtape[n];
    if (!e || e.notes === 0) return { fond: C.ground, texte: C.muted, mot: 'non noté' };
    const p = e.obtenu / e.max;
    if (p >= 0.8) return { fond: C.softGreen, texte: C.ink, mot: 'maîtrisé' };
    if (p > 0)    return { fond: C.softYellow, texte: C.ink, mot: 'partiel' };
    return { fond: C.softRed, texte: C.ink, mot: 'manqué' };
  };

  // L'analyse part sur /api/analyse, qui appelle Claude côté serveur : la clé
  // n'est jamais dans le navigateur. Seul le texte de la transcription voyage.
  const analyser = async (trArg, moiArg) => {
    const tr = trArg || etat.transcription;
    if (!tr) return;
    const st = statsTranscription(tr, moiArg || etat.moi);
    setEnCours(true); setErreur(''); setApplique(null);
    try {
      const r = await fetch('/api/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcription: texteLisible(tr),
          contexte: etat.contexte,
          mesures: {
            duree: st?.duree != null ? mmss(st.duree) : (duree != null ? mmss(duree) : null),
            tempsParole: st?.pctLui != null ? `le prospect parle ${st.pctLui}${'\u00a0'}% du temps` : null,
            monologue: st?.monologueMoi ? mmss(st.monologueMoi.duree) : null,
          },
        }),
      });
      const json = await r.json();
      if (!r.ok) { setErreur(json.error || `Erreur ${r.status}`); return; }

      const notes = { ...etat.notes }, coms = { ...etat.commentaires };
      let n = 0;
      (json.notes || []).forEach(x => {
        if (!CRITERES.some(c => c.id === x.id)) return;
        notes[x.id] = Math.max(0, Math.min(2, Number(x.note)));
        if (x.commentaire) coms[x.id] = x.commentaire;
        n++;
      });
      maj({ notes, commentaires: coms, synthese: json.synthese || '' });
      setApplique(n);
      setUsage(json.usage ? { ...json.usage, modele: json.modele } : null);
    } catch (e) {
      setErreur("L'appel n'a pas abouti. En local, /api/analyse n'existe que sous « vercel dev ».");
    } finally {
      setEnCours(false);
    }
  };

  const compteRendu = () => {
    const l = [];
    l.push(`Analyse de rendez-vous — méthode Kwala`);
    l.push(`${etat.contexte.entreprise || 'Entreprise ?'} · ${etat.contexte.interlocuteur || 'Interlocuteur ?'} · ${etat.contexte.date}`);
    l.push('');
    l.push(`Score : ${score.total} / ${SCORE_MAX} (${score.pct} %) · ${score.notes} critères notés sur ${CRITERES.length}`);
    l.push(`Frise : allé jusqu'à l'étape ${score.atteinte || '—'}${score.atteinte ? ' — ' + ETAPES[score.atteinte - 1].titre : ''}`);
    if (duree != null) l.push(`Durée de l'échange : ${mmss(duree)}`);
    if (pctLui != null) l.push(`Temps de parole : prospect ${pctLui}\u00a0%, commercial ${100 - pctLui}\u00a0%`);
    const mono = monologueMoi != null ? mmss(monologueMoi) : etat.monologue;
    if (mono) l.push(`Plus long monologue : ${mono}`);
    if (etat.transcription) l.push(`Transcription : ${etat.transcription.nom} (${etat.transcription.lignes} répliques)`);
    if (etat.synthese) { l.push(''); l.push('Synthèse :'); l.push(etat.synthese); }
    l.push('');
    ETAPES.forEach(e => {
      const s = score.parEtape[e.n];
      l.push(`${e.n}. ${e.titre} — ${s ? `${s.obtenu}/${s.max}` : '0/0'} (${couleurEtape(e.n).mot})`);
      CRITERES.filter(c => c.etape === e.n).forEach(c => {
        const n = etat.notes[c.id];
        const com = (etat.commentaires[c.id] || '').trim();
        l.push(`   · ${c.nom} : ${typeof n === 'number' ? `${n} (${LIBELLE_NOTE[n]})` : 'non noté'}${com ? ` — ${com}` : ''}`);
      });
    });
    if (manques.length) {
      l.push('');
      l.push('À travailler en priorité :');
      manques.slice(0, 6).forEach(c => l.push(`   · ${c.nom} — ${c.repere}`));
    }
    return l.join('\n');
  };

  const copier = () => {
    const txt = compteRendu();
    const fini = () => { setCopie(true); setTimeout(() => setCopie(false), 2500); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(fini, fini);
    else fini();
  };

  const recommencer = () => {
    if (!window.confirm('Effacer cette analyse et repartir de zéro ?')) return;
    try { window.localStorage.removeItem(CLE); } catch (_) {}
    setEtat(vide());
  };

  return (
    <>
      {/* ── 1 · L'enregistrement ───────────────────────────────────────── */}
      <div className="g3">
        <section className="card span2">
          <div className="card-hdr">
            <h2 className="h2">1 · L'enregistrement</h2>
            <span className="note">rien ne quitte ton navigateur</span>
          </div>
          <div className="g2">
          <div className={`drop${survol ? ' over' : ''}`}
               onClick={() => inputRef.current?.click()}
               onDragOver={(ev) => { ev.preventDefault(); setSurvol(true); }}
               onDragLeave={() => setSurvol(false)}
               onDrop={(ev) => { ev.preventDefault(); setSurvol(false); charger(ev.dataTransfer.files?.[0]); }}>
            <input ref={inputRef} type="file" accept="audio/*,video/mp4,video/webm"
                   onChange={(ev) => charger(ev.target.files?.[0])} />
            {etape ? (
              <>
                <span className="h3">
                  {etape === 'envoi' ? "Envoi du fichier…"
                    : etape === 'transcription' ? "Transcription en cours…"
                    : "Claude lit le rendez-vous…"}
                </span>
                <span className="note">
                  {etape === 'transcription'
                    ? "Compte quelques minutes pour une heure d'audio. Ne ferme pas cet onglet."
                    : etape === 'envoi' ? "Le fichier part dans le dépôt du projet, le temps d'être transcrit."
                    : 'Encore une trentaine de secondes.'}
                </span>
              </>
            ) : etat.audio ? (
              <>
                <span className="h3">{etat.audio.nom}</span>
                <span className="note">
                  {etat.audio.dureeSec != null
                    ? `Durée lue dans le fichier : ${mmss(etat.audio.dureeSec)}`
                    : "Ce fichier ne déclare pas sa durée."}
                </span>
                <Tag bg={C.softBlue}>Déposer un autre audio</Tag>
              </>
            ) : (
              <>
                <span className="h3">Dépose l'audio du rendez-vous</span>
                <span className="note">mp3, m4a, wav, mp4 — il est transcrit, analysé, puis effacé</span>
              </>
            )}
          </div>

          <div className={`drop${survolTr ? ' over' : ''}`}
               onClick={() => inputTrRef.current?.click()}
               onDragOver={(ev) => { ev.preventDefault(); setSurvolTr(true); }}
               onDragLeave={() => setSurvolTr(false)}
               onDrop={(ev) => { ev.preventDefault(); setSurvolTr(false); chargerTranscription(ev.dataTransfer.files?.[0]); }}>
            <input ref={inputTrRef} type="file" accept=".srt,.vtt,.txt,text/plain"
                   onChange={(ev) => chargerTranscription(ev.target.files?.[0])} />
            {etat.transcription ? (
              <>
                <span className="h3">{etat.transcription.nom}</span>
                <span className="note">
                  {etat.transcription.format === 'srt'
                    ? `${etat.transcription.lignes} répliques horodatées · ${etat.transcription.locuteurs.length || 'aucun'} locuteur${etat.transcription.locuteurs.length > 1 ? 's' : ''} détecté${etat.transcription.locuteurs.length > 1 ? 's' : ''}`
                    : `${etat.transcription.lignes} répliques, sans horodatage — le temps de parole sera approché en mots`}
                </span>
                <Tag bg={C.softBlue}>Changer de transcription</Tag>
              </>
            ) : (
              <>
                <span className="h3">La transcription</span>
                <span className="note">export Plaud en .srt (avec les locuteurs et les horodatages), .vtt ou .txt</span>
              </>
            )}
          </div>
          </div>

          <label className="field" style={{ marginTop: 14 }}>
            <span>Ou colle la transcription directement</span>
            <textarea className="k" rows={2} placeholder="Speaker 1 : Vous me confirmez qu'on a bien une heure ensemble ?"
                      onChange={(ev) => { const t = ev.target.value; if (t.length > 200) lireTranscription(t, 'collée à la main'); }}
                      onPaste={(ev) => {
                        const t = ev.clipboardData.getData('text');
                        if (t && t.length > 200) { ev.preventDefault(); lireTranscription(t, 'collée à la main'); }
                      }} />
          </label>
          {etat.transcription && etat.transcription.locuteurs.length > 0 && (
            <label className="field" style={{ marginTop: 12, maxWidth: 360 }}>
              <span>Dans cette transcription, le commercial c'est</span>
              <select className="k" value={etat.moi} onChange={(ev) => maj({ moi: ev.target.value })}>
                {etat.transcription.locuteurs.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
          )}
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="lbl">LE RENDEZ-VOUS</span>
          <label className="field"><span>Entreprise</span>
            <input className="k" value={etat.contexte.entreprise}
                   onChange={(e) => maj({ contexte: { ...etat.contexte, entreprise: e.target.value } })} />
          </label>
          <label className="field"><span>Interlocuteur</span>
            <input className="k" value={etat.contexte.interlocuteur}
                   onChange={(e) => maj({ contexte: { ...etat.contexte, interlocuteur: e.target.value } })} />
          </label>
          <label className="field"><span>Date</span>
            <input className="k" type="date" value={etat.contexte.date}
                   onChange={(e) => maj({ contexte: { ...etat.contexte, date: e.target.value } })} />
          </label>
        </section>
      </div>

      {/* ── 2 · L'échange dans son ensemble ───────────────────────────── */}
      <section className="card">
        <div className="card-hdr">
          <h2 className="h2">2 · L'échange dans son ensemble</h2>
          <span className="note">
            {stats?.horodate ? 'mesuré sur la transcription horodatée'
              : stats ? 'transcription sans horodatage : le partage est approché en mots'
              : 'saisi à la main, faute de transcription'}
          </span>
        </div>
        <div className="g4" style={{ marginTop: 4 }}>
          <Tile label="Durée de l'échange" value={duree != null ? mmss(duree) : '—'}
                sub={stats?.horodate ? 'fin de la dernière réplique' : etat.audio ? 'lue dans le fichier audio' : 'dépose un audio ou un .srt'} />
          <Tile label="Le prospect parle" value={pctLui != null ? `${pctLui}\u00a0%` : '—'}
                sub={pctLui == null ? 'il faut la transcription ou les deux temps'
                     : pctLui >= 55 ? "il parle plus que toi, c'est la cible"
                     : pctLui >= 45 ? "à l'équilibre, vise plus de 55\u00a0%" : 'tu parles trop'}>
            {pctLui != null && (
              <div style={{ width: '100%', marginTop: 8 }}>
                <Bar pct={pctLui} color={pctLui >= 55 ? C.green : pctLui >= 45 ? C.amber : C.red} />
              </div>
            )}
          </Tile>
          <Tile label="Ton plus long monologue"
                value={monologueMoi != null ? mmss(monologueMoi) : (etat.monologue || '—')}
                sub={monologueMoi != null
                      ? (monologueMoi > 180 ? 'au-delà de trois minutes, il a décroché' : 'dans les clous')
                      : 'mesurable avec un .srt horodaté'} />
          <Tile label="Score Kwala" value={`${score.total}/${SCORE_MAX}`} sub={`${score.pct}\u00a0% · ${score.notes} critères notés`}>
            <div style={{ width: '100%', marginTop: 8 }}><Bar pct={score.pct} /></div>
          </Tile>
        </div>

        {!stats?.horodate && (
          <div className="g4" style={{ marginTop: 16 }}>
            <label className="field"><span>Minutes où tu parles</span>
              <input className="k" inputMode="decimal" value={etat.tpCom} onChange={(e) => maj({ tpCom: e.target.value })} placeholder="ex. 18" />
            </label>
            <label className="field"><span>Minutes où il parle</span>
              <input className="k" inputMode="decimal" value={etat.tpPros} onChange={(e) => maj({ tpPros: e.target.value })} placeholder="ex. 32" />
            </label>
            <label className="field"><span>Ton plus long monologue</span>
              <input className="k" value={etat.monologue} onChange={(e) => maj({ monologue: e.target.value })} placeholder="ex. 4 min 10" />
            </label>
            <div className="field"><span>Le critère « temps de parole »</span>
              {pctLui == null ? <span className="note">Renseigne les deux temps pour que je te propose une note.</span> : (
                <button className="btn-pill" onClick={() => noter('tempsparole', pctLui >= 55 ? 2 : pctLui >= 45 ? 1 : 0)}>
                  Noter {pctLui >= 55 ? 2 : pctLui >= 45 ? 1 : 0} d'après ces temps
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ── Claude note la grille ──────────────────────────────────────── */}
      <section className={etat.synthese ? 'card-dark' : 'card'}>
        <div className="card-hdr">
          <h2 className="h2">L'analyse par Claude</h2>
          <span className="note" style={etat.synthese ? { color: '#D9D7D2' } : undefined}>
            la transcription part sur le serveur, jamais l'audio
          </span>
        </div>
        {etat.synthese && <p style={{ fontSize: 15.5, lineHeight: 1.6 }}>{etat.synthese}</p>}
        <div className="btn-row" style={{ marginTop: etat.synthese ? 16 : 4 }}>
          <button className="btn-pill on" disabled={!etat.transcription || enCours} onClick={analyser}
                  style={!etat.transcription || enCours ? { opacity: 0.5, cursor: 'default' } : undefined}>
            {enCours ? 'Claude lit le rendez-vous…' : etat.synthese ? 'Relancer l\'analyse' : 'Analyser avec Claude'}
          </button>
          {!etat.transcription && <span className="note">Il faut d'abord une transcription.</span>}
          {applique != null && <span className="note" style={etat.synthese ? { color: '#D9D7D2' } : undefined}>{applique} critères notés par Claude, tu peux corriger chaque note.</span>}
          {usage && <span className="note" style={etat.synthese ? { color: '#D9D7D2' } : undefined}>{usage.modele} · {usage.entree} jetons lus, {usage.sortie} écrits</span>}
        </div>
        {erreur && (
          <p className="note" style={{ marginTop: 12, color: etat.synthese ? '#FFD7B5' : C.red }}>{erreur}</p>
        )}
      </section>

      {/* ── 3 · La frise ──────────────────────────────────────────────── */}
      <section className="card">
        <div className="card-hdr">
          <h2 className="h2">3 · Où tu en es dans la frise</h2>
          <span className="note">
            {score.atteinte ? `allé jusqu'à l'étape ${score.atteinte} — ${ETAPES[score.atteinte - 1].titre}` : 'aucune étape notée'}
          </span>
        </div>
        <div className="frise">
          {ETAPES.map(e => {
            const c = couleurEtape(e.n);
            const s = score.parEtape[e.n];
            return (
              <div key={e.n} className="frise-step" style={{ background: c.fond, color: c.texte }}>
                <span className="frise-n">ÉTAPE {e.n}</span>
                <span className="frise-t">{e.court}</span>
                <span className="frise-s">{s ? `${s.obtenu}/${s.max}` : '0/0'} · {c.mot}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 4 · La grille ─────────────────────────────────────────────── */}
      <section className="card">
        <div className="card-hdr">
          <h2 className="h2">4 · La grille d'analyse</h2>
          <span className="note">0 absent · 1 partiel · 2 maîtrisé — reclique une note pour l'enlever</span>
        </div>
        {ETAPES.map(e => {
          const s = score.parEtape[e.n];
          const c = couleurEtape(e.n);
          return (
            <div key={e.n} style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <h3 className="h3" style={{ fontFamily: 'Asap, sans-serif', fontStyle: 'italic', fontWeight: 800, fontSize: 18 }}>
                  {e.n}. {e.titre}
                </h3>
                <Tag bg={c.fond}>{s ? `${s.obtenu}/${s.max}` : '0/0'}</Tag>
                {e.chapeau && <span className="note" style={{ flexBasis: '100%' }}>{e.chapeau}</span>}
              </div>
              {CRITERES.filter(x => x.etape === e.n).map(crit => {
                const n = etat.notes[crit.id];
                return (
                  <div key={crit.id} className="crit">
                    <div className="seg">
                      {[0, 1, 2].map(v => (
                        <button key={v} className={n === v ? 'on' : ''} onClick={() => noter(crit.id, v)}
                                aria-pressed={n === v} aria-label={`${crit.nom} : ${LIBELLE_NOTE[v]}`}>{v}</button>
                      ))}
                    </div>
                    <div className="crit-txt">
                      <span className="crit-nom">{crit.nom}</span>
                      <span className="crit-rep">{crit.repere}</span>
                      <textarea className="k" rows={1} placeholder="Commentaire, verbatim, moment de l'appel…"
                                value={etat.commentaires[crit.id] || ''}
                                onChange={(ev) => commenter(crit.id, ev.target.value)} />
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
        <div className="btn-row" style={{ marginTop: 20 }}>
          <button className="btn-pill on" onClick={copier}>{copie ? 'Compte rendu copié' : 'Copier le compte rendu'}</button>
          <button className="btn-pill" onClick={recommencer}>Nouvelle analyse</button>
          <span className="note">La grille est gardée dans ce navigateur, rien n'est envoyé dans Airtable.</span>
        </div>
      </section>

      {/* ── Ce qui a manqué ──────────────────────────────────────────── */}
      {manques.length > 0 && (
        <section className="card-soft" style={{ background: C.softOrange }}>
          <span className="lbl" style={{ color: C.ink }}>CE QUI A MANQUÉ · {manques.length} CRITÈRE{manques.length > 1 ? 'S' : ''}</span>
          <ul style={{ margin: '10px 0 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {manques.map(c => (
              <li key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Tag bg={etat.notes[c.id] === 0 ? '#F6D4CA' : '#FBE9C9'}>{etat.notes[c.id]}</Tag>
                <span><b>Étape {c.etape} · {c.nom}</b><br />{c.repere}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── La trame, pour mémoire ───────────────────────────────────── */}
      <section className="card">
        <div className="card-hdr">
          <h2 className="h2">La trame Kwala, étape par étape</h2>
          <a className="link" href={SHEET} target="_blank" rel="noreferrer">Ouvrir la ScoreCard ↗</a>
        </div>
        {ETAPES.map(e => (
          <details key={e.n} className="accord">
            <summary>{e.n}. {e.titre}</summary>
            <div className="accord-body">
              {e.chapeau && <p className="note">{e.chapeau}</p>}
              {e.sous.map(s => (
                <div key={s.nom}>
                  <div className="crit-nom">{s.nom}</div>
                  <div className="crit-rep">{s.objectif}</div>
                  {s.points.length > 0 && (
                    <ul style={{ margin: '6px 0 0 18px', fontSize: 13.5, color: C.muted, lineHeight: 1.5 }}>
                      {s.points.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  )}
                  {s.questions.length > 0 && (
                    <ul style={{ margin: '6px 0 0 18px', fontSize: 14, lineHeight: 1.5 }}>
                      {s.questions.map((q, i) => <li key={i} style={{ fontStyle: 'italic' }}>« {q} »</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </details>
        ))}
      </section>

      {/* ── Ce qui se passe avec tes données ─────────────────────────── */}
      <section className="card-soft" style={{ background: C.softBlue }}>
        <span className="lbl" style={{ color: C.ink }}>OÙ PASSE TON ENREGISTREMENT</span>
        <ol style={{ margin: '8px 0 0 18px', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <li>L'audio part dans le dépôt de ton projet Vercel, le temps d'être lu. Son adresse est imprévisible, et il est <b>effacé dès la transcription terminée</b>.</li>
          <li>La transcription est faite par AssemblyAI sur ses <b>serveurs européens</b>, avec séparation des voix. Leur documentation indique que l'audio passé par l'Europe ne sert pas à entraîner leurs modèles. Leur copie de la transcription est <b>supprimée dans la foulée</b>.</li>
          <li>La durée, le temps de parole et le plus long monologue se calculent <b>ici, dans le navigateur</b>, à partir des horodatages. Aucun service, aucun coût.</li>
          <li>La notation des 23 critères part chez Claude avec le texte, et revient commentée.</li>
        </ol>
        <p style={{ marginTop: 10 }}>
          <b>Rien n'est conservé.</b> Ni l'audio, ni la transcription, ni l'analyse ne sont écrits dans une base.
          La grille tient dans ce navigateur le temps que tu la remplisses : copie le compte rendu avant de fermer.
          Compte environ <b>0,30 € par rendez-vous d'une heure</b>, transcription et notation comprises.
        </p>
      </section>

    </>
  );
}
