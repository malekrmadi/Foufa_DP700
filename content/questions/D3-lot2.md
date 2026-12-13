# Banque de questions — Domaine 3 — Lot 2

> 16 questions (Ch.11 et Ch.12). Questions originales, rédigées dans le style de l'examen.

---

### Q11-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Identify and resolve notebook errors
- **Cours** : 11 §11.3

**Énoncé**
In the Spark UI, one stage has 199 tasks that finish in 20 seconds and **one task that runs for 40 minutes**. What is the most likely cause?

- A. Data skew on the partitioning or join key
- B. Missing V-Order
- C. Wrong time zone in the schedule
- D. Expired connection credentials

**Réponse** : A

**Justifications**
- **A ✅** Une tâche beaucoup plus longue que les autres est la signature d'un **data skew** : une clé concentre la majorité des lignes.
- **B ❌** L'absence de V-Order ne crée pas une tâche isolée beaucoup plus longue que les autres.
- **C ❌** Le fuseau horaire n'a aucun lien avec ce symptôme.
- **D ❌** Des credentials expirés provoqueraient une erreur, pas une lenteur.

**À retenir** : une tâche interminable = data skew.

---

### Q11-010
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Identify and resolve notebook errors
- **Cours** : 11 §11.3

**Énoncé**
A notebook run by a pipeline fails with `ModuleNotFoundError: No module named 'pyodbc'`. The notebook works when a developer runs it interactively after `%pip install pyodbc`. What is the best fix?

- A. Add the library to the environment attached to the notebook (or the workspace default environment).
- B. Increase the pipeline timeout.
- C. Run the notebook in high concurrency mode.
- D. Restart the capacity.

**Réponse** : A

**Justifications**
- **A ✅** L'installation en ligne ne vaut que pour la session interactive, et elle est désactivée par défaut dans les exécutions par pipeline. L'**Environment** rend la librairie disponible de façon persistante.
- **B ❌** Le timeout n'a aucun lien avec une librairie manquante.
- **C ❌** Partager une session n'installe pas la librairie.
- **D ❌** Redémarrer la capacité n'installe rien.

**À retenir** : librairie manquante en production = Environment.

---

### Q11-011
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Identify and resolve pipeline errors
- **Cours** : 11 §11.3

**Énoncé**
A Copy activity fails because a few rows contain text in a numeric column. The business wants the **valid rows loaded** and the **invalid rows logged** for review. What should you configure?

- A. Fault tolerance (skip incompatible rows) with session logging to a storage location
- B. Retry = 5
- C. A Fail activity
- D. A larger capacity

**Réponse** : A

**Justifications**
- **A ✅** La **fault tolerance** ignore les lignes incompatibles et les **enregistre** pour analyse.
- **B ❌** Relancer la copie produira la même erreur : elle n'est pas transitoire.
- **C ❌** Une activité Fail fait échouer le pipeline, ce qui est l'inverse du but.
- **D ❌** Ce n'est pas un problème de ressources.

**À retenir** : lignes invalides = fault tolerance + log.

---

### Q11-012
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Identify and resolve eventhouse errors
- **Cours** : 11 §11.3

**Énoncé**
Data sent to a KQL table is missing, and you suspect **ingestion failures** caused by a mapping problem. Which command helps you investigate?

- A. `.show ingestion failures`
- B. `.show tables`
- C. `DESCRIBE HISTORY`
- D. `sys.dm_exec_requests`

**Réponse** : A

**Justifications**
- **A ✅** `.show ingestion failures` liste les échecs d'ingestion et leur cause (mapping, format).
- **B ❌** `.show tables` liste les tables.
- **C ❌** DESCRIBE HISTORY est une commande Delta/Spark.
- **D ❌** C'est une DMV du warehouse.

**À retenir** : échec d'ingestion KQL = .show ingestion failures.

---

### Q11-013
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Monitor a warehouse
- **Cours** : 11 §11.1

**Énoncé**
You need a list of the **slowest queries of the last 30 days** in Warehouse WH1, to choose which ones to optimize. What should you query?

- A. `queryinsights.long_running_queries`
- B. `sys.dm_exec_sessions`
- C. The Monitor hub
- D. `.show queries`

**Réponse** : A

**Justifications**
- **A ✅** Les vues **Query insights** conservent l'**historique** des requêtes. `long_running_queries` donne les requêtes les plus longues.
- **B ❌** `sys.dm_exec_sessions` ne montre que les sessions **actuelles**.
- **C ❌** Le Monitor hub suit les exécutions d'items, pas le détail des requêtes SQL.
- **D ❌** C'est une commande KQL.

**À retenir** : historique SQL = queryinsights.

---

### Q11-014
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Identify and resolve eventstream errors
- **Cours** : 11 §11.3

**Énoncé**
An eventstream that reads from Azure Event Hubs shows the source as active, but **no events reach the destination**, and the runtime logs show deserialization errors. What should you check first?

- A. The input data format and serialization settings (for example JSON vs CSV vs Avro)
- B. The workspace Git branch
- C. The capacity size
- D. The lakehouse V-Order setting

**Réponse** : A

**Justifications**
- **A ✅** Des **erreurs de désérialisation** indiquent que le **format** configuré ne correspond pas aux événements reçus.
- **B ❌** La branche Git n'a aucun lien avec ce symptôme.
- **C ❌** Une capacité insuffisante ne provoque pas d'erreur de désérialisation.
- **D ❌** V-Order n'a aucun lien avec ce symptôme.

**À retenir** : erreur de désérialisation = format des événements.

---

### Q11-015
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Monitor semantic model refresh
- **Cours** : 11 §11.1, §11.2

**Énoncé**
The owner of a semantic model wants to be **emailed when a scheduled refresh fails**. What is the simplest option?

- A. Configure refresh failure notifications in the semantic model's scheduled refresh settings.
- B. Write a notebook that polls the refresh API.
- C. Create a Real-Time Dashboard.
- D. Use Git integration.

**Réponse** : A

**Justifications**
- **A ✅** Les paramètres de refresh planifié incluent des **notifications d'échec** par e-mail.
- **B ❌** Un notebook qui interroge l'API serait inutilement complexe.
- **C ❌** Un dashboard n'envoie pas d'e-mail.
- **D ❌** Git n'a aucun rôle ici.

**À retenir** : échec de refresh = notification intégrée.

---

### Q11-016
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Identify and resolve Spark capacity errors
- **Cours** : 11 §11.3

**Énoncé**
At 02:00, 40 notebooks are scheduled at the same time. Several fail with **HTTP 430 TooManyRequestsForCapacity**. The rest of the day the capacity is mostly idle. What is the most cost-effective fix?

- A. Spread the schedules over time or orchestrate notebooks with runMultiple / high concurrency to share sessions.
- B. Permanently upgrade to a much larger SKU.
- C. Disable the native execution engine.
- D. Increase VACUUM frequency.

**Réponse** : A

**Justifications**
- **A ✅** L'erreur 430 signifie que la **limite de concurrence Spark** de la capacité est atteinte. Étaler les jobs ou partager les sessions règle le pic sans coût supplémentaire.
- **B ❌** Ce serait coûteux, pour un pic de quelques minutes.
- **C ❌** Désactiver le moteur natif ralentirait les jobs, sans réduire la concurrence.
- **D ❌** VACUUM n'a aucun lien avec ce problème.

**À retenir** : erreur 430 = trop de jobs Spark simultanés.

---

### Q12-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize a lakehouse table
- **Cours** : 12 §12.1

**Énoncé**
You want to run OPTIMIZE (with V-Order) and VACUUM on a lakehouse table **without writing code**. What should you use?

- A. Table maintenance from the lakehouse explorer
- B. A KQL management command
- C. The Capacity Metrics app
- D. A deployment pipeline

**Réponse** : A

**Justifications**
- **A ✅** **Table maintenance** (clic droit sur la table, *Maintenance*) lance OPTIMIZE, V-Order, Z-Order et VACUUM sans code.
- **B ❌** Les commandes KQL s'appliquent aux tables d'une Eventhouse.
- **C ❌** Capacity Metrics sert à suivre la consommation.
- **D ❌** Un deployment pipeline sert au cycle de vie.

**À retenir** : maintenance sans code = Table maintenance.

---

### Q12-010
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Optimize a lakehouse table
- **Cours** : 12 §12.1

**Énoncé**
A colleague proposes `VACUUM sales RETAIN 0 HOURS` to save storage, and the command is rejected. Why, and what is the risk if the safety check is disabled?

- A. VACUUM below 7 days is blocked by default; disabling the check can break time travel and concurrent readers.
- B. VACUUM is not supported in Fabric.
- C. VACUUM requires V-Order.
- D. VACUUM can only run in a warehouse.

**Réponse** : A

**Justifications**
- **A ✅** Le garde-fou de rétention bloque une durée inférieure à 7 jours. Le désactiver peut supprimer des fichiers encore lus par des requêtes en cours et empêche le time travel.
- **B ❌** VACUUM est bien pris en charge dans Fabric.
- **C ❌** VACUUM n'a pas besoin de V-Order.
- **D ❌** VACUUM est une commande Delta, utilisée dans le lakehouse.

**À retenir** : moins de 7 jours de rétention = danger.

---

### Q12-011
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize Spark performance
- **Cours** : 12 §12.2

**Énoncé**
Before writing a DataFrame that has 2,000 small partitions, you want to produce **about 20 files without a full shuffle**. What should you use?

- A. `df.coalesce(20)`
- B. `df.repartition(2000)`
- C. `df.cache()`
- D. `df.distinct()`

**Réponse** : A

**Justifications**
- **A ✅** `coalesce` **réduit** le nombre de partitions **sans shuffle complet**.
- **B ❌** Cela ne réduit rien, et provoque un shuffle.
- **C ❌** Le cache ne change pas le nombre de partitions.
- **D ❌** `distinct` provoque un shuffle et change les données.

**À retenir** : réduire les partitions sans shuffle = coalesce.

---

### Q12-012
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize a data warehouse
- **Cours** : 12 §12.3

**Énoncé**
After loading 500 million rows into a warehouse table, some queries choose poor join strategies. What should you do?

- A. Update statistics on the key columns (UPDATE STATISTICS / CREATE STATISTICS).
- B. Run OPTIMIZE ZORDER.
- C. Create a clustered index.
- D. Disable result set caching.

**Réponse** : A

**Justifications**
- **A ✅** Après un gros chargement, des **statistiques** à jour aident l'optimiseur à choisir de bons plans.
- **B ❌** OPTIMIZE ZORDER est une commande Spark/Delta, pas une commande du warehouse.
- **C ❌** Les index utilisateur ne sont pas pris en charge dans le warehouse.
- **D ❌** Le cache de résultats n'a aucun lien avec le choix des plans.

**À retenir** : mauvais plans après un gros chargement = statistiques.

---

### Q12-013
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize a data warehouse
- **Cours** : 12 §12.3

**Énoncé**
A warehouse column stores country codes such as `FR` and `US`, but it was defined as `VARCHAR(8000)`. What is the recommendation?

- A. Use the smallest suitable data type, such as `CHAR(2)` or `VARCHAR(2)`.
- B. Keep `VARCHAR(8000)` for flexibility.
- C. Use `NVARCHAR(MAX)`.
- D. Store the codes as JSON.

**Réponse** : A

**Justifications**
- **A ✅** Des types **petits et adaptés** réduisent la mémoire utilisée et améliorent les estimations et les performances.
- **B ❌** Un type surdimensionné dégrade les performances.
- **C ❌** NVARCHAR(MAX) est encore plus lourd, et historiquement non pris en charge.
- **D ❌** Stocker des codes en JSON n'a aucun intérêt.

**À retenir** : types les plus petits adaptés.

---

### Q12-014
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize a pipeline
- **Cours** : 12 §12.4

**Énoncé**
A Copy activity reads a 1-billion-row table from Azure SQL Database into a lakehouse and is slow. The source table has an integer key. What should you configure to read the source **in parallel**?

- A. The partition option (dynamic range on the integer key)
- B. A Wait activity
- C. Sequential ForEach
- D. A smaller capacity

**Réponse** : A

**Justifications**
- **A ✅** L'**option de partition** (*dynamic range*) découpe la lecture en plusieurs requêtes **parallèles**.
- **B ❌** Un Wait ne fait qu'ajouter du temps.
- **C ❌** Un ForEach séquentiel réduirait le parallélisme.
- **D ❌** Une capacité plus petite serait plus lente.

**À retenir** : lecture SQL parallèle = partition option.

---

### Q12-015
- **Type** : QCM
- **Niveau** : 3
- **Domaine** : D3
- **Compétence** : Optimize Spark performance
- **Cours** : 12 §12.2

**Énoncé**
A PySpark job is slow. Which **two** changes are most likely to improve its performance? (Select two.)

- A. Replace a Python UDF that uppercases a string with `F.upper()`.
- B. Filter rows and select only the needed columns as early as possible.
- C. Call `collect()` to check intermediate results after each step.
- D. Use `inferSchema` on all 10 TB of CSV input files.

**Réponse** : A, B

**Justifications**
- **A ✅** Les **fonctions natives** sont optimisées et vectorisées, alors que les UDF Python sont lentes.
- **B ✅** **Filtrer tôt** permet au moteur de pousser les filtres vers la source et de lire moins de colonnes.
- **C ❌** `collect()` ramène les données sur le driver : c'est lent et risqué.
- **D ❌** `inferSchema` relit les données pour deviner les types. Sur 10 To, c'est très coûteux.

**À retenir** : fonctions natives + filtrer tôt.

---

### Q12-016
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D3
- **Compétence** : Optimize eventhouses
- **Cours** : 12 §12.5

**Énoncé**
An Eventhouse is used only during business hours, but the first query each morning is slow because the compute has to **wake up**. Users want **consistently low latency**. What should you configure, knowing it increases cost?

- A. Always-on / minimum consumption on the Eventhouse
- B. A shorter retention policy
- C. A materialized view
- D. OneLake availability

**Réponse** : A

**Justifications**
- **A ✅** L'option **always-on** (consommation minimale) garde le calcul actif. La latence au démarrage disparaît, en échange de CU consommés en continu.
- **B ❌** La rétention n'a aucun lien avec le réveil du calcul.
- **C ❌** Une materialized view accélère certaines requêtes, mais pas le réveil.
- **D ❌** La OneLake availability sert à exposer les données, pas à la latence.

**À retenir** : supprimer la latence de démarrage = always-on.
