# Chapitre 10 — Streaming temps réel

> **Domaine** : D2 — Ingest and transform data
> **Durée estimée** : 2 h 30 cours + 1 h 30 pratique
> **Compétences du study guide** : *Ingest and transform streaming data* — choose an appropriate streaming engine; choose between native storage, followed storage, or shortcuts in Real-Time Intelligence; process data by using eventstreams; process data by using Spark structured streaming; process data by using KQL; create windowing functions.

---

## 10.1 Real-Time Intelligence : la vue d'ensemble

```
 SOURCES                    INGESTION / TRAITEMENT        STOCKAGE / ANALYSE         ACTION
 Event Hubs, IoT Hub   ┐                                 ┌► Eventhouse (KQL) ──► Real-Time Dashboard
 Kafka, CDC (SQL, Cosmos)├─► EVENTSTREAM ─(transformations)┼► Lakehouse (Delta)
 Custom endpoint (app)  │    (sans code)                  ├► Derived stream
 Fabric events, sample  ┘                                 └► Activator ─────────► alerte Teams/e-mail,
                                                                                   lancer un pipeline
 Real-Time hub : catalogue de tous les flux et événements du tenant
```

| Composant | Rôle |
|---|---|
| **Real-Time hub** | Catalogue centralisé des **flux de données** et des **événements** (Fabric, Azure, OneLake, jobs) |
| **Eventstream** | Capturer, **transformer sans code** et router des événements en temps réel |
| **Eventhouse** | Stocker et interroger en KQL (Ch.08) |
| **Activator** | Détecter des **conditions** et déclencher des **actions** |
| **Real-Time Dashboard** | Visualiser en continu |

---

## 10.2 Choisir le moteur de streaming

| Besoin | Moteur |
|---|---|
| Ingestion et transformation **sans code**, routage vers plusieurs destinations | **Eventstream** |
| Requêtes analytiques **temps réel** et séries temporelles, en quelques secondes | **Eventhouse (KQL)** |
| Logique de streaming **complexe en code**, ML, écriture Delta, **équipe Spark** | **Spark Structured Streaming** |
| Réagir à une condition (seuil, absence de données) | **Activator** |

### Native storage, followed storage ou shortcut
| Option | Description |
|---|---|
| **Native storage** | Les données sont **ingérées** dans l'Eventhouse (tables KQL). Performances maximales |
| **Followed storage** (*database shortcut / follower*) | Une KQL DB qui **suit** une base existante (par exemple Azure Data Explorer), **en lecture seule, sans copie** |
| **Shortcut (OneLake)** | Interroger des données Delta du lakehouse depuis KQL, **sans les ingérer** (`external_table()`). Plus lent que le natif |

---

## 10.3 Eventstreams

### Les sources
Azure **Event Hubs**, Azure **IoT Hub**, **Confluent Kafka** / Apache Kafka, Amazon Kinesis, Google Pub/Sub, **CDC** de bases (Azure SQL DB, PostgreSQL, MySQL, Cosmos DB, SQL Server sur VM), **Custom endpoint** (une application envoie via un endpoint compatible Event Hubs, Kafka ou AMQP), **sample data** (Bicycles, Stock, Yellow Taxi), **Fabric events** (jobs, OneLake, workspace) et **Azure Blob Storage events**.

### Les transformations (*event processor*, sans code)
| Opération | Rôle |
|---|---|
| **Filter** | Garder les événements qui respectent une condition |
| **Manage fields** | Ajouter, supprimer, renommer, changer le type des champs |
| **Aggregate** | Agrégat glissant (somme, moyenne… sur une période) |
| **Group by** | Agrégat **par fenêtre de temps** (tumbling, hopping, sliding, session, snapshot) |
| **Union** | Fusionner plusieurs flux |
| **Expand** | Éclater un tableau en plusieurs événements |
| **Join** | Joindre deux flux sur une fenêtre de temps |

> Une **SQL operator** permet aussi d'écrire la transformation en code de type SQL (Stream Analytics Query Language).

### Les destinations
**Eventhouse** (ingestion directe, ou après traitement), **Lakehouse** (tables Delta), **Derived stream** (un nouveau flux transformé, réutilisable et visible dans le Real-Time hub), **Activator**, **Custom endpoint** (renvoyer vers une application).

> ⚠️ **Eventhouse : *Direct ingestion* ou *Event processing before ingestion*** : en mode direct, les données arrivent **telles quelles** (la transformation se fait ensuite en KQL, avec une update policy). Avec traitement préalable, les transformations de l'Eventstream s'appliquent d'abord.

---

## 10.4 Les fenêtres temporelles (*windowing functions*)

**À maîtriser absolument.** Un exemple pour chacune : « nombre d'événements par … »

| Fenêtre | Taille fixe ? | Chevauchement ? | Un événement appartient à… | Exemple |
|---|---|---|---|---|
| **Tumbling** | ✅ | ❌ Aucun, fenêtres **contiguës** | **une seule** fenêtre | « Total des ventes **toutes les 5 minutes** » |
| **Hopping** | ✅ | ✅ Elles **avancent d'un pas** (*hop*) plus petit que la taille | **plusieurs** fenêtres | « Moyenne **sur 10 minutes**, calculée **toutes les 5 minutes** » |
| **Sliding** | ✅ | ✅ Une fenêtre produite **à chaque fois qu'un événement entre ou sort** | plusieurs | « Alerter dès qu'il y a **plus de 3 erreurs en 10 minutes** » |
| **Session** | ❌ Taille variable | ❌ | une session | « Regrouper les clics d'un utilisateur jusqu'à **20 minutes d'inactivité** » (timeout + durée max) |
| **Snapshot** | — (instant) | ❌ | les événements de **même horodatage** | « Grouper les événements qui arrivent au même instant » |

```
Tumbling (5 min)  : |----A----|----B----|----C----|
Hopping (10/5)    : |-------A-------|
                              |-------B-------|
                                        |-------C-------|
Session (timeout) : |--s1--|        |----s2----|      |s3|   (les trous > timeout coupent la session)
```

En **KQL**, la fenêtre tumbling s'obtient avec `summarize … by bin(Timestamp, 5m)`. Pour une fenêtre glissante sur des séries temporelles, on utilise `make-series` et les fonctions `series_*`, ou `row_window_session()` pour des sessions.

---

## 10.5 Spark Structured Streaming

```python
from pyspark.sql import functions as F

# 1. Lire un flux (ici : fichiers JSON qui arrivent dans un dossier)
stream_df = (spark.readStream
    .schema(schema)                       # obligatoire pour les sources fichiers
    .json("Files/landing/events/"))

# (ou Event Hubs / Kafka : .format("kafka").option("kafka.bootstrap.servers", ...))

# 2. Transformer, avec une fenêtre et un watermark pour les données en retard
agg = (stream_df
    .withWatermark("EventTime", "10 minutes")                    # tolérer 10 min de retard
    .groupBy(F.window("EventTime", "5 minutes"), "DeviceId")    # tumbling ; window(col, "10 minutes", "5 minutes") = hopping
    .agg(F.avg("Temperature").alias("AvgTemp")))

# 3. Écrire en Delta, avec un checkpoint
query = (agg.writeStream
    .format("delta")
    .outputMode("append")                                       # append | update | complete
    .option("checkpointLocation", "Files/checkpoints/agg_temp") # OBLIGATOIRE : reprise après panne, exactly-once
    .trigger(processingTime="1 minute")                         # ou availableNow=True (traiter le backlog puis s'arrêter)
    .toTable("silver_device_temp"))
```

| Concept | À retenir |
|---|---|
| **checkpointLocation** | Mémorise la progression (offsets, état). **Indispensable** pour reprendre sans perte ni doublon (*exactly-once*) |
| **outputMode** | `append` = nouvelles lignes seulement ; `complete` = toute la table de résultat à chaque fois (agrégats) ; `update` = lignes modifiées seulement |
| **withWatermark** | Délai d'attente des **données en retard**. Au-delà, elles sont ignorées, et l'état ancien peut être purgé |
| **trigger** | `processingTime="1 minute"` (micro-batch périodique), **`availableNow=True`** (traite tout le disponible **puis s'arrête** : streaming « batch-like », économique), `continuous` |
| Exécution en production | Un **Spark Job Definition** (avec une *retry policy*), ou un notebook lancé par un pipeline |

---

## 10.6 Activator (ex-Data Activator / Reflex)

- Il **surveille** des données (Eventstream, Eventhouse, rapports Power BI, événements Fabric).
- Il définit des **règles** sur des **objets** (par exemple chaque `DeviceId`) : seuil dépassé, valeur qui change, **absence de données** pendant X minutes.
- **Actions** : e-mail, **Teams**, **lancer un pipeline ou un notebook**, Power Automate.
- Exemple : « Si la température d'**un** frigo dépasse 8 °C pendant 10 minutes, envoyer un message Teams à l'équipe du site. »

---

## 🎯 Pièges de l'examen

1. **Les fenêtres** : la question décrit le comportement, et vous devez **reconnaître le type**. Pas de chevauchement → tumbling. Taille + pas → hopping. Inactivité → session. Une sortie à chaque événement → sliding.
2. **Le checkpoint** est obligatoire pour la reprise et l'*exactly-once*. Deux requêtes de streaming ne doivent **jamais** partager le même checkpoint.
3. **`availableNow`** traite tout le backlog puis s'arrête. C'est la bonne réponse pour un streaming planifié économique.
4. **Le watermark** gère les **données en retard** dans le streaming Spark.
5. **Eventstream ou Spark** : sans code, et routage simple → Eventstream. Logique complexe en Python → Structured Streaming.
6. **Shortcut ou ingestion native** dans l'Eventhouse : les performances maximales demandent l'ingestion native. Pour **éviter la copie**, on utilise un shortcut (au prix de performances moindres).
7. **Réagir à une condition** (alerte, action) → Activator. Ne pas confondre avec un Real-Time Dashboard, qui ne fait que visualiser.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Real-Time Intelligence, Real-Time hub | Intelligence temps réel, hub temps réel |
| Eventstream, source, destination, derived stream | Flux d'événements, flux dérivé |
| Tumbling / hopping / sliding / session / snapshot window | Fenêtre fixe / sautante / glissante / de session / instantanée |
| Checkpoint, watermark, output mode, trigger | Point de reprise, tolérance de retard, mode de sortie, déclencheur |
| Exactly-once | Exactement une fois |
| Activator, rule, object, action | Activateur, règle, objet, action |

---

## 📄 FICHE SYNTHÈSE — Chapitre 10

| Besoin | Réponse |
|---|---|
| Ingérer et router sans code | Eventstream |
| Requêtes temps réel en KQL | Eventhouse |
| Streaming complexe en Python | Spark Structured Streaming |
| Alerter ou agir sur une condition | Activator |
| Trouver les flux disponibles | Real-Time hub |
| Une application envoie ses événements | Source Custom endpoint |
| Réutiliser un flux transformé | Derived stream |
| Agrégat toutes les 5 minutes, sans chevauchement | Tumbling window |
| Agrégat sur 10 minutes, calculé toutes les 5 minutes | Hopping window |
| Groupes séparés par l'inactivité | Session window |
| Reprendre après une panne sans doublon | checkpointLocation |
| Tolérer les retards | withWatermark |
| Traiter le backlog puis s'arrêter | trigger(availableNow=True) |
| Lire une base ADX existante sans copie | Followed storage (follower) |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Fenêtre fixe, sans chevauchement ? | Tumbling |
| 2 | Fenêtre fixe qui avance par pas, avec chevauchement ? | Hopping |
| 3 | Fenêtre délimitée par l'inactivité ? | Session |
| 4 | Fenêtre recalculée à chaque événement ? | Sliding |
| 5 | Fenêtre des événements de même horodatage ? | Snapshot |
| 6 | Option indispensable de writeStream ? | checkpointLocation |
| 7 | Les 3 output modes ? | append, update, complete |
| 8 | Que fait trigger(availableNow=True) ? | Traite toutes les données disponibles puis s'arrête |
| 9 | Comment gérer les données en retard dans Spark ? | withWatermark |
| 10 | Destination d'Eventstream qui crée un nouveau flux ? | Derived stream |
| 11 | Que fait Activator ? | Il détecte des conditions et déclenche des actions (Teams, e-mail, pipeline) |
| 12 | Catalogue de tous les flux du tenant ? | Real-Time hub |
| 13 | Lire une base Azure Data Explorer sans la copier ? | Followed storage (database follower / shortcut) |
| 14 | Fenêtre tumbling en KQL ? | summarize … by bin(Timestamp, 5m) |
