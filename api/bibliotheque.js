// ─── LA BIBLIOTHÈQUE, DERRIÈRE UN CODE ───────────────────────────────────────
// Le contenu ne vit plus dans public/ : il est servi par cette fonction, et
// seulement à qui donne le code du mois. Les identifiants des vidéos Drive
// partent par le même chemin — ils ne sont jamais dans le code de la page.
//
// Le code change tout seul le 1er de chaque mois : il est calculé à partir
// d'un secret et du mois courant. Un code partagé trop largement meurt donc
// de lui-même en quelques semaines, sans que personne ait à y penser.
//
// Variables d'environnement, sur Vercel :
//   BIBLIO_SECRET — obligatoire. Une phrase longue, gardée pour vous.
//   BIBLIO_CODE   — facultatif. Un code fixe, qui l'emporte sur le calcul
//                   mensuel quand vous voulez le choisir vous-même.
//
// Pour lire le code du mois : npm run code-biblio (il lit .env.local).

import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Les six vidéos, par étape de la frise. Deux étapes partagent une vidéo, et
// l'étape 7 n'en a pas encore.
const VIDEOS = {
  0: '1NSnH3gvfwhqHvaYuDPAZUwPVh9rFE1pg', // Prospection
  1: '1cJAZ1ZL1v2aEm1nzgad89hCD481YxQfc', // Les règles du jeu
  2: '1iFgl2U7LVzzR1QZVyvr1dq0VWrsWBQO1', // Challenger
  3: '1iFgl2U7LVzzR1QZVyvr1dq0VWrsWBQO1', // Challenger
  4: '1Nn525gx1vVbEm5KqSyFI2Id6HrxC5WG6', // Confiance
  5: '1r-VQHeBJvs90ZnyDNr4e2HyXmMef2QHk', // Qualifier
  6: '1r-VQHeBJvs90ZnyDNr4e2HyXmMef2QHk', // Qualifier
  7: null,
  8: '1XEv-FBqryIRyehNPX_QL__2bg8fa2Ldv', // Closer
};

// 'sv-SE' rend une date en AAAA-MM-JJ ; le fuseau est imposé pour que le
// changement de mois tombe à minuit à Paris et non à UTC.
const mois = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 7);

// Cinq caractères sans ambiguïté : ni O ni 0, ni I ni 1. Un code se dicte au
// téléphone.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function codeDuMois(secret, m = mois()) {
  const h = crypto.createHmac('sha256', secret).update('code|' + m).digest();
  let out = '';
  for (let i = 0; i < 5; i++) out += ALPHABET[h[i] % ALPHABET.length];
  return 'KWALA-' + out;
}

const jetonDuMois = (secret, m = mois()) =>
  crypto.createHmac('sha256', secret).update('jeton|' + m).digest('hex').slice(0, 32);

// Comparaison à durée constante : un code ne se devine pas caractère par
// caractère.
function egal(a, b) {
  const A = Buffer.from(String(a)), B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

const normaliser = (c) => String(c || '').trim().toUpperCase().replace(/\s+/g, '');

async function contenu(nom) {
  // Les fichiers vivent hors de public/ : ils ne sont servis que d'ici.
  const p = path.join(process.cwd(), 'contenu', 'parcours', nom);
  return JSON.parse(await readFile(p, 'utf8'));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });

  const secret = process.env.BIBLIO_SECRET;
  if (!secret) {
    return res.status(500).json({ error: "BIBLIO_SECRET n'est pas définie côté serveur." });
  }

  const { action, code, jeton, etape } = req.body || {};
  const attendu = process.env.BIBLIO_CODE ? normaliser(process.env.BIBLIO_CODE) : codeDuMois(secret);

  try {
    if (action === 'ouvrir') {
      if (!egal(normaliser(code), attendu)) {
        // Un délai court décourage l'essai en série sans gêner personne.
        await new Promise(r => setTimeout(r, 600));
        return res.status(401).json({ error: 'Ce code ne correspond pas à celui du mois.' });
      }
      const cat = await contenu('catalogue.json');
      return res.status(200).json({
        jeton: jetonDuMois(secret),
        valideJusquau: mois(),
        catalogue: cat,
        videos: VIDEOS,
      });
    }

    if (action === 'module') {
      if (!egal(String(jeton || ''), jetonDuMois(secret))) {
        return res.status(401).json({ error: 'Session expirée : redemande le code du mois.' });
      }
      const n = String(etape);
      if (!/^([0-8]|bibliotheque)$/.test(n)) return res.status(400).json({ error: 'Module inconnu.' });
      return res.status(200).json(await contenu(n === 'bibliotheque' ? 'bibliotheque.json' : `${n}.json`));
    }

    return res.status(400).json({ error: 'Action inconnue.' });
  } catch (e) {
    console.error('api/bibliotheque:', e);
    return res.status(500).json({ error: 'Le contenu est introuvable côté serveur.' });
  }
}
