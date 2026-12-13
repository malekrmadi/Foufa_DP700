# Banque de questions — Domaine 2 — Lot 2

> 30 questions (Ch.05 à Ch.10). Questions originales, rédigées dans le style de l'examen.

---

### Q05-006
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D2
- **Compétence** : Choose an appropriate data store
- **Cours** : 05 §5.1

**Énoncé**
Millions of IoT sensor events per minute must be stored and queried **within seconds** for time-series analysis. Which data store should you choose?

- A. Warehouse
- B. Lakehouse
- C. Eventhouse
- D. SQL database in Fabric

**Réponse** : C

**Justifications**
- **A ❌** Le warehouse est fait pour le batch et le T-SQL analytique, pas pour l'ingestion temps réel.
- **B ❌** Le lakehouse fonctionne en micro-batch. Sa latence et ses requêtes de séries temporelles sont moins adaptées.
- **C ✅** L'**Eventhouse** (KQL) est optimisée pour la télémétrie et les séries temporelles en temps réel.
- **D ❌** La SQL database est faite pour l'OLTP applicatif.

**À retenir** : télémétrie temps réel = Eventhouse.

---

### Q05-007
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Choose an appropriate data store
- **Cours** : 05 §5.1

**Énoncé**
Data scientists need to store **images, PDF documents and semi-structured JSON** alongside curated tables, and process everything with PySpark. Which item should you use?

- A. Warehouse
- B. Lakehouse
- C. Eventhouse
- D. Mirrored database

**Réponse** : B

**Justifications**
- **A ❌** Le warehouse ne stocke que des données **structurées**.
- **B ✅** Le **lakehouse** combine des fichiers de tous formats (Files/) et des tables Delta (Tables/), et c'est l'environnement naturel de Spark.
- **C ❌** L'Eventhouse est faite pour les événements et les logs.
- **D ❌** Une base mirrorée est une réplique en lecture seule d'une base existante.

**À retenir** : non structuré + Spark = lakehouse.

---

### Q05-008
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Implement mirroring
- **Cours** : 05 §5.3

**Énoncé**
A proprietary application can export its changes as **Parquet files**, but no native mirroring connector exists for its database. You want Fabric to maintain a replicated Delta table automatically. What should you use?

- A. A shortcut to the application database
- B. Open mirroring (landing zone)
- C. Snowflake mirroring
- D. A KQL update policy

**Réponse** : B

**Justifications**
- **A ❌** Un shortcut ne se connecte pas à une base propriétaire.
- **B ✅** Avec l'**open mirroring**, n'importe quelle source écrit des fichiers de changements dans la **landing zone**, et Fabric les applique en Delta.
- **C ❌** Le mirroring Snowflake est réservé à Snowflake.
- **D ❌** Une update policy fonctionne dans une Eventhouse.

**À retenir** : source sans connecteur = open mirroring.

---

### Q05-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Full and incremental loads
- **Cours** : 05 §5.4

**Énoncé**
A source table has no reliable modified-date column, but the source database supports **Change Data Capture**. You must load inserts, updates **and deletes** incrementally. What should you rely on?

- A. A watermark on the primary key
- B. CDC from the source (for example with a Copy job or mirroring)
- C. A full reload every hour
- D. A Get Metadata activity

**Réponse** : B

**Justifications**
- **A ❌** Un watermark sur la clé ne détecte ni les mises à jour ni les suppressions.
- **B ✅** Le **CDC** fournit les insertions, les mises à jour **et les suppressions**.
- **C ❌** Un rechargement complet est coûteux. Ce n'est pas du chargement incrémental.
- **D ❌** Get Metadata lit des métadonnées de fichiers.

**À retenir** : suppressions à capter = CDC.

---

### Q05-010
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D2
- **Compétence** : Prepare data for a dimensional model
- **Cours** : 05 §5.5

**Énoncé**
In a star schema, which table contains the **numeric measures** such as Amount and Quantity?

- A. Dimension table
- B. Fact table
- C. Bridge table
- D. Staging table

**Réponse** : B

**Justifications**
- **A ❌** Une dimension contient des attributs descriptifs.
- **B ✅** La **table de faits** contient les mesures et les clés étrangères vers les dimensions.
- **C ❌** Une table de pont gère les relations plusieurs-à-plusieurs.
- **D ❌** Une table de staging sert de zone temporaire de chargement.

**À retenir** : mesures = table de faits.

---

### Q05-011
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Medallion architecture
- **Cours** : 05 §5.1

**Énoncé**
In a medallion architecture, in which layer should data be **cleansed, deduplicated and conformed**, but not yet modeled for business reporting?

- A. Bronze
- B. Silver
- C. Gold
- D. Landing

**Réponse** : B

**Justifications**
- **A ❌** La couche Bronze contient les données brutes, telles que reçues.
- **B ✅** La couche **Silver** contient les données nettoyées, dédoublonnées et conformes.
- **C ❌** La couche Gold contient le modèle métier et les agrégats.
- **D ❌** « Landing » n'est pas une couche medallion au sens strict (c'est un dépôt en amont de Bronze).

**À retenir** : nettoyé et conforme = Silver.

---

### Q06-006
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using PySpark
- **Cours** : 06 §6.1

**Énoncé**
New source files contain an **additional column** `Channel`. Your append to the Delta table `silver_sales` fails with a schema mismatch error. You want to **add the new column** to the table. What should you use?

- A. `.option("mergeSchema", "true")`
- B. `.option("overwriteSchema", "true")` with append mode
- C. `.mode("ignore")`
- D. `inferSchema = true`

**Réponse** : A

**Justifications**
- **A ✅** **mergeSchema** ajoute les nouvelles colonnes au schéma de la table pendant l'append.
- **B ❌** overwriteSchema s'utilise avec le mode **overwrite**, et remplace tout le schéma.
- **C ❌** Le mode ignore n'écrit rien si la table existe déjà.
- **D ❌** inferSchema concerne la lecture des fichiers, pas l'écriture Delta.

**À retenir** : nouvelle colonne en append = mergeSchema.

---

### Q06-007
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Handle missing data
- **Cours** : 06 §6.3

**Énoncé**
You must replace NULL values in `Country` with `"Unknown"` and in `Quantity` with `0`, in one step. Which code is correct?

- A. `df.na.fill({"Country": "Unknown", "Quantity": 0})`
- B. `df.dropna()`
- C. `df.na.drop(subset=["Country", "Quantity"])`
- D. `df.fillna("Unknown")`

**Réponse** : A

**Justifications**
- **A ✅** `na.fill` (ou `fillna`) accepte un **dictionnaire** colonne → valeur.
- **B ❌** `dropna` **supprime** les lignes au lieu de les compléter.
- **C ❌** Ce code supprime aussi des lignes.
- **D ❌** Il ne remplit que les colonnes de type chaîne avec « Unknown », et Quantity n'aurait pas 0.

**À retenir** : remplacer des NULL par colonne = na.fill({…}).

---

### Q06-008
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Transform data by using PySpark
- **Cours** : 06 §6.6

**Énoncé**
A bad job overwrote table `silver_customers` 2 hours ago. You need to **restore** the table to its previous state. Data files have not been vacuumed. What should you run?

- A. `VACUUM silver_customers RETAIN 0 HOURS`
- B. `DESCRIBE HISTORY silver_customers` to find the version, then `RESTORE TABLE silver_customers TO VERSION AS OF <n>`
- C. `OPTIMIZE silver_customers`
- D. Recreate the table from the SQL analytics endpoint

**Réponse** : B

**Justifications**
- **A ❌** Ce VACUUM supprimerait justement les anciennes versions : la restauration deviendrait impossible.
- **B ✅** **DESCRIBE HISTORY** donne la version voulue, et **RESTORE** y revient.
- **C ❌** OPTIMIZE compacte les fichiers.
- **D ❌** Le SQL endpoint est en lecture seule.

**À retenir** : revenir en arrière = DESCRIBE HISTORY + RESTORE.

---

### Q06-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Group and aggregate data
- **Cours** : 06 §6.2

**Énoncé**
Which PySpark code returns the **total amount and number of orders per customer**?

- A. `df.groupBy("CustomerID").agg(F.sum("Amount").alias("Total"), F.count("*").alias("Orders"))`
- B. `df.select(F.sum("Amount"), "CustomerID")`
- C. `df.withColumn("Total", F.sum("Amount"))`
- D. `df.orderBy("CustomerID").sum("Amount")`

**Réponse** : A

**Justifications**
- **A ✅** C'est un `groupBy` suivi de `agg`, avec plusieurs agrégats nommés.
- **B ❌** Mélanger un agrégat et une colonne sans `groupBy` provoque une erreur.
- **C ❌** `withColumn` avec un agrégat seul, hors fenêtre, n'est pas valide.
- **D ❌** `orderBy` ne regroupe pas les lignes.

**À retenir** : agrégats par groupe = groupBy().agg().

---

### Q06-010
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using Spark SQL
- **Cours** : 06 §6.5

**Énoncé**
A data engineer built DataFrame `df_orders` in PySpark and wants a colleague to query it with `%%sql` **in the same notebook session**. What should they do?

- A. `df_orders.createOrReplaceTempView("v_orders")`
- B. `df_orders.write.saveAsTable("v_orders")`
- C. `spark.catalog.dropTempView("v_orders")`
- D. `df_orders.cache()`

**Réponse** : A

**Justifications**
- **A ✅** Une **vue temporaire** rend le DataFrame interrogeable en SQL dans la session, sans rien écrire.
- **B ❌** Cela fonctionne, mais écrit une table persistante, ce qui n'est pas nécessaire ici.
- **C ❌** Ce code supprime une vue.
- **D ❌** Le cache ne rend pas le DataFrame accessible en SQL.

**À retenir** : DataFrame → SQL = createOrReplaceTempView.

---

### Q06-011
- **Type** : OUI-NON
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Delta Lake operations
- **Cours** : 06 §6.4, §6.6

**Énoncé**
For each statement, select Yes if true.
1. `whenNotMatchedBySourceDelete()` removes target rows that no longer exist in the source.
2. Writing with `mode("append")` twice for the same input creates duplicate rows.
3. Time travel remains possible indefinitely, even after VACUUM.

**Réponse** : Oui, Oui, Non

**Justifications**
- **1 Oui ✅** C'est l'équivalent de `WHEN NOT MATCHED BY SOURCE THEN DELETE`.
- **2 Oui ✅** Un append n'est pas idempotent : relancé, il ajoute les mêmes lignes une deuxième fois.
- **3 Non ❌** VACUUM supprime les anciens fichiers : on ne peut plus remonter au-delà de la rétention.

**À retenir** : append non idempotent, et VACUUM limite le time travel.

---

### Q07-005
- **Type** : CODE
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Ingest data by using T-SQL
- **Cours** : 07 §7.2

**Énoncé**
A CSV file has a header row. Complete the COPY INTO option so that the header is **skipped**.

```sql
COPY INTO dbo.StgCustomers
FROM 'https://contoso.blob.core.windows.net/raw/customers.csv'
WITH (FILE_TYPE = 'CSV', [ 1 ]);
```
- A. `FIRSTROW = 2`
- B. `HEADER = TRUE`
- C. `SKIPROWS = 1`
- D. `MAXERRORS = 1`

**Réponse** : A

**Justifications**
- **A ✅** `FIRSTROW = 2` commence la lecture à la 2ᵉ ligne.
- **B ❌** `HEADER` n'est pas une option de COPY INTO.
- **C ❌** `SKIPROWS` n'existe pas dans cette syntaxe.
- **D ❌** `MAXERRORS` tolère des erreurs, mais n'ignore pas l'en-tête.

**À retenir** : sauter l'en-tête = FIRSTROW = 2.

---

### Q07-006
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Warehouse features
- **Cours** : 07 §7.4

**Énoncé**
Testers need an **instant copy** of the 2 TB table `dbo.FactSales` to test a transformation, **without doubling storage**. What should you use?

- A. `SELECT * INTO dbo.FactSales_Test FROM dbo.FactSales`
- B. `CREATE TABLE dbo.FactSales_Test AS CLONE OF dbo.FactSales`
- C. A Copy activity
- D. A deployment pipeline

**Réponse** : B

**Justifications**
- **A ❌** SELECT INTO copie physiquement 2 To : c'est lent, et le stockage double.
- **B ✅** Le **zero-copy clone** est instantané et partage les fichiers existants.
- **C ❌** Une Copy activity fait une copie physique.
- **D ❌** Un deployment pipeline déploie des items, pas des données.

**À retenir** : copie instantanée sans stockage = CLONE OF.

---

### Q07-007
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Warehouse features
- **Cours** : 07 §7.4

**Énoncé**
Power BI reports must keep showing a **consistent, frozen state** of the warehouse while a long nightly ETL updates many tables. What should you use?

- A. A warehouse snapshot that reports read from
- B. Result set caching
- C. A restore point
- D. A deployment rule

**Réponse** : A

**Justifications**
- **A ✅** Un **warehouse snapshot** offre une vue figée, en lecture seule. Les rapports restent cohérents pendant l'ETL.
- **B ❌** Le cache de résultats ne garantit aucune cohérence de point dans le temps.
- **C ❌** Un restore point sert à **restaurer** le warehouse, pas à exposer un état figé aux rapports.
- **D ❌** Une deployment rule n'a aucun lien avec ce besoin.

**À retenir** : état figé pour les rapports = warehouse snapshot.

---

### Q07-008
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using T-SQL
- **Cours** : 07 §7.3

**Énoncé**
A staging column `Amount` is a varchar that sometimes contains invalid text such as `"N/A"`. You want invalid values to become **NULL instead of failing** the load. Which function should you use?

- A. `CAST(Amount AS DECIMAL(18,2))`
- B. `TRY_CAST(Amount AS DECIMAL(18,2))`
- C. `CONVERT(DECIMAL(18,2), Amount)`
- D. `ISNULL(Amount, 0)`

**Réponse** : B

**Justifications**
- **A ❌** CAST provoque une **erreur** sur « N/A ».
- **B ✅** **TRY_CAST** renvoie NULL quand la conversion échoue.
- **C ❌** CONVERT échoue de la même manière.
- **D ❌** ISNULL remplace les NULL, mais ne convertit rien.

**À retenir** : conversion tolérante = TRY_CAST.

---

### Q07-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using T-SQL
- **Cours** : 07 §7.5

**Énoncé**
A Spark job created a new table in Lakehouse LH1, but it does **not yet appear** in the SQL analytics endpoint. What should you do?

- A. Recreate the table in T-SQL.
- B. Refresh (sync) the SQL analytics endpoint metadata.
- C. Grant ReadAll.
- D. Run VACUUM.

**Réponse** : B

**Justifications**
- **A ❌** On ne peut pas créer de table dans le SQL endpoint.
- **B ✅** Les métadonnées se synchronisent avec un **léger délai**. Une **actualisation** force la synchronisation.
- **C ❌** Ce n'est pas un problème de permission.
- **D ❌** VACUUM n'a aucun lien avec ce problème.

**À retenir** : table Spark invisible en SQL = actualiser ou synchroniser les métadonnées.

---

### Q08-006
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using KQL
- **Cours** : 08 §8.2

**Énoncé**
You want the **10 devices with the highest maximum temperature**, sorted. Which query is correct?

- A. `Telemetry | summarize MaxT = max(Temperature) by DeviceId | top 10 by MaxT desc`
- B. `Telemetry | take 10 | summarize max(Temperature) by DeviceId`
- C. `Telemetry | top 10 by DeviceId`
- D. `Telemetry | summarize max(Temperature) | take 10`

**Réponse** : A

**Justifications**
- **A ✅** La requête agrège par appareil, puis garde les 10 premiers **triés** avec `top`.
- **B ❌** `take 10` prend 10 lignes **au hasard** avant l'agrégation.
- **C ❌** Le tri porte sur l'identifiant, et il n'y a pas d'agrégation.
- **D ❌** La requête calcule un seul maximum global, sans `by`.

**À retenir** : top N trié = summarize puis top N by.

---

### Q08-007
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using KQL
- **Cours** : 08 §8.2

**Énoncé**
You need the number of **distinct users** per day in table `Logins`. Which aggregation should you use?

- A. `count()`
- B. `dcount(UserId)`
- C. `sum(UserId)`
- D. `make_list(UserId)`

**Réponse** : B

**Justifications**
- **A ❌** `count()` compte les lignes, doublons compris.
- **B ✅** `dcount()` compte les valeurs **distinctes**.
- **C ❌** Additionner des identifiants n'a pas de sens.
- **D ❌** `make_list` construit un tableau.

**À retenir** : distinct = dcount.

---

### Q08-008
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Process data by using KQL
- **Cours** : 08 §8.5

**Énoncé**
A Real-Time Dashboard tile computes **hourly averages per device** over 90 days every 30 seconds, and the query is expensive. You want this aggregate to be **maintained incrementally** as data arrives. What should you create?

- A. An update policy
- B. A materialized view
- C. A stored function
- D. A caching policy of 90 days

**Réponse** : B

**Justifications**
- **A ❌** Une update policy transforme chaque lot ingéré, mais ne maintient pas d'agrégat incrémental.
- **B ✅** La **materialized view** maintient l'agrégat de façon incrémentale. La requête du dashboard devient très légère.
- **C ❌** Une fonction stockée réutilise du code, mais recalcule tout à chaque appel.
- **D ❌** Un cache plus long accélère la lecture, mais l'agrégation est toujours recalculée.

**À retenir** : agrégat incrémental = materialized view.

---

### Q08-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using KQL
- **Cours** : 08 §8.2

**Énoncé**
Column `Body` contains a JSON string such as `{"device":"D1","temp":21.5}`. Which KQL extracts the temperature as a number?

- A. `| extend Temp = todouble(parse_json(Body).temp)`
- B. `| project Temp = Body.temp`
- C. `| extend Temp = tostring(Body)`
- D. `| mv-expand Body`

**Réponse** : A

**Justifications**
- **A ✅** `parse_json` transforme la chaîne en objet dynamique, et `todouble` convertit la valeur en nombre.
- **B ❌** Body est une chaîne : il faut d'abord la parser.
- **C ❌** Ce code renvoie la chaîne entière.
- **D ❌** `mv-expand` éclate un tableau.

**À retenir** : JSON en chaîne = parse_json + conversion de type.

---

### Q08-010
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Choose an appropriate data store (OneLake availability)
- **Cours** : 08 §8.1

**Énoncé**
Data scientists want to read Eventhouse tables **from Spark notebooks** without exporting or copying the data. What should you enable?

- A. OneLake availability on the KQL database or tables
- B. A Copy activity every hour
- C. A Real-Time Dashboard
- D. A KQL queryset

**Réponse** : A

**Justifications**
- **A ✅** La **OneLake availability** expose les tables KQL en Delta dans OneLake. Spark peut les lire, ou un shortcut peut y pointer.
- **B ❌** Cela crée une copie, avec de la latence.
- **C ❌** Un dashboard sert à visualiser.
- **D ❌** Un queryset sert à enregistrer des requêtes KQL.

**À retenir** : KQL → Spark sans copie = OneLake availability.

---

### Q09-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Optimize dataflows
- **Cours** : 09 §9.3

**Énoncé**
A Dataflow Gen2 reads a large SQL table, filters it and removes columns, but the refresh is slow. The indicators show that the steps are **not folded**. What should you do first?

- A. Move the filter and column-removal steps to the beginning, before steps that break folding.
- B. Disable staging.
- C. Change the destination to Append.
- D. Add a custom M function at the start.

**Réponse** : A

**Justifications**
- **A ✅** Placer les étapes qui foldent **en premier** permet à la source SQL de filtrer elle-même : beaucoup moins de données sont transférées.
- **B ❌** Désactiver le staging ne règle pas le folding.
- **C ❌** La méthode de mise à jour ne change pas la lecture.
- **D ❌** Les fonctions M personnalisées **cassent** souvent le folding.

**À retenir** : folding = étapes simples au début.

---

### Q09-005
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Ingest data by using dataflows
- **Cours** : 09 §9.2

**Énoncé**
A Dataflow Gen2 loads a daily **full extract** of a reference table into a lakehouse. After each refresh, the table must contain **only the latest extract**. Which update method should you choose?

- A. Append
- B. Replace
- C. Merge
- D. Incremental refresh with Append

**Réponse** : B

**Justifications**
- **A ❌** Append ajouterait l'extrait chaque jour, ce qui crée des doublons.
- **B ✅** **Replace** remplace le contenu de la table à chaque actualisation.
- **C ❌** Merge n'est pas une méthode de mise à jour standard d'une destination de dataflow.
- **D ❌** C'est inutile pour un extrait complet, et cela crée aussi des doublons.

**À retenir** : extrait complet = Replace.

---

### Q09-006
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Ingest data by using dataflows
- **Cours** : 09 §9.3

**Énoncé**
A Dataflow Gen2 ingests **hundreds of GB** from ADLS Gen2 with only simple transformations (column selection, type changes). You want the dataflow to use the **pipeline copy engine** for better throughput. What should you enable?

- A. Query folding
- B. Fast Copy
- C. Staging disabled
- D. A VNet data gateway

**Réponse** : B

**Justifications**
- **A ❌** Le folding n'existe pas pour des fichiers ADLS (pas de moteur de requête à la source).
- **B ✅** **Fast Copy** utilise le moteur de copie des pipelines pour les gros volumes.
- **C ❌** Désactiver le staging n'active pas ce moteur.
- **D ❌** La gateway gère la connectivité, pas le débit.

**À retenir** : gros volume + transformations simples = Fast Copy.

---

### Q10-006
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D2
- **Compétence** : Create windowing functions
- **Cours** : 10 §10.4

**Énoncé**
You need the **number of orders every 5 minutes**, with each order counted in exactly **one** window. Which window type should you use?

- A. Tumbling
- B. Hopping
- C. Sliding
- D. Session

**Réponse** : A

**Justifications**
- **A ✅** Les fenêtres **tumbling** sont fixes, contiguës et sans chevauchement : chaque événement est dans une seule fenêtre.
- **B ❌** Les fenêtres hopping se chevauchent.
- **C ❌** Les fenêtres sliding se chevauchent aussi.
- **D ❌** Une session dépend de l'inactivité.

**À retenir** : une seule fenêtre par événement = tumbling.

---

### Q10-007
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Process data by using eventstreams
- **Cours** : 10 §10.3

**Énoncé**
A custom application must **send events directly** to an eventstream. Which source should you add?

- A. Sample data
- B. Custom endpoint
- C. Azure Blob Storage events
- D. Fabric workspace item events

**Réponse** : B

**Justifications**
- **A ❌** Les données d'exemple servent aux tests.
- **B ✅** Le **Custom endpoint** fournit un point d'entrée (compatible Event Hubs, Kafka ou AMQP) pour vos applications.
- **C ❌** Cette source capte des événements de stockage, pas les données de l'application.
- **D ❌** Cette source capte des événements sur les items Fabric.

**À retenir** : application → eventstream = custom endpoint.

---

### Q10-008
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Process data by using Spark structured streaming
- **Cours** : 10 §10.5

**Énoncé**
A streaming aggregation in Spark must tolerate events that arrive **up to 15 minutes late**, and its state must not grow indefinitely. What should you add?

- A. `.withWatermark("EventTime", "15 minutes")`
- B. `.trigger(availableNow=True)`
- C. `.outputMode("complete")`
- D. `.option("checkpointLocation", ...)` only

**Réponse** : A

**Justifications**
- **A ✅** Le **watermark** définit le retard toléré. Au-delà, l'état ancien est purgé.
- **B ❌** Le trigger gère la fréquence d'exécution, pas les retards.
- **C ❌** Le mode complete conserve **tout** l'état.
- **D ❌** Le checkpoint est nécessaire, mais il ne gère pas les données en retard.

**À retenir** : données en retard en streaming Spark = withWatermark.

---

### Q10-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Choose between native storage, followed storage or shortcuts
- **Cours** : 10 §10.2

**Énoncé**
Your company already has a large **Azure Data Explorer** database. Fabric users must query it in KQL **without copying** the data. What should you use?

- A. Native ingestion into an Eventhouse
- B. A followed (follower) database in the Eventhouse
- C. A Copy job
- D. Mirroring

**Réponse** : B

**Justifications**
- **A ❌** L'ingestion native **copie** les données.
- **B ✅** Le **followed storage** (database follower ou shortcut) permet de lire la base ADX en lecture seule, sans copie.
- **C ❌** Un Copy job crée une copie.
- **D ❌** Le mirroring n'est pas l'option prévue pour ADX.

**À retenir** : base ADX existante sans copie = follower.

---

### Q10-010
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Process data by using eventstreams
- **Cours** : 10 §10.3

**Énoncé**
Several teams need the **same filtered and enriched stream** as input for their own destinations. You want to define the transformation once and make the result **discoverable in the Real-Time hub**. What should you create?

- A. A derived stream
- B. A KQL queryset
- C. A lakehouse table
- D. A Real-Time Dashboard

**Réponse** : A

**Justifications**
- **A ✅** Un **derived stream** est un nouveau flux transformé, réutilisable et visible dans le Real-Time hub.
- **B ❌** Un queryset enregistre des requêtes, pas des flux.
- **C ❌** Une table est stockée, ce n'est pas un flux.
- **D ❌** Un dashboard sert à visualiser.

**À retenir** : flux transformé réutilisable = derived stream.
