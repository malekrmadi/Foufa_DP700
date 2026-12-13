# Banque de questions — Domaine 2 : Ingest and transform data

> Lot 1 — 27 questions (Ch.05 à Ch.10). Questions originales, rédigées dans le style de l'examen.

---

## Chapitre 05 — Stockage & patterns de chargement

### Q05-001
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D2
- **Compétence** : Choose an appropriate data store
- **Cours** : 05 §5.1

**Énoncé**
Your team only knows **T-SQL**. They need to load data with INSERT, UPDATE and MERGE statements and run **multi-table transactions**. Which item should you create?

- A. Lakehouse
- B. Warehouse
- C. Eventhouse
- D. Mirrored database

**Réponse** : B

**Justifications**
- **A ❌** Le SQL endpoint du lakehouse est **en lecture seule**. On y écrit avec Spark.
- **B ✅** Le Warehouse offre un **DML T-SQL complet** et des **transactions multi-tables**.
- **C ❌** L'Eventhouse est fait pour le KQL et le temps réel, pas pour des transactions T-SQL.
- **D ❌** Une base mirrorée est en **lecture seule** côté Fabric.

**À retenir** : T-SQL en écriture + transactions = Warehouse.

---

### Q05-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Implement mirroring
- **Cours** : 05 §5.3

**Énoncé**
You must analyze an operational **Azure SQL Database** in Fabric with **near real-time** latency. You must **not build ETL pipelines** and must minimize the impact on the source. What should you use?

- A. A shortcut to the Azure SQL Database
- B. Mirroring
- C. A Copy job scheduled every 5 minutes
- D. A Dataflow Gen2 with incremental refresh

**Réponse** : B

**Justifications**
- **A ❌** Les shortcuts pointent vers des **fichiers** (ADLS, S3, OneLake…), pas vers une base SQL.
- **B ✅** Le **mirroring** réplique en continu (CDC) vers OneLake en Delta, **sans ETL**, et son calcul de réplication est gratuit.
- **C ❌** Une copie toutes les 5 minutes n'est pas du quasi temps réel. Elle charge aussi davantage la source et doit être configurée.
- **D ❌** Ce serait un ETL planifié, avec plus de latence.

**À retenir** : base opérationnelle en quasi temps réel sans ETL = mirroring.

---

### Q05-003
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Prepare data for loading into a dimensional model
- **Cours** : 05 §5.5

**Énoncé**
The business wants to analyze historical sales **by the customer's city at the time of the sale**, even when customers move. Which approach should you implement for DimCustomer?

- A. SCD Type 1
- B. SCD Type 2
- C. SCD Type 0
- D. Overwrite the dimension daily

**Réponse** : B

**Justifications**
- **A ❌** Le Type 1 **écrase** l'ancienne ville : l'historique est perdu.
- **B ✅** Le Type 2 crée une **nouvelle ligne** (avec une nouvelle surrogate key) à chaque changement. Les ventes passées restent liées à l'ancienne version.
- **C ❌** Le Type 0 ne prend jamais en compte les changements.
- **D ❌** Écraser la dimension chaque jour revient à un Type 1 : l'historique est perdu.

**À retenir** : « at the time of » = historique = SCD Type 2.

---

### Q05-004
- **Type** : QCM
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Prepare data for loading into a dimensional model
- **Cours** : 05 §5.5

**Énoncé**
You implement DimProduct as an SCD Type 2 dimension in a warehouse. Which **three** columns or elements are required? (Select three.)

- A. A surrogate key independent of the source key
- B. Validity columns such as ValidFrom/ValidTo
- C. A current-row indicator (IsCurrent) or an open-ended ValidTo
- D. An enforced PRIMARY KEY constraint on the business key
- E. A PreviousValue column for each attribute

**Réponse** : A, B, C

**Justifications**
- **A ✅** Plusieurs versions d'un même produit ont la même clé métier : il faut une **surrogate key** pour distinguer chaque version.
- **B ✅** Les dates de validité indiquent **quand** chaque version était vraie.
- **C ✅** Un indicateur de ligne courante, ou un ValidTo ouvert (`9999-12-31`), permet de trouver la version actuelle.
- **D ❌** Dans un SCD2, la clé métier **se répète** : une PK sur cette colonne est impossible. Et les PK du warehouse sont de toute façon `NOT ENFORCED`.
- **E ❌** Une colonne « valeur précédente » caractérise le **SCD Type 3**.

**À retenir** : SCD2 = surrogate key + validité + indicateur de ligne courante.

---

### Q05-005
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Handle late-arriving data
- **Cours** : 05 §5.6

**Énoncé**
Sales transactions sometimes arrive **before** the corresponding customer exists in DimCustomer. The fact rows must be loaded immediately and linked to the correct customer once the customer data arrives. What should you do?

- A. Discard the fact rows until the customer exists.
- B. Insert an **inferred member** in DimCustomer with the business key and placeholder attributes, then update it when the customer data arrives.
- C. Load the fact rows with a NULL customer key permanently.
- D. Use SCD Type 3 on DimCustomer.

**Réponse** : B

**Justifications**
- **A ❌** Les faits doivent être chargés **immédiatement**.
- **B ✅** Le **membre inféré** fournit tout de suite une surrogate key. Il est complété quand la vraie donnée arrive, et les faits restent liés au bon client.
- **C ❌** Avec une clé NULL permanente, les faits ne seraient jamais rattachés au client.
- **D ❌** Le SCD Type 3 n'a aucun rapport avec les données en retard.

**À retenir** : fait avant dimension = membre inféré.

---

## Chapitre 06 — PySpark & Spark SQL

### Q06-001
- **Type** : CODE
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Handle duplicate data (PySpark)
- **Cours** : 06 §6.3

**Énoncé**
`df` contains several versions of each order (`OrderID`), with a `ModifiedDate` column. You must keep **only the latest version** of each order. Complete the code.

```python
w = Window.partitionBy("[ 1 ]").orderBy(F.col("ModifiedDate").[ 2 ]())
latest = df.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")
```
- [1] : A. `ModifiedDate` — B. `OrderID`
- [2] : C. `asc` — D. `desc`

**Réponse** : [1] = B, [2] = D

**Justifications**
- **[1] B ✅** On partitionne par la **clé** de l'entité (OrderID) : une fenêtre par commande. **A ❌** Partitionner par la date ne regrouperait pas les versions d'une même commande.
- **[2] D ✅** Avec un tri **décroissant**, la version la plus récente reçoit `rn = 1`. **C ❌** Un tri croissant garderait la plus **ancienne**.

**À retenir** : dernière version = partition par la clé + tri décroissant + rn = 1.

---

### Q06-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using PySpark
- **Cours** : 06 §6.1

**Énoncé**
A notebook writes a DataFrame with `df.write.format("delta").save("Files/silver/customers")`. Analysts cannot find the `customers` table in the SQL analytics endpoint. What should you change?

- A. Use `.mode("append")`.
- B. Use `.saveAsTable("customers")` (or write to `Tables/customers`).
- C. Use `.format("parquet")`.
- D. Grant ReadAll to the analysts.

**Réponse** : B

**Justifications**
- **A ❌** Le mode d'écriture ne change pas l'emplacement.
- **B ✅** Seules les tables Delta écrites dans **Tables/** (ou avec `saveAsTable`) sont des tables managées, visibles par le SQL endpoint.
- **C ❌** Du Parquet brut ne crée pas non plus de table, et on perdrait le format Delta.
- **D ❌** Ce n'est pas un problème de permission.

**À retenir** : Files/ = fichiers. Tables/ ou saveAsTable = table.

---

### Q06-003
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Full and incremental loads (MERGE)
- **Cours** : 06 §6.4

**Énoncé**
A `DeltaTable.merge()` operation fails with the error *"Cannot perform Merge as multiple source rows matched and attempted to modify the same target row"*. What should you do?

- A. Add `.whenNotMatchedBySourceDelete()`.
- B. Deduplicate the source DataFrame on the merge key before the merge.
- C. Run OPTIMIZE on the target table.
- D. Change the write mode to overwrite.

**Réponse** : B

**Justifications**
- **A ❌** Cette clause supprime les lignes cibles absentes de la source. Elle ne règle pas les doublons de la source.
- **B ✅** L'erreur vient de **doublons de clé dans la source**. Il faut dédoublonner avant le MERGE (par exemple avec `row_number`).
- **C ❌** OPTIMIZE compacte des fichiers et n'a aucun lien avec cette erreur.
- **D ❌** Passer en overwrite abandonnerait la logique d'upsert, sans corriger la qualité des données.

**À retenir** : MERGE en erreur « multiple source rows » = dédoublonner la source.

---

### Q06-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using PySpark
- **Cours** : 06 §6.2

**Énoncé**
You need to find the customers in `staging_customers` that **do not exist** in `dim_customer`, in order to insert them. Which join type should you use?

- A. inner
- B. left_semi
- C. left_anti
- D. full

**Réponse** : C

**Justifications**
- **A ❌** Un inner join ne renvoie que les clients qui existent **des deux côtés**.
- **B ❌** Un left_semi renvoie les clients de gauche qui **existent** à droite.
- **C ✅** Un **left_anti** renvoie les lignes de gauche **sans correspondance** à droite, c'est-à-dire les nouveaux clients.
- **D ❌** Un full join renvoie tout, et il faudrait ensuite filtrer.

**À retenir** : « n'existe pas dans » = left_anti.

---

### Q06-005
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using PySpark (semi-structured)
- **Cours** : 06 §6.2

**Énoncé**
Each JSON order record contains an array `items` with several products. You need **one row per product**. Which function should you use?

- A. `F.flatten()`
- B. `F.explode()`
- C. `F.collect_list()`
- D. `F.split()`

**Réponse** : B

**Justifications**
- **A ❌** `flatten` fusionne un tableau de tableaux en un seul tableau. On reste sur **une ligne**.
- **B ✅** `explode` crée **une ligne par élément** du tableau.
- **C ❌** `collect_list` fait l'inverse : il agrège des lignes en un tableau.
- **D ❌** `split` découpe une chaîne de caractères en tableau.

**À retenir** : tableau → lignes = explode.

---

## Chapitre 07 — T-SQL

### Q07-001
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Ingest data into a warehouse
- **Cours** : 07 §7.2

**Énoncé**
You need to load 500 Parquet files from ADLS Gen2 into a warehouse table **by using T-SQL**, with the **best performance**. Which statement should you use?

- A. `INSERT INTO … VALUES` in a loop
- B. `COPY INTO`
- C. `BULK INSERT`
- D. `OPENQUERY`

**Réponse** : B

**Justifications**
- **A ❌** Des INSERT ligne par ligne seraient très lents, et ils créent de petits fichiers (trickle inserts).
- **B ✅** **COPY INTO** est la méthode T-SQL à **haut débit** pour charger des fichiers depuis ADLS, Blob ou OneLake.
- **C ❌** BULK INSERT ne fait pas partie des méthodes prises en charge dans le warehouse Fabric.
- **D ❌** OPENQUERY sert aux linked servers, qui ne sont pas disponibles ici.

**À retenir** : fichiers → warehouse en T-SQL = COPY INTO.

---

### Q07-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using T-SQL (cross-database)
- **Cours** : 07 §7.2

**Énoncé**
Warehouse WH_Gold and Lakehouse LH_Silver are in the **same workspace**. You need to create `dbo.FactSales` in WH_Gold from `LH_Silver`'s `sales` table **without any copy tool**. What should you use?

- A. `CREATE TABLE dbo.FactSales AS SELECT … FROM LH_Silver.dbo.sales`
- B. A shortcut from WH_Gold to LH_Silver
- C. `INSERT INTO LH_Silver.dbo.sales …`
- D. A deployment pipeline

**Réponse** : A

**Justifications**
- **A ✅** Une requête **cross-database** (nom en 3 parties) combinée à un **CTAS** lit le lakehouse et écrit dans le warehouse.
- **B ❌** Le warehouse ne crée pas de shortcuts vers ses tables de cette façon, et ce n'est pas nécessaire ici.
- **C ❌** On ne peut pas écrire dans un lakehouse en T-SQL. Et le sens est inversé.
- **D ❌** Un deployment pipeline sert à promouvoir du contenu entre workspaces.

**À retenir** : lakehouse → warehouse dans le même workspace = CTAS cross-database.

---

### Q07-003
- **Type** : OUI-NON
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using T-SQL
- **Cours** : 07 §7.1, §7.4

**Énoncé**
For each statement, select Yes if true.
1. A PRIMARY KEY in a Fabric warehouse prevents duplicate key values from being inserted.
2. `CREATE TABLE dbo.T2 AS CLONE OF dbo.T1` copies the underlying Parquet files.
3. `SELECT … OPTION (FOR TIMESTAMP AS OF '…')` returns data as it was at a past point in time.

**Réponse** : Non, Non, Oui

**Justifications**
- **1 Non ❌** Les contraintes sont **NOT ENFORCED** : les doublons ne sont pas bloqués.
- **2 Non ❌** Le **zero-copy clone** ne copie pas les fichiers. Il partage les fichiers par les métadonnées.
- **3 Oui ✅** C'est la syntaxe du **time travel** dans le warehouse.

**À retenir** : PK non appliquée, clone sans copie, time travel par OPTION.

---

### Q07-004
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Full and incremental loads in a warehouse
- **Cours** : 07 §7.3

**Énoncé**
A stored procedure loads one day of sales into `dbo.FactSales`. If the pipeline is **re-run** for the same day, sales are duplicated. You need the load to be **idempotent**. What should you do?

- A. Add a PRIMARY KEY NOT ENFORCED to FactSales.
- B. Inside a transaction, delete the rows for the load date and then insert them.
- C. Use INSERT … VALUES instead of INSERT … SELECT.
- D. Enable result set caching.

**Réponse** : B

**Justifications**
- **A ❌** La contrainte n'est pas appliquée : elle n'empêche pas les doublons.
- **B ✅** Le pattern **delete + insert** de la partition, dans une transaction, rend le chargement **rejouable**. Un MERGE serait aussi une bonne réponse.
- **C ❌** Cela ne change rien au problème, et c'est plus lent.
- **D ❌** Le cache de résultats n'a aucun lien avec le chargement.

**À retenir** : idempotent = delete/insert de la partition, ou MERGE.

---

## Chapitre 08 — KQL & Eventhouse

### Q08-001
- **Type** : CODE
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using KQL
- **Cours** : 08 §8.2

**Énoncé**
Table `Telemetry` contains readings from thousands of devices. You need the **latest reading (all columns) for each device**. Complete the query.

```kql
Telemetry
| summarize [ 1 ](Timestamp, *) by DeviceId
```
- A. `max`
- B. `arg_max`
- C. `take_any`
- D. `top`

**Réponse** : B

**Justifications**
- **A ❌** `max(Timestamp)` renvoie seulement la date maximale, pas les autres colonnes de la ligne.
- **B ✅** `arg_max(Timestamp, *)` renvoie **la ligne entière** qui a le Timestamp maximal, pour chaque appareil.
- **C ❌** `take_any` renvoie une ligne **quelconque**, pas la plus récente.
- **D ❌** `top` est un opérateur de tabulation, pas une fonction d'agrégation de `summarize`.

**À retenir** : dernier état par entité = arg_max(Timestamp, *).

---

### Q08-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Transform data by using KQL (windowing)
- **Cours** : 08 §8.2

**Énoncé**
You need the **average temperature per building for each 15-minute interval** over the last day, with no overlap between intervals. Which query is correct?

- A. `Telemetry | where Timestamp > ago(1d) | summarize avg(Temperature) by Building, bin(Timestamp, 15m)`
- B. `Telemetry | where Timestamp > ago(15m) | summarize avg(Temperature) by Building`
- C. `Telemetry | extend avg(Temperature) by bin(Timestamp, 15m)`
- D. `Telemetry | project Building, avg(Temperature), bin(Timestamp, 1d)`

**Réponse** : A

**Justifications**
- **A ✅** Le filtre porte sur 1 jour, et `bin(Timestamp, 15m)` dans le `summarize` crée des fenêtres fixes (tumbling) de 15 minutes.
- **B ❌** Elle ne calcule qu'**une seule** moyenne, sur les 15 dernières minutes.
- **C ❌** `extend` n'agrège pas : la syntaxe est invalide.
- **D ❌** `project` n'agrège pas non plus. La syntaxe est invalide et l'intervalle est faux.

**À retenir** : intervalles fixes = summarize … by bin().

---

### Q08-003
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Process data by using KQL
- **Cours** : 08 §8.4, §8.5

**Énoncé**
Raw JSON events are ingested into table `RawEvents`. Each event must be **automatically parsed into typed columns** and stored in table `CleanEvents` **at ingestion time**, without a scheduled job. What should you create?

- A. A materialized view on RawEvents
- B. An update policy on CleanEvents using a function that parses RawEvents
- C. A KQL queryset scheduled every minute
- D. A retention policy on RawEvents

**Réponse** : B

**Justifications**
- **A ❌** Une materialized view sert à l'**agrégation** (summarize). Elle n'est pas conçue pour parser chaque ligne dans une table normale.
- **B ✅** L'**update policy** exécute la fonction **à chaque ingestion** dans RawEvents et écrit le résultat dans CleanEvents.
- **C ❌** Un queryset ne se planifie pas, et le scénario exclut tout job planifié.
- **D ❌** Une retention policy gère la suppression des données.

**À retenir** : transformer à l'ingestion = update policy.

---

### Q08-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Choose an appropriate data store / optimize eventhouse
- **Cours** : 08 §8.6

**Énoncé**
Users query the last 7 days of data in an Eventhouse table almost exclusively, but the data must be **kept for 2 years** for compliance. You need to keep queries fast and **optimize cost**. What should you configure?

- A. Retention 7 days, caching 2 years
- B. Retention 2 years, caching 7 days
- C. Retention 2 years, caching 2 years
- D. Retention 7 days, caching 7 days

**Réponse** : B

**Justifications**
- **A ❌** Les données seraient supprimées après 7 jours, ce qui viole l'obligation de conservation.
- **B ✅** La **rétention** à 2 ans couvre la conformité. Le **cache chaud** à 7 jours garde rapides les requêtes fréquentes, sans payer de cache pour les données froides.
- **C ❌** Fonctionnel, mais un cache chaud de 2 ans coûte cher et ne sert à rien ici.
- **D ❌** Les données seraient supprimées trop tôt.

**À retenir** : rétention = conservation. Cache = performance.

---

### Q08-005
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D2
- **Compétence** : Transform data by using KQL
- **Cours** : 08 §8.2

**Énoncé**
Which KQL operator **adds a calculated column** while keeping all existing columns?

- A. project
- B. extend
- C. summarize
- D. where

**Réponse** : B

**Justifications**
- **A ❌** `project` ne garde **que** les colonnes citées.
- **B ✅** `extend` **ajoute** une colonne et garde toutes les autres.
- **C ❌** `summarize` agrège, ce qui change la forme du résultat.
- **D ❌** `where` filtre des lignes.

**À retenir** : extend ajoute, project sélectionne.

---

## Chapitre 09 — Dataflows Gen2

### Q09-001
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Ingest data by using dataflows
- **Cours** : 09 §9.3

**Énoncé**
A Dataflow Gen2 must write its output to **Warehouse** WH1. The publish fails because of the destination configuration. What should you verify?

- A. That query folding is enabled
- B. That staging is enabled for the query
- C. That Fast Copy is required
- D. That the update method is Append

**Réponse** : B

**Justifications**
- **A ❌** Le query folding est une optimisation, pas un prérequis de destination.
- **B ✅** Écrire dans un **Warehouse** depuis un Dataflow Gen2 nécessite le **staging**.
- **C ❌** Fast Copy est facultatif.
- **D ❌** Replace et Append sont tous deux pris en charge.

**À retenir** : dataflow → warehouse = staging activé.

---

### Q09-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Choose between dataflows, notebooks, KQL and T-SQL
- **Cours** : 09 §9.6

**Énoncé**
Business analysts who are experts in **Power Query** must combine several **SharePoint Excel files**, clean them and load the result into a lakehouse daily. They do not write code. What should they use?

- A. A PySpark notebook
- B. A Dataflow Gen2
- C. A KQL update policy
- D. A T-SQL stored procedure

**Réponse** : B

**Justifications**
- **A ❌** Ces utilisateurs n'écrivent pas de code.
- **B ✅** Le **Dataflow Gen2** est low-code et basé sur Power Query, avec des connecteurs SharePoint et Excel.
- **C ❌** Le KQL sert pour l'Eventhouse.
- **D ❌** Une procédure T-SQL demande du code, et un warehouse.

**À retenir** : profils Power Query + sources SaaS = Dataflow Gen2.

---

### Q09-003
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Ingest data by using dataflows
- **Cours** : 09 §9.4

**Énoncé**
A Dataflow Gen2 must read from a **SQL Server hosted in the company's datacenter**. What is required?

- A. A VNet data gateway
- B. An on-premises data gateway
- C. A shortcut
- D. Mirroring

**Réponse** : B

**Justifications**
- **A ❌** Le VNet data gateway sert aux sources **Azure** dans un réseau virtuel, pas au datacenter local.
- **B ✅** L'**on-premises data gateway** donne accès aux sources sur site.
- **C ❌** Un shortcut ne pointe pas vers SQL Server.
- **D ❌** Le mirroring ne sert pas à lire une source depuis un dataflow.

**À retenir** : source sur site = on-premises data gateway.

---

## Chapitre 10 — Streaming

### Q10-001
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Create windowing functions
- **Cours** : 10 §10.4

**Énoncé**
You need to compute the **average speed over the last 10 minutes, updated every 2 minutes**. Which window type should you use?

- A. Tumbling
- B. Hopping
- C. Session
- D. Snapshot

**Réponse** : B

**Justifications**
- **A ❌** Une fenêtre tumbling ne se chevauche pas : il n'y a pas de mise à jour toutes les 2 minutes sur 10 minutes.
- **B ✅** Une fenêtre **hopping** a une taille de 10 minutes et un pas (*hop*) de 2 minutes. Les fenêtres se chevauchent.
- **C ❌** Une session est délimitée par l'**inactivité**.
- **D ❌** Un snapshot regroupe les événements de même horodatage.

**À retenir** : taille + pas = hopping.

---

### Q10-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Create windowing functions
- **Cours** : 10 §10.4

**Énoncé**
A website wants to group each user's clicks into **visits**: a visit ends after **30 minutes of inactivity**. Which window should you use?

- A. Tumbling
- B. Hopping
- C. Sliding
- D. Session

**Réponse** : D

**Justifications**
- **A ❌** Une fenêtre tumbling a une taille fixe, indépendante de l'activité.
- **B ❌** Une fenêtre hopping aussi.
- **C ❌** Une fenêtre sliding est déclenchée à chaque événement, sur une durée fixe.
- **D ✅** Une fenêtre **session** se ferme après un délai d'inactivité (timeout).

**À retenir** : inactivité = session.

---

### Q10-003
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Process data by using Spark structured streaming
- **Cours** : 10 §10.5

**Énoncé**
A Structured Streaming job that writes to a Delta table restarts after a failure and **reprocesses events that were already written**, which creates duplicates. What is the most likely cause?

- A. The output mode is append.
- B. No `checkpointLocation` was configured (or it was changed).
- C. The trigger is `processingTime="1 minute"`.
- D. V-Order is disabled.

**Réponse** : B

**Justifications**
- **A ❌** Le mode append est normal pour ce cas.
- **B ✅** Le **checkpoint** mémorise la progression (offsets). Sans lui, ou avec un nouveau chemin, la reprise ne sait pas où elle s'était arrêtée.
- **C ❌** Le trigger définit la fréquence des micro-batchs, pas la reprise.
- **D ❌** V-Order est une optimisation de lecture.

**À retenir** : exactly-once et reprise = checkpointLocation.

---

### Q10-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D2
- **Compétence** : Choose an appropriate streaming engine
- **Cours** : 10 §10.2, §10.6

**Énoncé**
When the temperature of **any** refrigerator exceeds 8 °C for 10 minutes, the facility team must automatically receive a **Teams message**. The data already flows through an eventstream. What should you use?

- A. A Real-Time Dashboard
- B. Activator
- C. A KQL materialized view
- D. A Spark job definition

**Réponse** : B

**Justifications**
- **A ❌** Un dashboard **affiche** les données, mais n'agit pas.
- **B ✅** **Activator** évalue des règles par objet (chaque frigo) et déclenche des **actions** (Teams, e-mail, pipeline).
- **C ❌** Une materialized view pré-agrège, mais n'envoie rien.
- **D ❌** Ce serait possible en code, mais trop complexe face à une solution native et sans code.

**À retenir** : condition → action = Activator.

---

### Q10-005
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D2
- **Compétence** : Process data by using Spark structured streaming
- **Cours** : 10 §10.5

**Énoncé**
Files land continuously in a folder, but the business only needs the Delta table refreshed **once per hour**. You want to reuse your streaming code while **not keeping a cluster running** between runs. Which trigger should you use in a scheduled job?

- A. `trigger(processingTime="1 hour")`
- B. `trigger(availableNow=True)`
- C. `trigger(continuous="1 second")`
- D. No trigger

**Réponse** : B

**Justifications**
- **A ❌** La session reste active en permanence, et consomme des CU entre les micro-batchs.
- **B ✅** `availableNow` traite **toutes les données disponibles puis s'arrête**. On le combine avec une planification horaire.
- **C ❌** Le mode continu tourne sans arrêt, ce qui est le contraire de l'objectif.
- **D ❌** Sans trigger, la requête lance des micro-batchs en continu.

**À retenir** : streaming planifié économique = availableNow.
