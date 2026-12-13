# Chapitre 02 — Cycle de vie : Git, déploiement, projets de base de données

> **Domaine** : D1 — Implement and manage an analytics solution
> **Durée estimée** : 2 h cours + 1 h pratique
> **Compétences du study guide** : *Implement lifecycle management in Fabric* — configure version control, implement database projects, create and configure deployment pipelines (+ variable libraries).

---

## 2.1 Pourquoi gérer le cycle de vie ?

Il s'agit d'appliquer à la data les pratiques du développement logiciel :

```
  Dev (branche feature) ──PR──► main ──► Deployment pipeline : DEV ──► TEST ──► PROD
         ▲                                                    (règles : changer la
     Git integration                                           source de données par stage)
```

Fabric propose deux mécanismes **complémentaires** :

| Mécanisme | Rôle | Analogie |
|---|---|---|
| **Git integration** | Versionner le **code source** des items (historique, branches, PR) | « Le dépôt de code » |
| **Deployment pipelines** | **Promouvoir** le contenu d'un workspace vers un autre (Dev → Test → Prod) | « Le tapis roulant de mise en production » |

---

## 2.2 Git integration (*version control*)

### Les fournisseurs pris en charge
- **Azure DevOps** (Azure Repos)
- **GitHub** et GitHub Enterprise

### Le fonctionnement
1. **Workspace settings → Git integration** : on choisit l'organisation, le projet, le dépôt, la **branche** et le **dossier**.
2. **Un workspace est connecté à une seule branche** à la fois.
3. Chaque item est sérialisé en **fichiers texte** : `.platform`, des définitions JSON, le code des notebooks (`.py`), etc.

| Action dans Fabric | Effet |
|---|---|
| **Commit** | Envoie les modifications du workspace vers la branche Git |
| **Update** (*Update all*) | Récupère dans le workspace les modifications de la branche |
| **Branch out to new workspace** | Crée une nouvelle branche **et** un nouveau workspace connecté à cette branche, pour un développement isolé |
| **Undo** | Annule les modifications locales non commitées |

### Les statuts dans le panneau Source control
- **Uncommitted** : modifié dans le workspace, pas encore commité.
- **Update required** : la branche contient des changements absents du workspace.
- **Conflict** : modifié des deux côtés. Il faut le résoudre (en choisissant une version, ou en passant par une autre branche et une PR).

### Ce qui est versionné et ce qui ne l'est pas
- ✅ Les **métadonnées et définitions** : notebooks, pipelines, définitions de lakehouse, warehouse (en tant que projet SQL), semantic models, reports, dataflows Gen2, environments, Eventhouse/KQL DB, Eventstream, variable libraries…
- ❌ **Les données ne sont jamais versionnées** : le contenu des tables et les fichiers du lakehouse ne vont pas dans Git.

### Workflow recommandé
- **Développement isolé** : chaque développeur utilise son workspace connecté à sa branche feature (*Branch out*), ou travaille en local dans VS Code.
- On fusionne vers `main` par **Pull Request**, ce qui permet la revue de code.
- Le workspace partagé « Dev » est connecté à `main` (ou à `dev`).

**À retenir** : Git = code source et historique. Un workspace = une branche. Les données ne sont pas versionnées.

---

## 2.3 Les deployment pipelines

### Les principes
- Un pipeline compte de **2 à 10 stages** (par défaut 3 : Development, Test, Production).
- **Chaque stage est un workspace.** On compare les stages, puis on **déploie** tout ou une sélection d'items.
- **Comparaison** : des indicateurs signalent les items *different*, *only in source* ou *same*.
- Le déploiement **copie la définition** des items, **pas les données** (un lakehouse est créé vide, les tables ne sont pas copiées).

### Les deployment rules
Elles permettent qu'un item déployé pointe vers **la bonne source pour chaque stage**.

| Règle | Exemple |
|---|---|
| **Data source rule** | Le semantic model en Test pointe vers le serveur SQL de Test |
| **Parameter rule** | Le paramètre `Env` vaut `PROD` dans le stage Production |
| **Default lakehouse rule** (notebooks) | Le notebook en Prod utilise le lakehouse de Prod |

- Les règles se configurent **sur le stage cible**, et seulement après un premier déploiement.
- **Autobinding** : quand un item dépendant (par exemple un report et son semantic model) est déployé, Fabric le relie automatiquement à la copie présente dans le même stage.

### Les permissions nécessaires
- **Pipeline admin** pour créer et gérer le pipeline.
- Pour déployer : au moins **Contributor** sur les workspaces source **et** cible (et Member/Admin pour certaines opérations, comme assigner un workspace à un stage).

### Variable libraries
- Un **Variable library** est un item qui contient des **variables avec une valeur par stage** (*value sets*).
- Un pipeline, un notebook ou un shortcut lit la variable. La valeur active change selon le stage, **sans deployment rule**.
- C'est l'approche moderne pour gérer la configuration par environnement : chaînes de connexion, ID de workspace, noms de lakehouse.

**À retenir** : deployment pipelines = promotion entre workspaces. Deployment rules et variable libraries = adapter la configuration à chaque stage. Les données ne sont pas copiées.

---

## 2.4 Les projets de base de données (*database projects*)

- Un **Warehouse** (ou une SQL database Fabric) peut être géré comme un **SQL database project** (`.sqlproj`) : chaque objet est un fichier `.sql` (CREATE TABLE, VIEW, PROCEDURE).
- Outils : **VS Code avec l'extension SQL Database Projects** (ou Visual Studio / SSDT).
- **Build** : produit un **DACPAC** (paquet décrivant le schéma).
- **Publish / deploy** : compare le DACPAC à la base cible et génère le **script de différence** (ALTER, CREATE…).
- Dans Fabric, le warehouse connecté à Git est **automatiquement sérialisé** sous forme de projet SQL.
- On peut aussi **télécharger le projet** depuis le warehouse pour le gérer en local.

**À retenir** : pour gérer le **schéma** d'un warehouse en *infrastructure as code* et le déployer avec CI/CD, la réponse est un SQL database project et un DACPAC.

---

## 2.5 Git ou deployment pipeline : arbre de décision

```
Besoin : historique, revue de code, branches ?            → Git integration
Besoin : promouvoir Dev → Test → Prod dans Fabric ?        → Deployment pipeline
Besoin : valeur différente selon l'environnement ?         → Variable library (ou deployment rule)
Besoin : gérer le schéma SQL en code, avec un DACPAC ?     → SQL database project
Besoin : CI/CD externe (Azure DevOps / GitHub Actions) ?   → API REST Fabric, fabric-cicd (Python),
                                                             ou API des deployment pipelines
```

---

## 🎯 Pièges de l'examen

1. **Un workspace ne se connecte qu'à une branche**. Pour développer en parallèle sans gêner l'équipe, la réponse est *Branch out to new workspace*.
2. **Les données ne sont copiées ni par Git ni par un deployment pipeline**. Après un déploiement, les tables du lakehouse Prod sont vides : il faut les charger, en lançant le pipeline dans ce stage.
3. Les **deployment rules** se créent sur le **stage cible**, et seulement **après** un premier déploiement de l'item.
4. Si un item est modifié dans le workspace **et** dans Git, son statut est **Conflict**. Commit et Update sont alors bloqués tant que le conflit n'est pas résolu.
5. Quand une question demande la **solution la plus simple pour une valeur différente par environnement**, la réponse moderne est la variable library. Les deployment rules restent une bonne réponse pour les semantic models et la source de données d'un report.
6. Il ne faut pas confondre le **deployment pipeline** (promotion de contenu) avec le **data pipeline** (orchestration de traitements, Ch.04).

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Source control, commit, update, branch out | Contrôle de source, valider, mettre à jour, dériver une branche |
| Pull request (PR) | Demande de fusion |
| Deployment pipeline, stage, deploy | Pipeline de déploiement, étape, déployer |
| Deployment rule, data source rule, parameter rule | Règle de déploiement |
| Autobinding | Liaison automatique |
| Variable library, value set | Bibliothèque de variables, jeu de valeurs |
| Database project, DACPAC, publish | Projet de base de données, paquet de schéma, publier |

---

## 📄 FICHE SYNTHÈSE — Chapitre 02

| Question | Réponse |
|---|---|
| Fournisseurs Git ? | Azure DevOps, GitHub |
| Un workspace se connecte à… | 1 branche (+ 1 dossier) |
| Développement isolé ? | Branch out to new workspace |
| Que versionne Git ? | Les définitions des items, jamais les données |
| Nombre de stages d'un deployment pipeline ? | 2 à 10 (3 par défaut) |
| Où configure-t-on une deployment rule ? | Sur le stage cible, après le premier déploiement |
| Valeur de configuration par environnement ? | Variable library (value sets), ou deployment rules |
| Schéma de warehouse en code ? | SQL database project → build DACPAC → publish |
| Droits minimum pour déployer ? | Contributor sur les workspaces source et cible + accès au pipeline |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Les 2 fournisseurs Git pris en charge ? | Azure DevOps et GitHub |
| 2 | Que se passe-t-il pour les données d'un lakehouse lors d'un commit ? | Rien : seules les métadonnées sont versionnées |
| 3 | Que signifie le statut « Update required » ? | La branche contient des changements absents du workspace |
| 4 | Que fait « Branch out to new workspace » ? | Crée une branche et un workspace connecté à cette branche |
| 5 | Stages par défaut d'un deployment pipeline ? | Development, Test, Production |
| 6 | Nombre maximum de stages ? | 10 |
| 7 | Où configure-t-on une data source rule ? | Sur le stage cible |
| 8 | Qu'est-ce que l'autobinding ? | La reconnexion automatique des items dépendants au sein du même stage |
| 9 | Qu'est-ce qu'un value set ? | Les valeurs d'une variable library pour un environnement donné |
| 10 | Que produit le build d'un SQL database project ? | Un DACPAC |
| 11 | Que fait le publish d'un DACPAC ? | Compare au schéma cible et applique le script de différence |
| 12 | Différence entre deployment pipeline et data pipeline ? | Le premier promeut du contenu entre workspaces, le second orchestre des traitements de données |
