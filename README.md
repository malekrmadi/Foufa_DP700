# Foufa_DP700

Plateforme de révision personnalisée pour la certification **Microsoft DP-700 (Fabric Data Engineer Associate)**.

- `content/` : cours (12 chapitres), fiches synthèse, flashcards, banque de questions et études de cas, en Markdown
- `site/` : site React (Vite) qui lit ce contenu : test de positionnement, feuille de route, entraînement, carnet d'erreurs, examen blanc

## Lancer en local
```bash
cd site
npm install
npm run dev
```

## Déployer sur Vercel
Importer le dépôt dans Vercel sans rien changer : `vercel.json` à la racine indique la commande de build (`site/`) et le dossier de sortie (`site/dist`).
