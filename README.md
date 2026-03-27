# Bangkok Condo Meta-Comparator

Méta-comparateur immobilier Bangkok — scraping en temps réel de 6 portails via Playwright.

## Architecture

```
bangkok-condo/
├── backend/                  # FastAPI + Playwright
│   ├── main.py               # API avec streaming NDJSON
│   ├── requirements.txt
│   └── scrapers/
│       ├── __init__.py       # Helpers communs (stealth, parse)
│       ├── ddproperty.py
│       ├── fazwaz.py
│       ├── propertyscout.py
│       ├── hipflat.py
│       ├── renthub.py
│       └── thailand_property.py
└── frontend/                 # React + Vite
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        └── App.jsx
```

## Installation

### 1. Backend (Python 3.10+)

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium        # Télécharge le navigateur headless
```

### 2. Frontend (Node 18+)

```bash
cd frontend
npm install
```

## Démarrage

### Terminal 1 — Backend

```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

L'API sera disponible sur `http://localhost:8000`
Documentation Swagger : `http://localhost:8000/docs`

### Terminal 2 — Frontend

```bash
cd frontend
npm run dev
```

Ouvrez `http://localhost:3000`

## Utilisation

1. Tapez le nom d'un condo (ex: "Ashton Silom")
2. Choisissez le mode : Tout / Location / Achat
3. Cliquez **Rechercher**
4. Les annonces apparaissent en streaming, portail par portail
5. Triez par prix, surface ou nombre de chambres
6. Cliquez **Voir l'annonce** pour ouvrir la fiche originale

## API

### GET /search

Paramètres :
| Param | Type | Défaut | Description |
|-------|------|--------|-------------|
| `q` | string | requis | Nom du condo |
| `mode` | string | `both` | `rent` \| `buy` \| `both` |
| `portals` | string | tous | Portails séparés par virgule |

Réponse : NDJSON streamé — un objet JSON par ligne :

```json
{
  "portal": "DDProperty",
  "color": "#D85A30",
  "listings": [
    {
      "title": "Ashton Silom — 1 Bed 35 sqm",
      "type": "rent",
      "price": 35000,
      "priceDisplay": "35,000 ฿/mois",
      "size": 35.0,
      "bedrooms": 1,
      "floor": "High floor",
      "url": "https://...",
      "imageUrl": "https://...",
      "portal": "DDProperty"
    }
  ],
  "error": null
}
```

## Portails couverts

| Portail | Type | URL |
|---------|------|-----|
| DDProperty | Location + Achat | ddproperty.com |
| FazWaz | Location + Achat | fazwaz.com |
| PropertyScout | Location + Achat | propertyscout.co.th |
| HipFlat | Location + Achat | hipflat.co.th |
| RentHub | Location uniquement | renthub.in.th |
| Thailand Property | Location + Achat | thailand-property.com |

## Notes importantes

- **Anti-détection** : chaque scraper utilise un contexte Playwright avec User-Agent réaliste, timezone Bangkok, et patches `navigator.webdriver`.
- **Robustesse** : les sélecteurs CSS sont écrits pour être tolérants aux changements de classes (préfixes génériques `[class*='...']`).
- **Légalité** : vérifiez les CGU de chaque portail avant utilisation commerciale. Ce projet est à but éducatif.
- **Rate limiting** : ajoutez des délais (`wait_for_timeout`) si les portails vous bloquent.

## Dépannage

**Playwright ne trouve pas le navigateur :**
```bash
playwright install chromium --with-deps
```

**CORS error en dev :**
Le proxy Vite (`vite.config.js`) redirige `/search` vers le backend — assurez-vous que le backend tourne sur le port 8000.

**Aucune annonce trouvée :**
Les portails changent parfois leurs sélecteurs CSS. Ouvrez `scrapers/<portail>.py` et mettez à jour les sélecteurs en inspectant le HTML de la page.
