# DP-700 — Programme officiel & plan de révision

> **Certification** : Microsoft Certified: Fabric Data Engineer Associate
> **Examen** : DP-700 — Implementing Data Engineering Solutions Using Microsoft Fabric
> **Référence** : [Study guide officiel](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-700) — vérifier la date « Skills measured as of » avant l'examen : le programme a été retouché plusieurs fois en 2026.

---

## 1. L'examen en un coup d'œil

| Élément | Détail |
|---|---|
| Score de réussite | **700 / 1000** (score pondéré, pas un pourcentage) |
| Durée | ~100 minutes de questions (prévoir ~120 min avec l'accueil) |
| Nombre de questions | ~40 à 60 (variable) |
| Langue | Anglais (d'autres langues possibles) — **les termes techniques restent en anglais** : apprenez-les en anglais |
| Types de questions | QCU, QCM multi-réponses, glisser-déposer (ordonner des étapes), séries Oui/Non, compléter du code (listes déroulantes), **études de cas**, parfois un lab |
| Documentation | Microsoft Learn est accessible pendant l'examen (temps limité, à utiliser avec parcimonie) |
| Renouvellement | Gratuit, chaque année, en ligne sur Microsoft Learn |

### Les 3 domaines (≈ 1/3 chacun)

| Domaine | Poids | Chapitres de ce cours |
|---|---|---|
| **D1. Implement and manage an analytics solution** | 30–35 % | Ch.1, Ch.2, Ch.3, Ch.4 |
| **D2. Ingest and transform data** | 30–35 % | Ch.5, Ch.6, Ch.7, Ch.8, Ch.9, Ch.10 |
| **D3. Monitor and optimize an analytics solution** | 30–35 % | Ch.11, Ch.12 |

---

## 2. Carte des chapitres

| # | Chapitre | Domaine | Ce que l'examen teste vraiment |
|---|---|---|---|
| 01 | Workspaces, capacités & OneLake | D1 | Paramétrer Spark, domaines, OneLake, environnements |
| 02 | Cycle de vie : Git, déploiement, projets de base de données | D1 | Git integration, deployment pipelines, deployment rules, variable libraries |
| 03 | Sécurité & gouvernance | D1 | Rôles workspace, permissions d'item, RLS/CLS/OLS, DDM, OneLake security, labels, endorsement |
| 04 | Orchestration | D1 | Pipeline vs notebook vs dataflow, paramètres, expressions dynamiques, triggers |
| 05 | Choisir son stockage & ses patterns de chargement | D2 | Lakehouse vs Warehouse vs Eventhouse, shortcuts, mirroring, full vs incrémental, SCD |
| 06 | Transformer avec PySpark & Spark SQL | D2 | DataFrames, Delta, MERGE, dédoublonnage, données manquantes |
| 07 | Transformer avec T-SQL (Warehouse) | D2 | CTAS, COPY INTO, MERGE, cross-database, clone, time travel |
| 08 | KQL & Eventhouse | D2 | Opérateurs KQL, update policies, materialized views, rétention/cache |
| 09 | Dataflows Gen2 | D2 | Power Query, destinations, staging, Fast Copy, gateway |
| 10 | Streaming temps réel | D2 | Eventstreams, fenêtrage, Spark Structured Streaming, Activator |
| 11 | Monitoring & résolution d'erreurs | D3 | Monitor hub, Capacity Metrics, workspace monitoring, alertes, erreurs typiques |
| 12 | Optimisation des performances | D3 | OPTIMIZE/VACUUM/V-Order, Spark, Warehouse, Eventhouse, pipelines |

---

## 3. Plan de révision sur 6 semaines (~1 h 30 / jour)

> Adapté si vous avez déjà manipulé Fabric. Débutant complet : prévoyez 8 semaines (doublez les semaines 2 et 3).

### Semaine 0 — Diagnostic (1 jour)
- Test de positionnement de 30 questions (10 par domaine), **sans réviser avant**.
- Activer un **essai Fabric gratuit** (60 jours) : sans pratique, l'examen est très difficile.
- Lire ce document et le study guide officiel.

### Semaine 1 — Les fondations (D1)
| Jour | Contenu | Pratique |
|---|---|---|
| L | Ch.01 cours | Créer un workspace, un lakehouse, un shortcut |
| M | Ch.01 fiche + flashcards + quiz | Créer un environnement Spark avec une librairie |
| M | Ch.02 cours | Connecter un workspace à Git (GitHub ou Azure DevOps) |
| J | Ch.02 fiche + quiz | Créer un deployment pipeline Dev → Test |
| V | Ch.03 cours (partie 1 : rôles, permissions) | Partager un item avec ReadData |
| S | Ch.03 cours (partie 2 : RLS, DDM, OneLake security) | Écrire une politique RLS dans un warehouse |
| D | **Révision** : carnet d'erreurs + 30 questions D1 mélangées | |

### Semaine 2 — Orchestration & choix d'architecture
| Jour | Contenu | Pratique |
|---|---|---|
| L | Ch.04 cours | Pipeline avec paramètres + ForEach |
| M | Ch.04 fiche + quiz | Notebook paramétré appelé par un pipeline |
| M | Ch.05 cours (stockages) | Comparer lakehouse / warehouse / eventhouse sur un même jeu |
| J | Ch.05 cours (patterns : incrémental, SCD) | Charger une dimension SCD2 |
| V | Ch.05 fiche + quiz | Mettre en place un mirroring ou un Copy job |
| S-D | **Examen blanc #1** (domaine D1 complet) + correction détaillée | |

### Semaine 3 — Transformation (D2, partie 1)
| Jour | Contenu | Pratique |
|---|---|---|
| L | Ch.06 cours | Lire du CSV/JSON, écrire en Delta |
| M | Ch.06 (MERGE, dédoublonnage) | Upsert avec DeltaTable.merge |
| M | Ch.07 cours | COPY INTO + CTAS dans un warehouse |
| J | Ch.07 (MERGE, clone, time travel) | Requête cross-database lakehouse ↔ warehouse |
| V | Ch.09 cours + quiz | Dataflow Gen2 vers un lakehouse |
| S-D | **Révision** : 50 questions Ch.05 à Ch.09 | |

### Semaine 4 — Temps réel (D2, partie 2)
| Jour | Contenu | Pratique |
|---|---|---|
| L | Ch.08 cours (KQL bases) | 20 requêtes KQL sur les données d'exemple |
| M | Ch.08 (update policy, materialized view) | Créer une materialized view |
| M | Ch.10 cours (Eventstreams, fenêtres) | Eventstream sample data → Eventhouse |
| J | Ch.10 (Structured Streaming) | Notebook readStream/writeStream |
| V | Ch.08 + Ch.10 fiches + quiz | |
| S-D | **Examen blanc #2** (domaine D2 complet) | |

### Semaine 5 — Monitoring & optimisation (D3)
| Jour | Contenu | Pratique |
|---|---|---|
| L | Ch.11 cours | Explorer le Monitor hub, installer Capacity Metrics |
| M | Ch.11 (erreurs typiques) | Provoquer et corriger des erreurs de pipeline |
| M | Ch.12 cours (Delta) | OPTIMIZE, VACUUM, V-Order sur une table |
| J | Ch.12 (Spark, Warehouse, Eventhouse) | Comparer les temps avant/après |
| V | Ch.11 + Ch.12 fiches + quiz | |
| S-D | **Examen blanc #3** (domaine D3 complet) | |

### Semaine 6 — Sprint final
| Jour | Contenu |
|---|---|
| L | **Examen blanc complet #1** (conditions réelles) |
| M | Correction + carnet d'erreurs |
| M | Relecture des 12 fiches synthèse + tableaux de décision |
| J | **Examen blanc complet #2** + études de cas |
| V | Carnet d'erreurs uniquement + flashcards ratées |
| S | Repos actif : relecture des « pièges de l'examen » |
| D | **Examen** (ou la semaine suivante si score blanc < 800) |

### Règle de décision
> Ne passez l'examen que si vous obtenez **≥ 800/1000 sur deux examens blancs consécutifs** et **≥ 700 dans chaque domaine**.

---

## 4. Méthode de travail (comment utiliser ce contenu)

1. **Cours** : lecture active. Chaque section se termine par un « À retenir ».
2. **Fiche synthèse** : la page à relire la veille de l'examen.
3. **Pièges de l'examen** : les distracteurs que Microsoft utilise le plus.
4. **Flashcards** : 10 à 15 par chapitre, à réviser en répétition espacée (J+1, J+3, J+7, J+14).
5. **Questions** : la justification de chaque option se lit **même quand vous avez bon**.
6. **Indice de confiance** : une bonne réponse devinée est à revoir comme une erreur.

### Stratégie le jour J
- **Études de cas** : lisez d'abord la question, puis cherchez dans l'énoncé les exigences qui s'y rapportent (« Requirements », « Technical requirements »). Une fois la section quittée, on ne peut plus y revenir.
- **Mots-clés à repérer** : *minimize development effort* (→ low-code : Dataflow, Copy job, shortcut), *minimize latency* (→ Eventstream/Eventhouse), *least privilege* (→ rôle le plus faible qui fonctionne), *without copying data* (→ shortcut/mirroring), *T-SQL* (→ Warehouse), *Python/PySpark* (→ Notebook/Lakehouse), *KQL/real-time/telemetry* (→ Eventhouse).
- **Questions à plusieurs réponses** : « Each correct answer presents part of the solution » = il faut toutes les bonnes réponses. « Each correct answer presents a complete solution » = chaque réponse suffit seule.
- Marquez les questions hésitantes pour y revenir, mais **répondez toujours** : il n'y a pas de pénalité.
