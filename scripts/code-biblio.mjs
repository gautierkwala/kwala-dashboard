// Affiche le code de la bibliothèque pour le mois en cours, et celui du mois
// suivant. Lit BIBLIO_SECRET dans .env.local.
//   npm run code-biblio
import crypto from 'node:crypto';
import fs from 'node:fs';

const env = fs.existsSync('.env.local') ? fs.readFileSync('.env.local', 'utf8') : '';
const m = env.match(/^BIBLIO_SECRET="?([^"\n]+)"?$/m);
const secret = process.env.BIBLIO_SECRET || (m && m[1]);
if (!secret) {
  console.error("BIBLIO_SECRET est absente de .env.local et de l'environnement.");
  process.exit(1);
}
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = (mois) => {
  const h = crypto.createHmac('sha256', secret).update('code|' + mois).digest();
  let o = ''; for (let i = 0; i < 5; i++) o += ALPHABET[h[i] % ALPHABET.length];
  return 'KWALA-' + o;
};
const ce = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 7);
// Le mois suivant se calcule sur les nombres : passer par une Date ramenait
// décembre à cause du décalage horaire.
const [an, mo] = ce.split('-').map(Number);
const suivant = mo === 12 ? `${an + 1}-01` : `${an}-${String(mo + 1).padStart(2, '0')}`;
console.log(`Code de ${ce}       : ${code(ce)}`);
console.log(`Code de ${suivant} : ${code(suivant)}   (à partir du 1er)`);
