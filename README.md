# Foufa_DP700

Plateforme de révision personnalisée pour la certification **Microsoft DP-700 (Fabric Data Engineer Associate)** : test de positionnement, feuille de route jusqu'à l'examen, cours et fiches, entraînement avec corrections détaillées, carnet d'erreurs, flashcards et examen blanc chronométré.

## Lancer en local
```bash
npm install
npm run dev
```

## Vérifier et construire
```bash
npm test         # valide toutes les questions (réponses, options, liens vers le cours) + la feuille de route
npm run build    # version de production dans dist/
```

## Déployer sur Vercel
Importer le dépôt : Vercel détecte Vite automatiquement (build `npm run build`, sortie `dist`).

## Structure
- `content/` : cours (12 chapitres), fiches, flashcards, banque de questions et études de cas, en Markdown
- `src/` : application React qui lit ce contenu au moment du build
- `src/config/personal.js` : prénom, date de l'examen, petit mot d'accueil
- `src/lib/encouragement.js` : messages d'encouragement

Pour ajouter des questions : suivre `content/00-format-des-questions.md`, puis `npm test`.
