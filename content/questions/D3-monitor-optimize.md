# Banque de questions — Domaine 3 : Monitor and optimize an analytics solution

> Lot 1 — 16 questions (Ch.11 et Ch.12). Questions originales, rédigées dans le style de l'examen.

---

## Chapitre 11 — Monitoring & erreurs

### Q11-001
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D3
- **Compétence** : Monitor data ingestion and transformation
- **Cours** : 11 §11.1

**Énoncé**
You need a single place to view the **run history and status** of pipelines, notebooks and Dataflow Gen2 refreshes across the workspaces you can access. What should you use?

- A. Capacity Metrics app
- B. Monitor hub
- C. Lineage view
- D. Admin portal

**Réponse** : B

**Justifications**
- **A ❌** Capacity Metrics montre la **consommation de CU**, pas le statut détaillé des exécutions.
- **B ✅** Le **Monitor hub** centralise l'historique et le statut des exécutions.
- **C ❌** La lineage view montre les **dépendances** entre items.
- **D ❌** Le portail d'administration sert aux paramètres du tenant.

**À retenir** : statut des exécutions = Monitor hub.

---

### Q11-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Monitor capacity / identify errors
- **Cours** : 11 §11.1

**Énoncé**
Users report that Power BI reports and SQL queries are **rejected** during the afternoon, while background jobs still run. Which tool identifies **which items consume the most capacity units**?

- A. Monitor hub
- B. Microsoft Fabric Capacity Metrics app
- C. Query insights
- D. Spark History Server

**Réponse** : B

**Justifications**
- **A ❌** Le Monitor hub n'affiche pas la consommation de CU par item.
- **B ✅** **Capacity Metrics** montre les CU par item et par opération, et le **throttling** (ici le palier *interactive rejection*).
- **C ❌** Query insights concerne uniquement les requêtes SQL d'un warehouse.
- **D ❌** Le Spark History Server ne couvre que les applications Spark.

**À retenir** : CU et throttling = Capacity Metrics.

---

### Q11-003
- **Type** : ORDRE
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Monitor capacity (throttling)
- **Cours** : 11 §11.1

**Énoncé**
As capacity overuse grows, Fabric applies throttling stages. Arrange them in order, from the **least** to the **most** severe.

- A. Background rejection
- B. Interactive delay
- C. Overage protection (no impact)
- D. Interactive rejection

**Réponse** : C → B → D → A

**Justifications**
- **C** Jusqu'à 10 minutes de dépassement : aucune conséquence.
- **B** De 10 à 60 minutes : les requêtes interactives sont **retardées**.
- **D** De 60 minutes à 24 h : les requêtes interactives sont **rejetées**.
- **A** Au-delà de 24 h : les jobs en arrière-plan sont **aussi** rejetés.

**À retenir** : protection → retard → rejet interactif → rejet background.

---

### Q11-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Identify and resolve notebook errors
- **Cours** : 11 §11.3

**Énoncé**
A notebook fails with an **OutOfMemory error on the driver**. The code ends with `pdf = df.toPandas()` on a 200-million-row DataFrame. What is the best fix?

- A. Increase the number of executors.
- B. Avoid bringing the full dataset to the driver; write the result to a Delta table or aggregate it first.
- C. Enable V-Order.
- D. Use `df.cache()` before `toPandas()`.

**Réponse** : B

**Justifications**
- **A ❌** `toPandas()` rassemble tout sur le **driver** : ajouter des executors n'y change rien.
- **B ✅** Il faut éviter `collect()` et `toPandas()` sur de gros volumes, et garder le traitement distribué.
- **C ❌** V-Order n'a aucun lien avec la mémoire du driver.
- **D ❌** Mettre en cache ne réduit pas la quantité de données envoyée au driver.

**À retenir** : OOM driver = collect() / toPandas() sur un gros volume.

---

### Q11-005
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Identify and resolve pipeline errors
- **Cours** : 11 §11.3

**Énoncé**
A Copy activity that reads from a REST API fails **occasionally** with HTTP 429 or timeout errors. A manual re-run always succeeds. What should you configure?

- A. A Fail activity
- B. The Retry and Retry interval settings of the Copy activity
- C. A larger capacity
- D. Fault tolerance to skip incompatible rows

**Réponse** : B

**Justifications**
- **A ❌** L'activité Fail fait échouer le pipeline volontairement : c'est l'inverse du but.
- **B ✅** Pour des erreurs **transitoires**, on configure des **retries** automatiques avec un intervalle.
- **C ❌** Le throttling vient de l'API source, pas de Fabric.
- **D ❌** La fault tolerance gère les lignes au **mauvais format**, pas les erreurs réseau.

**À retenir** : erreur intermittente = retry.

---

### Q11-006
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Configure alerts
- **Cours** : 11 §11.2

**Énoncé**
You must notify the data team in Teams **whenever any pipeline in workspace WS_Prod fails**. There are 60 pipelines, and you must **not modify them**. What should you do?

- A. Add a Teams activity on the On failure path of each pipeline.
- B. Create an Activator rule on Fabric **job events** for WS_Prod from the Real-Time hub, with a Teams action.
- C. Create a Real-Time Dashboard on the Monitor hub.
- D. Enable workspace monitoring only.

**Réponse** : B

**Justifications**
- **A ❌** Il faudrait **modifier les 60 pipelines**, ce qui est exclu.
- **B ✅** Les **job events** (Fabric events) du Real-Time hub, combinés à **Activator**, détectent les échecs de tous les jobs sans toucher aux pipelines.
- **C ❌** Un dashboard ne notifie pas, et on ne peut pas le construire sur le Monitor hub.
- **D ❌** Le workspace monitoring collecte des logs, mais n'envoie pas d'alerte à lui seul.

**À retenir** : alertes centralisées sans modifier les pipelines = Activator + job events.

---

### Q11-007
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Identify and resolve shortcut errors
- **Cours** : 11 §11.3

**Énoncé**
A shortcut to an ADLS Gen2 account suddenly returns **authorization errors** for everyone. The storage account owner recently **rotated the account key**. What should you do?

- A. Recreate the lakehouse.
- B. Update the credentials of the connection used by the shortcut.
- C. Grant ReadAll on the lakehouse to all users.
- D. Run VACUUM on the shortcut.

**Réponse** : B

**Justifications**
- **A ❌** C'est inutile et destructeur.
- **B ✅** Un shortcut externe utilise les **credentials de sa connexion**. Après une rotation de clé, il faut les mettre à jour. Encore mieux : utiliser la workspace identity ou Entra.
- **C ❌** L'erreur vient du stockage, pas des permissions Fabric.
- **D ❌** VACUUM n'a rien à voir avec ce problème.

**À retenir** : shortcut externe cassé = vérifier la connexion.

---

### Q11-008
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Monitor / resolve T-SQL errors
- **Cours** : 11 §11.1, §11.3

**Énoncé**
A query in Warehouse WH1 has been running for 2 hours and blocks the nightly load. You need to identify it and stop it. What should you use?

- A. `queryinsights.long_running_queries` and then `DROP TABLE`
- B. `sys.dm_exec_requests` and then `KILL <session_id>`
- C. The Capacity Metrics app and then pause the capacity
- D. The Monitor hub and then cancel the pipeline

**Réponse** : B

**Justifications**
- **A ❌** Query insights montre l'**historique** des requêtes terminées. Et DROP TABLE est destructeur.
- **B ✅** Les **DMV** (`sys.dm_exec_requests`) montrent les requêtes **en cours**, et `KILL` arrête une session.
- **C ❌** Mettre la capacité en pause arrêterait **tout**.
- **D ❌** La requête ne vient pas forcément d'un pipeline.

**À retenir** : en cours = DMV + KILL. Historique = Query insights.

---

## Chapitre 12 — Optimisation

### Q12-001
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D3
- **Compétence** : Optimize a lakehouse table
- **Cours** : 12 §12.1

**Énoncé**
A Delta table receives small appends every minute from a streaming job. Queries on it are getting slower because of **thousands of small files**. Which command addresses the root cause?

- A. VACUUM
- B. OPTIMIZE
- C. DESCRIBE HISTORY
- D. RESTORE

**Réponse** : B

**Justifications**
- **A ❌** VACUUM supprime les fichiers **obsolètes**, mais ne fusionne pas les fichiers actifs.
- **B ✅** **OPTIMIZE** fusionne les petits fichiers en gros fichiers.
- **C ❌** DESCRIBE HISTORY affiche les versions.
- **D ❌** RESTORE revient à une version précédente.

**À retenir** : petits fichiers = OPTIMIZE.

---

### Q12-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize a lakehouse table
- **Cours** : 12 §12.1

**Énoncé**
After many UPDATE and OPTIMIZE operations, the **storage size** of a Delta table keeps growing even though the row count is stable. What should you run?

- A. OPTIMIZE … ZORDER BY
- B. VACUUM
- C. ANALYZE TABLE
- D. OPTIMIZE … VORDER

**Réponse** : B

**Justifications**
- **A ❌** Z-ORDER réorganise les données, et crée en plus de nouveaux fichiers.
- **B ✅** **VACUUM** supprime les fichiers qui ne sont plus référencés (au-delà de la rétention, 7 jours par défaut). Le stockage diminue.
- **C ❌** ANALYZE TABLE calcule des statistiques.
- **D ❌** VORDER réécrit les fichiers avec V-Order.

**À retenir** : stockage qui gonfle = VACUUM.

---

### Q12-003
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Optimize a lakehouse table (V-Order)
- **Cours** : 12 §12.1

**Énoncé**
A gold table in a **recently created workspace** is consumed by a Power BI semantic model in **Direct Lake** mode. Report visuals are slow. You check and see that the table files were written **without V-Order**. What should you do?

- A. Run VACUUM with a 0-hour retention.
- B. Enable V-Order for the table (for example `OPTIMIZE gold_sales VORDER`, and the readHeavyForPBI profile or table property for future writes).
- C. Partition the table by CustomerID.
- D. Disable optimize write.

**Réponse** : B

**Justifications**
- **A ❌** C'est dangereux (cela casse le time travel et les lectures en cours) et inutile pour la performance.
- **B ✅** **V-Order** optimise les fichiers pour les lectures **Direct Lake** et SQL. Dans un workspace récent, le profil par défaut **writeHeavy** le désactive : il faut l'activer pour les tables lues par Power BI.
- **C ❌** CustomerID a une **forte cardinalité** : le partitionnement créerait une multitude de petits fichiers.
- **D ❌** Cela augmenterait le nombre de fichiers.

**À retenir** : Direct Lake lent = V-Order (profil readHeavyForPBI).

---

### Q12-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize Spark performance
- **Cours** : 12 §12.2

**Énoncé**
A notebook joins a 2-billion-row fact table with a 500-row country table. The Spark UI shows a **large shuffle**. What is the most effective optimization?

- A. Use a broadcast join for the country table.
- B. Repartition the fact table to 1 partition.
- C. Cache the fact table.
- D. Convert the country table to CSV.

**Réponse** : A

**Justifications**
- **A ✅** Le **broadcast** envoie la petite table à chaque executor : il n'y a plus de shuffle de la grosse table.
- **B ❌** Une seule partition détruit le parallélisme.
- **C ❌** Le cache ne supprime pas le shuffle de la jointure.
- **D ❌** Le format CSV serait moins performant.

**À retenir** : petite table dans une jointure = broadcast.

---

### Q12-005
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize a data warehouse
- **Cours** : 12 §12.3

**Énoncé**
An application inserts rows into a Fabric warehouse **one at a time** (thousands of single-row INSERT statements per hour), and query performance degrades. What should you recommend?

- A. Run OPTIMIZE on the warehouse tables every hour.
- B. Batch the data and load it with COPY INTO or INSERT … SELECT in larger batches.
- C. Create clustered indexes.
- D. Enable V-Order in a notebook.

**Réponse** : B

**Justifications**
- **A ❌** OPTIMIZE est une commande Spark/Delta. Le warehouse compacte **automatiquement**.
- **B ✅** Les **trickle inserts** créent beaucoup de petits fichiers et de versions. Il faut charger **par lots**.
- **C ❌** Le warehouse Fabric ne prend pas en charge les index utilisateur.
- **D ❌** Un notebook n'écrit pas dans le warehouse de cette façon, et ce n'est pas la cause.

**À retenir** : warehouse = charger par lots, pas ligne par ligne.

---

### Q12-006
- **Type** : QCM
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Optimize eventhouses
- **Cours** : 12 §12.5

**Énoncé**
A Real-Time Dashboard queries an Eventhouse table every 30 seconds to display **hourly averages per device** over the last 24 hours. The queries are slow and consume a lot of capacity. Which **two** actions improve performance? (Select two.)

- A. Create a materialized view that pre-aggregates hourly averages per device.
- B. Ensure the queries filter on the time column first (`where Timestamp > ago(24h)`).
- C. Increase the retention policy to 10 years.
- D. Replace `has` with `contains` in filters.
- E. Disable the caching policy.

**Réponse** : A, B

**Justifications**
- **A ✅** La materialized view **pré-agrège de façon incrémentale** : la requête du dashboard devient presque instantanée.
- **B ✅** Filtrer d'abord sur le temps réduit fortement le volume de données à parcourir.
- **C ❌** La rétention n'améliore pas les performances. Elle augmente le stockage.
- **D ❌** `contains` est **plus lent** que `has`.
- **E ❌** Sans cache chaud, les requêtes seraient beaucoup plus lentes.

**À retenir** : dashboard KQL = materialized view + filtre de temps en premier.

---

### Q12-007
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize a pipeline
- **Cours** : 12 §12.4

**Énoncé**
A pipeline copies 200 tables with a ForEach activity. It takes 6 hours because tables are copied **one after another**. The source can handle more load. What should you change first?

- A. Clear the *Sequential* option of the ForEach and set an appropriate batch count.
- B. Add a Wait activity between copies.
- C. Replace the Copy activity with a Dataflow Gen2.
- D. Increase the activity timeout.

**Réponse** : A

**Justifications**
- **A ✅** Décocher *Sequential* exécute les copies **en parallèle** (jusqu'au batch count, 50 au maximum).
- **B ❌** Ajouter des pauses rallongerait le pipeline.
- **C ❌** Un dataflow serait plus lent et plus coûteux pour de la copie pure.
- **D ❌** Le timeout ne change rien à la durée.

**À retenir** : ForEach lent = parallélisme.

---

### Q12-008
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Optimize a lakehouse table
- **Cours** : 12 §12.1

**Énoncé**
Analysts frequently filter a 3 TB Delta table on `CustomerID` (millions of distinct values). You need to improve **data skipping** for these filters. What should you do?

- A. Partition the table by CustomerID.
- B. Run `OPTIMIZE table ZORDER BY (CustomerID)`.
- C. Run VACUUM.
- D. Convert the table to CSV.

**Réponse** : B

**Justifications**
- **A ❌** Des millions de partitions produiraient des millions de petits fichiers, ce qui est catastrophique.
- **B ✅** **Z-ORDER** co-localise les valeurs proches : les filtres sur CustomerID sautent un maximum de fichiers.
- **C ❌** VACUUM libère du stockage, sans améliorer le data skipping.
- **D ❌** Le CSV n'offre ni statistiques ni data skipping.

**À retenir** : forte cardinalité filtrée = Z-ORDER. Faible cardinalité = partition.
