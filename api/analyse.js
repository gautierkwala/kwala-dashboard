// ─── NOTATION D'UN RENDEZ-VOUS PAR CLAUDE ────────────────────────────────────
// Reçoit une transcription déjà faite (export Plaud ou autre) et la note sur
// les 23 critères de la grille Kwala. L'audio ne passe jamais par ici : seul
// le texte circule.
//
// Variables d'environnement à définir sur Vercel :
//   ANTHROPIC_API_KEY  — obligatoire, console.anthropic.com
//   ANTHROPIC_MODEL    — facultatif, pour changer de modèle sans redéployer
//   ANALYSE_EFFORT     — facultatif : low | medium | high | xhigh | max
//
// La grille est importée de src/kwala-methode.js : une seule copie de la
// méthode dans tout le dépôt, celle que le Sheet alimente.

import Anthropic from '@anthropic-ai/sdk';
import { CRITERES, ETAPES, SCORE_MAX } from '../src/kwala-methode.js';

// 60 s : la limite valable sur toutes les formules Vercel. Une analyse prend
// une trentaine de secondes ; au-delà, mieux vaut baisser ANALYSE_EFFORT que
// laisser la fonction mourir sans rien rendre.
export const config = { maxDuration: 60 };

const MODELE = process.env.ANTHROPIC_MODEL || 'claude-opus-5-5';
const EFFORT = process.env.ANALYSE_EFFORT || 'high';

// Garde-fou : une transcription d'une heure fait environ 60 000 caractères.
// Au-delà de 400 000 on refuse plutôt que de tronquer en silence.
const MAX_CARACTERES = 400000;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['notes', 'synthese'],
  properties: {
    notes: {
      type: 'array',
      minItems: CRITERES.length,
      maxItems: CRITERES.length,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'note', 'commentaire'],
        properties: {
          id: { type: 'string', enum: CRITERES.map(c => c.id) },
          note: { type: 'integer', minimum: 0, maximum: 2 },
          commentaire: {
            type: 'string',
            description: "Une phrase. Cite un verbatim du rendez-vous, ou dis ce qui manquait. Vide si le critère est sans objet.",
          },
        },
      },
    },
    synthese: {
      type: 'string',
      description: "Trois à cinq phrases : ce qui a bien marché, ce qui a coûté le deal, la chose à travailler en priorité. Tutoie le commercial.",
    },
  },
};

function systeme() {
  const lignes = [];
  lignes.push("Tu es coach commercial chez Kwala. Tu analyses l'enregistrement d'un rendez-vous de vente avec la méthode Kwala, et tu notes.");
  lignes.push('');
  lignes.push('La trame Kwala en huit étapes :');
  ETAPES.forEach(e => {
    lignes.push(`${e.n}. ${e.titre}${e.chapeau ? ' — ' + e.chapeau : ''}`);
    e.sous.forEach(s => lignes.push(`   · ${s.nom} : ${s.objectif}`));
  });
  lignes.push('');
  lignes.push(`Les ${CRITERES.length} critères à noter, de 0 à 2 (0 absent, 1 partiel, 2 maîtrisé), score maximum ${SCORE_MAX} :`);
  CRITERES.forEach(c => lignes.push(`${c.id} — ${c.nom} (étape ${c.etape}) : ${c.repere}`));
  lignes.push('');
  lignes.push('Comment tu notes :');
  lignes.push("· Tu juges sur ce qui est dit, pas sur une impression d'ensemble. Un critère vaut 2 quand la transcription le montre, 1 quand c'est amorcé sans aller au bout, 0 quand ça n'a pas eu lieu.");
  lignes.push("· Ne mets pas 2 par politesse. Un rendez-vous moyen a beaucoup de 1 et quelques 0 : c'est ce qui rend l'analyse utile.");
  lignes.push("· Dans le commentaire, cite le verbatim qui justifie la note, entre guillemets, avec son horodatage quand la transcription en porte. Sans verbatim, dis ce qui manquait.");
  lignes.push("· Un rendez-vous qui s'arrête avant une étape mérite 0 sur ses critères : il n'est pas allé jusque-là, ce n'est pas une erreur de note.");
  lignes.push("· Le critère « temps de parole » se juge sur les mesures fournies, pas au ressenti.");
  lignes.push('');
  lignes.push("Le vocabulaire Kwala : on écrit « conclusion de la vente », pas « closing ». Tu rends les 23 notes, aucune de plus, aucune de moins.");
  return lignes.join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });

  const cle = process.env.ANTHROPIC_API_KEY;
  if (!cle) {
    return res.status(500).json({
      error: "ANTHROPIC_API_KEY n'est pas définie côté serveur. À ajouter dans Vercel → Settings → Environment Variables.",
    });
  }

  const { transcription, contexte = {}, mesures = {} } = req.body || {};
  if (!transcription || String(transcription).trim().length < 200) {
    return res.status(400).json({ error: 'Transcription absente ou trop courte pour être analysée.' });
  }
  if (String(transcription).length > MAX_CARACTERES) {
    return res.status(413).json({
      error: `Transcription de ${String(transcription).length} caractères, au-delà de la limite de ${MAX_CARACTERES}. Découpe le rendez-vous ou envoie la partie utile.`,
    });
  }

  const entete = [
    `Entreprise : ${contexte.entreprise || 'non renseignée'}`,
    `Interlocuteur : ${contexte.interlocuteur || 'non renseigné'}`,
    `Date : ${contexte.date || 'non renseignée'}`,
    mesures.duree ? `Durée de l'échange : ${mesures.duree}` : null,
    mesures.tempsParole ? `Temps de parole : ${mesures.tempsParole}` : null,
    mesures.monologue ? `Plus long monologue du commercial : ${mesures.monologue}` : null,
  ].filter(Boolean).join('\n');

  try {
    const client = new Anthropic({ apiKey: cle });

    // Streaming : la réponse arrive en continu, ce qui évite d'attendre la fin
    // de la génération derrière un timeout HTTP. On ne la diffuse pas au
    // navigateur, on attend le message complet.
    const flux = client.beta.messages.stream({
      model: MODELE,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: EFFORT, format: { type: 'json_schema', schema: SCHEMA } },
      system: systeme(),
      messages: [{
        role: 'user',
        content: `${entete}\n\nTranscription du rendez-vous :\n\n${transcription}`,
      }],
    });
    const message = await flux.finalMessage();

    if (message.stop_reason === 'refusal') {
      return res.status(422).json({
        error: "Le modèle a refusé d'analyser cette transcription.",
        detail: message.stop_details?.explanation || null,
      });
    }

    const bloc = message.content.find(b => b.type === 'text');
    if (!bloc) return res.status(502).json({ error: 'Réponse sans texte exploitable.' });

    let analyse;
    try { analyse = JSON.parse(bloc.text); }
    catch (_) { return res.status(502).json({ error: 'Réponse illisible : le JSON attendu est mal formé.' }); }

    // Rien n'est conservé : ni l'audio, qui ne monte jamais jusqu'ici, ni la
    // transcription, ni l'analyse. La réponse repart au navigateur et cette
    // fonction n'écrit nulle part — ni base, ni fichier, ni journal.
    return res.status(200).json({
      notes: analyse.notes,
      synthese: analyse.synthese,
      modele: message.model,
      usage: {
        entree: message.usage?.input_tokens ?? null,
        sortie: message.usage?.output_tokens ?? null,
      },
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) {
      return res.status(401).json({ error: "Clé Anthropic refusée. Vérifie ANTHROPIC_API_KEY sur Vercel." });
    }
    if (e instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: 'Trop de requêtes pour le moment. Réessaie dans une minute.' });
    }
    if (e instanceof Anthropic.APIError) {
      return res.status(502).json({ error: `Erreur API ${e.status} : ${e.message}` });
    }
    console.error('api/analyse:', e);
    return res.status(500).json({ error: String(e.message || e) });
  }
}
