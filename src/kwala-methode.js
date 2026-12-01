// ─── LA MÉTHODE KWALA ────────────────────────────────────────────────────────
// Transcription du Google Sheet « ScoreCard - Méthode Kwala » :
//   · ETAPES   ← onglet « Trame RDV Kwala »    (8 étapes, leurs sous-étapes)
//   · CRITERES ← onglet « Grille d'analyse IA » (23 critères, notés 0 à 2)
//   · NOTES    ← onglet « Prise de notes RDV »
// https://docs.google.com/spreadsheets/d/1fePhLocL_hkHxxt5KklDgtP762jsyRHo6pq_GThzBiE
//
// Le Sheet reste la source. Quand il bouge, c'est ce fichier qu'il faut
// remettre à jour — et lui seul : les écrans n'écrivent la méthode nulle part
// ailleurs.

export const ETAPES = [
  {
    n: 1, titre: 'Ouvrir le rendez-vous', court: 'Ouvrir',
    sous: [
      { nom: 'Préparation', objectif: "Créer du lien, gagner du temps dans l'échange et montrer que vous avez préparé le rendez-vous",
        points: ["Sur l'entreprise : activité, actualités, gouvernance.", 'Sur la personne : son parcours (profil LinkedIn).'], questions: [] },
      { nom: 'Cadrage', objectif: 'Prendre le lead, cerner la personnalité de votre interlocuteur et limiter les imprévus',
        points: ['Valider le temps disponible et annoncer le déroulé.'],
        questions: ["Vous me confirmez qu'on a bien une heure ensemble ?",
                    "Si cela vous convient, je vous explique en 5 minutes pourquoi je souhaitais vous rencontrer, puis vous me partagerez vos sujets du moment."] },
      { nom: 'Pitch', objectif: 'Partager votre proposition de valeur (le pourquoi), sans entrer dans le comment',
        points: ['Ce que j\'observe chez mes clients et sur mon marché.', 'Ce en quoi je crois : les erreurs les plus courantes.', 'Les impacts business de ne rien changer.'],
        questions: [] },
      { nom: 'Passer la parole', objectif: 'Faire réagir le prospect sur votre proposition de valeur et comprendre sa feuille de route',
        points: [],
        questions: ['Et vous, quels sont vos enjeux cette année ?', 'Je vois que mon introduction vous fait réagir ?',
                    'Et vous, pourquoi avez-vous rejoint cette entreprise ?'] },
    ],
  },
  {
    n: 2, titre: 'Trouver le problème business', court: 'Problème',
    chapeau: "Un besoin reste en surface : l'objectif est d'identifier le vrai problème à résoudre.",
    sous: [
      { nom: 'Futur', objectif: "Comprendre l'ambition de la personne et de son entreprise", points: [],
        questions: ["Comment s'est passée cette année ?", 'Quel est votre objectif au 31 décembre ?',
                    'Cela fait déjà 9 ans que vous êtes dans l\'entreprise : comment ça se passe pour vous ?'] },
      { nom: 'Présent', objectif: 'Creuser le problème et identifier la concurrence', points: [],
        questions: ["Comment résolvez-vous ce problème aujourd'hui ? Cela fonctionne-t-il comme vous le souhaitez ? Quels indicateurs suivez-vous ?",
                    'Avez-vous déjà fait appel à des solutions comparables à la mienne ?',
                    'Pourquoi est-ce un problème selon vous ?'] },
      { nom: 'Passé', objectif: "Éviter de proposer ce qui n'a pas fonctionné et recueillir des éléments pour co-construire l'offre", points: [],
        questions: ["Qu'avez-vous déjà essayé ? Qu'est-ce qui a bien ou mal fonctionné ?",
                    "Si c'était à refaire, comment feriez-vous ?"] },
    ],
  },
  {
    n: 3, titre: "Mesurer l'urgence", court: 'Urgence',
    chapeau: 'Urgence = problème + intensité + temps',
    sous: [
      { nom: 'Anti-vente', objectif: 'Tester la solidité du problème et renforcer la confiance', points: [],
        questions: ["Est-ce vraiment un problème ? Si vous ne l'avez pas encore résolu, pourquoi le faire maintenant ?"] },
      { nom: 'Investissement', objectif: "Obtenir des chiffres d'ancrage", points: [],
        questions: ['Combien avez-vous investi avec ce concurrent ? Est-ce rentable selon vous ?',
                    'Combien vous coûte chaque mois le fait de rester dans cette situation ? Est-ce acceptable ?',
                    'Si vous deviez chiffrer ce problème, comment le feriez-vous ?',
                    'Quel est votre panier moyen ?'] },
      { nom: 'Indicateurs à suivre', objectif: "Continuer à quantifier l'urgence d'agir", points: [],
        questions: ['Si vous deviez investir sur ce sujet, quel indicateur suivriez-vous ?',
                    'Pour que ce soit rentable au vu de vos marges, combien de ventes faudrait-il réaliser ?'] },
    ],
  },
  {
    n: 4, titre: 'Gagner la confiance', court: 'Confiance',
    chapeau: 'Faire passer le prospect de la prudence à la confidence. Ce sont des signaux à vérifier pendant et après le rendez-vous.',
    sous: [
      { nom: 'Proximité', objectif: "Le prospect se demande : « Ai-je envie de travailler avec cette personne ? »",
        points: ['Obtenir des confidences de sa part.'], questions: [] },
      { nom: 'Crédibilité', objectif: 'Le prospect vous voit-il comme un expert ?',
        points: ["S'il pose peu de questions sur vos clients, il vous considère déjà comme un expert."], questions: [] },
      { nom: 'Fiabilité', objectif: 'Le prospect vous a-t-il fait des compliments ?',
        points: ['« Bonne question », « Je n\'y avais pas pensé », « Vous êtes bons ».'], questions: [] },
      { nom: 'Écoute', objectif: "Le prospect s'est-il senti écouté ?",
        points: ['Suivre le temps de parole : ne jamais parler plus que lui.', 'Éviter les « OK, et du coup… ».',
                 "Dire quand vous ne comprenez pas ou n'êtes pas d'accord."], questions: [] },
      { nom: 'Réduire le risque perçu', objectif: 'Le prospect co-construit-il avec vous, ou ne se projette-t-il pas ?',
        points: ["Signal d'alerte : il vous demande d'envoyer des informations par mail ou une plaquette."], questions: [] },
    ],
  },
  {
    n: 5, titre: "Valider la capacité d'investissement", court: 'Budget',
    chapeau: "Se mettre d'accord sur un budget pour avancer",
    sous: [
      { nom: "Lien avec l'urgence", objectif: "L'investissement doit être cohérent avec le résultat attendu", points: [],
        questions: ['Seriez-vous prêt à investir de nouveau ce montant ? Si oui, quelles seraient vos exigences ?'] },
      { nom: 'Lien avec le panier moyen', objectif: "L'investissement doit être cohérent avec son panier moyen", points: [],
        questions: ["Aujourd'hui, une vente représente X pour vous. Est-ce envisageable d'investir la même somme pour obtenir Y ?"] },
      { nom: "Lien avec ses habitudes d'achat", objectif: "L'investissement doit être cohérent avec ses habitudes d'achat", points: [],
        questions: ['Quel a été votre plus gros investissement jusqu\'ici ?'] },
      { nom: 'Mode de facturation', objectif: "Distinguer le moment où l'on signe, celui où l'on facture, celui où le client paie et celui où la prestation démarre", points: [],
        questions: ['Une mensualité de XX € par mois, cela vous semble cohérent ?',
                    'Est-ce plutôt une question de trésorerie ou de valeur perçue ?'] },
    ],
  },
  {
    n: 6, titre: 'Comprendre le processus de décision', court: 'Décision',
    chapeau: "C'est à vous de faire avancer la décision chez votre client.",
    sous: [
      { nom: 'Gouvernance', objectif: "Identifier le porteur du projet et le décideur. Si ce n'est pas la même personne, il faudra refaire la vente auprès du décideur.", points: [],
        questions: ['Comment prenez-vous vos décisions ? Existe-t-il un budget en dessous duquel vous pouvez décider seul ?',
                    'Quelles seraient les objections du décideur ?'] },
      { nom: 'Personnalité', objectif: 'S\'adapter à ce qui rassure votre interlocuteur et lui donne confiance',
        points: ['Appuyez-vous sur les profils DISC.'],
        questions: ["Qu'est-ce qui vous aiderait à avancer ?", "Qu'est-ce qui plairait au décideur ?"] },
    ],
  },
  {
    n: 7, titre: 'Planifier', court: 'Planifier',
    chapeau: "Projeter le prospect sur les prochaines étapes et construire l'offre finale",
    sous: [
      { nom: 'Rétroplanning', objectif: "Caler le calendrier à partir de la date à laquelle il attend des résultats", points: [],
        questions: ['À partir de quand souhaitez-vous obtenir des résultats ?', 'Quand voulez-vous démarrer ?'] },
      { nom: 'Mobiliser les équipes', objectif: "Anticiper l'adhésion des équipes et la conduite du changement", points: [],
        questions: ['Si on lance un projet ensemble, qu\'est-ce qui fonctionnerait bien auprès de votre équipe ?',
                    'À quoi faut-il faire attention dans la conduite du changement ?'] },
    ],
  },
  {
    n: 8, titre: 'Conclure', court: 'Conclure',
    sous: [
      { nom: "Reformuler l'offre", objectif: 'Obtenir la signature ou faire émerger les objections',
        points: ["Les craintes portent soit sur l'intérêt d'agir, soit sur la solution, soit sur vous."],
        questions: ['Pensez-vous que le problème X est bien un sujet à résoudre dans les prochains mois ?',
                    'La solution que nous avons construite ensemble vous paraît-elle adaptée, ou avez-vous encore des doutes ?',
                    'Peut-on démarrer la semaine prochaine ?'] },
      { nom: 'Lever les objections', objectif: 'Aider le prospect à prendre sa décision',
        points: ['Les objections peuvent aussi venir de sa propre indécision.'],
        questions: ["Si on met la question du prix de côté, y a-t-il autre chose qui vous empêcherait d'y aller ?",
                    'Que puis-je faire aujourd\'hui pour que vous puissiez décider cette semaine ?',
                    "Si j'obtiens ce que vous me demandez, êtes-vous d'accord pour valider cette semaine ?"] },
      { nom: 'Trouver le deal', objectif: 'Trouver l\'équilibre entre ses contraintes et vos conditions',
        points: ["S'il a besoin de temps pour réfléchir ou d'en parler en interne, fixez une date d'engagement."],
        questions: [] },
    ],
  },
];

// Les 23 critères de la grille, notés 0 (absent), 1 (partiel), 2 (maîtrisé).
// Score maximum : 46.
export const CRITERES = [
  { etape: 1, id: 'prep',        nom: 'Préparation visible',          repere: "Le commercial cite au moins un élément sur l'entreprise ou la personne : actualité, parcours" },
  { etape: 1, id: 'cadrage',     nom: 'Cadrage',                      repere: 'Il valide la durée et annonce le déroulé avant d\'entrer dans le sujet' },
  { etape: 1, id: 'pitch',       nom: 'Pitch centré sur le pourquoi', repere: 'Il partage ses observations du marché et les impacts de ne rien changer, sans détailler son offre' },
  { etape: 1, id: 'parole',      nom: 'Passage de parole',            repere: 'Il pose une question ouverte qui fait parler le prospect de ses enjeux' },
  { etape: 2, id: 'futur',       nom: 'Futur',                        repere: 'Il fait parler le prospect de ses objectifs et de son ambition' },
  { etape: 2, id: 'present',     nom: 'Présent',                      repere: 'Il fait décrire la solution actuelle, ses limites et les indicateurs suivis' },
  { etape: 2, id: 'passe',       nom: 'Passé',                        repere: 'Il demande ce qui a déjà été essayé et ce qui a fonctionné ou non' },
  { etape: 3, id: 'antivente',   nom: 'Anti-vente',                   repere: 'Il teste la réalité du problème : « Est-ce vraiment un problème ? »' },
  { etape: 3, id: 'ancrage',     nom: "Chiffres d'ancrage",           repere: 'Il obtient au moins un chiffre : coût du problème, panier moyen, investissement passé' },
  { etape: 3, id: 'indicateurs', nom: 'Indicateurs de réussite',      repere: "Il fait définir par le prospect l'indicateur qui prouvera le résultat" },
  { etape: 4, id: 'tempsparole', nom: 'Temps de parole',              repere: 'Le prospect parle plus que le commercial' },
  { etape: 4, id: 'ecoute',      nom: 'Écoute',                       repere: 'Il reformule, dit quand il ne comprend pas et évite les « OK, et du coup… »' },
  { etape: 4, id: 'confidences', nom: 'Confidences',                  repere: 'Le prospect partage des informations personnelles ou sensibles' },
  { etape: 4, id: 'projection',  nom: 'Projection',                   repere: 'Le prospect co-construit la solution au lieu de demander une plaquette par mail' },
  { etape: 5, id: 'budgetvaleur',nom: 'Budget relié à la valeur',     repere: "Il relie l'investissement au résultat attendu, au panier moyen ou aux habitudes d'achat" },
  { etape: 5, id: 'facturation', nom: 'Mode de facturation',          repere: 'Il valide un mode de paiement et distingue question de trésorerie et question de valeur perçue' },
  { etape: 6, id: 'decideur',    nom: 'Décideur identifié',           repere: 'Il sait qui porte le projet, qui décide et comment la décision se prend' },
  { etape: 6, id: 'objdecideur', nom: 'Objections du décideur',       repere: 'Il fait anticiper au prospect les objections du décideur' },
  { etape: 7, id: 'retro',       nom: 'Rétroplanning',                repere: 'Il obtient une date de résultats attendue et une date de démarrage' },
  { etape: 7, id: 'equipes',     nom: 'Mobilisation des équipes',     repere: "Il aborde l'adhésion des équipes et la conduite du changement" },
  { etape: 8, id: 'reformule',   nom: 'Reformulation',                repere: 'Il reformule le problème et la solution, puis demande un accord' },
  { etape: 8, id: 'objections',  nom: 'Traitement des objections',    repere: 'Il isole les objections : « Si on met la question du prix de côté… »' },
  { etape: 8, id: 'engagement',  nom: 'Engagement',                   repere: 'Le rendez-vous se termine sur une prochaine étape datée' },
];

export const SCORE_MAX = CRITERES.length * 2;

export const LIBELLE_NOTE = ['absent', 'partiel', 'maîtrisé'];

// Les points à noter pendant le rendez-vous, par étape. Sert de pense-bête
// dans l'écran d'analyse comme dans le compte rendu.
export const NOTES = [
  { etape: 1, items: ['Sujets du moment partagés par le prospect', 'Sa réaction à mon pitch'] },
  { etape: 2, items: ['Futur : ses objectifs, son ambition', 'Présent : solution actuelle, limites, indicateurs suivis',
                      'Passé : ce qui a déjà été essayé', 'Le problème business en une phrase'] },
  { etape: 3, items: ['Coût du problème (par mois)', 'Panier moyen et marge', 'Pourquoi agir maintenant',
                      'Indicateur de réussite choisi par le prospect'] },
  { etape: 4, items: ['Confidences obtenues', "Signaux d'alerte (plaquette, « envoyez-moi un mail »)"] },
  { etape: 5, items: ['Budget évoqué', 'Financements possibles (OPCO, subventions)', 'Mode de facturation souhaité'] },
  { etape: 6, items: ['Porteur du projet et décideur', 'Étapes de validation', 'Profil DISC perçu', 'Objections probables du décideur'] },
  { etape: 7, items: ['Date de résultats attendue', 'Date de démarrage souhaitée', 'Personnes à mobiliser', 'Outils en place'] },
  { etape: 8, items: ['Objections exprimées', "Prochaine étape et date d'engagement", "Informations manquantes pour construire l'offre"] },
];
