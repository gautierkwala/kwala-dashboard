// ─── LES VIDÉOS DU PARCOURS ──────────────────────────────────────────────────
// Les six vidéos vivent dans le Drive de Kwala, dossier « Parcours » :
// https://drive.google.com/drive/folders/1v1ZNVVvEznGuF-RWsAjzSN4giJJL3hGr
//
// Elles y restent : le lecteur Drive est intégré dans la page par son
// identifiant de fichier, jamais par son nom. Renommer un fichier dans Drive
// ne casse donc rien ici — et c'est pour ça que les noms ci-dessous sont des
// libellés d'affichage, pas des noms de fichiers.
//
// Les six portent déjà la restriction Drive « pas de téléchargement, ni
// impression, ni copie pour les lecteurs ». Le bouton de téléchargement
// disparaît ; un enregistrement d'écran, lui, reste possible, et aucun
// hébergeur ne l'empêche.
//
// Noms d'origine → libellés voulus par Gautier, lus dans l'ordre des fichiers :
//   1- Les règles du jeu → Les règles du jeu
//   2- Kick Off          → Prospection
//   3- Why               → Challenger
//   4- Align             → Qualifier
//   5- Let's go          → Closer          (il l'appelle « Lock »)
//   6- Attitude          → Confiance       (il l'appelle « ambition »)
//
// Ce renommage répare deux anomalies de l'export Notion : « 3- Why » n'était
// intégré nulle part, et « 4- Align » l'était sur deux modules à la fois.

export const VIDEOS = [
  { id: '1cJAZ1ZL1v2aEm1nzgad89hCD481YxQfc', titre: 'Les règles du jeu', module: 'Les règles du jeu',                       ancien: '1- Les règles du jeu', poids: '846 Mo' },
  { id: '1NSnH3gvfwhqHvaYuDPAZUwPVh9rFE1pg', titre: 'Prospection',       module: 'Prospection',                              ancien: '2- Kick Off',          poids: '611 Mo' },
  { id: '1iFgl2U7LVzzR1QZVyvr1dq0VWrsWBQO1', titre: 'Challenger',        module: 'Challenger son prospect',                  ancien: '3- Why',               poids: '278 Mo' },
  { id: '1r-VQHeBJvs90ZnyDNr4e2HyXmMef2QHk', titre: 'Qualifier',         module: "Co-construire son offre",                  ancien: '4- Align',             poids: '562 Mo' },
  { id: '1XEv-FBqryIRyehNPX_QL__2bg8fa2Ldv', titre: 'Closer',            module: 'Closing - Faire prendre des décisions',    ancien: "5- Let's go",          poids: '742 Mo' },
  { id: '1Nn525gx1vVbEm5KqSyFI2Id6HrxC5WG6', titre: 'Confiance',         module: 'Gonfler sa confiance commerciale',         ancien: '6- Attitude',          poids: '600 Mo' },
];

// Le module « Kick Off - Construire sa stratégie » n'a volontairement pas de
// vidéo : le kick-off est une séance en direct. Si une vidéo doit lui revenir,
// c'est la seule ligne à ajouter ici.

// L'adresse du lecteur intégré. Drive refuse l'affichage dans une iframe pour
// un fichier non partagé : les six sont en lien non répertorié, donc visibles
// par le coaché sans compte Google.
export const lecteurDrive = (id) => `https://drive.google.com/file/d/${id}/preview`;
