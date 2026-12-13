# Chapitre 11 — Monitoring & résolution d'erreurs

> **Domaine** : D3 — Monitor and optimize an analytics solution
> **Durée estimée** : 2 h 30 cours + 1 h 30 pratique
> **Compétences du study guide** : *Monitor Fabric items* — monitor data ingestion, data transformation, semantic model refresh; configure alerts. *Identify and resolve errors* — pipeline, dataflow, notebook, eventhouse, eventstream, T-SQL and shortcut errors.

---

## 11.1 Les outils de monitoring

| Outil | Ce qu'il montre | Pour qui |
|---|---|---|
| **Monitor hub** (Monitoring) | Historique et statut des **exécutions** : pipelines, notebooks, Spark job definitions, dataflows Gen2, semantic model refresh, Copy jobs, etc. Filtres par statut, type, workspace, date | Tout utilisateur (sur les items auxquels il a accès) |
| **Pipeline run details** | Statut, durée et **entrées/sorties de chaque activité**, détails de la Copy (lignes lues/écrites, débit, DIU) | Développeur |
| **Spark monitoring** (détail de l'application, **Spark UI**, Spark History Server) | Jobs, stages, tâches, executors, logs du driver, **data skew**, spill | Data engineer |
| **Dataflow refresh history** | Statut par requête et par table, durée, erreurs | Développeur |
| **Query insights** (Warehouse et SQL endpoint) | Vues système `queryinsights.exec_requests_history`, `long_running_queries`, `frequently_run_queries` | Développeur SQL |
| **DMV** (Warehouse) | `sys.dm_exec_requests`, `sys.dm_exec_sessions`, `sys.dm_exec_connections`, requêtes **en cours** (et `KILL`) | Développeur SQL |
| **Workspace monitoring** | Une **Eventhouse de monitoring** dans le workspace, avec les **logs et métriques** détaillés des items (requêtes de l'Eventhouse, opérations du semantic model, GraphQL…), **interrogeables en KQL**, et des dashboards | Admin du workspace |
| **Capacity Metrics app** (Microsoft Fabric Capacity Metrics) | **Consommation de CU** par item et par opération, **throttling**, overages, tendances sur 14 jours | Admin de capacité |
| **Admin monitoring workspace** | Rapports d'audit et d'utilisation au niveau du tenant | Admin Fabric |
| **Eventstream** : onglet *Data insights* / *Runtime logs* | Débit d'événements, erreurs, avertissements | Développeur temps réel |

### Comprendre le throttling (Capacity Metrics)
| Dépassement lissé (*overage*) | Effet |
|---|---|
| ≤ 10 minutes de consommation future | **Overage protection** : aucun impact |
| 10 à 60 minutes | **Interactive delay** : les requêtes interactives sont **retardées** (20 s) |
| 60 minutes à 24 h | **Interactive rejection** : les requêtes interactives sont **rejetées** |
| > 24 h | **Background rejection** : les jobs en arrière-plan sont **aussi rejetés** |

Solutions : **optimiser** les jobs gourmands (identifiés dans Capacity Metrics), **étaler** les planifications, **augmenter le SKU** (scale up), répartir les workspaces sur plusieurs capacités, ou utiliser **Autoscale Billing for Spark** (le Spark est facturé à part, hors capacité).

---

## 11.2 Configurer des alertes

| Besoin | Solution |
|---|---|
| E-mail ou Teams quand un **pipeline échoue** | Activité **Office 365 Outlook / Teams** sur le chemin **On failure**, ou **Activator** sur l'événement *Fabric job events* (job failed) depuis le **Real-Time hub** |
| Alerte sur un **seuil de données** (temps réel) | **Activator** (depuis un Eventstream, une Eventhouse ou un Real-Time Dashboard) |
| Alerte sur un **visuel Power BI** | *Set alert* → Activator |
| Notification d'échec de **refresh d'un semantic model** | Paramètre du semantic model (*refresh failure notifications*) |
| Alerte de **capacité** (consommation élevée) | Notifications de capacité (admin portal) |
| Alerte sur un **échec de dataflow** | Activator sur les job events, ou pipeline avec chemin On failure |

---

## 11.3 Résoudre les erreurs par type d'item

### Pipelines
| Symptôme | Cause probable | Correction |
|---|---|---|
| Copy échoue avec une erreur d'**authentification** | Credentials expirés ou mot de passe changé, permissions sur la source | Mettre à jour la **connexion** ; workspace identity / service principal |
| Copy échoue sur une **source on-premises** | Gateway arrêté ou hors ligne, mauvaise version | Vérifier le **gateway** (statut, mise à jour) |
| Erreur de **conversion de type** ou de schéma | Le schéma source a changé, mapping invalide | Revoir le **mapping**, activer la **fault tolerance** (*skip incompatible rows*) et le log des lignes rejetées |
| Échecs **intermittents** (timeout réseau, throttling de la source) | Erreurs transitoires | **Retry** + **retry interval** sur l'activité |
| L'expression dynamique échoue | Syntaxe, propriété inexistante (`firstRow` alors que *First row only* est décoché) | Vérifier l'**output** de l'activité précédente dans le détail de l'exécution |
| Le ForEach est lent | Exécution séquentielle | Décocher *Sequential*, augmenter le batch count |

### Dataflows Gen2
| Symptôme | Correction |
|---|---|
| Erreur de credentials ou de gateway | Mettre à jour la connexion, vérifier le gateway |
| Erreur à l'écriture dans le warehouse | Activer le **staging** |
| Erreur de type sur certaines lignes | *Replace errors* / *Remove errors*, corriger le type |
| Refresh très long | Activer Fast Copy, vérifier le **query folding**, le staging |
| Timeout | Découper le dataflow, utiliser l'incremental refresh |

### Notebooks / Spark
| Symptôme | Cause / correction |
|---|---|
| **OutOfMemory** (driver) | `collect()` ou `toPandas()` sur un gros DataFrame → les éviter ; plus gros nœuds (custom pool) |
| OutOfMemory (executor), **spill**, une tâche très longue | **Data skew** (une clé surreprésentée) → repartitionner, salting, AQE ; broadcast pour les petites tables |
| `Table or view not found` | Pas de **default lakehouse** attaché, ou mauvais nom ou chemin |
| `ModuleNotFoundError` | Librairie absente → l'ajouter à l'**Environment** |
| Session longue à démarrer | Custom pool ou librairies → starter pool, high concurrency |
| Job refusé (*capacity limit / 430 TooManyRequestsForCapacity*) | Limite de concurrence Spark de la capacité atteinte → étaler les jobs, queueing, SKU plus grand |
| MERGE en erreur (*multiple source rows matched*) | Dédoublonner la source |
| `ConcurrentAppendException` / conflit Delta | Deux jobs qui écrivent sur la même table ou partition → sérialiser, ou séparer les partitions |

### Eventhouse / KQL
| Symptôme | Correction |
|---|---|
| Ingestion échouée (mapping, format) | `.show ingestion failures`, vérifier l'**ingestion mapping** et le format (JSON/CSV) |
| Requêtes lentes sur des données anciennes | Données hors du **hot cache** → ajuster la **caching policy** |
| Données supprimées trop tôt | **Retention policy** trop courte |
| Update policy qui échoue | Tester la fonction ; `IsTransactional` peut faire échouer l'ingestion source |
| Requête refusée (limite de mémoire ou de résultat) | Filtrer plus tôt (`where` en premier), éviter `contains` (préférer `has`), limiter le résultat |

### Eventstreams
| Symptôme | Correction |
|---|---|
| Aucune donnée dans la destination | Vérifier le statut de la source et de la destination (*Active*), les **runtime logs**, et le **format** (JSON attendu) |
| Erreurs de schéma ou de type | Ajuster *Manage fields*, et le format de sérialisation |
| Source Event Hubs inaccessible | **Consumer group** dédié, clé d'accès ou permissions, pare-feu |

### T-SQL (Warehouse)
| Symptôme | Correction |
|---|---|
| Type de données non pris en charge | Utiliser les types pris en charge (`datetime2`, `varchar`…) |
| Conflit de mise à jour (*snapshot isolation update conflict*) | Deux transactions modifient la **même table** en même temps → sérialiser les écritures, réessayer |
| Requête bloquée ou trop longue | `sys.dm_exec_requests` → `KILL <session_id>` ; analyser avec Query insights |
| `Permission denied` | GRANT manquant, ou l'utilisateur n'a que *Read* sans *ReadData* |
| COPY INTO échoue | Chemin, credentials (SAS / Entra), format, ERRORFILE pour les lignes rejetées |

### Shortcuts
| Symptôme | Correction |
|---|---|
| Shortcut en erreur / données inaccessibles | Credentials de la **connexion** expirés (shortcut externe), permissions de l'utilisateur sur la source (shortcut interne), cible **déplacée, renommée ou supprimée** |
| Le shortcut n'apparaît pas comme une table | La cible n'est **pas au format Delta**, ou le shortcut est dans `Files/` |
| Accès refusé sur ADLS derrière un pare-feu | **Trusted workspace access** avec la **workspace identity** |

---

## 🎯 Pièges de l'examen

1. **Où voir toutes les exécutions** de pipelines, notebooks et dataflows ? Dans le **Monitor hub**. Où voir la **consommation de CU** et le **throttling** ? Dans la **Capacity Metrics app**.
2. **Logs détaillés interrogeables en KQL** pour un workspace : **workspace monitoring**.
3. **Requêtes SQL lentes, historiques** : **Query insights** (`queryinsights.*`). Requêtes **en cours** : les **DMV**.
4. **Erreur transitoire** → retry. **Erreur de credentials** → connexion. **Erreur de gateway** → gateway.
5. **Data skew** : une tâche beaucoup plus longue que les autres dans la Spark UI.
6. **`collect()`** sur un gros DataFrame provoque un OOM du driver.
7. Le **throttling** est progressif : retard, puis rejet de l'interactif, puis rejet du background.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Monitor hub, run history, activity output | Hub de surveillance, historique d'exécution, sortie d'activité |
| Capacity Metrics app, throttling, overage, smoothing | Application de métriques de capacité, limitation, dépassement, lissage |
| Interactive delay / rejection, background rejection | Retard / rejet interactif, rejet arrière-plan |
| Workspace monitoring, query insights, DMV | Surveillance du workspace, analyses de requêtes, vues de gestion dynamiques |
| Data skew, spill, out of memory | Déséquilibre des données, débordement sur disque, mémoire insuffisante |
| Fault tolerance, skip incompatible rows | Tolérance aux pannes, ignorer les lignes incompatibles |

---

## 📄 FICHE SYNTHÈSE — Chapitre 11

| Besoin | Outil |
|---|---|
| Statut de toutes les exécutions | Monitor hub |
| Détail d'une activité de pipeline | Pipeline run → input/output de l'activité |
| CU, throttling, item le plus gourmand | Capacity Metrics app |
| Logs KQL détaillés du workspace | Workspace monitoring (Eventhouse) |
| Historique des requêtes SQL lentes | Query insights |
| Requêtes SQL en cours, les tuer | `sys.dm_exec_requests` + `KILL` |
| Stages et tâches Spark, skew | Spark UI / Spark History Server |
| Alerte en cas d'échec de job | Activator (job events) ou chemin On failure |
| Alerte sur un seuil temps réel | Activator |
| Erreur transitoire | Retry + interval |
| Lignes invalides dans une Copy | Fault tolerance + log des lignes rejetées |
| Échecs d'ingestion KQL | `.show ingestion failures` |
| Shortcut cassé | Connexion, permissions, cible déplacée, format Delta |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Où voir l'historique des exécutions de pipelines et notebooks ? | Monitor hub |
| 2 | Où voir le throttling d'une capacité ? | Capacity Metrics app |
| 3 | Les 3 paliers du throttling ? | Interactive delay → interactive rejection → background rejection |
| 4 | Où interroger les logs du workspace en KQL ? | Workspace monitoring (Eventhouse de monitoring) |
| 5 | Vues système des requêtes SQL historiques ? | queryinsights.exec_requests_history (et long_running_queries…) |
| 6 | Comment arrêter une requête SQL en cours ? | sys.dm_exec_requests puis KILL |
| 7 | Cause d'un OOM du driver Spark ? | collect() / toPandas() sur un gros volume |
| 8 | Signe d'un data skew ? | Une tâche bien plus longue que les autres dans le même stage |
| 9 | Gérer des erreurs réseau intermittentes dans un pipeline ? | Retry + retry interval |
| 10 | Ignorer les lignes au mauvais type dans une Copy ? | Fault tolerance (skip incompatible rows) |
| 11 | Commande KQL pour voir les échecs d'ingestion ? | .show ingestion failures |
| 12 | Alerte Teams quand un pipeline échoue, sans le modifier ? | Activator sur les Fabric job events (Real-Time hub) |
| 13 | Shortcut externe en erreur après un changement de mot de passe ? | Mettre à jour la connexion |
