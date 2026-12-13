# Banque de questions — Domaine 1 : Implement and manage an analytics solution

> Lot 1 — 28 questions (Ch.01 à Ch.04). Questions originales, rédigées dans le style de l'examen.

---

## Chapitre 01 — Workspaces, capacités & OneLake

### Q01-001
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Configure Spark workspace settings
- **Cours** : 01 §1.3

**Énoncé**
Your data engineers complain that their notebook sessions take several minutes to start. They use default compute settings and no custom libraries. You need to **minimize session start time**. What should you use?

- A. A custom Spark pool with autoscale enabled
- B. The starter pool
- C. An environment with the native execution engine enabled
- D. A larger Fabric capacity SKU

**Réponse** : B

**Justifications**
- **A ❌** Un custom pool doit provisionner ses nœuds : il démarre en général **plus lentement** (quelques minutes).
- **B ✅** Le starter pool utilise des clusters **pré-chauffés** : la session démarre en quelques secondes.
- **C ❌** Le native execution engine accélère **l'exécution** des requêtes, pas le démarrage.
- **D ❌** Un SKU plus grand augmente la capacité de calcul disponible, mais ne change pas le temps de provisionnement d'un pool.

**À retenir** : démarrage rapide = starter pool (ou high concurrency).

---

### Q01-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure Spark workspace settings
- **Cours** : 01 §1.3

**Énoncé**
All notebooks in workspace WS_Sales must use the Python library `great_expectations` version 0.18. The library must be available **without** adding installation code to each notebook, including when notebooks are run by pipelines. What should you do?

- A. Add `%pip install great_expectations==0.18` to the first cell of each notebook.
- B. Create an environment that includes the library and set it as the workspace default environment.
- C. Create a custom Spark pool with larger nodes.
- D. Upload the library wheel file to the Files section of the lakehouse.

**Réponse** : B

**Justifications**
- **A ❌** Le `%pip` en ligne doit être répété dans chaque notebook, ne vaut que pour la session, et il est désactivé par défaut lors des exécutions par pipeline.
- **B ✅** Un Environment défini comme **défaut du workspace** fournit la librairie à tous les notebooks, de façon persistante.
- **C ❌** La taille des nœuds n'a aucun rapport avec les librairies.
- **D ❌** Un fichier .whl stocké dans Files/ n'est pas installé automatiquement.

**À retenir** : librairie partagée et persistante = Environment + default environment.

---

### Q01-003
- **Type** : OUI-NON
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure domain workspace settings
- **Cours** : 01 §1.4

**Énoncé**
For each statement, select Yes if the statement is true.
1. A domain contributor can assign a workspace to a domain only if they are an admin of that workspace.
2. Assigning a workspace to the Finance domain grants Finance domain admins read access to the workspace data.
3. A workspace can belong to two domains at the same time.

**Réponse** : Oui, Non, Non

**Justifications**
- **1 Oui ✅** Le domain contributor doit être **admin du workspace** pour l'assigner.
- **2 Non ❌** Les domaines servent à **organiser et gouverner**. Ils ne donnent **aucune permission** sur les données.
- **3 Non ❌** Un workspace appartient à **un seul** domaine (ou sous-domaine).

**À retenir** : domaine = organisation et découverte, pas sécurité.

---

### Q01-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure OneLake workspace settings
- **Cours** : 01 §1.5

**Énoncé**
A lakehouse contains shortcuts to Parquet files stored in an Amazon S3 bucket. The same files are read many times per day, and the company wants to **reduce egress costs** from AWS. What should you configure?

- A. A OneLake data access role
- B. Shortcut caching in the workspace OneLake settings
- C. A mirrored database for Amazon S3
- D. V-Order on the shortcut

**Réponse** : B

**Justifications**
- **A ❌** Les rôles d'accès OneLake gèrent la **sécurité**, pas les coûts.
- **B ✅** Le **shortcut caching** garde en cache dans OneLake les fichiers lus depuis S3, GCS ou S3-compatible. Les lectures suivantes ne sortent plus d'AWS, ce qui réduit l'**egress**.
- **C ❌** Le mirroring s'applique à des **bases de données** (Azure SQL, Cosmos DB, Snowflake…), pas à des fichiers S3.
- **D ❌** V-Order est une optimisation à l'écriture de Parquet. On ne l'applique pas à des fichiers externes en lecture seule.

**À retenir** : egress S3/GCS = shortcut caching.

---

### Q01-005
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Configure OneLake workspace settings / shortcuts
- **Cours** : 01 §1.5

**Énoncé**
You create a shortcut named `ext_orders` in the **Files** section of Lakehouse LH1. It points to an ADLS Gen2 folder that contains Delta tables. Users report that `ext_orders` does not appear in the SQL analytics endpoint of LH1. What should you do?

- A. Grant the users the ReadAll permission on LH1.
- B. Run OPTIMIZE on the ADLS Gen2 folder.
- C. Recreate the shortcut in the **Tables** section of LH1.
- D. Enable shortcut caching.

**Réponse** : C

**Justifications**
- **A ❌** C'est un problème d'emplacement, pas de permission. Même un admin ne verrait pas la table.
- **B ❌** OPTIMIZE compacte des fichiers. Il ne rend pas une table visible.
- **C ✅** Seuls les shortcuts placés dans **Tables/** et pointant vers un dossier **Delta** apparaissent comme des tables dans le SQL analytics endpoint.
- **D ❌** Le cache sert aux performances et aux coûts, pas à la visibilité.

**À retenir** : shortcut-table = dans Tables/ + format Delta.

---

### Q01-006
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure Spark workspace settings
- **Cours** : 01 §1.3

**Énoncé**
A data engineer runs five notebooks one after the other, interactively, against the same lakehouse and environment. Each notebook starts its own Spark session, which wastes capacity. You need the notebooks to **share a single Spark session**. What should you enable?

- A. High concurrency mode for notebooks
- B. Dynamic allocation of executors
- C. Autoscale on the starter pool
- D. Job admission control

**Réponse** : A

**Justifications**
- **A ✅** Le **high concurrency mode** permet à plusieurs notebooks (même utilisateur, même environnement, même lakehouse par défaut) de **partager une session**.
- **B ❌** L'allocation dynamique ajuste le nombre d'executors à l'intérieur d'une session, mais ne partage pas la session.
- **C ❌** L'autoscale ajuste le nombre de nœuds du pool, mais ne partage pas la session.
- **D ❌** Ce paramètre gère la file d'attente des jobs, pas le partage.

**À retenir** : partage de session = high concurrency.

---

### Q01-007
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure data workflow workspace settings
- **Cours** : 01 §1.6

**Énoncé**
Your team already maintains 40 orchestration workflows written as **Apache Airflow DAGs in Python**. You want to run them in Fabric with **minimal rewriting**. Which item should you use?

- A. Data pipeline
- B. Apache Airflow job
- C. Spark job definition
- D. Dataflow Gen2

**Réponse** : B

**Justifications**
- **A ❌** Il faudrait **réécrire** chaque DAG en activités low-code.
- **B ✅** L'**Apache Airflow job** exécute des DAG Airflow existants dans Fabric.
- **C ❌** Une Spark job definition exécute un programme Spark, pas un orchestrateur Airflow.
- **D ❌** Un dataflow sert aux transformations Power Query, pas à l'orchestration.

**À retenir** : DAG Airflow existants = Apache Airflow job.

---

## Chapitre 02 — Cycle de vie

### Q02-001
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Configure version control
- **Cours** : 02 §2.2

**Énoncé**
You connect workspace WS_Dev to a GitHub repository and commit all items. Which content is stored in the repository for Lakehouse LH_Bronze?

- A. The lakehouse metadata/definition only
- B. The lakehouse definition and the Delta tables
- C. The lakehouse definition, the Delta tables and the files in the Files section
- D. Nothing; lakehouses are not supported by Git integration

**Réponse** : A

**Justifications**
- **A ✅** Git versionne la **définition** des items. **Les données ne sont jamais versionnées.**
- **B ❌** Les tables Delta sont des données : elles ne vont pas dans Git.
- **C ❌** Les fichiers de Files/ sont aussi des données.
- **D ❌** Le lakehouse est bien pris en charge, mais pour sa définition seulement.

**À retenir** : Git = définitions, jamais les données.

---

### Q02-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure version control
- **Cours** : 02 §2.2

**Énoncé**
Three developers share workspace WS_Dev, which is connected to the `main` branch. One developer needs to work on a risky change **in isolation**, without affecting the others, and later submit it through a pull request. What should the developer do?

- A. Switch WS_Dev to a new branch.
- B. Use **Branch out to new workspace**.
- C. Create a deployment pipeline from WS_Dev.
- D. Commit directly to `main` and use Undo if needed.

**Réponse** : B

**Justifications**
- **A ❌** Changer la branche de WS_Dev affecterait **tous** les développeurs du workspace partagé.
- **B ✅** *Branch out* crée **une branche et un workspace dédiés**. Une fois la modification terminée, on ouvre une PR vers `main`.
- **C ❌** Un deployment pipeline sert à promouvoir du contenu, pas à isoler du développement.
- **D ❌** C'est le contraire de l'isolation, et il n'y a pas de revue de code.

**À retenir** : développement isolé = Branch out to new workspace.

---

### Q02-003
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Create and configure deployment pipelines
- **Cours** : 02 §2.3

**Énoncé**
You deploy a notebook from the Test stage to the Production stage of a deployment pipeline. In Production, the notebook must use Lakehouse LH_Prod instead of LH_Test. You have already deployed the notebook once. What should you do?

- A. Edit the notebook in Production and change the default lakehouse after each deployment.
- B. Configure a deployment rule on the **Production** stage for the notebook's default lakehouse.
- C. Configure a deployment rule on the **Test** stage.
- D. Create a shortcut from LH_Test to LH_Prod.

**Réponse** : B

**Justifications**
- **A ❌** Cette modification manuelle serait écrasée à chaque déploiement, et elle n'est pas industrialisable.
- **B ✅** Les deployment rules se configurent **sur le stage cible** (ici Production), après un premier déploiement.
- **C ❌** La règle se configure sur le stage **cible**, pas sur la source.
- **D ❌** Un shortcut ne change pas le lakehouse attaché au notebook. Il mélangerait en plus les données de Test et de Prod.

**À retenir** : deployment rule = sur le stage cible, après le premier déploiement.

---

### Q02-004
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Create and configure deployment pipelines
- **Cours** : 02 §2.3

**Énoncé**
After deploying Lakehouse LH_Sales from Dev to Test with a deployment pipeline, analysts report that all tables in the Test lakehouse are **empty**. The deployment completed successfully. What is the most likely explanation?

- A. The deployment failed silently because of a missing deployment rule.
- B. Deployment pipelines copy item definitions, not data.
- C. The analysts lack ReadData permission.
- D. V-Order must be enabled before deployment.

**Réponse** : B

**Justifications**
- **A ❌** Le déploiement a réussi. Aucune règle n'est nécessaire pour qu'un lakehouse soit créé.
- **B ✅** Les deployment pipelines **ne copient pas les données**. Il faut lancer les processus de chargement dans le stage Test.
- **C ❌** Sans permission, les utilisateurs recevraient une erreur d'accès, pas des tables vides.
- **D ❌** V-Order n'a aucun rapport avec le déploiement.

**À retenir** : un déploiement copie la structure, pas les données.

---

### Q02-005
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Create and configure deployment pipelines (variable libraries)
- **Cours** : 02 §2.3

**Énoncé**
A pipeline reads the name of a source storage account. The value differs between Dev, Test and Prod. You want the value to change automatically per stage, **with the least administrative effort and without editing the pipeline after deployment**. What should you use?

- A. A pipeline parameter with a default value
- B. A variable library with one value set per stage
- C. A Set variable activity
- D. A separate pipeline per environment

**Réponse** : B

**Justifications**
- **A ❌** La valeur par défaut d'un paramètre serait la même dans tous les stages après le déploiement.
- **B ✅** Une variable library porte une **valeur par stage** (value set). Le pipeline lit automatiquement la bonne.
- **C ❌** Il faudrait coder la valeur en dur, ou une logique conditionnelle.
- **D ❌** C'est une duplication coûteuse à maintenir.

**À retenir** : configuration par environnement = variable library.

---

### Q02-006
- **Type** : ORDRE
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement database projects
- **Cours** : 02 §2.4

**Énoncé**
You need to manage the schema of Warehouse WH_Sales as code and deploy changes to a target warehouse. Arrange the actions in order.

- A. Publish the DACPAC to the target warehouse.
- B. Create or import a SQL database project (.sqlproj) from WH_Sales.
- C. Build the project to produce a DACPAC.
- D. Edit the .sql object files and commit them to Git.

**Réponse** : B → D → C → A

**Justifications**
- **B** Il faut d'abord un projet SQL qui représente le schéma.
- **D** On modifie ensuite les fichiers .sql, versionnés dans Git.
- **C** Le **build** produit le **DACPAC**.
- **A** Le **publish** compare le DACPAC à la cible et applique le script de différence.

**À retenir** : projet → modifications → build (DACPAC) → publish.

---

### Q02-007
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Configure version control
- **Cours** : 02 §2.2

**Énoncé**
The Source control pane shows the status **Update required** for a notebook. What does this mean?

- A. The notebook was modified in the workspace and not committed.
- B. The branch contains changes to the notebook that are not yet in the workspace.
- C. The notebook was modified both in the workspace and in the branch.
- D. The notebook is not supported by Git.

**Réponse** : B

**Justifications**
- **A ❌** Ce cas correspond au statut **Uncommitted**.
- **B ✅** **Update required** : la branche est en avance sur le workspace. Il faut faire un *Update*.
- **C ❌** Ce cas correspond au statut **Conflict**.
- **D ❌** Les notebooks sont pris en charge.

**À retenir** : Uncommitted = workspace en avance. Update required = Git en avance. Conflict = les deux.

---

## Chapitre 03 — Sécurité & gouvernance

### Q03-001
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Implement workspace-level access controls
- **Cours** : 03 §3.2

**Énoncé**
A user must be able to create and run notebooks and pipelines in a workspace, but must **not** be able to add other users to the workspace. You must follow the principle of least privilege. Which role should you assign?

- A. Admin
- B. Member
- C. Contributor
- D. Viewer

**Réponse** : C

**Justifications**
- **A ❌** L'Admin peut tout faire : ce rôle est trop large.
- **B ❌** Un Member **peut ajouter des utilisateurs** : ce rôle est trop large.
- **C ✅** Le Contributor crée, modifie et exécute du contenu, sans gérer l'accès.
- **D ❌** Un Viewer ne peut ni créer ni exécuter.

**À retenir** : construire sans gérer l'accès = Contributor.

---

### Q03-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement item-level access controls
- **Cours** : 03 §3.3

**Énoncé**
An analyst from another department must query all tables of Lakehouse LH_Gold **by using T-SQL through the SQL analytics endpoint**. The analyst must **not** get access to any other item in the workspace. What should you do?

- A. Add the analyst to the workspace as a Viewer.
- B. Share LH_Gold with the analyst and grant **ReadData**.
- C. Share LH_Gold with the analyst and grant **ReadAll**.
- D. Add the analyst to the workspace as a Contributor.

**Réponse** : B

**Justifications**
- **A ❌** Un Viewer verrait **tous** les items du workspace.
- **B ✅** Partager l'item (sans rôle workspace) avec **ReadData** permet de lire toutes les tables **en SQL**.
- **C ❌** ReadAll sert à lire les **fichiers OneLake** (Spark, API). Ce n'est pas l'accès SQL demandé, et cela donne plus que nécessaire.
- **D ❌** Ce rôle est beaucoup trop large.

**À retenir** : SQL = ReadData. Spark / fichiers = ReadAll.

---

### Q03-003
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Implement row-level security
- **Cours** : 03 §3.2, §3.4

**Énoncé**
You implement row-level security on table `dbo.Sales` in Warehouse WH1 so that each sales manager sees only their region. Testing shows that manager Anna still sees **all regions**. Anna is a **Contributor** of the workspace. What should you do?

- A. Change the security policy to use a BLOCK predicate.
- B. Change Anna's workspace role to Viewer.
- C. Grant Anna the UNMASK permission.
- D. Recreate the predicate function without SCHEMABINDING.

**Réponse** : B

**Justifications**
- **A ❌** Les BLOCK predicates ne sont pas pris en charge dans Fabric, et ne sont pas en cause ici.
- **B ✅** Les rôles **Admin, Member et Contributor** ont un accès complet qui **contourne la sécurité fine**. Avec le rôle **Viewer**, la RLS s'appliquera à Anna.
- **C ❌** UNMASK concerne le **masquage dynamique**, pas la RLS. Il lui donnerait encore plus d'accès.
- **D ❌** SCHEMABINDING est **obligatoire** pour une fonction de prédicat.

**À retenir** : la RLS, la CLS et le DDM s'appliquent aux Viewers et aux utilisateurs à qui l'item est partagé, pas aux Contributors et au-dessus.

---

### Q03-004
- **Type** : CODE
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement dynamic data masking
- **Cours** : 03 §3.4

**Énoncé**
Complete the statement so that only the **last four digits** of `CardNumber` are visible (example: `XXXX-XXXX-XXXX-1234`).

```sql
ALTER TABLE dbo.Payments
ALTER COLUMN CardNumber ADD MASKED WITH (FUNCTION = '[ 1 ]');
```
Options pour [1] :
- A. `default()`
- B. `email()`
- C. `partial(0,"XXXX-XXXX-XXXX-",4)`
- D. `random(1,9999)`

**Réponse** : C

**Justifications**
- **A ❌** `default()` masque **toute** la valeur.
- **B ❌** `email()` est prévu pour les adresses e-mail.
- **C ✅** `partial(prefix, padding, suffix)` : 0 caractère au début, le texte de remplissage, puis **4 caractères à la fin**.
- **D ❌** `random()` ne s'applique qu'aux types **numériques**.

**À retenir** : partial(début, remplissage, fin).

---

### Q03-005
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement column-level security
- **Cours** : 03 §3.4

**Énoncé**
Support agents must query `dbo.Customers` but must **never be able to retrieve** the `Salary` and `SSN` columns, not even by inference with filters. What should you implement?

- A. Dynamic data masking on Salary and SSN
- B. Column-level security by granting SELECT only on the allowed columns
- C. A sensitivity label on the warehouse
- D. Row-level security on dbo.Customers

**Réponse** : B

**Justifications**
- **A ❌** Le DDM masque l'affichage, mais **reste vulnérable à l'inférence** (`WHERE Salary > 5000`).
- **B ✅** La **CLS** (`GRANT SELECT ON dbo.Customers(col1, col2…)`) **interdit** réellement l'accès aux colonnes non accordées.
- **C ❌** Un label classifie et protège les exports, mais ne filtre pas les colonnes.
- **D ❌** La RLS filtre des **lignes**, pas des colonnes.

**À retenir** : interdire une colonne = CLS. Masquer une valeur = DDM.

---

### Q03-006
- **Type** : QCM
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Endorse items
- **Cours** : 03 §3.6

**Énoncé**
Which **two** statements about endorsement are true? (Select two.)

- A. Any user with write permission on an item can mark it as Promoted.
- B. Certified requires the user to be authorized by a Fabric administrator.
- C. Certifying an item grants all tenant users read access to it.
- D. Endorsement is only available for semantic models.

**Réponse** : A, B

**Justifications**
- **A ✅** **Promoted** est accessible à tout utilisateur qui peut modifier l'item.
- **B ✅** **Certified** est réservé aux reviewers **autorisés par l'admin**.
- **C ❌** L'endorsement **ne donne aucune permission**.
- **D ❌** L'endorsement s'applique à de nombreux items (lakehouse, warehouse, rapports, notebooks…).

**À retenir** : endorsement = confiance et découverte, pas accès.

---

### Q03-007
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Implement folder/file-level access controls
- **Cours** : 03 §3.5

**Énoncé**
Data scientists access Lakehouse LH_Raw **with Spark notebooks from their own workspace** (the lakehouse is shared with ReadAll). They must be able to read the folder `Files/public` but **not** `Files/hr`. What should you configure?

- A. A T-SQL DENY on the SQL analytics endpoint
- B. OneLake security: remove them from the DefaultReader role and create a role granting access to `Files/public`
- C. Dynamic data masking
- D. A sensitivity label on the `hr` folder

**Réponse** : B

**Justifications**
- **A ❌** La sécurité T-SQL ne s'applique **qu'aux requêtes SQL**, pas aux lectures Spark de fichiers.
- **B ✅** La **OneLake security** (data access roles) sécurise les dossiers et les tables pour **tous les moteurs**, Spark compris. Il faut d'abord retirer ces utilisateurs du rôle **DefaultReader**, qui donne tout.
- **C ❌** Le DDM est un mécanisme T-SQL qui porte sur des colonnes.
- **D ❌** Un label ne restreint pas l'accès à un dossier dans OneLake.

**À retenir** : dossiers ou fichiers lus avec Spark = OneLake security.

---

## Chapitre 04 — Orchestration

### Q04-001
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Implement orchestration patterns with parameters and dynamic expressions
- **Cours** : 04 §4.3

**Énoncé**
A Lookup activity named `GetTables` returns multiple rows (*First row only* is cleared). Which expression should you use in the **Items** setting of a ForEach activity?

- A. `@activity('GetTables').output.firstRow`
- B. `@activity('GetTables').output.value`
- C. `@pipeline().parameters.GetTables`
- D. `@item().GetTables`

**Réponse** : B

**Justifications**
- **A ❌** `firstRow` n'existe que si *First row only* est coché, et ne renvoie qu'une ligne.
- **B ✅** `output.value` est le **tableau** de toutes les lignes : c'est ce qu'attend le ForEach.
- **C ❌** C'est un paramètre de pipeline, pas la sortie de l'activité.
- **D ❌** `@item()` désigne l'élément courant **à l'intérieur** du ForEach.

**À retenir** : Lookup multi-lignes → `output.value` → ForEach.

---

### Q04-002
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Design and implement event-based triggers
- **Cours** : 04 §4.5

**Énoncé**
Partner files arrive in an ADLS Gen2 container at **unpredictable times**. A pipeline must process each file **as soon as it arrives**, while minimizing wasted runs. What should you configure?

- A. A schedule that runs the pipeline every minute
- B. A storage event trigger (Azure Blob Storage events, BlobCreated)
- C. A ForEach activity that waits for files
- D. An Until activity that polls the folder

**Réponse** : B

**Justifications**
- **A ❌** Une planification ajoute de la latence et lance beaucoup d'exécutions inutiles.
- **B ✅** Un **trigger sur événement** (BlobCreated) lance le pipeline **à l'arrivée** de chaque fichier.
- **C ❌** Un ForEach ne sait pas attendre des événements.
- **D ❌** Un Until qui interroge le dossier en boucle (polling) consomme des ressources et reste fragile.

**À retenir** : arrivée imprévisible d'un fichier = trigger sur événement.

---

### Q04-003
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement orchestration patterns with notebooks
- **Cours** : 04 §4.4

**Énoncé**
A pipeline runs notebook `NB_Clean`. The pipeline must receive the **number of rows processed** by the notebook to decide whether to continue. What should the notebook use?

- A. `print(row_count)`
- B. `notebookutils.notebook.exit(str(row_count))`
- C. `spark.conf.set("rows", row_count)`
- D. `return row_count`

**Réponse** : B

**Justifications**
- **A ❌** `print` écrit dans les logs. Le pipeline ne peut pas le lire.
- **B ✅** `notebookutils.notebook.exit()` renvoie une valeur. Le pipeline la lit avec `@activity('NB_Clean').output.result.exitValue`.
- **C ❌** Une configuration Spark reste interne à la session.
- **D ❌** `return` n'est pas valide au niveau d'une cellule de notebook.

**À retenir** : notebook → pipeline = `notebookutils.notebook.exit()`.

---

### Q04-004
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Choose between a pipeline and a notebook
- **Cours** : 04 §4.1

**Énoncé**
You need to copy 50 tables **incrementally** from an Azure SQL database to a lakehouse every night. The source tables have a `LastModified` column. The solution must **minimize development effort**. What should you use?

- A. A notebook with JDBC and a watermark table
- B. A Copy job configured for incremental copy
- C. A pipeline with Lookup, ForEach, Copy and Stored procedure activities
- D. A Dataflow Gen2 per table

**Réponse** : B

**Justifications**
- **A ❌** Cela fonctionne, mais demande beaucoup de code.
- **B ✅** Le **Copy job** gère la copie **incrémentale** (colonne de suivi) de plusieurs tables **sans code**.
- **C ❌** C'est le pattern classique, mais il demande plus de développement (table de watermark, expressions, procédure).
- **D ❌** Cinquante dataflows seraient lourds à maintenir et plus coûteux.

**À retenir** : « minimize development effort » + copie incrémentale = Copy job.

---

### Q04-005
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Implement orchestration patterns (error handling)
- **Cours** : 04 §4.2

**Énoncé**
A pipeline contains a Copy activity followed by a Notebook activity. You need to send a Teams message **only if the Copy activity fails**, and then mark the whole pipeline run as **Failed** with a custom error message. What should you do?

- A. Connect a Teams activity to the Copy activity with **On completion**, then add a Wait activity.
- B. Connect a Teams activity to the Copy activity with **On failure**, then connect a **Fail** activity after the Teams activity.
- C. Set the retry count of the Copy activity to 3.
- D. Connect a Teams activity to the Notebook activity with **On skip**.

**Réponse** : B

**Justifications**
- **A ❌** *On completion* s'exécute aussi en cas de **succès**. Et un Wait ne fait pas échouer le pipeline.
- **B ✅** *On failure* garantit l'exécution seulement en cas d'échec. L'activité **Fail** impose ensuite le statut Failed avec un message personnalisé. (Sans elle, un échec « géré » par un chemin On failure peut laisser le pipeline en **Succeeded**.)
- **C ❌** Les retries gèrent les erreurs transitoires, mais n'envoient aucune notification.
- **D ❌** *On skip* sur le notebook se déclencherait aussi pour d'autres raisons, et le pipeline ne serait pas marqué Failed.

**À retenir** : notifier → On failure. Forcer l'échec → Fail activity.

---

### Q04-006
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement orchestration patterns with notebooks
- **Cours** : 04 §4.4

**Énoncé**
You have three notebooks: Bronze, Silver and Gold. Silver depends on Bronze, and Gold depends on Silver. You want to run them from a single notebook, **in dependency order**, reusing **one Spark session**. What should you use?

- A. `notebookutils.notebook.runMultiple()` with a DAG definition
- B. Three separate pipeline schedules
- C. `%run` three times in parallel threads
- D. An Apache Airflow job

**Réponse** : A

**Justifications**
- **A ✅** `runMultiple()` accepte un **DAG** avec des `dependencies` et exécute les notebooks dans la **même session**.
- **B ❌** Des planifications séparées ne gèrent pas les dépendances, et chacune démarre sa propre session.
- **C ❌** `%run` inclut un notebook dans le notebook courant. Il ne gère pas de DAG en parallèle.
- **D ❌** Airflow est possible, mais disproportionné, et il ne réutilise pas une session Spark unique.

**À retenir** : DAG de notebooks dans une seule session = runMultiple.

---

### Q04-007
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Implement orchestration patterns with parameters
- **Cours** : 04 §4.3

**Énoncé**
During a pipeline run, you need to store a counter that is **updated inside a loop**. What should you use?

- A. A pipeline parameter
- B. A pipeline variable with a Set variable activity
- C. A library variable
- D. A Lookup activity

**Réponse** : B

**Justifications**
- **A ❌** Un paramètre est **constant** pendant toute l'exécution.
- **B ✅** Une **variable** se modifie pendant l'exécution, avec Set variable ou Append variable.
- **C ❌** Une variable de library dépend de l'environnement. On ne la modifie pas pendant l'exécution.
- **D ❌** Une Lookup lit des données. Elle ne stocke pas d'état.

**À retenir** : modifiable pendant l'exécution = variable.
