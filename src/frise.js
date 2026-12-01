// ─── LA FRISE KWALA, COMME BIBLIOTHÈQUE ──────────────────────────────────────
// Les huit étapes de la ScoreCard deviennent les huit modules de la
// bibliothèque, plus un module zéro : la prospection, qui précède le premier
// rendez-vous. Chaque module a une vidéo, un questionnaire de validation des
// acquis, une fiche résumé imprimable, et les ressources Notion qui s'y
// rattachent.
//
// Les étapes et leurs critères viennent de src/kwala-methode.js, qui reste la
// seule copie de la méthode. Ce fichier ne fait que les mettre en modules.

import { ETAPES, CRITERES } from './kwala-methode';

// Le module zéro n'est pas une étape du rendez-vous : c'est ce qui l'amène.
export const MODULE_ZERO = {
  n: 0,
  titre: 'Décrocher des rendez-vous',
  court: 'Prospection',
  chapeau: "Avant la première étape du rendez-vous, il faut un rendez-vous. Liste, schéma d'appel, objections, réseau.",
  sous: [],
};

// Les questions de validation des acquis. Une par critère de la ScoreCard,
// reformulée en question à choix unique : le critère dit ce qu'il faut faire,
// la bonne réponse le reprend, les deux autres sont les erreurs qu'on voit en
// vrai dans les rendez-vous. La réussite est à 70 %.
export const QUIZ = {
  0: [
    { q: "Ton prospect te dit « envoyez-moi une plaquette par mail ». Que fais-tu ?",
      r: ["Tu proposes un créneau pour en parler de vive voix, en expliquant ce que le mail ne dira pas",
          "Tu envoies la plaquette et tu relances dans une semaine",
          "Tu envoies la plaquette avec un lien vers ton agenda"], b: 0 },
    { q: "À quoi sert d'abord une liste de prospection ?",
      r: ["À savoir qui appeler demain matin sans se reposer la question",
          "À montrer au coach qu'on a travaillé",
          "À estimer le chiffre d'affaires du trimestre"], b: 0 },
    { q: "Une objection en prise de rendez-vous, c'est :",
      r: ["Un réflexe à traiter avec une réponse préparée, pas un refus",
          "Le signe que le prospect n'est pas qualifié",
          "Une raison de rappeler dans six mois"], b: 0 },
  ],
  1: [
    { q: "Tu ouvres le rendez-vous. Par quoi commences-tu ?",
      r: ["Tu valides le temps disponible et tu annonces le déroulé",
          "Tu présentes ton entreprise et tes références",
          "Tu demandes au prospect de se présenter"], b: 0 },
    { q: "Ton pitch doit porter sur :",
      r: ["Ce que tu observes sur son marché et le coût de ne rien changer",
          "Le détail de ton offre et de ses options",
          "Ton parcours et celui de ton équipe"], b: 0 },
    { q: "La préparation se voit quand :",
      r: ["Tu cites un élément précis sur l'entreprise ou sur la personne",
          "Tu arrives avec une proposition commerciale déjà chiffrée",
          "Tu connais par cœur ton argumentaire"], b: 0 },
    { q: "Après ton pitch, tu :",
      r: ["Poses une question ouverte sur ses enjeux de l'année",
          "Enchaînes sur une démonstration",
          "Demandes s'il a des questions"], b: 0 },
  ],
  2: [
    { q: "Le prospect décrit un problème. Que cherches-tu ?",
      r: ["La cause réelle, en creusant le passé, le présent et le futur",
          "À confirmer que ton offre y répond",
          "À chiffrer tout de suite la solution"], b: 0 },
    { q: "Pourquoi demander ce qui a déjà été essayé ?",
      r: ["Pour ne pas proposer ce qui a échoué, et connaître la concurrence",
          "Pour mesurer son budget passé",
          "Pour montrer que tu t'intéresses à lui"], b: 0 },
    { q: "« Comment résolvez-vous ce problème aujourd'hui ? » sert à :",
      r: ["Faire décrire la solution actuelle, ses limites et les indicateurs suivis",
          "Savoir s'il travaille déjà avec un concurrent",
          "Gagner du temps avant de parler de prix"], b: 0 },
  ],
  3: [
    { q: "L'anti-vente consiste à :",
      r: ["Tester la solidité du problème : « est-ce vraiment un problème ? »",
          "Annoncer un prix élevé pour voir sa réaction",
          "Lui dire que tu n'es peut-être pas le bon prestataire"], b: 0 },
    { q: "Un chiffre d'ancrage, c'est :",
      r: ["Ce que le problème lui coûte, son panier moyen, ou ce qu'il a déjà investi",
          "Le prix de ton offre la plus chère",
          "Le chiffre d'affaires de son entreprise"], b: 0 },
    { q: "L'urgence se mesure à :",
      r: ["Un problème, son intensité, et le temps dans lequel il doit être réglé",
          "La date de fin de son exercice comptable",
          "Le nombre de relances qu'il a fallu pour avoir le rendez-vous"], b: 0 },
    { q: "Qui doit définir l'indicateur de réussite ?",
      r: ["Le prospect lui-même, pour qu'il le reconnaisse comme sien",
          "Toi, parce que tu connais le métier",
          "Les deux, en même temps, dans la proposition"], b: 0 },
  ],
  4: [
    { q: "Pendant le rendez-vous, le bon équilibre de parole est :",
      r: ["Le prospect parle plus que toi",
          "Moitié-moitié",
          "Tu parles plus, pour démontrer ton expertise"], b: 0 },
    { q: "Un signal que la confiance est là :",
      r: ["Il te fait des confidences, ou te dit « je n'y avais pas pensé »",
          "Il te demande une plaquette",
          "Il te présente son équipe en fin de rendez-vous"], b: 0 },
    { q: "« OK, et du coup… » est à éviter parce que :",
      r: ["C'est une transition qui montre que tu n'écoutais pas, tu enchaînais",
          "C'est trop familier",
          "Ça coupe la parole au prospect"], b: 0 },
    { q: "Un prospect qui ne se projette pas :",
      r: ["Demande qu'on lui envoie des informations plutôt que de co-construire",
          "Pose beaucoup de questions sur tes clients",
          "Challenge ton prix"], b: 0 },
  ],
  5: [
    { q: "Un investissement cohérent, c'est un investissement relié :",
      r: ["Au résultat attendu, à son panier moyen, et à ses habitudes d'achat",
          "À la taille de son entreprise",
          "Au prix de tes concurrents"], b: 0 },
    { q: "« Est-ce plutôt une question de trésorerie ou de valeur perçue ? » sert à :",
      r: ["Distinguer un problème de calendrier de paiement d'un refus de fond",
          "Faire accepter une mensualité",
          "Obtenir un acompte"], b: 0 },
    { q: "Signer, facturer, encaisser et démarrer sont :",
      r: ["Quatre moments différents, à distinguer explicitement",
          "La même chose vue du client",
          "Des étapes à regrouper pour simplifier"], b: 0 },
  ],
  6: [
    { q: "Le porteur du projet n'est pas le décideur. Que fais-tu ?",
      r: ["Tu prépares la vente auprès du décideur, en faisant anticiper ses objections",
          "Tu demandes à rencontrer directement le décideur",
          "Tu envoies la proposition au porteur, qui la relaiera"], b: 0 },
    { q: "« Existe-t-il un budget en dessous duquel vous décidez seul ? » cherche :",
      r: ["Le seuil réel de décision, donc le chemin le plus court vers l'accord",
          "Son budget maximum",
          "Son niveau hiérarchique"], b: 0 },
    { q: "Les profils DISC servent à :",
      r: ["Adapter ta façon de rassurer à ce qui rassure cette personne-là",
          "Classer les prospects par potentiel",
          "Choisir le canal de relance"], b: 0 },
  ],
  7: [
    { q: "Le rétroplanning se construit à partir de :",
      r: ["La date à laquelle il attend des résultats",
          "Ta disponibilité",
          "La fin de son exercice comptable"], b: 0 },
    { q: "Pourquoi parler de l'adhésion des équipes avant de signer ?",
      r: ["Parce que la conduite du changement décide de la réussite, et qu'il le sait",
          "Pour évaluer le nombre de participants",
          "Pour fixer le prix au bon niveau"], b: 0 },
  ],
  8: [
    { q: "Reformuler l'offre en fin de rendez-vous sert à :",
      r: ["Obtenir l'accord, ou faire sortir l'objection qui restait",
          "Montrer que tu as bien écouté",
          "Préparer l'envoi de la proposition écrite"], b: 0 },
    { q: "« Si on met la question du prix de côté, y a-t-il autre chose ? » permet de :",
      r: ["Isoler la vraie objection, souvent cachée derrière le prix",
          "Faire accepter le prix",
          "Gagner du temps pour réfléchir"], b: 0 },
    { q: "Il veut réfléchir et en parler en interne. Tu :",
      r: ["Fixes une date d'engagement avec lui avant de quitter le rendez-vous",
          "Le relances dans deux semaines",
          "Lui envoies la proposition et attends"], b: 0 },
  ],
};

export const SEUIL_REUSSITE = 0.7;

// Les neuf modules, dans l'ordre : la prospection, puis les huit étapes.
export const MODULES = [MODULE_ZERO, ...ETAPES].map(e => ({
  n: e.n,
  titre: e.titre,
  court: e.court,
  chapeau: e.chapeau || '',
  sous: e.sous || [],
  criteres: CRITERES.filter(c => c.etape === e.n),
  quiz: QUIZ[e.n] || [],
}));

// La vidéo et les fiches de chaque module arrivent de /api/bibliotheque, une
// fois le code saisi : les identifiants Drive ne sont pas dans cette page.
