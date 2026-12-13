# Chapitre 12 — Optimisation des performances

> **Domaine** : D3 — Monitor and optimize an analytics solution
> **Durée estimée** : 2 h 30 cours + 1 h 30 pratique
> **Compétences du study guide** : *Optimize performance* — optimize a lakehouse table, a pipeline, a data warehouse, eventstreams and eventhouses, Spark performance, query performance.

---

## 12.1 Optimiser une table Delta (Lakehouse)

### Le problème n°1 : les petits fichiers (*small file problem*)
Les écritures fréquentes (streaming, petits appends) créent des **milliers de petits fichiers Parquet**. Chaque lecture doit les ouvrir un par un, ce qui la rend lente.

| Technique | Ce qu'elle fait | Commande / paramètre |
|---|---|---|
| **OPTIMIZE** (*bin-compaction*) | **Fusionne les petits fichiers** en gros fichiers (environ 1 Go par défaut) | `OPTIMIZE silver_sales` |
| **Z-ORDER** | **Co-localise** les données selon des colonnes souvent filtrées : les lectures sautent plus de fichiers (*data skipping*) | `OPTIMIZE silver_sales ZORDER BY (CustomerID)` |
| **V-Order** | Optimisation **à l'écriture** des fichiers Parquet (tri, encodage, compression), compatible Parquet. **Accélère fortement les lectures** de Power BI (**Direct Lake**), du SQL endpoint et du warehouse. Coûte un peu à l'écriture | `OPTIMIZE t VORDER` ; propriété de session `spark.sql.parquet.vorder.default=true` (anciennement `spark.sql.parquet.vorder.enabled`) ; propriété de table `delta.parquet.vorder.enabled` |
| **Optimize Write** | Réduit le nombre de fichiers **au moment de l'écriture** (regroupement avant d'écrire) | `spark.microsoft.delta.optimizeWrite.enabled=true` |
| **Auto compaction** | Compacte automatiquement après les écritures | `spark.databricks.delta.autoCompact.enabled` / propriété de table |
| **VACUUM** | **Supprime les fichiers obsolètes** qui ne sont plus référencés (après un OPTIMIZE, un UPDATE ou un DELETE). Réduit le **stockage**. **Ne rend pas les requêtes plus rapides** | `VACUUM silver_sales RETAIN 168 HOURS` (7 jours par défaut) |
| **Table maintenance** (interface) | Lakehouse → clic droit sur la table → *Maintenance* : OPTIMIZE (+ V-Order, + Z-Order) et VACUUM sans code | Aussi via l'API REST |
| **Partitionnement** | Pour les **très grosses** tables, sur une colonne à **faible cardinalité** souvent filtrée (date) | `partitionBy("Year")` |

> ⚠️ **VACUUM et time travel** : après un `VACUUM RETAIN 168 HOURS`, on ne peut plus remonter **au-delà de 7 jours**. Une rétention **inférieure à 7 jours** est bloquée par défaut (garde-fou `spark.databricks.delta.retentionDurationCheck.enabled`), parce qu'elle peut casser les lectures en cours.

### Les profils de ressources (*resource profiles*)
Les nouveaux workspaces Fabric appliquent un profil Spark qui règle d'un coup V-Order, Optimize Write, etc. :
| Profil | Pour | V-Order |
|---|---|---|
| **writeHeavy** (défaut des nouveaux workspaces) | Ingestion et ETL intensifs | Désactivé |
| **readHeavyForSpark** | Lectures Spark fréquentes | Désactivé, optimize write activé |
| **readHeavyForPBI** | Tables lues par Power BI / Direct Lake / SQL | **Activé** |

> Conséquence : dans un workspace récent, **V-Order n'est plus actif par défaut**. Si une table Gold est lue par Power BI en Direct Lake, **activez V-Order** sur cette table ou passez au profil readHeavyForPBI.

---

## 12.2 Optimiser Spark

| Levier | Détail |
|---|---|
| **Native execution engine** | Moteur vectorisé en C++ : gain important **sans changer le code**. Activé dans l'environnement ou le workspace |
| **Taille du pool et autoscale** | Plus de nœuds, ou des nœuds plus gros pour la mémoire ; allocation dynamique des executors |
| **Starter pool / high concurrency** | Réduisent le **temps de démarrage** (pas le temps de calcul) |
| **Broadcast join** | Petite table jointe à une grande : aucun shuffle (`F.broadcast`) |
| **AQE** (Adaptive Query Execution) | Activé par défaut. Ajuste les partitions, gère le skew des jointures et convertit en broadcast |
| **Cache** | `df.cache()` / `persist()` pour un DataFrame **réutilisé plusieurs fois** dans le même job |
| **Partitions** | `repartition(n)` (avec shuffle) pour augmenter ou équilibrer ; `coalesce(n)` (sans shuffle) pour **réduire** avant écriture ; `spark.sql.shuffle.partitions` |
| **Data skew** | Salting, AQE skew join, repartition sur une autre clé |
| **Filtrer tôt** (*predicate pushdown*) et **lire seulement les colonnes utiles** | Parquet et Delta sautent les fichiers et les colonnes inutiles |
| **Éviter** | `collect()`, les UDF Python lentes (préférer les fonctions natives `F.*`), `inferSchema` sur de gros fichiers |
| **Autotune** | Réglage automatique de certaines configurations Spark par ML (préversion selon les versions) |

---

## 12.3 Optimiser le Warehouse et les requêtes SQL

| Levier | Détail |
|---|---|
| **Ingérer par gros lots** | Préférer **COPY INTO, CTAS, INSERT … SELECT** en masse aux **INSERT ligne par ligne** (*trickle inserts*) qui créent beaucoup de petits fichiers et de versions |
| **Statistiques** | Automatiques. Après un gros chargement, `UPDATE STATISTICS`, ou `CREATE STATISTICS` sur les colonnes de jointure ou de filtre |
| **Types de données** | Les **plus petits types adaptés** : `int` plutôt que `bigint` si c'est suffisant, `varchar(50)` plutôt que `varchar(8000)`, `date` plutôt que `datetime2` |
| **Data clustering** | `CLUSTER BY (col)` à la création de la table : co-localise les données selon des colonnes filtrées (data skipping), équivalent du Z-order pour le warehouse (fonctionnalité récente ; vérifier le statut) |
| **Result set caching** | Résultats réutilisés pour des requêtes répétées identiques |
| **Compaction automatique** | Le warehouse compacte et ramasse les fichiers lui-même (aucun OPTIMIZE ni VACUUM manuel) |
| **Requêtes** | Filtrer tôt, éviter `SELECT *`, éviter les fonctions sur les colonnes de jointure ou de filtre, privilégier les jointures sur des entiers |
| **Diagnostic** | Query insights (`long_running_queries`), plan d'exécution estimé (`SHOWPLAN_XML`) |

---

## 12.4 Optimiser les pipelines

| Levier | Détail |
|---|---|
| **Parallélisme** | ForEach non séquentiel ; plusieurs Copy en parallèle |
| **Copy : Intelligent throughput optimization** (ex-DIU) et **degree of copy parallelism** | Plus de ressources et de threads pour la copie |
| **Partition option** de la Copy | Lecture parallèle d'une source SQL (*dynamic range* / partitions physiques) |
| **Staging** | Copie en deux étapes pour certaines sources ou destinations |
| **Format de destination** | Parquet ou Delta plutôt que CSV |
| **Incrémental** | Ne copier que le delta (watermark, CDC, Copy job incrémental) |
| **Dataflow** | Fast Copy, staging, query folding |

---

## 12.5 Optimiser les Eventstreams et les Eventhouses

| Levier | Détail |
|---|---|
| **Caching policy** | Mettre dans le hot cache **les périodes interrogées** (ni trop : coûte des CU, ni trop peu : requêtes lentes) |
| **Retention policy** | Ne garder que le nécessaire (rétention courte sur les tables brutes) |
| **Materialized views** | Pré-agréger les requêtes fréquentes (dashboards) |
| **Update policies** | Transformer une fois, à l'ingestion, plutôt qu'à chaque requête |
| **Partitioning policy** | Partitionner sur une clé fréquemment filtrée (par exemple `TenantId`) pour les très gros volumes |
| **Requêtes KQL** | Filtrer en premier sur le **temps** (`where Timestamp > ago(…)`), `has` plutôt que `contains`, `project` tôt, petite table à **gauche** du join (ou hint de stratégie) |
| **Ingestion** | Streaming ingestion pour la latence la plus faible ; batching pour le débit |
| **Eventstream** | Assez de **partitions** côté source (Event Hubs) ; **throughput level** de l'Eventstream ; filtrer tôt ; éviter les transformations inutiles |
| **Always-on / minimum consumption** | Supprime la latence de démarrage de l'Eventhouse (au prix de CU constants) |

---

## 🎯 Pièges de l'examen

1. **VACUUM n'accélère pas les requêtes** : il libère du stockage. C'est **OPTIMIZE** qui accélère, en fusionnant les petits fichiers.
2. **V-Order** profite surtout aux **lectures Power BI (Direct Lake) et SQL**. Il ralentit un peu l'écriture. Il est désactivé par défaut dans les nouveaux workspaces (profil writeHeavy).
3. **Z-ORDER** demande une colonne **souvent filtrée** et à **forte cardinalité**. Le **partitionnement** demande une colonne à **faible cardinalité**.
4. **`coalesce`** réduit les partitions **sans shuffle**. **`repartition`** fait un shuffle.
5. **Warehouse** : pas d'OPTIMIZE ni de VACUUM manuel. On optimise par les **lots**, les **statistiques** et les **types**.
6. **Requêtes KQL lentes sur des données d'il y a 60 jours** avec un hot cache de 30 jours : augmenter le **caching policy** (ou accepter des requêtes plus lentes sur le froid).
7. **Démarrage lent** et **exécution lente** sont deux problèmes différents. Starter pool et high concurrency règlent le démarrage. Native engine, partitions et broadcast règlent l'exécution.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Small file problem, bin-compaction | Problème des petits fichiers, compaction |
| V-Order, Z-Order, data skipping | Tri à l'écriture, co-localisation, saut de fichiers |
| Optimize write, auto compaction | Écriture optimisée, compaction automatique |
| VACUUM, retention | Nettoyage, rétention |
| Resource profile (writeHeavy, readHeavyForPBI) | Profil de ressources |
| Native execution engine, AQE | Moteur natif, exécution adaptative |
| Trickle insert, statistics, data clustering | Insertion au compte-gouttes, statistiques, regroupement de données |

---

## 📄 FICHE SYNTHÈSE — Chapitre 12

| Symptôme / besoin | Solution |
|---|---|
| Trop de petits fichiers, lectures lentes | OPTIMIZE (+ optimize write, auto compaction) |
| Filtre fréquent sur une colonne à forte cardinalité | ZORDER BY (lakehouse) / CLUSTER BY (warehouse) |
| Rapports Direct Lake lents | V-Order (OPTIMIZE … VORDER, profil readHeavyForPBI) |
| Stockage qui gonfle après des UPDATE ou OPTIMIZE | VACUUM (7 jours minimum par défaut) |
| Maintenance sans code | Table maintenance (lakehouse) |
| Spark plus rapide sans changer le code | Native execution engine |
| Jointure avec une petite table | Broadcast |
| Une tâche interminable | Data skew → AQE, salting, repartition |
| Réduire le nombre de fichiers en sortie | coalesce(n) |
| DataFrame réutilisé plusieurs fois | cache() |
| Chargement lent dans le warehouse | Lots (COPY INTO / CTAS), pas de trickle insert |
| Mauvais plans SQL après un gros chargement | UPDATE STATISTICS |
| Copy lente | Parallélisme, ITO/DIU, partition option, incrémental |
| KQL lent sur les données récentes | Materialized view, filtre de temps en premier, has |
| KQL lent sur les données anciennes | Allonger la caching policy |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Commande qui fusionne les petits fichiers Delta ? | OPTIMIZE |
| 2 | VACUUM accélère-t-il les requêtes ? | Non, il libère du stockage |
| 3 | Rétention VACUUM par défaut ? | 7 jours (168 heures) |
| 4 | Qui profite le plus de V-Order ? | Power BI Direct Lake et les lectures SQL |
| 5 | Profil de ressources par défaut des nouveaux workspaces ? | writeHeavy (V-Order désactivé) |
| 6 | Z-ORDER sur quelle colonne ? | Souvent filtrée et à forte cardinalité |
| 7 | Partitionner sur quelle colonne ? | À faible cardinalité (date, année) |
| 8 | coalesce ou repartition pour réduire sans shuffle ? | coalesce |
| 9 | Accélérer Spark sans changer le code ? | Native execution engine |
| 10 | Doit-on faire OPTIMIZE dans le warehouse ? | Non, la compaction est automatique |
| 11 | Pourquoi éviter les INSERT ligne par ligne dans le warehouse ? | Ils créent beaucoup de petits fichiers et de versions (trickle inserts) |
| 12 | Que faire après un gros chargement dans le warehouse ? | UPDATE STATISTICS |
| 13 | Pré-agréger pour des dashboards KQL ? | Materialized view |
| 14 | Premier filtre d'une requête KQL performante ? | Le temps (Timestamp > ago(...)) |
