# -*- coding: utf-8 -*-
"""Export HTML Notion → fichiers du Parcours.

Usage :
    python3 scripts/construire-parcours.py "<dossier de l'export Notion>"

Le dossier attendu est celui qui contient « Méthode Kwala … .html » et le
dossier « Méthode Kwala » (l'export Notion « Markdown & CSV », décompressé
avec ditto pour garder les accents).

Écrit public/parcours/ : un sommaire.json, un fichier par module, et les
images. Le sommaire ne s'appelle surtout pas index.json : Vercel servirait ce
fichier à la place de la page quand on ouvre /parcours.
Les textes ne sont pas réécrits : chaque bloc garde ses mots.
"""
import os, re, json, html, sys, shutil, unicodedata, urllib.parse

if len(sys.argv) < 2:
    sys.exit(__doc__)
RACINE = sys.argv[1]
ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(ICI, 'contenu', 'parcours')
# Les images, elles, restent publiques : ce sont des schémas, et un
# <img> ne sait pas porter d'en-tête d'autorisation.
IMAGES = os.path.join(ICI, 'public', 'parcours', 'img')

# L'ordre du parcours : celui des vidéos dans le Drive, qui est aussi celui du
# cycle de vente. La base Notion, elle, liste Prospection en dernier parce
# qu'elle a été ajoutée après coup.
# Chaque fiche Notion est rattachée à une étape de la frise Kwala. La clé est
# le début du titre de la page, tel qu'il sort de l'export. Ce qui n'est rangé
# nulle part part dans la bibliothèque commune : les résumés de livres.
ETAPE_PAR_FICHE = {
    # Avant le rendez-vous
    '1. Prospection': 0, '2. Objections': 0, '3. Le réseau': 0,
    'Créer sa liste': 0, 'Décrocher des rendez-vous': 0,
    # 1 · Ouvrir le rendez-vous
    'Les règles du jeu': 1, 'Méthode Kwala': 1, 'La méthode Kwala': 1,
    'Stratégie et offre': 1, 'Valider son pitch': 1, 'Le marketing de l': 1,
    'Construire son plan': 1, 'Comment enregistrer un rendez-vous': 1,
    'Comment mieux gérer son temps': 1, 'Le rôle de coach': 1, 'TedX': 1,
    # 2 · Trouver le problème business
    '1. Challenger': 2,
    # 3 · Mesurer l'urgence
    '2. Urgence': 3, '3. Discours impactant': 3,
    # 4 · Gagner la confiance
    'Gonfler sa confiance': 4, 'Muscler son mental': 4, 'Le langage non-verbal': 4,
    'Les 6 principes': 4,
    # 5 · Valider la capacité d'investissement
    '4. Co-construire': 5,
    # 6 · Comprendre le processus de décision
    'DISC': 6,
    # 8 · Conclure
    '5. Closing': 8,
}
ORDRE_INUTILISE = [
    'Les règles du jeu',
    'Kick Off - Construire sa stratégie',
    'Prospection',
    'Challenger son prospect - Découverte et parler chiffres',
    'Co-construire son offre',
    'Closing - Faire prendre des décisions',
    'Gonfler sa confiance commerciale',
]

# Les vidéos, par module. Même table que src/parcours-videos.js — si l'une
# bouge, les deux se corrigent ensemble.
VIDEOS = {
    'Les règles du jeu':                                      ('1cJAZ1ZL1v2aEm1nzgad89hCD481YxQfc', 'Les règles du jeu'),
    'Prospection':                                            ('1NSnH3gvfwhqHvaYuDPAZUwPVh9rFE1pg', 'Prospection'),
    'Challenger son prospect - Découverte et parler chiffres': ('1iFgl2U7LVzzR1QZVyvr1dq0VWrsWBQO1', 'Challenger'),
    'Co-construire son offre':                                ('1r-VQHeBJvs90ZnyDNr4e2HyXmMef2QHk', 'Qualifier'),
    'Closing - Faire prendre des décisions':                   ('1XEv-FBqryIRyehNPX_QL__2bg8fa2Ldv', 'Closer'),
    'Gonfler sa confiance commerciale':                       ('1Nn525gx1vVbEm5KqSyFI2Id6HrxC5WG6', 'Confiance'),
}

def slug(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    t = re.sub(r'[^a-zA-Z0-9]+', '-', t).strip('-').lower()
    return re.sub(r'-+', '-', t)[:60]

def texte(frag):
    frag = re.sub(r'<br\s*/?>', '\n', frag)
    frag = re.sub(r'<(strong|b)>(.*?)</\1>', r'**\2**', frag, flags=re.S)
    frag = re.sub(r'<(em|i)>(.*?)</\1>', r'*\2*', frag, flags=re.S)
    frag = re.sub(r'<code>(.*?)</code>', r'`\1`', frag, flags=re.S)
    frag = re.sub(r'<a href="([^"]+)"[^>]*>(.*?)</a>', r'[\2](\1)', frag, flags=re.S)
    frag = re.sub(r'<[^>]+>', '', frag)
    return html.unescape(frag).strip()

BLOC = re.compile(r'<(h2|h3|p|figure|ul|ol|blockquote|table)\b([^>]*)>(.*?)</\1>', re.S)

def blocs(corps, dossier_page):
    out = []
    for m in BLOC.finditer(corps):
        tag, attrs, inner = m.group(1), m.group(2) or '', m.group(3) or ''
        if tag == 'figure':
            src = re.search(r'<div class="source"><a href="([^"]+)"', inner)
            if src:
                u = html.unescape(src.group(1))
                vid = re.search(r'drive\.google\.com/file/d/([A-Za-z0-9_-]+)', u)
                out.append({'t': 'video', 'driveId': vid.group(1)} if vid else {'t': 'lien', 'url': u})
                continue
            if 'link-to-page' in attrs:
                a = re.search(r'<a href="([^"]+)"[^>]*>(.*?)</a>', inner, re.S)
                if a:
                    out.append({'t': 'sous-page', 'href': urllib.parse.unquote(a.group(1)), 'titre': texte(a.group(2))})
                continue
            img = re.search(r'<img[^>]*src="([^"]+)"', inner)
            if img:
                rel = urllib.parse.unquote(img.group(1))
                chemin = os.path.normpath(os.path.join(dossier_page, rel))
                if os.path.isfile(chemin):
                    nom = slug(os.path.splitext(os.path.basename(chemin))[0]) + os.path.splitext(chemin)[1]
                    shutil.copy2(chemin, os.path.join(IMAGES, nom))
                    out.append({'t': 'image', 'src': '/parcours/img/' + nom})
            continue
        if tag in ('ul', 'ol'):
            items = [i for i in (texte(li) for li in re.findall(r'<li[^>]*>(.*?)</li>', inner, re.S)) if i]
            if items:
                out.append({'t': 'liste', 'ordonnee': tag == 'ol', 'items': items})
            continue
        if tag == 'table':
            lignes = []
            for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', inner, re.S):
                cells = [texte(td) for td in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', tr, re.S)]
                if any(cells):
                    lignes.append(cells)
            if lignes:
                out.append({'t': 'tableau', 'lignes': lignes})
            continue
        txt = texte(inner)
        if txt:
            out.append({'t': {'h2': 'titre2', 'h3': 'titre3', 'blockquote': 'citation'}.get(tag, 'para'), 'texte': txt})
    return out

def titre_propre(t):
    return re.sub(r'[*_`]+', '', t).replace('  ', ' ').strip()


def lire(chemin):
    h = open(chemin, encoding='utf-8').read()
    h = re.sub(r'<style[\s\S]*?</style>', '', h)
    t = re.search(r'<h1[^>]*class="page-title"[^>]*>(.*?)</h1>', h, re.S)
    i = h.find('<div class="page-body">')
    return {
        'titre': titre_propre(texte(t.group(1))) if t else os.path.basename(chemin),
        'blocs': blocs(h[i:] if i >= 0 else '', os.path.dirname(chemin)),
    }

# ── Les fichiers de l'export ────────────────────────────────────────────────
pages = {}
for dossier, _, fichiers in os.walk(RACINE):
    for f in fichiers:
        if f.endswith('.html'):
            pages[os.path.join(dossier, f)] = True

def etape_de(titre):
    for prefixe, n in ETAPE_PAR_FICHE.items():
        if titre.startswith(prefixe):
            return n
    return None

os.makedirs(SORTIE, exist_ok=True)
os.makedirs(IMAGES, exist_ok=True)

par_etape = {n: [] for n in range(0, 9)}
bibliotheque = []
ignorees = []

for chemin in sorted(pages):
    page = lire(chemin)
    titre = page['titre'].strip()
    utiles = [b for b in page['blocs'] if b['t'] not in ('sous-page', 'video', 'titre2')]
    if not utiles:
        ignorees.append(titre)      # les pages-sommaires de Notion
        continue
    fiche = {'slug': slug(titre), 'titre': titre, 'blocs': page['blocs']}
    n = etape_de(titre)
    if n is None:
        bibliotheque.append(fiche)
    else:
        par_etape[n].append(fiche)

# Une fiche peut être exportée deux fois par Notion (même page, deux parents).
def dedoublonner(fiches):
    vus, out = set(), []
    for f in fiches:
        if f['slug'] in vus:
            continue
        vus.add(f['slug'])
        out.append(f)
    return out

catalogue = []
for n in range(0, 9):
    fiches = dedoublonner(par_etape[n])
    with open(os.path.join(SORTIE, f'{n}.json'), 'w', encoding='utf-8') as f:
        json.dump({'etape': n, 'fiches': fiches}, f, ensure_ascii=False, separators=(',', ':'))
    catalogue.append({'etape': n, 'fiches': len(fiches)})
    print(f"· étape {n} — {len(fiches)} fiche(s)")

bibliotheque = dedoublonner(bibliotheque)
with open(os.path.join(SORTIE, 'bibliotheque.json'), 'w', encoding='utf-8') as f:
    json.dump({'fiches': bibliotheque}, f, ensure_ascii=False, separators=(',', ':'))
print(f"· bibliothèque commune — {len(bibliotheque)} fiche(s)")

with open(os.path.join(SORTIE, 'catalogue.json'), 'w', encoding='utf-8') as f:
    json.dump({'modules': catalogue, 'bibliotheque': len(bibliotheque)}, f, ensure_ascii=False, indent=1)

if ignorees:
    print("\nPages-sommaires ignorées (elles ne contiennent que des liens) :")
    for t in ignorees:
        print("   ·", t)
