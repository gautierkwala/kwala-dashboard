import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import Parcours from './Parcours';

// Deux applications dans un seul déploiement, départagées par l'adresse :
//   /            → le tableau de bord interne, qui lit Airtable
//   /parcours…   → le parcours du coaché, qui ne lit que des fichiers publics
// Pas de bibliothèque de routage : il n'y a que ces deux portes, et le
// chapitre affiché vit dans l'ancre (#module/fiche).
const estParcours = window.location.pathname.replace(/\/+$/, '').startsWith('/parcours');

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(estParcours ? <Parcours /> : <App />);
