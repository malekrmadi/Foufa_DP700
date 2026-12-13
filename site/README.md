# Foufa × DP-700 — site de révision

Site React (Vite) qui lit directement le contenu Markdown de `../content`.

## Lancer le site
```bash
cd site
npm install      # une seule fois
npm run dev      # puis ouvrir http://localhost:5173
```

## Vérifier le contenu et la logique
```bash
npm test         # valide les 161 questions (réponses, options, liens vers le cours) + feuille de route
npm run build    # version de production dans dist/
```

## Personnaliser
- `src/config/personal.js` : prénom, surnom, date de l'examen, petit mot affiché sur l'accueil.
- `src/lib/encouragement.js` : messages d'encouragement (bonne réponse, erreur, séries).

## Ajouter des questions
Écrire dans `content/questions/*.md` en suivant `content/00-format-des-questions.md`, puis `npm test` pour vérifier.

## Données
La progression est enregistrée dans le navigateur (localStorage). La page « Sauvegarde » permet de l'exporter ou de l'importer pour changer d'appareil.
