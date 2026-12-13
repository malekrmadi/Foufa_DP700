# Chapitre 04 — Orchestration des processus

> **Domaine** : D1 — Implement and manage an analytics solution
> **Durée estimée** : 2 h 30 cours + 1 h 30 pratique
> **Compétences du study guide** : *Orchestrate processes* — choose between a pipeline and a notebook, design and implement schedules and event-based triggers, implement orchestration patterns with notebooks and pipelines, including parameters and dynamic expressions.

---

## 4.1 Les outils d'orchestration et de traitement

| Outil | Type | Forces | Quand le choisir |
|---|---|---|---|
| **Pipeline** (Data Factory) | Low-code, activités | Orchestration, **Copy** à grande échelle, plus de 100 connecteurs, gestion des erreurs, planification | Enchaîner des étapes, copier des données, piloter notebooks, procédures et dataflows |
| **Notebook** (Spark) | Code (PySpark, Scala, SQL, R) | Transformations complexes, gros volumes, ML, logique sur mesure | Transformations de données en code, nettoyage complexe |
| **Dataflow Gen2** | Low-code Power Query | 300+ connecteurs, interface visuelle, sans code | Transformations simples à moyennes par des profils « business / Power BI » |
| **Copy job** | Assistant d'ingestion | Copie complète **ou incrémentale** sans pipeline | Ingestion simple de A vers B, avec le minimum d'effort |
| **Apache Airflow job** | Code (DAG Python) | Orchestration en code | Équipe déjà sur Airflow |
| **notebookutils.notebook.runMultiple** | Code | Exécuter plusieurs notebooks **en parallèle** ou en **DAG** dans une seule session | Orchestration de notebooks entre eux, à faible coût |

### Pipeline ou notebook ?
```
Copier des données de A vers B, sans transformation lourde ? ──► Pipeline (Copy activity) ou Copy job
Orchestrer plusieurs étapes hétérogènes (SQL, notebook, dataflow) ? ──► Pipeline
Transformation complexe, logique Python, gros volume ? ──► Notebook
Chaîner beaucoup de notebooks avec une seule session Spark ? ──► runMultiple (ou high concurrency)
« Minimize development effort », sans code ? ──► Pipeline / Copy job / Dataflow Gen2
```

---

## 4.2 Les activités de pipeline à connaître

| Catégorie | Activités |
|---|---|
| **Mouvement de données** | **Copy data** |
| **Transformation** | **Notebook**, **Dataflow**, **Stored procedure**, **Script**, Spark job definition, KQL, Azure Databricks, Azure Functions |
| **Contrôle de flux** | **ForEach**, **If Condition**, **Switch**, **Until**, **Wait**, **Filter**, **Set variable**, **Append variable**, **Invoke pipeline** (ex-Execute pipeline), **Fail** |
| **Lecture de métadonnées** | **Lookup** (lit des lignes : une ou toutes), **Get Metadata** (liste de fichiers, taille, date…) |
| **Notification et externe** | **Office 365 Outlook**, **Teams**, **Web** (appel HTTP), Webhook |

### Les connexions entre activités (*dependency conditions*)
| Chemin | S'exécute quand l'activité précédente… |
|---|---|
| **On success** (vert) | réussit |
| **On failure** (rouge) | échoue |
| **On completion** (bleu) | se termine, quel que soit le résultat |
| **On skip** (gris) | est ignorée (n'a pas été exécutée) |

> Exemple : envoyer un e-mail **seulement en cas d'échec** → connecter l'activité Outlook sur le chemin **On failure**.
> Pour faire **échouer volontairement** le pipeline avec un message personnalisé, on utilise l'activité **Fail**.

### Retry et timeout
Chaque activité possède : **Timeout** (par défaut 12 h), **Retry** (nombre de tentatives) et **Retry interval** (secondes entre les tentatives). C'est la réponse quand on vous demande de gérer des **erreurs transitoires**.

---

## 4.3 Paramètres, variables et expressions dynamiques

| Concept | Portée | Modifiable pendant l'exécution ? |
|---|---|---|
| **Parameter** (paramètre de pipeline) | Passé **au lancement** (planification, Invoke pipeline, API) | ❌ Non (constant pendant l'exécution) |
| **Variable** | Interne au pipeline | ✅ Oui (Set variable / Append variable) |
| **Library variable** | Issue d'une variable library (Ch.02) | Selon l'environnement |

### Les expressions dynamiques (langage d'expressions de Data Factory)
```text
@pipeline().parameters.SourceFolder              → valeur d'un paramètre
@variables('FileCount')                          → valeur d'une variable
@activity('Lookup Watermark').output.firstRow.LastDate   → sortie d'une Lookup (une ligne)
@activity('Lookup Tables').output.value          → tableau renvoyé par une Lookup (toutes les lignes) → à mettre dans un ForEach
@item().TableName                                → élément courant dans un ForEach
@activity('Get Metadata1').output.childItems     → fichiers d'un dossier
@concat('raw/', formatDateTime(utcnow(), 'yyyy/MM/dd'))  → chemin daté dynamique
@pipeline().RunId / @pipeline().TriggerTime      → variables système
@activity('Notebook1').output.result.exitValue   → valeur renvoyée par un notebook
```

### Le pattern « metadata-driven » (très fréquent à l'examen)
```
Lookup (lire une table de contrôle : liste des tables à charger)
   └──► ForEach (items = @activity('Lookup').output.value, Sequential = false, batch count = 20)
            └──► Copy data (source = @item().SourceTable, destination = @item().TargetTable)
```
- **ForEach** : `Sequential` décoché = exécution **en parallèle** (jusqu'à 50 itérations, *batch count*).
- La **Lookup** renvoie au maximum **5 000 lignes** ou 4 Mo. Pour en lire davantage, on pagine ou on change d'approche.

---

## 4.4 Les notebooks paramétrés

1. Dans le notebook, on marque une cellule comme **parameter cell** (*Toggle parameter cell*). Elle contient les valeurs par défaut.
2. L'activité **Notebook** du pipeline passe des **base parameters**. Fabric injecte une cellule qui écrase les valeurs par défaut.
3. Pour **renvoyer une valeur** au pipeline :
```python
# Cellule de paramètres
run_date = "2026-01-01"
table_name = "sales"

# ... traitement ...

notebookutils.notebook.exit(str(row_count))   # lu dans le pipeline via output.result.exitValue
```

### Orchestrer des notebooks depuis un notebook
```python
# Exécuter un notebook enfant (même session)
notebookutils.notebook.run("Clean_Sales", 600, {"run_date": "2026-01-01"})

# Exécuter plusieurs notebooks en parallèle ou en DAG
dag = {
  "activities": [
    {"name": "Bronze", "path": "Load_Bronze", "args": {"d": "2026-01-01"}},
    {"name": "Silver", "path": "Load_Silver", "dependencies": ["Bronze"]},
    {"name": "Gold",   "path": "Load_Gold",   "dependencies": ["Silver"]}
  ],
  "concurrency": 5
}
notebookutils.notebook.runMultiple(dag)
```
> `mssparkutils` est l'ancien nom de `notebookutils`. Les deux fonctionnent, mais `notebookutils` est le nom actuel.

---

## 4.5 Planifications et triggers

| Mécanisme | Usage |
|---|---|
| **Schedule** (planification) | Exécuter un pipeline, un notebook, un dataflow ou un Copy job selon une récurrence (minutes, heures, jours, semaines), avec fuseau horaire, date de début et date de fin. Un item peut avoir **plusieurs planifications** |
| **Event-based trigger** (via **Activator** / Real-Time hub) | Lancer un pipeline **sur un événement** : **arrivée d'un fichier** dans Azure Blob ou ADLS (*Azure Blob Storage events* : BlobCreated, BlobDeleted), un événement **OneLake** (fichier créé dans un lakehouse), un événement de job Fabric, ou un seuil de données dépassé |
| **Invoke pipeline** | Un pipeline parent appelle un pipeline enfant |
| **API REST / on-demand** | Déclenchement externe (*Run on demand item job*) |

**Exemple typique** : « Le pipeline doit se lancer **dès qu'un fichier CSV arrive** dans un conteneur ADLS Gen2 » → **trigger sur événement de stockage** (Storage event / Azure Blob Storage events), avec un filtre sur le suffixe `.csv`. Une planification toutes les 5 minutes ne convient pas : elle ajoute de la latence et gaspille des ressources.

---

## 4.6 Patterns d'orchestration à connaître

1. **Medallion (Bronze → Silver → Gold)** : un pipeline enchaîne Copy (Bronze), puis un notebook (Silver), puis un notebook ou une procédure SQL (Gold).
2. **Metadata-driven** : Lookup sur une table de contrôle, puis ForEach, puis Copy paramétré.
3. **Chargement incrémental avec watermark** : Lookup de l'ancien watermark, Copy avec `WHERE ModifiedDate > @{watermark}`, puis Stored procedure pour mettre à jour le watermark (Ch.05).
4. **Gestion d'erreur centralisée** : chemin On failure vers Teams/Outlook, puis Fail.
5. **Parent / enfant** : un pipeline maître qui fait des Invoke pipeline, pour la réutilisation et la lisibilité.

---

## 🎯 Pièges de l'examen

1. **Paramètre ou variable** : on ne peut **pas modifier un paramètre** pendant l'exécution. Il faut une variable (Set variable).
2. **Sortie d'une Lookup** : `output.firstRow` quand *First row only* est coché, `output.value` (un tableau) sinon. C'est `output.value` qui alimente un ForEach.
3. **ForEach en parallèle** : il faut décocher *Sequential*. Attention : on **ne peut pas imbriquer un ForEach dans un ForEach** directement. On passe par Invoke pipeline.
4. **Notifier en cas d'échec** : chemin **On failure**, pas On completion.
5. Pour qu'un notebook reçoive des valeurs du pipeline, il faut une **parameter cell** (*Toggle parameter cell*).
6. « **Minimize development effort** » pour une copie simple, éventuellement incrémentale : la réponse est **Copy job**, pas un pipeline avec Lookup + Copy + procédure.
7. Un fichier qui arrive à une heure imprévisible appelle un **trigger sur événement**, pas une planification.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Activity, dependency condition | Activité, condition de dépendance |
| Parameter, variable, dynamic content / expression | Paramètre, variable, contenu dynamique |
| Lookup, Get Metadata, ForEach, If Condition, Until | Recherche, Lire métadonnées, Pour chaque, Si, Jusqu'à |
| Invoke pipeline, Fail activity | Appeler un pipeline, activité d'échec |
| Schedule, event-based trigger | Planification, déclencheur sur événement |
| Parameter cell, base parameters, exit value | Cellule de paramètres, paramètres de base, valeur de sortie |
| Retry, retry interval, timeout | Nouvelle tentative, intervalle, délai d'expiration |

---

## 📄 FICHE SYNTHÈSE — Chapitre 04

| Besoin | Réponse |
|---|---|
| Copie simple, avec le minimum d'effort, éventuellement incrémentale | Copy job |
| Orchestrer des étapes hétérogènes | Pipeline |
| Transformation complexe en code | Notebook |
| Lire une table de contrôle | Lookup (`output.value` si plusieurs lignes) |
| Lister les fichiers d'un dossier | Get Metadata (`childItems`) |
| Boucle parallèle | ForEach, *Sequential* décoché, batch count |
| Valeur modifiable pendant l'exécution | Variable (Set variable) |
| Valeur passée au lancement | Parameter |
| Notifier en cas d'échec | Chemin On failure → Outlook/Teams |
| Forcer l'échec avec un message | Fail activity |
| Erreurs transitoires | Retry + retry interval sur l'activité |
| Passer des valeurs à un notebook | Parameter cell + base parameters |
| Renvoyer une valeur depuis un notebook | `notebookutils.notebook.exit()` → `output.result.exitValue` |
| Plusieurs notebooks en DAG, une seule session | `notebookutils.notebook.runMultiple()` |
| Lancer à l'arrivée d'un fichier | Event-based trigger (storage / OneLake events) |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Activité qui lit une table de contrôle ? | Lookup |
| 2 | Expression des lignes d'une Lookup (plusieurs lignes) ? | `@activity('X').output.value` |
| 3 | Expression de l'élément courant d'un ForEach ? | `@item()` |
| 4 | Expression pour lire un paramètre ? | `@pipeline().parameters.Nom` |
| 5 | Peut-on modifier un paramètre en cours d'exécution ? | Non, il faut une variable |
| 6 | Les 4 conditions de dépendance ? | Success, Failure, Completion, Skip |
| 7 | Comment exécuter un ForEach en parallèle ? | Décocher *Sequential* et régler le batch count |
| 8 | Peut-on imbriquer un ForEach dans un ForEach ? | Non, il faut passer par Invoke pipeline |
| 9 | Comment un notebook renvoie-t-il une valeur ? | `notebookutils.notebook.exit(valeur)` |
| 10 | Où le pipeline lit-il cette valeur ? | `@activity('Notebook').output.result.exitValue` |
| 11 | Que faut-il dans le notebook pour recevoir des paramètres ? | Une parameter cell |
| 12 | Fonction pour exécuter des notebooks en DAG ? | `notebookutils.notebook.runMultiple` |
| 13 | Déclencher sur l'arrivée d'un fichier dans ADLS ? | Un trigger sur événement de stockage (Azure Blob Storage events) |
| 14 | Activité pour lister les fichiers d'un dossier ? | Get Metadata (childItems) |
| 15 | Limite de lignes d'une Lookup ? | 5 000 lignes (ou 4 Mo) |
