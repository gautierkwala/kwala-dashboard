// ─── JETON D'ENVOI POUR LE DÉPÔT TRANSITOIRE ─────────────────────────────────
// Le navigateur ne peut pas envoyer un fichier de 50 Mo à une fonction Vercel :
// le corps d'une requête y est plafonné à 4,5 Mo. Il l'envoie donc directement
// au stockage Blob du projet, avec un jeton à usage unique que cette route
// fabrique. La clé du stockage reste côté serveur.
//
// Le fichier y vit quelques minutes : le temps qu'AssemblyAI vienne le lire.
// C'est api/transcription.js qui le supprime, dès que la transcription est
// prête ou qu'elle a échoué.
//
// Variable d'environnement : BLOB_READ_WRITE_TOKEN, créée en liant un store
// Blob au projet (cocher « Add a read-write token env var to this connection »).

import { handleUpload } from '@vercel/blob/client';

// 300 Mo : large pour un rendez-vous de deux heures, étroit pour qu'un fichier
// déposé par erreur ne parte pas.
const TAILLE_MAX = 300 * 1024 * 1024;

export default async function handler(request) {
  if (request.method !== 'POST') {
    return Response.json({ error: 'POST uniquement' }, { status: 405 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({
      error: "BLOB_READ_WRITE_TOKEN n'est pas définie. Il faut lier un store Blob au projet dans Vercel.",
    }, { status: 500 });
  }

  try {
    const body = await request.json();
    const reponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        // AssemblyAI doit pouvoir lire le fichier : le dépôt est donc public le
        // temps de la transcription. Le suffixe aléatoire rend l'URL
        // impossible à deviner, et le fichier est supprimé juste après.
        allowedContentTypes: ['audio/*', 'video/mp4', 'video/webm', 'application/octet-stream'],
        maximumSizeInBytes: TAILLE_MAX,
        addRandomSuffix: true,
      }),
      // Pas de onUploadCompleted : il ne se déclenche pas en local, et la
      // suite est pilotée par le navigateur, qui sait quand l'envoi est fini.
    });
    return Response.json(reponse);
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 400 });
  }
}
