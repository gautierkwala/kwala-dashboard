// ─── TRANSCRIPTION D'UN RENDEZ-VOUS ──────────────────────────────────────────
// AssemblyAI, point d'entrée européen, avec séparation des voix. Deux temps,
// parce qu'une transcription d'une heure dépasse largement la minute dont
// dispose une fonction Vercel :
//
//   POST { blobUrl }          → lance le travail, rend un identifiant
//   GET  ?id=…&blobUrl=…      → donne l'avancement, puis les répliques
//
// Dès que c'est fini — ou raté — la fonction efface les deux copies : le
// fichier dans le dépôt Vercel et la transcription chez AssemblyAI. Il ne
// reste rien, nulle part.
//
// Variable d'environnement : ASSEMBLYAI_API_KEY (console assemblyai.com).

import { del } from '@vercel/blob';

const BASE = 'https://api.eu.assemblyai.com';

async function effacer(id, blobUrl, cle) {
  // Les deux suppressions sont indépendantes : l'échec de l'une ne doit pas
  // empêcher l'autre, et aucune ne doit faire échouer la réponse.
  await Promise.allSettled([
    blobUrl ? del(blobUrl) : Promise.resolve(),
    id ? fetch(`${BASE}/v2/transcript/${id}`, { method: 'DELETE', headers: { authorization: cle } }) : Promise.resolve(),
  ]);
}

export default async function handler(req, res) {
  const cle = process.env.ASSEMBLYAI_API_KEY;
  if (!cle) {
    return res.status(500).json({
      error: "ASSEMBLYAI_API_KEY n'est pas définie côté serveur. À ajouter dans Vercel → Settings → Environment Variables.",
    });
  }

  // ── Lancer le travail ─────────────────────────────────────────────────────
  if (req.method === 'POST') {
    const { blobUrl } = req.body || {};
    if (!blobUrl || !/^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(blobUrl)) {
      return res.status(400).json({ error: "URL de fichier absente ou inattendue." });
    }
    try {
      const r = await fetch(`${BASE}/v2/transcript`, {
        method: 'POST',
        headers: { authorization: cle, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audio_url: blobUrl,
          language_code: 'fr',
          speech_models: ['assemblyai-stt-3-7'],
          speaker_labels: true,
          // On ne fige pas le nombre de voix : à trois autour de la table, un
          // nombre imposé ferait fusionner deux interlocuteurs.
          speaker_options: { min_speakers_expected: 2, max_speakers_expected: 4 },
        }),
      });
      const json = await r.json();
      if (!r.ok) {
        await effacer(null, blobUrl, cle);
        return res.status(502).json({ error: json.error || `AssemblyAI a répondu ${r.status}.` });
      }
      return res.status(200).json({ id: json.id, statut: json.status });
    } catch (e) {
      await effacer(null, blobUrl, cle);
      return res.status(502).json({ error: String(e.message || e) });
    }
  }

  // ── Suivre l'avancement ───────────────────────────────────────────────────
  if (req.method === 'GET') {
    const { id, blobUrl } = req.query || {};
    if (!id) return res.status(400).json({ error: 'Identifiant de transcription absent.' });
    try {
      const r = await fetch(`${BASE}/v2/transcript/${id}`, { headers: { authorization: cle } });
      const json = await r.json();
      if (!r.ok) return res.status(502).json({ error: json.error || `AssemblyAI a répondu ${r.status}.` });

      if (json.status === 'queued' || json.status === 'processing') {
        return res.status(200).json({ statut: json.status });
      }
      if (json.status === 'error') {
        await effacer(id, blobUrl, cle);
        return res.status(502).json({ error: json.error || "La transcription a échoué." });
      }

      // Terminé : on met en forme les répliques, puis on efface tout.
      const cues = (json.utterances || []).map(u => ({
        debut: u.start / 1000,
        fin: u.end / 1000,
        locuteur: `Voix ${u.speaker}`,
        dit: u.text,
      }));
      await effacer(id, blobUrl, cle);

      if (!cues.length) {
        return res.status(502).json({
          error: "La transcription est revenue sans répliques séparées par voix. Le fichier était peut-être muet ou inaudible.",
        });
      }
      return res.status(200).json({
        statut: 'completed',
        cues,
        locuteurs: [...new Set(cues.map(c => c.locuteur))],
        duree: json.audio_duration || null,
      });
    } catch (e) {
      return res.status(502).json({ error: String(e.message || e) });
    }
  }

  return res.status(405).json({ error: 'POST ou GET uniquement' });
}
