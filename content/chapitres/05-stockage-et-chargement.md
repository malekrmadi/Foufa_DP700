# Chapitre 05 — Choisir son stockage & ses patterns de chargement

> **Domaine** : D2 — Ingest and transform data
> **Durée estimée** : 3 h cours + 1 h 30 pratique
> **Compétences du study guide** : *Design and implement loading patterns* — full and incremental data loads, prepare data for loading into a dimensional model, design and implement a loading pattern for streaming data. *Ingest and transform batch data* — choose an appropriate data store, choose between dataflows, notebooks, KQL and T-SQL for data transformation, create and manage shortcuts, implement mirroring, ingest data by using pipelines, transform data (denormalize, aggregate, handle duplicate, missing and late-arriving data).

---

## 5.1 Lakehouse, Warehouse ou Eventhouse

C'est **LA** question récurrente de l'examen.

| Critère | **Lakehouse** | **Warehouse** | **Eventhouse (KQL DB)** | **SQL database** |
|---|---|---|---|---|
| Langage principal | **PySpark / Spark SQL** (+ T-SQL en lecture) | **T-SQL** complet | **KQL** (+ T-SQL limité) | T-SQL (OLTP) |
| Données | Structurées, **semi-structurées et non structurées** (fichiers) | **Structurées** | Événements, **logs, télémétrie, séries temporelles** | Transactionnelles |
| Écriture | Spark (notebooks), pipelines, dataflows | T-SQL (INSERT, UPDATE, DELETE, MERGE, CTAS), pipelines, dataflows | Ingestion en continu (Eventstream, connecteurs) | Applications |
| SQL en lecture | ✅ SQL analytics endpoint (**lecture seule**) | ✅ Lecture et écriture | ✅ KQL ou T-SQL | ✅ |
| Transactions multi-tables | ❌ (ACID par table Delta) | ✅ **Transactions multi-tables** | ❌ | ✅ |
| Latence | Batch, ou streaming en micro-batch | Batch | **Temps réel (secondes)** | Temps réel transactionnel |
| Profil | Data engineer, data scientist | Développeur SQL, BI | Analyste temps réel, ops | Développeur d'applications |

### Arbre de décision
```
Données de streaming / télémétrie / logs, requêtes en quasi temps réel ?  ─► Eventhouse
Équipe SQL, transactions multi-tables, DML T-SQL complet ?               ─► Warehouse
Fichiers non structurés (images, JSON brut), Spark, data science ?       ─► Lakehouse
Application transactionnelle (OLTP) ?                                    ─► SQL database in Fabric
```

### Le « Medallion » classique dans Fabric
| Couche | Contenu | Stockage typique |
|---|---|---|
| **Bronze** (raw) | Données brutes, telles que reçues | Lakehouse (Files/ ou tables brutes) |
| **Silver** (cleansed) | Nettoyées, dédoublonnées, typées, conformes | Lakehouse (tables Delta) |
| **Gold** (curated) | Modèle dimensionnel, agrégats métier | Lakehouse **ou** Warehouse |

---

## 5.2 Quel moteur de transformation ?

| Moteur | Quand le choisir |
|---|---|
| **Notebook (PySpark)** | Gros volumes, logique complexe, données semi-structurées, ML. Écrit dans un **lakehouse** |
| **T-SQL** | Équipe SQL. Transformations dans le **warehouse** (procédures, CTAS, MERGE) |
| **Dataflow Gen2** | Low-code, profil Power Query / Excel, volumes moyens |
| **KQL** | Données de l'Eventhouse : update policies, materialized views (Ch.08) |

> ⚠️ Un notebook Spark **ne peut pas écrire directement dans un Warehouse** avec le format Delta (le warehouse est géré par son moteur SQL). Il passe par le **connecteur Spark pour Fabric Data Warehouse** (`synapsesql`), ou il écrit dans un lakehouse que le warehouse lit ensuite par une requête **cross-database**.
> À l'inverse, **T-SQL ne peut pas écrire dans un lakehouse** : son SQL endpoint est en lecture seule.

---

## 5.3 Ingérer sans copier : shortcuts et mirroring

| Méthode | Principe | Latence | Cas d'usage |
|---|---|---|---|
| **Shortcut** | Pointeur, **aucune copie** | Lecture directe de la source | ADLS Gen2, S3, GCS, Dataverse, un autre lakehouse (Ch.01) |
| **Mirroring** | **Réplication continue** (CDC) d'une base externe vers OneLake en **Delta**, gérée par Fabric | Quasi temps réel | **Azure SQL Database**, Azure SQL Managed Instance, **Azure Cosmos DB**, **Snowflake**, Azure Databricks (catalog), PostgreSQL, SQL Server, **Open mirroring** (n'importe quelle source qui écrit des fichiers dans la landing zone) |
| **Copy (pipeline / Copy job)** | Copie physique | Batch | Toutes les sources, avec transformation légère |

**Le mirroring en détail**
- Il crée un item **Mirrored database** avec un **SQL analytics endpoint** en lecture seule.
- Le **calcul de réplication est gratuit**, et le stockage des répliques est **gratuit jusqu'à une limite** liée à la capacité (environ 1 To par CU).
- Il réplique **toutes les tables ou une sélection**, en continu, **sans ETL à écrire**.
- **Mirroring de métadonnées** (Azure Databricks Unity Catalog) : seuls les raccourcis sont créés, sans copie des données.

**Choisir** :
- « Analyser une base Azure SQL **en quasi temps réel**, **sans pipeline ETL** et sans impacter la source » → **Mirroring**.
- « Accéder à des fichiers Parquet dans S3 **sans les copier** » → **Shortcut**.
- « Copier une fois par jour en transformant légèrement » → **Copy activity / Copy job**.

---

## 5.4 Chargement complet ou incrémental

| | **Full load** (complet) | **Incremental load** (incrémental) |
|---|---|---|
| Principe | Tout recharger (*truncate and load* / overwrite) | Charger seulement ce qui est **nouveau ou modifié** |
| Avantages | Simple, toujours cohérent | Rapide, peu coûteux en CU, adapté aux gros volumes |
| Inconvénients | Lent et coûteux sur de gros volumes | Plus complexe : il faut gérer les suppressions et les mises à jour |
| Quand l'utiliser | Petites tables, dimensions de référence | Grosses tables de faits, sources avec colonne de date ou CDC |

### Les techniques incrémentales
1. **Watermark** (colonne de suivi, *high watermark*) :
```
1. Lookup : SELECT LastWatermark FROM etl.Watermark WHERE TableName = 'Orders'
2. Lookup : SELECT MAX(ModifiedDate) AS NewWatermark FROM src.Orders
3. Copy   : SELECT * FROM src.Orders WHERE ModifiedDate > '@{old}' AND ModifiedDate <= '@{new}'
4. Stored procedure : UPDATE etl.Watermark SET LastWatermark = '@{new}'
```
2. **CDC** (*Change Data Capture*) : la source fournit les insertions, mises à jour **et suppressions**. Le Copy job et le mirroring savent l'exploiter.
3. **Copy job en mode incrémental** : il gère lui-même le watermark (colonne de date ou de rowversion) **sans code**.
4. **Delta Change Data Feed** (CDF) : lire les changements d'une table Delta entre deux versions (`readChangeFeed`).
5. **Partition par date** : recharger seulement la partition du jour (*overwrite* dynamique d'une partition).

### Upsert : MERGE
Pour appliquer les insertions et mises à jour de la source, on utilise **MERGE** : en Spark avec `DeltaTable.merge` ou `MERGE INTO` (Ch.06), en T-SQL avec `MERGE` (Ch.07).

---

## 5.5 Préparer les données pour un modèle dimensionnel

### Le schéma en étoile (*star schema*)
```
        DimDate         DimProduct
             \            /
              FactSales ───── DimCustomer (SCD2)
             /
        DimStore
```
| Élément | Rôle |
|---|---|
| **Table de faits** | Mesures numériques (montant, quantité) + **clés étrangères** vers les dimensions. Grain = niveau de détail d'une ligne |
| **Dimension** | Contexte descriptif (qui, quoi, où, quand) |
| **Surrogate key** (clé de substitution) | Clé technique (entier) générée dans l'entrepôt, **indépendante de la clé métier** (*business key*). Indispensable pour le SCD2 |
| **Business key / natural key** | Identifiant d'origine (ex. `CustomerCode`) |

### Slowly Changing Dimensions (SCD)
| Type | Comportement | Implémentation |
|---|---|---|
| **Type 0** | Ne change jamais (valeur d'origine conservée) | Ignorer les modifications |
| **Type 1** | **Écraser** l'ancienne valeur, sans historique | `UPDATE` / MERGE `WHEN MATCHED THEN UPDATE` |
| **Type 2** | **Historiser** : nouvelle ligne à chaque changement | Colonnes `ValidFrom`, `ValidTo`, `IsCurrent`. Fermer l'ancienne ligne (`IsCurrent = 0`, `ValidTo = now`), puis insérer la nouvelle avec une **nouvelle surrogate key** |
| **Type 3** | Garder la valeur **précédente** dans une colonne | Colonnes `CurrentCity`, `PreviousCity` |

**SCD Type 2 en 2 étapes (pattern classique)** :
```sql
-- 1. Fermer les versions courantes qui ont changé
UPDATE d SET d.IsCurrent = 0, d.ValidTo = GETDATE()
FROM dbo.DimCustomer d JOIN stg.Customer s ON d.CustomerCode = s.CustomerCode
WHERE d.IsCurrent = 1 AND (d.City <> s.City OR d.Segment <> s.Segment);

-- 2. Insérer les nouvelles versions et les nouveaux clients
DECLARE @MaxKey INT = (SELECT COALESCE(MAX(CustomerKey), 0) FROM dbo.DimCustomer);
INSERT INTO dbo.DimCustomer (CustomerKey, CustomerCode, City, Segment, ValidFrom, ValidTo, IsCurrent)
SELECT @MaxKey + ROW_NUMBER() OVER (ORDER BY s.CustomerCode),   -- nouvelle surrogate key
       s.CustomerCode, s.City, s.Segment, GETDATE(), '9999-12-31', 1
FROM stg.Customer s
LEFT JOIN dbo.DimCustomer d ON d.CustomerCode = s.CustomerCode AND d.IsCurrent = 1
WHERE d.CustomerCode IS NULL;
```
(Le chargement des faits fait ensuite la jointure sur la **business key** avec `IsCurrent = 1`, ou sur la plage de dates, pour récupérer la bonne **surrogate key**.)

### Générer des surrogate keys
- Spark : `monotonically_increasing_id()` (unique mais **non consécutif**), `row_number()` sur une fenêtre + le max existant, ou une colonne d'identité Delta.
- Warehouse : `ROW_NUMBER()` + `MAX(key)` existant, ou une colonne **IDENTITY** (prise en charge récente dans le warehouse Fabric ; vérifier son statut).

---

## 5.6 Gérer les données problématiques

| Problème | Solutions |
|---|---|
| **Doublons** | Spark : `dropDuplicates(["key"])`, ou `row_number()` sur une fenêtre partitionnée par la clé et triée par date décroissante, puis on garde `rn = 1`. T-SQL : `ROW_NUMBER() OVER (PARTITION BY … ORDER BY …)`. Dataflow : *Remove duplicates* |
| **Données manquantes** (NULL) | `fillna` / `na.fill`, `COALESCE`, valeur par défaut, ligne « Unknown » dans la dimension (clé -1) |
| **Late-arriving data** (données en retard) | Faits arrivés **avant leur dimension** (*early-arriving fact* / *late-arriving dimension*) : on insère un **membre inféré** (*inferred member*) dans la dimension, avec la clé métier et des attributs « Unknown », qui sera complété plus tard. Faits en retard : on les recharge par fenêtre glissante (retraiter les N derniers jours) avec MERGE |
| **Dénormalisation** | Joindre les tables normalisées de la source pour produire des dimensions larges (ex. Produit + Catégorie + Sous-catégorie → DimProduct) |
| **Agrégation** | Pré-calculer des tables Gold (`groupBy().agg()`, `GROUP BY`, materialized views KQL) |

---

## 5.7 Charger des données de streaming

| Option | Description |
|---|---|
| **Eventstream → Eventhouse** | Ingestion temps réel, requêtes KQL en quelques secondes (Ch.10) |
| **Eventstream → Lakehouse** | Écriture de fichiers Delta en micro-batch (latence de l'ordre de la minute) |
| **Spark Structured Streaming** | Notebook ou Spark job definition qui lit Event Hubs / Kafka / fichiers et écrit en Delta, avec checkpoint |
| **Eventhouse + OneLake availability** | Les tables KQL sont **exposées en Delta dans OneLake**, donc lisibles par Spark, SQL et Power BI sans copie |

---

## 🎯 Pièges de l'examen

1. **« The team only knows T-SQL »** → Warehouse. **« Python / PySpark / ML »** → Lakehouse. **« Telemetry, IoT, logs, real-time »** → Eventhouse.
2. **Transactions multi-tables** : le Warehouse le permet, pas le Lakehouse.
3. Le **SQL analytics endpoint** est en lecture seule. On ne peut pas y faire de MERGE ni d'UPDATE.
4. **Mirroring ou shortcut** : une **base de données** opérationnelle (Azure SQL, Cosmos DB, Snowflake) va vers le mirroring. Des **fichiers** (ADLS, S3) vont vers un shortcut.
5. **SCD Type 2** exige une **surrogate key** et des colonnes de validité. Le Type 1 ne garde aucun historique.
6. **Copy job** : « incremental copy with **minimal development effort** ».
7. `monotonically_increasing_id()` garantit l'**unicité**, pas des valeurs **consécutives**.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Full load / incremental load / watermark | Chargement complet / incrémental / marqueur |
| Change Data Capture (CDC), Change Data Feed (CDF) | Capture des changements |
| Mirroring, open mirroring, landing zone | Mise en miroir, zone de dépôt |
| Star schema, fact table, dimension table, grain | Schéma en étoile, table de faits, dimension, granularité |
| Surrogate key / business (natural) key | Clé de substitution / clé métier |
| Slowly changing dimension (SCD) | Dimension à évolution lente |
| Late-arriving data, inferred member | Données en retard, membre inféré |
| Denormalize, aggregate, deduplicate | Dénormaliser, agréger, dédoublonner |

---

## 📄 FICHE SYNTHÈSE — Chapitre 05

| Besoin | Réponse |
|---|---|
| T-SQL complet, transactions multi-tables | Warehouse |
| Spark, fichiers non structurés, data science | Lakehouse |
| Télémétrie, logs, temps réel, KQL | Eventhouse |
| OLTP applicatif | SQL database in Fabric |
| Base Azure SQL / Cosmos / Snowflake en quasi temps réel, sans ETL | Mirroring |
| Fichiers externes sans copie | Shortcut |
| Copie incrémentale sans code | Copy job (mode incrémental) |
| Incrémental manuel | Watermark : Lookup → Copy filtré → mise à jour du watermark |
| Upsert | MERGE |
| Historiser les changements | SCD Type 2 (surrogate key, ValidFrom, ValidTo, IsCurrent) |
| Écraser les changements | SCD Type 1 |
| Fait sans dimension correspondante | Membre inféré ou ligne « Unknown » (-1) |
| Garder la dernière version d'un doublon | `row_number()` partitionné par la clé, trié par date décroissante, `rn = 1` |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Quel stockage pour des transactions multi-tables ? | Warehouse |
| 2 | Quel stockage pour des logs IoT interrogés en quelques secondes ? | Eventhouse |
| 3 | Le SQL endpoint d'un lakehouse accepte-t-il un UPDATE ? | Non (lecture seule) |
| 4 | Comment répliquer Azure SQL DB en continu, sans ETL ? | Mirroring |
| 5 | Qu'est-ce que l'open mirroring ? | Une source quelconque écrit des fichiers dans une landing zone, et Fabric les réplique en Delta |
| 6 | Les 3 étapes d'un chargement par watermark ? | Lire l'ancien watermark → copier les lignes plus récentes → mettre à jour le watermark |
| 7 | SCD Type 1 ? | Écrase la valeur, sans historique |
| 8 | SCD Type 2 ? | Nouvelle ligne par changement, avec dates de validité et indicateur IsCurrent |
| 9 | Pourquoi une surrogate key ? | Elle est indépendante de la source et permet plusieurs versions (SCD2) |
| 10 | Qu'est-ce qu'un membre inféré ? | Une ligne de dimension provisoire créée quand un fait arrive avant sa dimension |
| 11 | Couche Silver ? | Données nettoyées, dédoublonnées, conformes |
| 12 | Que fait la OneLake availability d'une Eventhouse ? | Elle expose les tables KQL en Delta dans OneLake |
| 13 | Spark peut-il écrire directement en Delta dans un Warehouse ? | Non : connecteur Spark pour le warehouse, ou passage par un lakehouse |
