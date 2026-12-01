// ─── COQUILLE DU TABLEAU DE BORD ─────────────────────────────────────────────
// Navigation, filtres et chargement des données. Chaque onglet vit dans son
// propre fichier sous src/tabs. Les objectifs sont dans src/objectifs.js, la
// charte graphique dans src/theme.js.

import { useState, useEffect, useMemo } from 'react';
import { fetchRDVData, getPrecPeriode } from './airtable';
import { fetchTrustfolioData } from './sheets';
import { getObjectifs } from './objectifs';
import { CSS, COACH_COLORS, C } from './theme';
import { ICONS } from './ui';
import Commercial from './tabs/Commercial';
import Production from './tabs/Production';
import AnalyseRDV from './tabs/AnalyseRDV';
import AnalyseAppel from './tabs/AnalyseAppel';
import Formations from './tabs/Formations';

// Rémi a quitté l'équipe le 21/09/2026. Retiré d'ici, il ne s'affiche plus
// dans les filtres ; son historique reste compté (voir le commentaire dans
// airtable.js).
const COACHES = ['Alexis', 'Mathilde', 'Jenny', 'Gautier'];
const COACHES_APPORTEURS = ['Alexis'];
const SOURCE_URL = 'https://airtable.com/appAb5Ivl3iph8OjL/tblr97WEyGgNfCkHi/viwPEUc63RLwWoZNJ';

const ONGLETS = [
  { id: 'commercial', groupe: 'PILOTAGE',   label: 'Commercial',  icone: 'commercial',
    titre: 'Pilotage commercial', script: 'le cap du mois',
    lede: 'Les chiffres du mois face aux objectifs, le pipe et les origines.' },
  { id: 'production', groupe: 'PILOTAGE',   label: 'Production',  icone: 'production',
    titre: 'Pilotage production', script: 'ce qui est en cours',
    lede: 'Les accompagnements signés en cours de livraison, qui les porte et quand ils s\'arrêtent.' },
  { id: 'stats',      groupe: 'PILOTAGE',   label: 'Statistiques RDV', icone: 'analyse',
    titre: 'Statistiques des rendez-vous', script: 'ce qui précède le CA',
    lede: 'Combien de RDV on prend, combien tiennent, ce qu\'ils deviennent — et qui les apporte à qui.' },
  { id: 'analyse',    groupe: 'COACHING',   label: "Analyse d'un RDV", icone: 'appel',
    titre: "Analyse d'un rendez-vous", script: 'la méthode, appliquée',
    lede: "Dépose l'audio, regarde l'échange dans son ensemble, puis passe la trame et la grille Kwala." },
  { id: 'formations', groupe: 'RESSOURCES', label: 'OPCO et Qualiopi', icone: 'formations',
    titre: 'OPCO et Qualiopi', script: 'ce que l\'audit regardera',
    lede: 'Les dossiers financés par un OPCO et les pièces que Qualiopi demandera.' },
];

function getPeriodeKey(granularite, year, month) {
  if (granularite === 'mois') return `mois_${year}${String(month + 1).padStart(2, '0')}`;
  if (granularite === 'trimestre') return `t${Math.floor(month / 3) + 1}`;
  if (granularite === 'annee') return 'annee';
  return 'ytd';
}

function getMonthLabel(year, month, granularite) {
  if (granularite === 'trimestre') return `T${Math.floor(month / 3) + 1} ${year}`;
  if (granularite === 'annee') return `Année ${year}`;
  if (granularite === 'ytd') return `YTD ${year}`;
  return new Date(year, month, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

export default function App() {
  const now = new Date();
  const [tab, setTab]                 = useState('commercial');
  const [year, setYear]               = useState(now.getFullYear());
  const [month, setMonth]             = useState(now.getMonth());
  const [granularite, setGranularite] = useState('mois');
  const [coach, setCoach]             = useState('tous');
  const [data, setData]               = useState(null);
  const [loading, setLoading]         = useState(true);
  const [trustfolio, setTrustfolio]   = useState(null);
  const [lienCopie, setLienCopie]     = useState(false);

  const isApporteur    = COACHES_APPORTEURS.includes(coach);
  const periodeKey     = getPeriodeKey(granularite, year, month);
  const precPeriodeKey = getPrecPeriode(periodeKey);

  const obj       = getObjectifs(granularite, coach, year, month);
  const objAnnuel = getObjectifs('annee', coach, year, month);
  const objYTD    = getObjectifs('ytd', coach, year, month);
  const estAnneeEnCours = year === now.getFullYear();

  useEffect(() => {
    setLoading(true);
    fetchRDVData(periodeKey, precPeriodeKey).then(d => { setData(d); setLoading(false); });
  }, [periodeKey]);

  useEffect(() => { fetchTrustfolioData().then(setTrustfolio); }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    return (coach !== 'tous' && data[coach]) ? data[coach] : data['tous'];
  }, [data, coach]);

  const precStats = useMemo(() => {
    if (!data?._prec) return null;
    return (coach !== 'tous' && data._prec[coach]) ? data._prec[coach] : data._prec['tous'];
  }, [data, coach]);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };
  const prevYear  = () => setYear(y => y - 1);
  const nextYear  = () => setYear(y => y + 1);

  const onglet = ONGLETS.find(o => o.id === tab) || ONGLETS[0];
  // Seul le Commercial se lit par période glissante : les trois autres
  // raisonnent sur l'année, et la Production sur le mois affiché.
  const parMois = tab === 'commercial';
  const sansFiltres = tab === 'analyse';
  const monthLabel = getMonthLabel(year, month, granularite);

  const groupes = ['PILOTAGE', 'COACHING', 'RESSOURCES'];

  return (
    <>
      <style>{CSS}</style>
      <div className="app">

        {/* ── Navigation ──────────────────────────────────────────────── */}
        <nav className="sb" aria-label="Navigation principale">
          <img className="sb-logo" src="/logo-kwala.svg" alt="Kwala" />
          {groupes.map(g => (
            <div key={g} className="sb-nav">
              <p className="sb-grp">{g}</p>
              {ONGLETS.filter(o => o.groupe === g).map(o => (
                <button key={o.id} className={`nv${tab === o.id ? ' on' : ''}`}
                        aria-current={tab === o.id ? 'page' : undefined}
                        onClick={() => setTab(o.id)}>
                  {ICONS[o.icone]}{o.label}
                </button>
              ))}
            </div>
          ))}
          <div className="sb-nav">
            <p className="sb-grp">LE PARCOURS DES COACHÉS</p>
            <a className="nv" href="/parcours" target="_blank" rel="noreferrer">
              {ICONS.formations}Ouvrir le parcours ↗
            </a>
            <button className="nv" onClick={() => {
              const lien = `${window.location.origin}/parcours`;
              if (navigator.clipboard?.writeText) navigator.clipboard.writeText(lien);
              setLienCopie(true); setTimeout(() => setLienCopie(false), 2500);
            }}>
              {lienCopie ? '✓ Lien copié' : 'Copier le lien à partager'}
            </button>
          </div>
          <div className="sb-grow" />
          <p className="sb-foot">
            Chiffres lus dans Airtable, cache de 15 minutes.<br />
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">Ouvrir la table ↗</a>
          </p>
        </nav>

        {/* ── Contenu ─────────────────────────────────────────────────── */}
        <main className="main">
          <header className="head">
            <div className="head-txt">
              <h1 className="h1">{onglet.titre} <span className="script">{onglet.script}</span></h1>
              <p className="lede">{onglet.lede}</p>
            </div>
            <div className="btn-row">
              {sansFiltres ? null : parMois ? (
                <>
                  <div className="stepper">
                    <button onClick={prevMonth} aria-label="Période précédente">‹</button>
                    <span>{monthLabel}</span>
                    <button onClick={nextMonth} aria-label="Période suivante">›</button>
                  </div>
                  {[['mois', 'Mois'], ['trimestre', 'Trimestre'], ['ytd', 'YTD'], ['annee', 'Année']].map(([k, l]) => (
                    <button key={k} className={`btn-pill${granularite === k ? ' on' : ''}`}
                            onClick={() => setGranularite(k)}>{l}</button>
                  ))}
                </>
              ) : (
                <div className="stepper">
                  <button onClick={prevYear} aria-label="Année précédente">‹</button>
                  <span>{tab === 'production' ? monthLabel : year}</span>
                  <button onClick={nextYear} aria-label="Année suivante">›</button>
                </div>
              )}
            </div>
          </header>

          {!sansFiltres && (
          <div className="btn-row">
            <button className={`btn-pill${coach === 'tous' ? ' on' : ''}`} onClick={() => setCoach('tous')}>
              Toute l'équipe
            </button>
            {COACHES.map(c => (
              <button key={c} className="btn-pill"
                      style={coach === c ? { background: COACH_COLORS[c], borderColor: COACH_COLORS[c], color: '#fff' } : undefined}
                      onClick={() => setCoach(c)}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', display: 'inline-block',
                               marginRight: 7, verticalAlign: 'middle',
                               background: coach === c ? 'rgba(255,255,255,0.7)' : COACH_COLORS[c] }} />
                {c}
              </button>
            ))}
            {isApporteur && tab === 'commercial' && (
              <span className="note">Vue apporteur : le CA affiché est celui généré par ses RDV.</span>
            )}
          </div>
          )}

          {loading ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <span className="note">Chargement des données Airtable…</span>
            </div>
          ) : !data ? (
            <div className="card-soft" style={{ background: C.softRed }}>
              <b>Les données n'ont pas pu être chargées.</b>
              <p style={{ marginTop: 6 }}>
                L'appel à <code>/api/opportunites</code> a échoué. En local, il faut lancer
                l'app avec <code>vercel dev</code> pour que la fonction serverless réponde.
              </p>
            </div>
          ) : (
            <div className="stack">
              {tab === 'commercial' && (
                <Commercial
                  data={data} stats={stats} precStats={precStats}
                  obj={obj} objAnnuel={objAnnuel} objYTD={objYTD}
                  coach={coach} isApporteur={isApporteur} year={year}
                  estAnneeEnCours={estAnneeEnCours} trustfolio={trustfolio} />
              )}
              {tab === 'production' && (
                <Production data={data} coach={coach} year={year} month={month} monthLabel={monthLabel} />
              )}
              {tab === 'stats' && (
                <AnalyseRDV data={data} coach={coach} year={year} />
              )}
              {tab === 'analyse' && <AnalyseAppel />}
              {tab === 'formations' && (
                <Formations data={data} coach={coach} year={year} />
              )}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
