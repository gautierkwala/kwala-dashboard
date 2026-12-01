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
SORTIE = os.path.join(ICI, 'public', 'parcours')
IMAGES = os.path.join(SORTIE, 'img')

# L'ordre du parcours : celui des vidéos dans le Drive, qui est aussi celui du
# cycle de vente. La base Notion, elle, liste Prospection en dernier parce
# qu'elle a été ajoutée après coup.
ORDRE = [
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

def lire(chemin):
    h = open(chemin, encoding='utf-8').read()
    h = re.sub(r'<style[\s\S]*?</style>', '', h)
    t = re.search(r'<h1 class="page-title">(.*?)</h1>', h, re.S)
    i = h.find('<div class="page-body">')
    return {
        'titre': texte(t.group(1)) if t else os.path.basename(chemin),
        'blocs': blocs(h[i:] if i >= 0 else '', os.path.dirname(chemin)),
    }

# ── Les fichiers de l'export, indexés par chemin relatif ────────────────────
pages = {}
for dossier, _, fichiers in os.walk(RACINE):
    for f in fichiers:
        if f.endswith('.html'):
            c = os.path.join(dossier, f)
            pages[os.path.relpath(c, RACINE)] = c

def trouver(titre_module):
    for rel, c in pages.items():
        if rel.count('/') == 1 and os.path.basename(rel).startswith(titre_module[:28]):
            return rel, c
    return None, None

os.makedirs(IMAGES, exist_ok=True)
index = []
for titre_module in ORDRE:
    rel, chemin = trouver(titre_module)
    if not chemin:
        print(f"!! module introuvable dans l'export : {titre_module}")
        continue
    page = lire(chemin)
    dossier_module = os.path.dirname(rel)

    # Le module est un sommaire : une vidéo, puis des sections de sous-pages.
    sections, courante = [], None
    for b in page['blocs']:
        if b['t'] == 'titre2':
            # Notion répète « Prise de notes » sur chaque colonne : on fusionne.
            if courante and courante['titre'] == b['texte']:
                continue
            courante = {'titre': b['texte'], 'chapitres': []}
            sections.append(courante)
        elif b['t'] == 'sous-page':
            if not courante:
                courante = {'titre': 'Le cours', 'chapitres': []}
                sections.append(courante)
            # Le lien est relatif au fichier du module, pas au dossier courant.
            cible = os.path.normpath(os.path.join(RACINE, dossier_module, b['href']))
            cible_rel = os.path.relpath(cible, RACINE) if os.path.isfile(cible) else None
            # Notion tronque les titres longs et retire « : » des noms de
            # fichiers : le chemin du lien ne correspond alors à rien. On
            # retombe sur l'identifiant de page, lui toujours présent.
            if not cible_rel or cible_rel not in pages:
                ident = re.search(r'([0-9a-f]{32})\.html', b['href'])
                if ident:
                    for rel_p in pages:
                        if ident.group(1) in rel_p:
                            cible_rel = rel_p
                            break
            if not cible_rel or cible_rel not in pages:
                print(f"   (sous-page absente de l'export : {b['titre']})")
                continue
            sous = lire(pages[cible_rel])
            courante['chapitres'].append({
                'slug': slug(b['titre']), 'titre': b['titre'], 'blocs': sous['blocs'],
            })

    vid = VIDEOS.get(titre_module)
    module = {
        'slug': slug(titre_module),
        'titre': titre_module.strip(),
        'video': {'driveId': vid[0], 'titre': vid[1]} if vid else None,
        'sections': [s for s in sections if s['chapitres']],
    }
    with open(os.path.join(SORTIE, module['slug'] + '.json'), 'w', encoding='utf-8') as f:
        json.dump(module, f, ensure_ascii=False, separators=(',', ':'))
    index.append({
        'slug': module['slug'], 'titre': module['titre'],
        'video': module['video']['titre'] if module['video'] else None,
        'chapitres': sum(len(s['chapitres']) for s in module['sections']),
    })
    print(f"· {module['titre']} — {index[-1]['chapitres']} chapitres"
          f"{' — vidéo ' + module['video']['titre'] if module['video'] else ' — pas de vidéo'}")

with open(os.path.join(SORTIE, 'sommaire.json'), 'w', encoding='utf-8') as f:
    json.dump({'modules': index}, f, ensure_ascii=False, indent=1)
print(f"\n{len(index)} modules écrits dans public/parcours/")
