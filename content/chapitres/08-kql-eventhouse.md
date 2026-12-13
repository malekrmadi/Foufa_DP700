# Chapitre 08 — KQL & Eventhouse

> **Domaine** : D2 — Ingest and transform data
> **Durée estimée** : 3 h cours + 2 h pratique (le KQL se pratique : faites les exercices)
> **Compétences du study guide** : transform data by using KQL; process data by using KQL (streaming); choose an appropriate data store (Eventhouse); create windowing functions.

---

## 8.1 Eventhouse et KQL database

```
Eventhouse (conteneur, calcul partagé)
 ├── KQL database 1  ── tables, fonctions, materialized views, update policies
 ├── KQL database 2
 └── (option) Eventhouse monitoring / OneLake availability
KQL queryset ── item qui stocke et partage des requêtes KQL
Real-Time Dashboard ── tableau de bord alimenté par KQL, rafraîchi en continu
```

| Caractéristique | Détail |
|---|---|
| Moteur | Kusto (le même qu'Azure Data Explorer) |
| Optimisé pour | **Séries temporelles, logs, télémétrie, événements**, texte libre, JSON |
| Ingestion | **Streaming** (secondes) ou par lots (*queued*), depuis un Eventstream, Event Hubs, des fichiers ou des pipelines |
| Indexation | Automatique sur toutes les colonnes, compression en colonnes |
| Langages | **KQL** (principal) et T-SQL (sous-ensemble, en lecture) |
| **OneLake availability** | Expose les tables en **Delta** dans OneLake, lisibles par Spark, SQL et Power BI sans copie |

---

## 8.2 KQL : la syntaxe de base

Une requête KQL est un **flux de données** qui part d'une table et passe d'opérateur en opérateur avec `|` :

```kql
StormEvents
| where StartTime between (datetime(2007-01-01) .. datetime(2007-12-31))
| where State == "TEXAS" and DamageProperty > 0
| project StartTime, EventType, DamageProperty
| sort by DamageProperty desc
| take 10
```

### Les opérateurs à connaître par cœur

| KQL | Équivalent SQL | Rôle |
|---|---|---|
| `where` | WHERE | Filtrer |
| `project` | SELECT colonnes | Choisir ou renommer des colonnes |
| `project-away` | — | Supprimer des colonnes |
| `extend` | SELECT …, expr AS col | **Ajouter** une colonne calculée |
| `summarize … by` | GROUP BY | Agréger |
| `sort by` / `order by` | ORDER BY | Trier (**décroissant par défaut** en KQL !) |
| `take` / `limit` | TOP (sans ordre) | N lignes **quelconques** |
| `top N by col` | TOP N … ORDER BY | Les N premiers selon une colonne |
| `count` | COUNT(*) | Nombre de lignes |
| `distinct` | SELECT DISTINCT | Valeurs distinctes |
| `join kind=inner` | JOIN | Joindre (par défaut `innerunique` !) |
| `union` | UNION ALL | Concaténer des tables |
| `render` | — | Visualiser (timechart, columnchart, piechart…) |
| `parse`, `extract` | — | Extraire du texte |
| `mv-expand` | CROSS APPLY OPENJSON | Éclater un tableau dynamique (≈ explode) |
| `let` | DECLARE / CTE | Variables et sous-requêtes |
| `lookup` | LEFT JOIN vers une dimension | Enrichir avec une petite table |

### Fonctions d'agrégation et de temps
```kql
Telemetry
| where Timestamp > ago(1h)                          // dernière heure : ago(1d), ago(30m)
| summarize AvgTemp = avg(Temperature),
            MaxTemp = max(Temperature),
            Readings = count(),
            Devices = dcount(DeviceId)               // distinct count
          by bin(Timestamp, 5m), Building            // fenêtres fixes de 5 minutes
| render timechart
```

| Fonction | Rôle |
|---|---|
| `ago(1h)` | Maintenant moins 1 heure |
| `now()` | Maintenant |
| `bin(Timestamp, 5m)` | Arrondir à des **intervalles fixes** (fenêtres « tumbling ») |
| `count()`, `sum()`, `avg()`, `min()`, `max()`, `dcount()` | Agrégats |
| `countif(cond)`, `sumif()` | Agrégats conditionnels |
| `percentile(x, 95)` | Percentile |
| **`arg_max(Timestamp, *)`** | La **ligne entière** qui a la valeur max : **« dernier état par appareil »** |
| `arg_min()` | Idem, pour le minimum |
| `make_list()`, `make_set()` | Agréger en tableau |
| `make-series` | Série temporelle avec remplissage des trous (pour la détection d'anomalies) |
| `prev()`, `next()`, `row_cumsum()` | Fonctions de fenêtre (après `serialize` ou `sort`) |

### Patterns indispensables
```kql
// Dernier relevé de chaque appareil (dédoublonnage : garder le plus récent)
Telemetry
| summarize arg_max(Timestamp, *) by DeviceId

// Dédoublonnage exact
Events | distinct EventId, DeviceId, Timestamp

// Enrichir avec une dimension
Telemetry
| lookup kind=leftouter DimDevice on DeviceId

// Variable et réutilisation
let threshold = 80;
let hot = Telemetry | where Temperature > threshold;
hot | summarize count() by DeviceId

// Valeur manquante
Telemetry | extend Temp = coalesce(Temperature, 0.0)

// JSON dynamique
RawEvents
| extend Payload = parse_json(Body)
| extend Device = tostring(Payload.device.id), Temp = todouble(Payload.temp)
| mv-expand Item = Payload.items
```

> ⚠️ **Particularités du KQL** :
> - KQL est **sensible à la casse**, pour les noms de tables, de colonnes et d'opérateurs. `==` est sensible à la casse, `=~` ne l'est pas. `has` cherche un terme entier (indexé, rapide), `contains` cherche une sous-chaîne (plus lent).
> - `sort by` est **décroissant par défaut**.
> - `join` sans `kind` = **`innerunique`** : il dédoublonne le côté gauche. Précisez `kind=inner` pour un inner join classique.
> - `take` ne garantit **aucun ordre**.

---

## 8.3 Les commandes de gestion (management commands, qui commencent par `.`)

```kql
.create table Telemetry (Timestamp: datetime, DeviceId: string, Temperature: real, Building: string)

.ingest into table Telemetry ('https://.../file.csv') with (format='csv', ignoreFirstRecord=true)

.set-or-append GoldTable <| Telemetry | summarize avg(Temperature) by DeviceId

.show tables
```

---

## 8.4 Transformer à l'ingestion : update policies

Une **update policy** exécute automatiquement une requête KQL **à chaque ingestion** dans une table source, et écrit le résultat dans une table cible. C'est l'équivalent d'un **trigger ETL temps réel** (Bronze → Silver dans l'Eventhouse).

```kql
// 1. Fonction de transformation
.create function ParseRaw() {
    RawEvents
    | extend P = parse_json(Body)
    | project Timestamp = todatetime(P.ts), DeviceId = tostring(P.device), Temperature = todouble(P.temp)
}
// 2. Table cible
.create table CleanEvents (Timestamp: datetime, DeviceId: string, Temperature: real)
// 3. Update policy sur la table cible
.alter table CleanEvents policy update
@'[{"IsEnabled": true, "Source": "RawEvents", "Query": "ParseRaw()", "IsTransactional": true}]'
```
- `IsTransactional = true` : si la transformation échoue, l'ingestion dans la source échoue aussi (cohérence).
- Souvent, on règle la table brute avec une **rétention courte** (par exemple 1 jour), puisque seule la table propre est conservée longtemps.

---

## 8.5 Agréger en continu : materialized views

```kql
.create materialized-view DeviceHourly on table CleanEvents
{
    CleanEvents
    | summarize AvgTemp = avg(Temperature), Readings = count()
      by DeviceId, bin(Timestamp, 1h)
}

// Dernier état par appareil, toujours à jour
.create materialized-view LatestByDevice on table CleanEvents
{
    CleanEvents | summarize arg_max(Timestamp, *) by DeviceId
}
```
- Elles sont **mises à jour en continu et de façon incrémentale** (seules les nouvelles données sont traitées).
- Une requête sur la vue est **beaucoup plus rapide et moins coûteuse** que l'agrégation à la volée.
- Usages classiques : **agrégats par fenêtre de temps** et **dédoublonnage** (`arg_max` / `take_any`).

### Update policy ou materialized view ?
| | Update policy | Materialized view |
|---|---|---|
| Fait quoi | **Transforme** chaque lot ingéré (parse, filtre, enrichit) vers une autre table | **Agrège** de façon incrémentale (summarize) |
| Résultat | Une table normale | Une vue agrégée |
| Exemple | Parser du JSON brut en colonnes | Moyenne horaire, dernier état |

---

## 8.6 Les policies de rétention et de cache

| Policy | Rôle | Exemple |
|---|---|---|
| **Retention policy** | Durée de conservation des données avant **suppression** (*soft-delete period*) | `.alter table Telemetry policy retention softdelete = 365d` |
| **Caching policy** | Durée pendant laquelle les données restent dans le **cache chaud** (SSD/mémoire) pour des requêtes rapides | `.alter table Telemetry policy caching hot = 30d` |

- Les requêtes sur les données **chaudes** sont rapides. Sur les données **froides** (au-delà du cache), elles sont plus lentes, mais restent possibles.
- **Optimiser les coûts** : réduire le cache chaud aux périodes les plus interrogées (par exemple les 7 derniers jours).
- **Always-on / minimum consumption** dans l'Eventhouse : garde une capacité minimale active pour éviter la latence de démarrage, mais consomme des CU en continu.

---

## 8.7 KQL dans le reste de Fabric

- **KQL queryset** : enregistrer et partager des requêtes.
- **Real-Time Dashboard** : visualisations KQL rafraîchies automatiquement.
- **Activator** : déclencher des alertes et des actions sur des conditions (Ch.10).
- **Shortcut** vers une table KQL (et inversement, des shortcuts OneLake dans une KQL DB, interrogeables avec `external_table()`).
- **Copilot** : traduction du langage naturel en KQL.

---

## 🎯 Pièges de l'examen

1. **`arg_max(Timestamp, *) by Id`** est **LA** réponse au « dernier état / dernier enregistrement par entité ».
2. `bin(Timestamp, 5m)` dans un `summarize` crée des fenêtres **fixes** (tumbling).
3. **`take` ou `top`** : `take` renvoie N lignes au hasard, `top N by` renvoie les N premières **triées**.
4. **`extend` ou `project`** : `extend` **ajoute** une colonne en gardant les autres, `project` **sélectionne** uniquement les colonnes citées.
5. **`has` ou `contains`** : `has` est plus rapide (index de termes).
6. **Update policy** = transformation à l'ingestion. **Materialized view** = agrégation incrémentale.
7. **Retention** = suppression. **Caching** = performance (chaud ou froid). Ne pas les confondre.
8. Le `join` par défaut est `innerunique`.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Eventhouse, KQL database, KQL queryset | Entrepôt d'événements, base KQL, ensemble de requêtes |
| Update policy, materialized view | Stratégie de mise à jour, vue matérialisée |
| Retention policy, caching policy, hot cache | Stratégie de rétention, de cache, cache chaud |
| Ingestion (streaming / queued) | Ingestion en continu / par lots |
| Real-Time Dashboard | Tableau de bord temps réel |
| OneLake availability | Disponibilité dans OneLake |

---

## 📄 FICHE SYNTHÈSE — Chapitre 08

| Besoin | KQL |
|---|---|
| Filtrer la dernière heure | `where Timestamp > ago(1h)` |
| Ajouter une colonne | `extend` |
| Garder certaines colonnes | `project` |
| Agréger par fenêtre de 5 minutes | `summarize avg(x) by bin(Timestamp, 5m)` |
| Compter les valeurs distinctes | `dcount()` |
| Dernier état par entité | `summarize arg_max(Timestamp, *) by Id` |
| Top 10 trié | `top 10 by Col desc` |
| Courbe temporelle | `render timechart` |
| Enrichir avec une dimension | `lookup` / `join kind=leftouter` |
| Éclater un tableau JSON | `mv-expand` |
| Parser du JSON | `parse_json()` + `tostring()` / `todouble()` |
| Transformer à chaque ingestion | Update policy |
| Agrégat toujours à jour | Materialized view |
| Supprimer après N jours | Retention policy (soft-delete) |
| Requêtes rapides sur N jours | Caching policy (hot) |
| Lire les tables KQL avec Spark ou SQL | OneLake availability |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Équivalent KQL de GROUP BY ? | summarize … by |
| 2 | Différence entre extend et project ? | extend ajoute une colonne, project sélectionne des colonnes |
| 3 | Ordre par défaut de sort by ? | Décroissant |
| 4 | Type de join KQL par défaut ? | innerunique |
| 5 | Fonction pour des intervalles de temps fixes ? | bin() |
| 6 | Dernière ligne par appareil ? | `summarize arg_max(Timestamp, *) by DeviceId` |
| 7 | Comptage distinct ? | dcount() |
| 8 | Opérateur insensible à la casse pour l'égalité ? | =~ |
| 9 | has ou contains, lequel est le plus rapide ? | has (recherche de terme indexée) |
| 10 | Transformer automatiquement chaque lot ingéré ? | Update policy |
| 11 | Agréger de façon incrémentale et continue ? | Materialized view |
| 12 | Policy qui supprime les données anciennes ? | Retention (soft-delete) |
| 13 | Policy qui accélère les requêtes récentes ? | Caching (hot cache) |
| 14 | Éclater un tableau dynamique ? | mv-expand |
| 15 | Exposer les tables KQL en Delta ? | OneLake availability |
