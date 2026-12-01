import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import Bibliotheque from './Bibliotheque';

// Deux applications dans un seul déploiement, départagées par l'adresse :
//   /            → le tableau de bord interne, qui lit Airtable
//   /parcours…   → la bibliothèque du coaché, ouverte par le code du mois
// Pas de bibliothèque de routage : il n'y a que ces deux portes, et le
// chapitre affiché vit dans l'ancre (#module/fiche).
const estParcours = window.location.pathname.replace(/\/+$/, '').startsWith('/parcours');

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(estParcours ? <Bibliotheque /> : <App />);
