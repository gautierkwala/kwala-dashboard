// ─── LA BIBLIOTHÈQUE KWALA ───────────────────────────────────────────────────
// Rangée comme la frise : la prospection, puis les huit étapes du rendez-vous.
// Chaque module ouvre sur une vidéo, une fiche résumé imprimable, un
// questionnaire de validation des acquis, et les ressources qui s'y rattachent.
//
// Rien n'est lisible sans le code du mois : le contenu et les identifiants des
// vidéos arrivent de /api/bibliotheque, jamais du code de cette page. Le jeton
// obtenu est gardé dans le navigateur et meurt avec le mois.

import { useEffect, useMemo, useState } from 'react';
import { CSS, C } from './theme';
import { MODULES, SEUIL_REUSSITE } from './frise';

const CLE = 'kwala-biblio';
const lecteurDrive = (id) => `https://drive.google.com/file/d/${id}/preview`;

/* ── Le texte repris de Notion ────────────────────────────────────────────── */

function riche(texte, k = 0) {
  const out = [];
  const motif = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let dernier = 0, m, i = 0;
  while ((m = motif.exec(texte)) !== null) {
    if (m.index > dernier) out.push(texte.slice(dernier, m.index));
    const t = m[0];
    if (t.startsWith('**')) out.push(<b key={`${k}-${i++}`}>{t.slice(2, -2)}</b>);
    else if (t.startsWith('`')) out.push(<code key={`${k}-${i++}`}>{t.slice(1, -1)}</code>);
    else if (t.startsWith('[')) {
      const l = t.match(/\[([^\]]+)\]\(([^)]+)\)/);
      out.push(<a key={`${k}-${i++}`} href={l[2]} target="_blank" rel="noreferrer">{l[1]}</a>);
    } else out.push(<i key={`${k}-${i++}`}>{t.slice(1, -1)}</i>);
    dernier = m.index + t.length;
  }
  if (dernier < texte.length) out.push(texte.slice(dernier));
  return out;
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
      <div className="tbl-wrap"><table><tbody>
        {b.lignes.map((l, j) => (
          <tr key={j}>{l.map((c, m) => j === 0
            ? <th key={m}>{riche(c, `${i}-${j}-${m}`)}</th>
            : <td key={m}>{riche(c, `${i}-${j}-${m}`)}</td>)}</tr>
        ))}
      </tbody></table></div>
    );
    case 'lien':     return <p><a href={b.url} target="_blank" rel="noreferrer">{b.url}</a></p>;
    default:         return null;
  }
}

/* ── La fiche résumé, écrite depuis la trame ──────────────────────────────── */

function FicheResume({ mod }) {
  return (
    <div className="pc-txt">
      <p className="lbl no-print">FICHE RÉSUMÉ · ÉTAPE {mod.n}</p>
      <h2 style={{ marginTop: 4 }}>{mod.titre}</h2>
      {mod.chapeau && <p><b>{mod.chapeau}</b></p>}
      {mod.sous.map(s => (
        <section key={s.nom} style={{ marginTop: 18 }}>
          <h3>{s.nom}</h3>
          <p>{s.objectif}</p>
          {s.points.length > 0 && <ul>{s.points.map((p, i) => <li key={i}>{p}</li>)}</ul>}
          {s.questions.length > 0 && (
            <ul>{s.questions.map((q, i) => <li key={i} style={{ fontStyle: 'italic' }}>« {q} »</li>)}</ul>
          )}
        </section>
      ))}
      {mod.criteres.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <h3>Ce qu'on regarde sur cette étape</h3>
          <ul>{mod.criteres.map(c => <li key={c.id}><b>{c.nom}</b> — {c.repere}</li>)}</ul>
        </section>
      )}
    </div>
  );
}

/* ── Le questionnaire de validation des acquis ────────────────────────────── */

function Quiz({ mod }) {
  const [rep, setRep] = useState({});
  const [vu, setVu] = useState(false);
  if (!mod.quiz.length) {
    return <p className="note">Pas encore de questionnaire sur cette étape.</p>;
  }
  const justes = mod.quiz.filter((q, i) => rep[i] === q.b).length;
  const toutes = Object.keys(rep).length === mod.quiz.length;
  const taux = justes / mod.quiz.length;

  return (
    <>
      {mod.quiz.map((q, i) => (
        <div key={i} style={{ padding: '16px 0', borderTop: `1px solid ${C.rule}` }}>
          <b style={{ fontSize: 15.5 }}>{i + 1}. {q.q}</b>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
            {q.r.map((r, j) => {
              const choisi = rep[i] === j;
              const bon = vu && j === q.b;
              const faux = vu && choisi && j !== q.b;
              return (
                <button key={j} onClick={() => !vu && setRep(x => ({ ...x, [i]: j }))}
                        style={{
                          textAlign: 'left', fontFamily: 'inherit', fontSize: 14.5, cursor: vu ? 'default' : 'pointer',
                          padding: '10px 14px', borderRadius: 12, lineHeight: 1.45,
                          border: `1.5px solid ${bon ? C.green : faux ? C.red : choisi ? C.ink : C.line}`,
                          background: bon ? C.softGreen : faux ? C.softRed : choisi ? C.ground : '#fff',
                          color: C.ink,
                        }}>
                  {r}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="btn-row" style={{ marginTop: 20 }}>
        {!vu ? (
          <button className="btn-pill on" disabled={!toutes} style={!toutes ? { opacity: 0.5 } : undefined}
                  onClick={() => setVu(true)}>
            {toutes ? 'Valider mes réponses' : `Encore ${mod.quiz.length - Object.keys(rep).length} question(s)`}
          </button>
        ) : (
          <>
            <span className="tag" style={{ background: taux >= SEUIL_REUSSITE ? C.softGreen : C.softOrange }}>
              {justes} / {mod.quiz.length} — {taux >= SEUIL_REUSSITE ? 'acquis' : 'à revoir'}
            </span>
            <button className="btn-pill" onClick={() => { setRep({}); setVu(false); }}>Recommencer</button>
          </>
        )}
      </div>
    </>
  );
}

/* ── La page ──────────────────────────────────────────────────────────────── */

export default function Bibliotheque() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem(CLE) || 'null'); } catch (_) { return null; }
  });
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [etape, setEtape] = useState(null);       // 0-8, 'bibliotheque', ou null
  const [contenu, setContenu] = useState(null);
  const [fiche, setFiche] = useState(null);
  const [onglet, setOnglet] = useState('fiche');  // fiche · quiz · ressources

  const moisCourant = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 7);
  const ouverte = session && session.valideJusquau === moisCourant;

  const entrer = async () => {
    setEnCours(true); setErreur('');
    try {
      const r = await fetch('/api/bibliotheque', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ouvrir', code }),
      });
      const json = await r.json();
      if (!r.ok) { setErreur(json.error || `Erreur ${r.status}`); return; }
      try { window.localStorage.setItem(CLE, JSON.stringify(json)); } catch (_) {}
      setSession(json);
    } catch (_) {
      setErreur("La bibliothèque n'a pas répondu. Réessaie dans un instant.");
    } finally { setEnCours(false); }
  };

  useEffect(() => {
    if (etape === null || !ouverte) { setContenu(null); return; }
    let vivant = true;
    setContenu(null); setFiche(null);
    fetch('/api/bibliotheque', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'module', jeton: session.jeton, etape }),
    })
      .then(r => r.json().then(j => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!vivant) return;
        if (!ok) { setErreur(j.error || 'Module indisponible.'); setSession(null); return; }
        setContenu(j);
      })
      .catch(() => vivant && setErreur('Module indisponible.'));
    return () => { vivant = false; };
  }, [etape, ouverte, session]);

  const mod = useMemo(
    () => (typeof etape === 'number' ? MODULES.find(m => m.n === etape) : null), [etape]);

  /* ── L'écran du code ───────────────────────────────────────────────────── */
  if (!ouverte) {
    return (
      <>
        <style>{CSS}</style>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: 'min(460px, 100%)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <img src="/logo-kwala.svg" alt="Kwala" style={{ width: 118 }} />
            <h1 className="h1" style={{ fontSize: 30, marginTop: 6 }}>
              La bibliothèque <span className="script">Kwala</span>
            </h1>
            <p className="note">
              Les vidéos, les fiches et les questionnaires de la méthode. L'accès demande le code du
              mois, que ton coach te donne. Il change le 1er de chaque mois.
            </p>
            <label className="field" style={{ marginTop: 6 }}>
              <span>Le code du mois</span>
              <input className="k" value={code} autoFocus placeholder="KWALA-XXXXX"
                     onChange={(e) => setCode(e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && entrer()} />
            </label>
            {erreur && <p className="note" style={{ color: C.red }}>{erreur}</p>}
            <button className="btn-pill on" onClick={entrer} disabled={enCours || code.length < 4}
                    style={enCours || code.length < 4 ? { opacity: 0.5 } : undefined}>
              {enCours ? 'Vérification…' : 'Entrer'}
            </button>
          </div>
        </div>
      </>
    );
  }

  /* ── La bibliothèque ouverte ───────────────────────────────────────────── */
  const cat = session.catalogue || { modules: [], bibliotheque: 0 };
  const nbFiches = (n) => (cat.modules.find(m => m.etape === n) || {}).fiches || 0;

  return (
    <>
      <style>{CSS}</style>
      <div className="pc">
        <nav className="pc-nav" aria-label="Les étapes de la frise Kwala">
          <img src="/logo-kwala.svg" alt="Kwala" style={{ width: 104, marginLeft: 12, marginBottom: 6 }} />
          <p className="sb-grp" style={{ marginTop: 18 }}>LA FRISE KWALA</p>
          {MODULES.map(m => (
            <button key={m.n} className={`pc-mod${etape === m.n ? ' on' : ''}`}
                    style={{ width: '100%', border: 'none', fontFamily: 'inherit' }}
                    onClick={() => { setEtape(m.n); setOnglet('fiche'); }}>
              <span className="pc-mod-t">
                <span className="pc-mod-n">{m.n === 0 ? 'AV' : m.n}</span>
                <span>{m.court}</span>
              </span>
            </button>
          ))}
          <p className="sb-grp" style={{ marginTop: 16 }}>POUR ALLER PLUS LOIN</p>
          <button className={`pc-mod${etape === 'bibliotheque' ? ' on' : ''}`}
                  style={{ width: '100%', border: 'none', fontFamily: 'inherit' }}
                  onClick={() => { setEtape('bibliotheque'); setOnglet('ressources'); }}>
            <span className="pc-mod-t"><span className="pc-mod-n">+</span>
              <span>Résumés de livres ({cat.bibliotheque})</span></span>
          </button>
          <div className="sb-grow" />
          <p className="sb-foot">
            Accès valable jusqu'à la fin du mois.{' '}
            <button className="link" style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
                    onClick={() => { try { window.localStorage.removeItem(CLE); } catch (_) {} setSession(null); }}>
              Fermer la session
            </button>
          </p>
        </nav>

        <main className="pc-main">
          {etape === null ? (
            <>
              <h1 className="h1">La méthode Kwala <span className="script">étape par étape</span></h1>
              <p className="lede" style={{ marginTop: 8, maxWidth: 700 }}>
                Un rendez-vous de vente se joue en huit étapes, dans cet ordre. Avant elles, il faut
                décrocher le rendez-vous. Chaque étape a sa vidéo, sa fiche à imprimer et son
                questionnaire pour vérifier que c'est acquis.
              </p>
              <div className="g2" style={{ marginTop: 26 }}>
                {MODULES.map(m => (
                  <button key={m.n} className="card" style={{ textAlign: 'left', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
                          onClick={() => { setEtape(m.n); setOnglet('fiche'); }}>
                    <span className="lbl">{m.n === 0 ? 'AVANT LE RENDEZ-VOUS' : `ÉTAPE ${m.n}`}</span>
                    <h2 className="h2" style={{ marginTop: 6 }}>{m.titre}</h2>
                    {m.chapeau && <p className="note" style={{ marginTop: 6 }}>{m.chapeau}</p>}
                    <p className="note" style={{ marginTop: 10 }}>
                      {session.videos[m.n] ? 'vidéo · ' : ''}fiche résumé
                      {m.quiz.length ? ` · ${m.quiz.length} questions` : ''}
                      {nbFiches(m.n) ? ` · ${nbFiches(m.n)} ressource${nbFiches(m.n) > 1 ? 's' : ''}` : ''}
                    </p>
                  </button>
                ))}
              </div>
            </>
          ) : etape === 'bibliotheque' ? (
            <>
              <h1 className="h1">Pour aller plus loin <span className="script">les livres, résumés</span></h1>
              {!contenu ? <p className="lede" style={{ marginTop: 16 }}>Chargement…</p> : fiche ? (
                <Lecture fiche={fiche} retour={() => setFiche(null)} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 20 }}>
                  {contenu.fiches.map(f => (
                    <button key={f.slug} className="pc-chap" style={{ paddingLeft: 0, fontSize: 15.5, color: C.ink }}
                            onClick={() => setFiche(f)}>→ {f.titre}</button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <p className="lbl">{mod.n === 0 ? 'AVANT LE RENDEZ-VOUS' : `ÉTAPE ${mod.n} SUR 8`}</p>
              <h1 className="h1" style={{ marginTop: 4 }}>{mod.titre}</h1>

              {session.videos[mod.n] && (
                <div className="pc-video no-print" style={{ marginTop: 20 }}>
                  <iframe src={lecteurDrive(session.videos[mod.n])} title={`Vidéo — ${mod.titre}`}
                          allow="autoplay; fullscreen" allowFullScreen />
                </div>
              )}

              <div className="btn-row no-print" style={{ marginTop: 20 }}>
                {[['fiche', 'La fiche résumé'], ['quiz', `Valider mes acquis${mod.quiz.length ? ` (${mod.quiz.length})` : ''}`],
                  ['ressources', `Les ressources${nbFiches(mod.n) ? ` (${nbFiches(mod.n)})` : ''}`]].map(([k, l]) => (
                  <button key={k} className={`btn-pill${onglet === k ? ' on' : ''}`}
                          onClick={() => { setOnglet(k); setFiche(null); }}>{l}</button>
                ))}
              </div>

              <section className="card" style={{ marginTop: 18 }}>
                {onglet === 'fiche' && (
                  <>
                    <FicheResume mod={mod} />
                    <div className="btn-row no-print" style={{ marginTop: 24 }}>
                      <button className="btn-pill" onClick={() => window.print()}>Imprimer la fiche</button>
                    </div>
                  </>
                )}
                {onglet === 'quiz' && <Quiz mod={mod} />}
                {onglet === 'ressources' && (
                  !contenu ? <p className="note">Chargement…</p>
                    : fiche ? <Lecture fiche={fiche} retour={() => setFiche(null)} />
                    : contenu.fiches.length === 0
                      ? <p className="note">Pas encore de ressource sur cette étape.</p>
                      : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          {contenu.fiches.map(f => (
                            <button key={f.slug} className="pc-chap" style={{ paddingLeft: 0, fontSize: 15.5, color: C.ink }}
                                    onClick={() => setFiche(f)}>→ {f.titre}</button>
                          ))}
                        </div>
                      )
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </>
  );
}

function Lecture({ fiche, retour }) {
  return (
    <>
      <button className="btn-pill no-print" onClick={retour} style={{ marginBottom: 16 }}>← Retour à la liste</button>
      <h2 className="h2" style={{ fontSize: 26 }}>{fiche.titre}</h2>
      <div className="pc-txt" style={{ marginTop: 12 }}>
        {fiche.blocs.map((b, i) => <Bloc key={i} b={b} i={i} />)}
      </div>
      <div className="btn-row no-print" style={{ marginTop: 28 }}>
        <button className="btn-pill" onClick={() => window.print()}>Imprimer cette fiche</button>
      </div>
    </>
  );
}
