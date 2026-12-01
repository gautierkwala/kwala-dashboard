// ─── L'AUTO-ÉVALUATION DU COACHÉ ─────────────────────────────────────────────
// Une question par étape de la trame Kwala, plus une sur la prospection, qui
// la précède. Chaque réponse basse renvoie vers le module qui traite le sujet :
// c'est ce qui fait de l'évaluation une porte d'entrée dans le parcours, et
// non un questionnaire de plus.
//
// Les échelles de 0 à 10 reprennent celles du questionnaire de cadrage.

export const QUESTIONS = [
  { id: 'prospection', etape: null, module: 'prospection',
    texte: 'Ta capacité à décrocher des rendez-vous',
    bas: 'je n\'en décroche presque pas', haut: 'j\'en décroche autant que je veux' },
  { id: 'ouvrir', etape: 1, module: 'kick-off-construire-sa-strategie',
    texte: 'Ta capacité à ouvrir un rendez-vous : cadrer le temps, poser ton pitch, passer la parole',
    bas: 'j\'entre dans le vif sans cadrer', haut: 'je prends le lead à chaque fois' },
  { id: 'probleme', etape: 2, module: 'challenger-son-prospect-decouverte-et-parler-chiffres',
    texte: 'Ta capacité à trouver le vrai problème business, pas celui qu\'il annonce',
    bas: 'je reste en surface', haut: 'je vais chercher la cause' },
  { id: 'urgence', etape: 3, module: 'challenger-son-prospect-decouverte-et-parler-chiffres',
    texte: 'Ta capacité à faire chiffrer le problème et à mesurer l\'urgence',
    bas: 'je n\'ose pas parler chiffres', haut: 'je sors un montant de chaque rendez-vous' },
  { id: 'confiance', etape: 4, module: 'gonfler-sa-confiance-commerciale',
    texte: 'Ta capacité à gagner la confiance : écouter plus que parler, obtenir des confidences',
    bas: 'je parle plus que lui', haut: 'il se confie' },
  { id: 'budget', etape: 5, module: 'co-construire-son-offre',
    texte: 'Ton aisance à valider un budget et à aborder le prix',
    bas: 'le prix me met mal à l\'aise', haut: 'j\'en parle comme du reste' },
  { id: 'decision', etape: 6, module: 'co-construire-son-offre',
    texte: 'Ta capacité à identifier qui décide et comment la décision se prend',
    bas: 'je découvre le décideur à la fin', haut: 'je le sais dès le premier rendez-vous' },
  { id: 'planifier', etape: 7, module: 'closing-faire-prendre-des-decisions',
    texte: 'Ta capacité à projeter le client sur un calendrier',
    bas: 'je laisse la main', haut: 'je fixe les dates' },
  { id: 'conclure', etape: 8, module: 'closing-faire-prendre-des-decisions',
    texte: 'Ta capacité à conclure : reformuler, lever les objections, obtenir un engagement daté',
    bas: 'je repars sans date', haut: 'je repars avec un accord' },
];

export const niveau = (v) => (v >= 8 ? 'solide' : v >= 5 ? 'à muscler' : 'à travailler');
