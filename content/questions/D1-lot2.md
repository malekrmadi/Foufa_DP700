# Banque de questions — Domaine 1 — Lot 2

> 28 questions (Ch.01 à Ch.04). Questions originales, rédigées dans le style de l'examen.

---

### Q01-008
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Fabric fundamentals (capacity)
- **Cours** : 01 §1.2

**Énoncé**
Your company uses a pay-as-you-go Fabric capacity that is only needed during business hours. You want to **stop paying for compute** at night while **keeping all data**. What should you do?

- A. Delete the workspaces every night.
- B. Pause the capacity at night.
- C. Unassign the workspaces from the capacity.
- D. Lower the Spark session timeout.

**Réponse** : B

**Justifications**
- **A ❌** Supprimer les workspaces détruirait les items et les données.
- **B ✅** Une capacité **pay-as-you-go** se **met en pause** : le calcul n'est plus facturé, mais les données restent dans OneLake (le stockage reste facturé).
- **C ❌** La capacité continuerait d'être facturée, et les items deviendraient inutilisables.
- **D ❌** Cela arrête les sessions Spark inactives, mais pas la facturation de la capacité.

**À retenir** : économiser la nuit = mettre en pause une capacité pay-as-you-go.

---

### Q01-009
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure Spark workspace settings
- **Cours** : 01 §1.3

**Énoncé**
A notebook that processes very large joins fails with memory errors on the starter pool. The workspace allows item-level compute customization. You need **bigger nodes** for this workload only. What should you do?

- A. Create a custom Spark pool with large nodes and attach it through an environment used by this notebook.
- B. Enable high concurrency mode.
- C. Switch to a Python notebook.
- D. Enable the shortcut cache.

**Réponse** : A

**Justifications**
- **A ✅** Un **custom pool** permet de choisir la taille des nœuds. L'**environnement** attaché au notebook applique ce calcul à cette charge seulement.
- **B ❌** Le high concurrency mode partage une session, mais n'ajoute pas de mémoire.
- **C ❌** Un notebook Python (sans Spark) tourne sur un seul nœud : c'est pire pour de très grosses jointures.
- **D ❌** Le shortcut cache sert à l'egress de S3 et GCS.

**À retenir** : plus de mémoire par nœud = custom pool (via un environnement).

---

### Q01-010
- **Type** : OUI-NON
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : OneLake and shortcuts
- **Cours** : 01 §1.5

**Énoncé**
For each statement, select Yes if true.
1. Deleting a shortcut deletes the data in the target location.
2. A OneLake (internal) shortcut uses the identity of the user who reads the data.
3. Each Fabric tenant has exactly one OneLake.

**Réponse** : Non, Oui, Oui

**Justifications**
- **1 Non ❌** Supprimer le **shortcut** ne supprime que le pointeur. (Attention : supprimer des **fichiers à travers** le shortcut, lui, les supprime dans la source.)
- **2 Oui ✅** Les shortcuts internes utilisent l'identité de l'utilisateur qui lit (passthrough).
- **3 Oui ✅** Il y a un seul OneLake par tenant.

**À retenir** : supprimer le shortcut ≠ supprimer les données.

---

### Q01-011
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Workspace identity / OneLake settings
- **Cours** : 01 §1.7

**Énoncé**
An ADLS Gen2 account is protected by a **firewall** that blocks public access. You must create a shortcut to it from a Fabric lakehouse **without storing any secret or user credential**. What should you use?

- A. A SAS token stored in the connection
- B. The workspace identity with trusted workspace access
- C. The account key
- D. An on-premises data gateway

**Réponse** : B

**Justifications**
- **A ❌** Un jeton SAS est un **secret**.
- **B ✅** La **workspace identity** (identité managée) et le **trusted workspace access** permettent de franchir le pare-feu sans aucun secret.
- **C ❌** La clé du compte est un secret, et un mauvais choix de sécurité.
- **D ❌** Une gateway on-premises sert aux sources sur site, pas à ce cas.

**À retenir** : pare-feu + aucun secret = workspace identity.

---

### Q01-012
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure Spark workspace settings
- **Cours** : 01 §1.3

**Énoncé**
You want Spark SQL and DataFrame queries to run faster **without changing any code**, by using a vectorized C++ engine. What should you enable?

- A. V-Order
- B. The native execution engine
- C. Dynamic allocation
- D. Autoscale

**Réponse** : B

**Justifications**
- **A ❌** V-Order optimise les fichiers à l'écriture, pas le moteur d'exécution.
- **B ✅** Le **native execution engine** (Velox/Gluten) accélère l'exécution sans modifier le code.
- **C ❌** L'allocation dynamique ajuste le nombre d'executors.
- **D ❌** L'autoscale ajuste le nombre de nœuds.

**À retenir** : plus rapide sans changer le code = native execution engine.

---

### Q01-013
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Lakehouse structure
- **Cours** : 01 §1.5

**Énoncé**
In a lakehouse, where should you land **raw CSV and JSON files** received from partners before processing?

- A. In the Tables section
- B. In the Files section
- C. In the SQL analytics endpoint
- D. In the default semantic model

**Réponse** : B

**Justifications**
- **A ❌** La section Tables est réservée aux tables Delta gérées.
- **B ✅** La section **Files** accepte n'importe quel format : c'est la zone de dépôt brute.
- **C ❌** Le SQL endpoint ne stocke pas de fichiers.
- **D ❌** Le semantic model sert à Power BI.

**À retenir** : fichiers bruts = Files/.

---

### Q01-014
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure domain workspace settings
- **Cours** : 01 §1.4

**Énoncé**
Your organization wants business users to **discover data by business area** (Finance, HR, Sales) in the OneLake catalog, and wants each area to manage some of its own settings. What should you implement?

- A. One capacity per business area
- B. Domains (and subdomains), with workspaces assigned to them
- C. Sensitivity labels named after each area
- D. Deployment pipelines per area

**Réponse** : B

**Justifications**
- **A ❌** Les capacités gèrent la puissance de calcul, pas la découverte des données.
- **B ✅** Les **domaines** regroupent les workspaces par métier, servent de **filtre** dans le catalog et permettent de **déléguer** certains paramètres.
- **C ❌** Les labels classent la **sensibilité** des données, pas le métier.
- **D ❌** Les deployment pipelines servent au cycle de vie.

**À retenir** : organisation par métier = domaines.

---

### Q02-008
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure version control
- **Cours** : 02 §2.2

**Énoncé**
A notebook shows the status **Conflict** in the Source control pane. What does it mean?

- A. The notebook has uncommitted changes only.
- B. The notebook was changed both in the workspace and in the remote branch since the last sync.
- C. The notebook was deleted from Git.
- D. The notebook is not supported by Git integration.

**Réponse** : B

**Justifications**
- **A ❌** Ce cas correspond au statut Uncommitted.
- **B ✅** **Conflict** : l'item a été modifié **des deux côtés**. Il faut résoudre le conflit avant tout Commit ou Update.
- **C ❌** Une suppression côté Git apparaît comme un changement entrant (Update required).
- **D ❌** Les notebooks sont pris en charge.

**À retenir** : Conflict = modifié des deux côtés.

---

### Q02-009
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Create and configure deployment pipelines
- **Cours** : 02 §2.3

**Énoncé**
What is the **maximum** number of stages in a Fabric deployment pipeline?

- A. 3
- B. 5
- C. 10
- D. Unlimited

**Réponse** : C

**Justifications**
- **A ❌** Trois stages, c'est la configuration **par défaut** (Development, Test, Production).
- **B ❌** Cinq n'est pas une limite.
- **C ✅** Un pipeline compte de 2 à **10** stages.
- **D ❌** Le nombre de stages est limité.

**À retenir** : 2 à 10 stages, 3 par défaut.

---

### Q02-010
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Create and configure deployment pipelines
- **Cours** : 02 §2.3

**Énoncé**
You deploy a report and its semantic model together from Dev to Test. In Test, the report automatically connects to the **Test copy** of the semantic model, not to the Dev one. What is this behavior called?

- A. Deployment rule
- B. Autobinding
- C. Branch out
- D. Mirroring

**Réponse** : B

**Justifications**
- **A ❌** Une deployment rule se configure **manuellement**, sur le stage cible.
- **B ✅** L'**autobinding** relie automatiquement un item à ses dépendances qui se trouvent dans le même stage.
- **C ❌** Branch out est une opération Git.
- **D ❌** Le mirroring réplique des bases de données.

**À retenir** : reliaison automatique dans le stage = autobinding.

---

### Q02-011
- **Type** : QCM
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure version control
- **Cours** : 02 §2.2

**Énoncé**
Which **two** Git providers can you connect a Fabric workspace to? (Select two.)

- A. Azure DevOps (Azure Repos)
- B. GitHub
- C. Bitbucket
- D. GitLab

**Réponse** : A, B

**Justifications**
- **A ✅** Azure DevOps est pris en charge.
- **B ✅** GitHub (et GitHub Enterprise) est pris en charge.
- **C ❌** Bitbucket n'est pas pris en charge nativement.
- **D ❌** GitLab n'est pas pris en charge nativement.

**À retenir** : Git dans Fabric = Azure DevOps ou GitHub.

---

### Q02-012
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Lifecycle management (CI/CD)
- **Cours** : 02 §2.5

**Énoncé**
Your DevOps team wants deployments to Fabric to be **triggered automatically from an Azure DevOps release pipeline** after a pull request is merged. What should they use?

- A. Manual deployment from the deployment pipeline UI
- B. The Fabric REST APIs (deployment pipeline or Git APIs, or the fabric-cicd library) called from Azure DevOps
- C. A Fabric data pipeline with a Copy activity
- D. Shortcuts between workspaces

**Réponse** : B

**Justifications**
- **A ❌** Un déploiement manuel ne répond pas à la demande d'automatisation.
- **B ✅** Les **API REST** de Fabric (deployment pipelines, Git *update from Git*) ou la librairie **fabric-cicd** s'appellent depuis Azure DevOps ou GitHub Actions.
- **C ❌** Un data pipeline déplace des données, il ne déploie pas des items.
- **D ❌** Les shortcuts ne déploient rien.

**À retenir** : CI/CD externe = API REST de Fabric.

---

### Q02-013
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement database projects
- **Cours** : 02 §2.4

**Énoncé**
What artifact does building a SQL database project produce, and what is it used for?

- A. A .pbix file used to publish reports
- B. A DACPAC that describes the schema and is published to a target database
- C. A .whl file installed in an environment
- D. A JSON pipeline definition

**Réponse** : B

**Justifications**
- **A ❌** Un fichier .pbix est un fichier Power BI Desktop.
- **B ✅** Le **DACPAC** décrit le schéma. Le *publish* le compare à la cible et applique les différences.
- **C ❌** Un .whl est une librairie Python.
- **D ❌** Une définition JSON de pipeline n'a rien à voir avec un projet SQL.

**À retenir** : build → DACPAC → publish.

---

### Q02-014
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Create and configure deployment pipelines
- **Cours** : 02 §2.3

**Énoncé**
You want a semantic model in the Production stage to connect to the production SQL server, while the Dev stage uses the development server. The model uses a data source connection. What should you configure?

- A. A data source rule on the Production stage
- B. A parameter rule on the Development stage
- C. A sensitivity label
- D. A new Git branch

**Réponse** : A

**Justifications**
- **A ✅** Une **data source rule** sur le stage **cible** remplace la source de données au moment du déploiement.
- **B ❌** Une règle se configure sur le stage **cible**, pas sur Dev.
- **C ❌** Un label ne change pas la source de données.
- **D ❌** Une branche Git ne change pas la source de données d'un stage.

**À retenir** : changer de serveur par stage = data source rule (stage cible).

---

### Q03-008
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Implement workspace-level access controls
- **Cours** : 03 §3.2

**Énoncé**
A user must be able to **add Contributors and Viewers** to a workspace and **share items**, but must **not** be able to delete the workspace or add Admins. Which role meets the requirement with least privilege?

- A. Admin
- B. Member
- C. Contributor
- D. Viewer

**Réponse** : B

**Justifications**
- **A ❌** L'Admin peut supprimer le workspace et ajouter des admins : c'est trop.
- **B ✅** Le **Member** ajoute des Members, Contributors et Viewers, et partage des items.
- **C ❌** Le Contributor ne gère pas les accès.
- **D ❌** Le Viewer est en lecture seule.

**À retenir** : gérer l'accès sans être admin = Member.

---

### Q03-009
- **Type** : CODE
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Implement row-level security
- **Cours** : 03 §3.4

**Énoncé**
Complete the T-SQL statement that activates the row-level security filter.

```sql
CREATE SECURITY POLICY Security.RegionPolicy
    ADD [ 1 ] PREDICATE Security.fn_region_filter(Region) ON dbo.Sales
    WITH (STATE = ON);
```
- A. `BLOCK`
- B. `FILTER`
- C. `MASK`
- D. `DENY`

**Réponse** : B

**Justifications**
- **A ❌** Les BLOCK predicates (qui bloquent l'écriture) **ne sont pas pris en charge** dans Fabric.
- **B ✅** Le **FILTER predicate** filtre les lignes en lecture.
- **C ❌** MASK relève du masquage dynamique, avec une syntaxe différente.
- **D ❌** DENY est une instruction de permission, pas un prédicat.

**À retenir** : RLS Fabric = FILTER predicate.

---

### Q03-010
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Implement dynamic data masking
- **Cours** : 03 §3.4

**Énoncé**
The HR team must see the **real values** of masked columns in Warehouse WH1, while other users keep seeing masked values. The HR team members are workspace Viewers. What should you do?

- A. Make them workspace Contributors.
- B. `GRANT UNMASK TO [HR_Team];`
- C. Remove the masks.
- D. Grant them ReadAll.

**Réponse** : B

**Justifications**
- **A ❌** Cela démasque aussi, mais donne beaucoup trop de droits : le moindre privilège n'est pas respecté.
- **B ✅** La permission **UNMASK** permet de voir les valeurs réelles.
- **C ❌** Les autres utilisateurs verraient alors les vraies valeurs.
- **D ❌** ReadAll concerne les fichiers OneLake, pas le masquage T-SQL.

**À retenir** : voir les vraies valeurs = UNMASK.

---

### Q03-011
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Apply sensitivity labels
- **Cours** : 03 §3.6

**Énoncé**
A lakehouse is labeled **Highly Confidential**. A user creates a report from its semantic model and exports it to Excel. What happens to the label?

- A. The label is lost on export.
- B. The report inherits the label and the label follows the exported file.
- C. The export is always blocked.
- D. The label only applies inside the lakehouse.

**Réponse** : B

**Justifications**
- **A ❌** Les labels Purview **suivent** les exports pris en charge.
- **B ✅** Avec l'**héritage en aval**, le label passe au rapport, puis il **accompagne le fichier exporté** (avec chiffrement si le label le prévoit).
- **C ❌** L'export n'est pas forcément bloqué : cela dépend de la politique.
- **D ❌** Le label s'étend aux items en aval.

**À retenir** : les labels se propagent en aval et suivent l'export.

---

### Q03-012
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Implement item-level access controls
- **Cours** : 03 §3.3, §3.4

**Énoncé**
A partner must query **only** the table `dbo.PublicPrices` in Warehouse WH1 through T-SQL. They must not see any other table and have no workspace role. What should you do?

- A. Share WH1 with ReadData.
- B. Share WH1 without additional permissions (Read only), then `GRANT SELECT ON dbo.PublicPrices` to the partner.
- C. Add the partner as a workspace Viewer.
- D. Share WH1 with ReadAll.

**Réponse** : B

**Justifications**
- **A ❌** ReadData donne accès à **toutes** les tables.
- **B ✅** Avec la seule permission **Read**, le partenaire peut se connecter mais ne voit aucune donnée. Un `GRANT SELECT` ciblé ouvre une seule table.
- **C ❌** Un Viewer voit tous les items du workspace et peut lire les données.
- **D ❌** ReadAll donne accès aux fichiers OneLake : c'est trop large.

**À retenir** : une seule table = Read + GRANT ciblé.

---

### Q03-013
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Configure workspace logging
- **Cours** : 03 §3.6, 11 §11.1

**Énoncé**
You need to collect detailed **logs and metrics** of the items in a workspace and query them with **KQL**. What should you enable?

- A. The Capacity Metrics app
- B. Workspace monitoring
- C. Git integration
- D. Endorsement

**Réponse** : B

**Justifications**
- **A ❌** Capacity Metrics montre la consommation de CU dans un rapport, pas des logs KQL par workspace.
- **B ✅** Le **workspace monitoring** crée une Eventhouse de monitoring, interrogeable en **KQL**.
- **C ❌** Git versionne le code.
- **D ❌** L'endorsement signale la confiance accordée à un item.

**À retenir** : logs du workspace en KQL = workspace monitoring.

---

### Q03-014
- **Type** : OUI-NON
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Security in the SQL analytics endpoint
- **Cours** : 03 §3.4, 07 §7.5

**Énoncé**
For each statement about the **SQL analytics endpoint** of a lakehouse, select Yes if true.
1. You can create row-level security policies on it.
2. You can run UPDATE statements on its tables.
3. You can create views on it.

**Réponse** : Oui, Non, Oui

**Justifications**
- **1 Oui ✅** La sécurité T-SQL (GRANT, RLS, CLS, DDM) se configure sur le SQL endpoint.
- **2 Non ❌** Les tables sont **en lecture seule** depuis le SQL endpoint. On les modifie avec Spark.
- **3 Oui ✅** On peut créer des vues, des fonctions et des procédures.

**À retenir** : SQL endpoint = lecture + objets + sécurité, sans DML.

---

### Q04-008
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Ingest data by using pipelines
- **Cours** : 04 §4.2

**Énoncé**
A pipeline must process **every file** in the folder `raw/daily/`. Which activity returns the **list of files**?

- A. Lookup
- B. Get Metadata with the *Child items* field
- C. Filter
- D. Script

**Réponse** : B

**Justifications**
- **A ❌** Une Lookup lit le **contenu** d'un dataset (des lignes), pas la liste des fichiers d'un dossier.
- **B ✅** **Get Metadata** avec **childItems** renvoie la liste des fichiers et sous-dossiers.
- **C ❌** Filter filtre un tableau existant. Il peut servir **après** Get Metadata.
- **D ❌** Script exécute du SQL.

**À retenir** : lister des fichiers = Get Metadata (childItems).

---

### Q04-009
- **Type** : QCU
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Orchestration patterns
- **Cours** : 04 §4.2

**Énoncé**
You need a loop **inside** a ForEach activity (for each country, for each table). What is the supported design?

- A. Place a second ForEach directly inside the first ForEach.
- B. Inside the ForEach, use an Invoke pipeline activity that calls a child pipeline containing the second ForEach.
- C. Use an Until activity with a counter inside the ForEach.
- D. Use two parallel ForEach activities.

**Réponse** : B

**Justifications**
- **A ❌** On **ne peut pas imbriquer** un ForEach directement dans un ForEach.
- **B ✅** Le pattern **parent/enfant** avec Invoke pipeline contourne cette limite.
- **C ❌** Simuler une boucle avec un compteur est fragile et complexe. L'imbrication des activités de boucle est limitée : le pattern recommandé reste le pipeline enfant.
- **D ❌** Deux boucles parallèles ne forment pas une boucle imbriquée.

**À retenir** : ForEach imbriqué = Invoke pipeline vers un pipeline enfant.

---

### Q04-010
- **Type** : CODE
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Parameters and dynamic expressions
- **Cours** : 04 §4.3

**Énoncé**
Inside a ForEach whose items come from a Lookup, the Copy activity source table must be the `TableName` column of the current row. Complete the expression.

```text
@[ 1 ].TableName
```
- A. `pipeline().parameters`
- B. `item()`
- C. `activity('Lookup').output.firstRow`
- D. `variables('TableName')`

**Réponse** : B

**Justifications**
- **A ❌** Un paramètre de pipeline est le même pour toutes les itérations.
- **B ✅** `@item()` désigne l'**élément courant** du ForEach.
- **C ❌** `firstRow` désigne toujours la première ligne seulement.
- **D ❌** Une variable n'est pas l'élément courant, et elle n'est pas sûre en parallèle.

**À retenir** : élément courant = @item().

---

### Q04-011
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Design and implement schedules
- **Cours** : 04 §4.5

**Énoncé**
A pipeline must run at **06:00 and 18:00 Paris time** every weekday. What should you configure?

- A. An event-based trigger
- B. A schedule on the pipeline with the right time zone, times and weekdays
- C. A Wait activity of 12 hours in a loop
- D. A notebook that calls the pipeline

**Réponse** : B

**Justifications**
- **A ❌** Le besoin est **horaire**, pas lié à un événement.
- **B ✅** La **planification** (schedule) prend en charge la récurrence, les jours, les heures et le **fuseau horaire**.
- **C ❌** Une boucle avec Wait est fragile et coûteuse.
- **D ❌** C'est inutilement complexe.

**À retenir** : horaire fixe = schedule (avec fuseau horaire).

---

### Q04-012
- **Type** : QCU
- **Niveau** : 2
- **Domaine** : D1
- **Compétence** : Choose between a pipeline and a notebook
- **Cours** : 04 §4.1

**Énoncé**
You need to apply complex business rules, parse nested JSON and use a Python library to clean **800 GB** of data daily. Which item should perform the transformation?

- A. A Dataflow Gen2
- B. A notebook
- C. A Copy activity
- D. A Lookup activity

**Réponse** : B

**Justifications**
- **A ❌** Un dataflow serait moins adapté aux logiques complexes et aux gros volumes, et il ne permet pas d'utiliser une librairie Python.
- **B ✅** Le **notebook** (Spark) gère les gros volumes, le JSON imbriqué et les librairies Python.
- **C ❌** La Copy activity copie sans transformation complexe.
- **D ❌** La Lookup lit des données de contrôle.

**À retenir** : transformation complexe et volumineuse = notebook.

---

### Q04-013
- **Type** : ORDRE
- **Niveau** : 3
- **Domaine** : D1
- **Compétence** : Incremental load orchestration
- **Cours** : 04 §4.6, 05 §5.4

**Énoncé**
Arrange the pipeline activities to implement a **watermark-based incremental load**.

- A. Copy data with a query filtered between the old and the new watermark
- B. Lookup the new watermark (MAX of ModifiedDate in the source)
- C. Stored procedure that updates the watermark table
- D. Lookup the old watermark from the control table

**Réponse** : D → B → A → C

**Justifications**
- **D** On lit d'abord l'ancien watermark (le dernier chargement).
- **B** On fixe ensuite la borne haute, pour ne pas manquer les lignes qui arrivent pendant la copie.
- **A** On copie seulement les lignes de l'intervalle.
- **C** On met à jour le watermark **après** une copie réussie.

**À retenir** : ancien → nouveau → copie → mise à jour.

---

### Q04-014
- **Type** : QCU
- **Niveau** : 1
- **Domaine** : D1
- **Compétence** : Orchestration patterns
- **Cours** : 04 §4.2

**Énoncé**
Which dependency condition runs the next activity **regardless of whether** the previous activity succeeded or failed?

- A. On success
- B. On failure
- C. On completion
- D. On skip

**Réponse** : C

**Justifications**
- **A ❌** *On success* ne s'exécute qu'en cas de réussite.
- **B ❌** *On failure* ne s'exécute qu'en cas d'échec.
- **C ✅** *On completion* s'exécute dans tous les cas, une fois l'activité terminée.
- **D ❌** *On skip* s'exécute seulement si l'activité n'a pas été exécutée.

**À retenir** : dans tous les cas = On completion.
