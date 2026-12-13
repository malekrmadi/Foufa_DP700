# Étude de cas 02 — Fabrikam Energy

> Format examen : lisez d'abord les questions, puis cherchez les exigences dans le scénario. Durée conseillée : 15 minutes. 5 questions.

---

## Overview
Fabrikam Energy operates **12,000 wind turbines**. Each turbine sends telemetry (wind speed, rotation, temperature, power output) every 5 seconds. The company uses Microsoft Fabric with one F128 capacity and a workspace named **WS_Energy**.

## Existing environment
- Telemetry is sent to **Azure Event Hubs**.
- Maintenance records are stored in an **on-premises SQL Server** in the company datacenter.
- The data science team uses **PySpark** to train failure-prediction models.
- Operations engineers know **KQL**.

## Requirements
- **R1** — Operations engineers must see the **latest state of every turbine** on a dashboard that refreshes every 30 seconds.
- **R2** — Raw telemetry must be kept **3 years** for audits, but nearly all queries cover the **last 14 days**. Costs must be optimized.
- **R3** — Data scientists must read the telemetry **from Spark** without a copy job.
- **R4** — Maintenance records must be loaded **every night** into a lakehouse. Development effort must be minimal.
- **R5** — The operations lead must receive a **Teams message** if a turbine sends **no data for 10 minutes**.

---

## Questions

### CAS02-Q1
- **Type** : CAS (QCU)
- **Niveau** : 2
- **Cours** : 10 §10.2, 08 §8.1

**Énoncé**
Which architecture should ingest the telemetry?

- A. Event Hubs → Eventstream → Eventhouse
- B. Event Hubs → Pipeline Copy every hour → Warehouse
- C. Event Hubs → Dataflow Gen2 → Lakehouse
- D. Event Hubs → Mirroring → Lakehouse

**Réponse** : A

**Justifications**
- **A ✅** L'**Eventstream** ingère sans code, et l'**Eventhouse** permet des requêtes KQL en temps réel, ce qui correspond aux compétences de l'équipe (R1).
- **B ❌** Une copie horaire ne permet pas un dashboard rafraîchi toutes les 30 secondes.
- **C ❌** Un dataflow ne peut pas lire un flux d'événements.
- **D ❌** Le mirroring s'applique aux bases de données, pas à Event Hubs.

---

### CAS02-Q2
- **Type** : CAS (QCU)
- **Niveau** : 3
- **Cours** : 08 §8.5

**Énoncé**
Which object best supports the R1 dashboard tile showing the latest state per turbine?

- A. A materialized view using `summarize arg_max(Timestamp, *) by TurbineId`
- B. An update policy that copies all rows
- C. A query using `take 12000`
- D. A retention policy of 30 seconds

**Réponse** : A

**Justifications**
- **A ✅** La **materialized view** avec `arg_max` tient le dernier état à jour de façon incrémentale. La requête du dashboard reste légère.
- **B ❌** Copier toutes les lignes ne calcule pas le dernier état.
- **C ❌** `take` renvoie des lignes au hasard, pas les plus récentes.
- **D ❌** Les données seraient supprimées au bout de 30 secondes, ce qui viole R2.

---

### CAS02-Q3
- **Type** : CAS (QCU)
- **Niveau** : 2
- **Cours** : 08 §8.6

**Énoncé**
Which policy configuration meets R2?

- A. Retention 3 years, caching (hot) 14 days
- B. Retention 14 days, caching 3 years
- C. Retention 3 years, caching 3 years
- D. Retention 14 days, caching 14 days

**Réponse** : A

**Justifications**
- **A ✅** La rétention couvre l'audit. Le cache chaud couvre la période réellement interrogée, au coût minimal.
- **B ❌** Les données seraient supprimées après 14 jours.
- **C ❌** Garder 3 ans en cache chaud coûte cher et ne sert à rien.
- **D ❌** Les données seraient supprimées trop tôt.

---

### CAS02-Q4
- **Type** : CAS (QCM)
- **Niveau** : 3
- **Cours** : 08 §8.1, 09 §9.4, 04 §4.1

**Énoncé**
Which **two** actions meet R3 and R4? (Each correct answer presents part of the solution.)

- A. Enable OneLake availability on the telemetry KQL tables.
- B. Load maintenance records with a Copy job (or pipeline Copy) through an on-premises data gateway, scheduled nightly.
- C. Export telemetry to CSV every hour with a notebook.
- D. Use a VNet data gateway for the on-premises SQL Server.
- E. Mirror the on-premises SQL Server through a shortcut.

**Réponse** : A, B

**Justifications**
- **A ✅** La **OneLake availability** expose les tables en Delta : Spark les lit sans copie (R3).
- **B ✅** Un **Copy job** planifié chaque nuit, avec l'**on-premises data gateway**, limite le développement (R4).
- **C ❌** Exporter en CSV crée une copie, avec de la latence.
- **D ❌** Le VNet data gateway sert aux réseaux virtuels Azure, pas à un datacenter sur site.
- **E ❌** Un shortcut ne peut pas pointer vers SQL Server.

---

### CAS02-Q5
- **Type** : CAS (QCU)
- **Niveau** : 2
- **Cours** : 10 §10.6

**Énoncé**
Which solution meets R5?

- A. An Activator rule on the telemetry stream that detects **absence of data** for 10 minutes per turbine, with a Teams action
- B. A Real-Time Dashboard with a red tile
- C. A pipeline failure path
- D. A KQL retention policy

**Réponse** : A

**Justifications**
- **A ✅** **Activator** sait détecter l'**absence d'événements** par objet (chaque turbine) et envoyer un message Teams.
- **B ❌** Un dashboard affiche, mais ne prévient personne.
- **C ❌** Aucun pipeline n'est en jeu ici.
- **D ❌** La rétention gère la suppression des données.
