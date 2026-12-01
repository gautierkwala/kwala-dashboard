// ─── LE PARCOURS KWALA, CÔTÉ COACHÉ ──────────────────────────────────────────
// La page qu'on partage par lien. Elle ne lit ni Airtable ni aucun compte :
// son contenu vient de public/parcours/, généré depuis l'export Notion par
// scripts/construire-parcours.py. Un module est chargé quand on l'ouvre, pas
// avant — le coaché ne télécharge que ce qu'il regarde.
//
// Le lien n'est pas protégé : qui l'a, l'ouvre. Les vidéos, elles, restent
// dans le Drive de Kwala, sans bouton de téléchargement.

import { useEffect, useMemo, useState } from 'react';
import { CSS, C } from './theme';
import { lecteurDrive } from './parcours-videos';
import { QUESTIONS, niveau } from './parcours-eval';

const CLE_EVAL = 'kwala-parcours-eval';

/* ── Rendu des blocs repris de Notion ─────────────────────────────────────── */

// Le convertisseur garde le gras, l'italique et les liens en notation
// Markdown : on les rend ici, sans bibliothèque.
function riche(texte, k = 0) {
  const sorties = [];
  const motif = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let dernier = 0, m, i = 0;
  while ((m = motif.exec(texte)) !== null) {
    if (m.index > dernier) sorties.push(texte.slice(dernier, m.index));
    const t = m[0];
    if (t.startsWith('**')) sorties.push(<b key={`${k}-${i++}`}>{t.slice(2, -2)}</b>);
    else if (t.startsWith('`')) sorties.push(<code key={`${k}-${i++}`}>{t.slice(1, -1)}</code>);
    else if (t.startsWith('[')) {
      const lien = t.match(/\[([^\]]+)\]\(([^)]+)\)/);
      sorties.push(<a key={`${k}-${i++}`} href={lien[2]} target="_blank" rel="noreferrer">{lien[1]}</a>);
    } else sorties.push(<i key={`${k}-${i++}`}>{t.slice(1, -1)}</i>);
    dernier = m.index + t.length;
  }
  if (dernier < texte.length) sorties.push(texte.slice(dernier));
  return sorties;
}

function Bloc({ b, i }) {
  switch (b.t) {
    case 'titre2':   return <h2>{riche(b.texte, i)}</h2>;
    case 'titre3':   return <h3>{riche(b.texte, i)}</h3>;
    case 'para':     return <p>{riche(b.texte, i)}</p>;
    case 'citation': return <blockquote>{riche(b.texte, i)}</blockquote>;
    case 'liste':    return b.ordonnee
      ? <ol>{b.items.map((x, j) => <li key={j}>{riche(x, `${i}-${j}`)}</li>)}</ol>
      : <ul>{b.items.map((x, j) => <li key={j}>{riche(x, `${i}-${j}`)}</li>)}</ul>;
    case 'image':    return <img src={b.src} alt="" loading="lazy" />;
    case 'tableau':  return (
      <div className="tbl-wrap">
        <table>
          <tbody>
            {b.lignes.map((l, j) => (
              <tr key={j}>{l.map((c, m) => j === 0
                ? <th key={m}>{riche(c, `${i}-${j}-${m}`)}</th>
                : <td key={m}>{riche(c, `${i}-${j}-${m}`)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    case 'lien':     return <p><a href={b.url} target="_blank" rel="noreferrer">{b.url}</a></p>;
    case 'video':    return null; // la vidéo du module est montrée en haut
    default:         return null;
  }
}

/* ── L'auto-évaluation ────────────────────────────────────────────────────── */

function Evaluation({ modules, ouvrir }) {
  const [reponses, setReponses] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem(CLE_EVAL) || '{}'); } catch (_) { return {}; }
  });
  useEffect(() => {
    try { window.localStorage.setItem(CLE_EVAL, JSON.stringify(reponses)); } catch (_) {}
  }, [reponses]);

  const repondues = QUESTIONS.filter(q => typeof reponses[q.id] === 'number');
  const faibles = [...repondues].sort((a, b) => reponses[a.id] - reponses[b.id]).slice(0, 3);
  const titreModule = (slug) => (modules.find(m => m.slug === slug) || {}).titre || slug;

  return (
    <>
      <h1 className="h1">Où tu en es <span className="script">avant de commencer</span></h1>
      <p className="lede" style={{ marginTop: 6 }}>
        Neuf questions, une par étape du rendez-vous. Il n'y a pas de bonne réponse : ce qui compte,
        c'est l'écart entre ce que tu penses de toi et ce que ton coach observera. Garde-la, refais-la
        à la fin du parcours.
      </p>

      <section className="card" style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {QUESTIONS.map(q => (
          <div key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <b style={{ fontSize: 16 }}>{q.texte}</b>
            <span className="note">0 — {q.bas} · 10 — {q.haut}</span>
            <div className="pc-echelle">
              {Array.from({ length: 11 }, (_, n) => (
                <button key={n} className={reponses[q.id] === n ? 'on' : ''}
                        onClick={() => setReponses(r => ({ ...r, [q.id]: r[q.id] === n ? undefined : n }))}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      {repondues.length >= 3 && (
        <section className="card-dark" style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="lbl">PAR OÙ COMMENCER</span>
          <p style={{ fontSize: 15.5, lineHeight: 1.6, margin: 0, color: '#D9D7D2' }}>
            D'après tes réponses, trois sujets passent devant les autres. Chacun a son module.
          </p>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {faibles.map(q => (
              <li key={q.id} style={{ display: 'flex', gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
                <span className="tag" style={{ background: C.accent }}>{reponses[q.id]}/10 · {niveau(reponses[q.id])}</span>
                <span>{q.texte}</span>
                <button className="btn-pill" style={{ background: 'transparent', color: '#fff', borderColor: '#565750' }}
                        onClick={() => ouvrir(q.module)}>
                  {titreModule(q.module)} →
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/* ── La page ──────────────────────────────────────────────────────────────── */

export default function Parcours() {
  const [index, setIndex] = useState(null);
  const [erreur, setErreur] = useState('');
  const [modSlug, setModSlug] = useState(null);   // null = l'accueil
  const [module, setModule] = useState(null);
  const [chapSlug, setChapSlug] = useState(null);
  const [eval_, setEval] = useState(false);

  useEffect(() => {
    fetch('/parcours/sommaire.json')
      .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
      .then(setIndex)
      .catch(() => setErreur("Le contenu du parcours n'a pas pu être chargé."));
  }, []);

  // L'ancre rend un chapitre partageable : #module/chapitre.
  useEffect(() => {
    const lire = () => {
      const [m, c] = window.location.hash.replace(/^#/, '').split('/');
      if (m === 'evaluation') { setEval(true); setModSlug(null); return; }
      setEval(false);
      setModSlug(m || null);
      setChapSlug(c || null);
    };
    lire();
    window.addEventListener('hashchange', lire);
    return () => window.removeEventListener('hashchange', lire);
  }, []);

  useEffect(() => {
    if (!modSlug) { setModule(null); return; }
    let vivant = true;
    fetch(`/parcours/${modSlug}.json`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
      .then(m => { if (vivant) setModule(m); })
      .catch(() => setErreur("Ce module n'a pas pu être chargé."));
    return () => { vivant = false; };
  }, [modSlug]);

  const chapitres = useMemo(
    () => (module ? module.sections.flatMap(s => s.chapitres.map(c => ({ ...c, section: s.titre }))) : []),
    [module]);
  const chapitre = chapitres.find(c => c.slug === chapSlug) || null;

  const aller = (m, c) => { window.location.hash = c ? `${m}/${c}` : m; };

  if (erreur) return (<><style>{CSS}</style><div className="pc-main"><p className="lede">{erreur}</p></div></>);
  if (!index) return (<><style>{CSS}</style><div className="pc-main"><p className="lede">Chargement…</p></div></>);

  return (
    <>
      <style>{CSS}</style>
      <div className="pc">

        {/* ── Le sommaire ──────────────────────────────────────────────── */}
        <nav className="pc-nav" aria-label="Les modules du parcours">
          <img src="/logo-kwala.svg" alt="Kwala" style={{ width: 104, marginLeft: 12, marginBottom: 6 }} />
          <p className="sb-grp" style={{ marginTop: 18 }}>LE PARCOURS</p>
          <button className={`pc-mod${eval_ ? ' on' : ''}`} style={{ width: '100%', border: 'none', fontFamily: 'inherit' }}
                  onClick={() => { window.location.hash = 'evaluation'; }}>
            <span className="pc-mod-t"><span className="pc-mod-n">0</span>Où tu en es</span>
          </button>
          {index.modules.map((m, i) => (
            <div key={m.slug}>
              <button className={`pc-mod${m.slug === modSlug ? ' on' : ''}`}
                      style={{ width: '100%', border: 'none', fontFamily: 'inherit' }}
                      onClick={() => aller(m.slug)}>
                <span className="pc-mod-t">
                  <span className="pc-mod-n">{i + 1}</span>
                  <span>{m.titre}</span>
                </span>
              </button>
              {m.slug === modSlug && module && module.sections.map(s => (
                <div key={s.titre} style={{ margin: '4px 0 10px' }}>
                  <p className="sb-grp" style={{ margin: '8px 0 2px 34px' }}>{s.titre.toUpperCase()}</p>
                  {s.chapitres.map(c => (
                    <button key={c.slug} className={`pc-chap${c.slug === chapSlug ? ' on' : ''}`}
                            onClick={() => aller(m.slug, c.slug)}>
                      {c.titre}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ))}
          <p className="sb-foot" style={{ marginTop: 22 }}>
            Parcours Kwala · les vidéos et les fiches sont réservées aux clients accompagnés.
          </p>
        </nav>

        {/* ── Le contenu ───────────────────────────────────────────────── */}
        <main className="pc-main">
          {eval_ ? (
            <Evaluation modules={index.modules} ouvrir={(slug) => aller(slug)} />
          ) : !modSlug ? (
            <>
              <h1 className="h1">Le parcours Kwala <span className="script">la méthode, de bout en bout</span></h1>
              <p className="lede" style={{ marginTop: 8, maxWidth: 680 }}>
                Sept modules, une vidéo par étape, et les fiches qui vont avec. Prends-les dans l'ordre
                ou va chercher ce dont tu as besoin : chaque fiche se lit seule, et s'imprime.
              </p>
              <div className="btn-row" style={{ marginTop: 18 }}>
                <button className="btn-pill on" onClick={() => { window.location.hash = 'evaluation'; }}>
                  Commencer par me situer
                </button>
              </div>
              <div className="g2" style={{ marginTop: 26 }}>
                {index.modules.map((m, i) => (
                  <button key={m.slug} className="card" style={{ textAlign: 'left', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
                          onClick={() => aller(m.slug)}>
                    <span className="lbl">MODULE {i + 1}</span>
                    <h2 className="h2" style={{ marginTop: 6 }}>{m.titre}</h2>
                    <p className="note" style={{ marginTop: 8 }}>
                      {m.chapitres} fiche{m.chapitres > 1 ? 's' : ''}
                      {m.video ? ` · vidéo « ${m.video} »` : ' · séance en direct, pas de vidéo'}
                    </p>
                  </button>
                ))}
              </div>
            </>
          ) : !module ? (
            <p className="lede">Chargement du module…</p>
          ) : (
            <>
              <h1 className="h1">{module.titre}</h1>
              {module.video && (
                <div className="pc-video" style={{ marginTop: 20 }}>
                  <iframe src={lecteurDrive(module.video.driveId)}
                          title={`Vidéo — ${module.video.titre}`}
                          allow="autoplay; fullscreen" allowFullScreen />
                </div>
              )}
              {!chapitre ? (
                <>
                  <p className="lede" style={{ marginTop: 20 }}>
                    {module.video
                      ? "Regarde la vidéo, puis ouvre les fiches ci-dessous."
                      : "Ce module se vit en séance avec ton coach. Les fiches ci-dessous le préparent."}
                  </p>
                  {module.sections.map(s => (
                    <section key={s.titre} className="card" style={{ marginTop: 18 }}>
                      <h2 className="h2">{s.titre}</h2>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 8 }}>
                        {s.chapitres.map(c => (
                          <button key={c.slug} className="pc-chap" style={{ paddingLeft: 0, fontSize: 15, color: C.ink }}
                                  onClick={() => aller(module.slug, c.slug)}>
                            → {c.titre}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </>
              ) : (
                <>
                  <div className="btn-row no-print" style={{ marginTop: 22 }}>
                    <span className="lbl">{chapitre.section}</span>
                  </div>
                  <h2 className="h2" style={{ fontSize: 28, marginTop: 6 }}>{chapitre.titre}</h2>
                  <div className="pc-txt" style={{ marginTop: 14 }}>
                    {chapitre.blocs.map((b, i) => <Bloc key={i} b={b} i={i} />)}
                  </div>
                  <div className="btn-row no-print" style={{ marginTop: 32, borderTop: `1px solid ${C.rule}`, paddingTop: 20 }}>
                    <button className="btn-pill" onClick={() => window.print()}>Imprimer cette fiche</button>
                    {(() => {
                      const n = chapitres.findIndex(c => c.slug === chapSlug);
                      const suite = chapitres[n + 1];
                      return suite
                        ? <button className="btn-pill on" onClick={() => aller(module.slug, suite.slug)}>
                            Fiche suivante : {suite.titre} →
                          </button>
                        : <button className="btn-pill" onClick={() => aller(module.slug)}>Retour au module</button>;
                    })()}
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}
