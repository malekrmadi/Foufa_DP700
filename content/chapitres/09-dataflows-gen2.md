# Chapitre 09 — Dataflows Gen2

> **Domaine** : D2 — Ingest and transform data
> **Durée estimée** : 1 h 30 cours + 1 h pratique
> **Compétences du study guide** : choose between dataflows, notebooks, KQL and T-SQL for data transformation; ingest data by using dataflows; transform data (Power Query).

---

## 9.1 Qu'est-ce qu'un Dataflow Gen2 ?

Un **Dataflow Gen2** est un outil d'ETL **low-code** basé sur **Power Query Online** (le même moteur que Power BI et Excel), avec :
- **Plus de 150 connecteurs** (300 selon les décomptes) : bases de données, fichiers, SaaS (Salesforce, SharePoint, Dynamics), API.
- Une interface visuelle. Chaque étape génère du code **M** (langage Power Query).
- Des **destinations de données** : il écrit le résultat dans un stockage Fabric ou Azure.

| Gen1 (Power BI) | Gen2 (Fabric) |
|---|---|
| Stockage interne au dataflow | **Data destination** configurable (Lakehouse, Warehouse…) |
| Pas d'orchestration | Appelable depuis un **pipeline** |
| — | **Fast Copy**, staging, intégration CI/CD et Git, paramètres publics |

---

## 9.2 Les destinations de données (*data destinations*)

| Destination | Remarques |
|---|---|
| **Lakehouse** (tables) | Le cas le plus courant (Bronze ou Silver) |
| **Warehouse** | Nécessite le **staging** activé |
| **KQL database** (Eventhouse) | |
| **Azure SQL Database** | |
| **Azure Data Explorer** | |
| **SharePoint** (fichiers CSV), **Lakehouse Files** | Selon les versions |

### Méthode de mise à jour (*update method*)
- **Replace** : remplace tout le contenu de la table à chaque actualisation.
- **Append** : ajoute les lignes.
- (Selon les versions) **Incremental refresh** : on définit une colonne de date, un filtre de période et une détection des changements, et seuls les compartiments modifiés sont rechargés.

### Mapping de schéma
- **Automatic settings** : Fabric gère le nom des colonnes, les types et le schéma (*dynamic schema*), et crée la table si elle n'existe pas.
- **Manual settings** : on choisit le mapping des colonnes et le comportement de schéma : *dynamic* (la table est recréée si le schéma change) ou *fixed*.

---

## 9.3 Staging et Fast Copy : les performances

### Staging
- Quand le **staging** est activé sur une requête, les données sont d'abord écrites dans un **lakehouse et un warehouse de staging** internes (le *DataflowStagingLakehouse*). Les transformations suivantes utilisent ensuite le **moteur SQL** (calcul plus puissant et plus scalable).
- C'est **utile** pour les gros volumes et les transformations lourdes (jointures, agrégats). C'est **obligatoire** pour écrire dans un **Warehouse**.
- Pour de petites requêtes simples, **désactiver** le staging peut être plus rapide.

### Fast Copy
- Il utilise le **moteur de copie des pipelines** (backend Copy activity) pour l'ingestion des **gros volumes**.
- Il s'active dans les **options** du dataflow (*Allow use of fast copy connectors*). Fast Copy s'applique quand les transformations sont simples (filtres, sélection de colonnes, changement de type) et que le connecteur est pris en charge (ADLS Gen2, Blob, Azure SQL DB, Lakehouse, PostgreSQL, Oracle, Snowflake…).
- Option **Require fast copy** : fait échouer le dataflow si Fast Copy ne peut pas s'appliquer (pratique pour diagnostiquer).

### Query folding
- **Query folding** : Power Query **traduit les étapes en requête native** de la source (SQL), qui exécute alors le travail elle-même.
- Le folding est **plus rapide** (moins de données transférées). Certaines étapes le **cassent** : fonctions M personnalisées, fusion de sources différentes, certaines colonnes calculées.
- **Bonne pratique** : placer les étapes qui « foldent » (filtres, sélection de colonnes) **au début**. Les indicateurs de folding de l'éditeur montrent quelles étapes foldent.

---

## 9.4 Sources on-premises et connectivité

- **On-premises data gateway** : nécessaire pour accéder à des sources **sur site** (SQL Server local, partage de fichiers) ou derrière un pare-feu.
- **VNet data gateway** : pour les sources Azure dans un **réseau virtuel privé**, sans installer de serveur.
- Les **connexions** (*connections*) stockent les credentials et sont partageables.

---

## 9.5 Transformations Power Query fréquentes

| Transformation | Menu |
|---|---|
| Supprimer les doublons | *Remove duplicates* |
| Remplacer des valeurs ou des erreurs | *Replace values* / *Replace errors* |
| Remplir les vides | *Fill down / Fill up* |
| Changer le type | *Data type* (étape importante à placer correctement) |
| Fusionner (jointure) | *Merge queries* (Left outer, Inner, Left anti…) |
| Ajouter (union) | *Append queries* |
| Pivot / unpivot | *Pivot column / Unpivot columns* |
| Grouper | *Group by* |
| Colonne conditionnelle | *Conditional column* |
| Paramètres | *Manage parameters* (+ **public parameters** passés depuis un pipeline) |

---

## 9.6 Dataflow Gen2, notebook ou pipeline ?

| Critère | Dataflow Gen2 | Notebook | Pipeline (Copy) |
|---|---|---|---|
| Compétences | Power Query, sans code | Python / Spark | Low-code |
| Transformations | Simples à moyennes | Complexes, sans limite | Aucune ou très légères (mapping) |
| Volumes | Moyens (gros avec Fast Copy et staging) | Très gros | Très gros (copie) |
| Connecteurs | Très nombreux (sources SaaS) | Selon les librairies | Nombreux |
| Coût en CU | Plus élevé pour un même volume | Efficace à grande échelle | Efficace pour copier |

> Typiquement : « des analystes métier qui connaissent Power Query doivent préparer des données Excel/SharePoint » → **Dataflow Gen2**. « Ingérer 2 To de Parquet » → **pipeline (Copy)** ou **notebook**, pas un dataflow.

---

## 🎯 Pièges de l'examen

1. **Écrire dans un Warehouse** depuis un dataflow nécessite le **staging**.
2. **Fast Copy** = gros volumes avec transformations simples, et connecteur pris en charge.
3. **Le query folding** accélère. Placez les filtres en premier.
4. **Source on-premises** : il faut un **on-premises data gateway**. Source dans un VNet Azure : **VNet data gateway**.
5. **Replace ou Append** : un Append relancé deux fois **duplique** les données.
6. Les profils Power BI / Excel orientent vers Dataflow Gen2. Les gros volumes ou une logique complexe orientent vers le notebook.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Data destination, update method (replace/append) | Destination, méthode de mise à jour |
| Staging, fast copy | Zone intermédiaire, copie rapide |
| Query folding | Repli de requête vers la source |
| On-premises data gateway, VNet data gateway | Passerelle locale, passerelle de réseau virtuel |
| Merge queries / append queries | Fusionner / ajouter des requêtes |
| Public parameters | Paramètres publics |

---

## 📄 FICHE SYNTHÈSE — Chapitre 09

| Besoin | Réponse |
|---|---|
| ETL low-code avec Power Query | Dataflow Gen2 |
| Écrire dans un warehouse | Data destination Warehouse + staging activé |
| Ingérer un gros volume rapidement | Fast Copy |
| Accélérer en laissant la source travailler | Query folding (filtres au début) |
| Source SQL Server locale | On-premises data gateway |
| Source dans un VNet Azure | VNet data gateway |
| Ne pas dupliquer à chaque refresh | Update method = Replace, ou incremental refresh |
| Passer une valeur depuis un pipeline | Public parameters |
| Lancer après un autre traitement | Activité Dataflow dans un pipeline |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Langage généré par Power Query ? | M |
| 2 | Destination qui exige le staging ? | Warehouse |
| 3 | Les 2 méthodes de mise à jour d'une destination ? | Replace et Append |
| 4 | À quoi sert Fast Copy ? | Utiliser le moteur de copie des pipelines pour les gros volumes |
| 5 | Qu'est-ce que le query folding ? | La traduction des étapes en requête native exécutée par la source |
| 6 | Où placer les filtres ? | Au début, pour garder le folding |
| 7 | Accès à un SQL Server local ? | On-premises data gateway |
| 8 | Accès à une source Azure dans un VNet privé ? | VNet data gateway |
| 9 | Joindre deux requêtes dans Power Query ? | Merge queries |
| 10 | Empiler deux requêtes ? | Append queries |
| 11 | Paramétrer un dataflow depuis un pipeline ? | Public parameters |
