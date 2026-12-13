# Étude de cas 01 — Contoso Retail

> Format examen : lisez d'abord les questions, puis cherchez les exigences dans le scénario. **Une fois la section terminée, on ne revient pas en arrière.**
> Durée conseillée : 15 à 20 minutes. 6 questions. Toutes les compétences des 3 domaines.

---

## Overview
Contoso Retail is a European retailer with **350 stores** and an e-commerce website. The company is migrating its analytics platform to **Microsoft Fabric**. It has one Fabric capacity (F64) and three workspaces: **WS_Dev**, **WS_Test** and **WS_Prod**.

## Existing environment
- **Sales**: an **Azure SQL Database** named `SalesDB` stores online and in-store transactions. It is updated continuously.
- **Products**: product master data is maintained by the merchandising team in **Excel files on SharePoint Online**. The team uses Power Query daily, but **does not write code**.
- **Store IoT**: each store has temperature sensors on its refrigerators. They send events every 10 seconds to **Azure Event Hubs**.
- **Archive**: 6 years of historical sales are stored as **Parquet files in an Amazon S3 bucket** owned by another company subsidiary.
- The data engineering team is skilled in **PySpark**. The BI team is skilled in **T-SQL**.

## Requirements

### Business requirements
- **BR1** — Sales analysts must analyze sales with **less than 5 minutes of latency** compared to SalesDB.
- **BR2** — Historical analyses must show sales **by the store's region at the time of the sale**. Stores are sometimes reassigned to new regions.
- **BR3** — Store managers must be alerted in **Microsoft Teams** when a refrigerator's temperature exceeds **6 °C for more than 5 minutes**.

### Technical requirements
- **TR1** — The S3 archive must be queryable from Fabric **without duplicating the data**. Repeated reads must **minimize AWS egress charges**.
- **TR2** — The **gold layer** must be built by the BI team with T-SQL, including **multi-table transactions**.
- **TR3** — Changes must be developed in WS_Dev, versioned in **Azure DevOps**, and promoted to WS_Test and WS_Prod. In each stage, notebooks must use **that stage's lakehouse**.
- **TR4** — Regional managers who query the gold layer must see **only the rows of their region**. They must not be able to create or modify items.
- **TR5** — Development effort must be minimized whenever possible.

---

## Questions

### CAS01-Q1
- **Type** : CAS (QCU)
- **Niveau** : 2
- **Cours** : 05 §5.3

**Énoncé**
Which solution should you use to meet **BR1** for SalesDB?

- A. A Copy job scheduled every hour
- B. Mirroring of SalesDB
- C. A shortcut to SalesDB
- D. A Dataflow Gen2 with incremental refresh

**Réponse** : B

**Justifications**
- **A ❌** Une copie horaire ne respecte pas une latence inférieure à 5 minutes.
- **B ✅** Le **mirroring** d'une base Azure SQL réplique en continu (quasi temps réel) et **sans ETL**, ce qui répond aussi à TR5.
- **C ❌** Un shortcut ne peut pas pointer vers une base Azure SQL.
- **D ❌** Un dataflow est planifié : la latence est trop élevée, et le développement plus important.

---

### CAS01-Q2
- **Type** : CAS (QCU)
- **Niveau** : 2
- **Cours** : 09 §9.6

**Énoncé**
Which tool should the merchandising team use to load the product Excel files into the lakehouse?

- A. A PySpark notebook
- B. A Dataflow Gen2
- C. An eventstream
- D. A T-SQL COPY INTO statement

**Réponse** : B

**Justifications**
- **A ❌** L'équipe n'écrit pas de code.
- **B ✅** Le **Dataflow Gen2** utilise Power Query (une compétence de l'équipe), avec un connecteur SharePoint et Excel, en low-code.
- **C ❌** Un eventstream sert au streaming d'événements.
- **D ❌** COPY INTO lit des fichiers dans ADLS ou Blob, pas des fichiers Excel sur SharePoint. C'est aussi du code.

---

### CAS01-Q3
- **Type** : CAS (QCM)
- **Niveau** : 3
- **Cours** : 01 §1.5

**Énoncé**
Which **two** actions should you perform to meet **TR1**? (Each correct answer presents part of the solution.)

- A. Create a shortcut to the S3 bucket in a lakehouse.
- B. Enable shortcut caching in the workspace OneLake settings.
- C. Copy the Parquet files to OneLake with a pipeline.
- D. Configure mirroring for Amazon S3.
- E. Enable V-Order on the S3 files.

**Réponse** : A, B

**Justifications**
- **A ✅** Le **shortcut** donne accès aux données sans les dupliquer.
- **B ✅** Le **shortcut caching** réduit l'egress lors des lectures répétées.
- **C ❌** La copie **duplique** les données, ce que TR1 interdit.
- **D ❌** Le mirroring porte sur des bases de données, pas sur des fichiers S3.
- **E ❌** On ne peut pas réécrire des fichiers externes avec V-Order, et cela ne répond pas à l'exigence.

---

### CAS01-Q4
- **Type** : CAS (QCU)
- **Niveau** : 3
- **Cours** : 05 §5.1, §5.5

**Énoncé**
To meet **BR2** and **TR2**, where should DimStore be stored and how should it be modeled?

- A. In a lakehouse, as an SCD Type 1 dimension
- B. In a warehouse, as an SCD Type 2 dimension with a surrogate key
- C. In an eventhouse, as a materialized view
- D. In a warehouse, as an SCD Type 1 dimension

**Réponse** : B

**Justifications**
- **A ❌** Le Type 1 perd l'historique des régions (BR2), et la couche gold doit être construite en T-SQL avec des transactions (TR2).
- **B ✅** Le **warehouse** couvre TR2 (T-SQL, transactions multi-tables). Le **SCD Type 2** avec surrogate key couvre BR2 (la région au moment de la vente).
- **C ❌** L'Eventhouse n'est pas le bon stockage pour une dimension, et une materialized view n'historise pas.
- **D ❌** Le stockage est le bon, mais le Type 1 viole BR2.

---

### CAS01-Q5
- **Type** : CAS (QCU)
- **Niveau** : 2
- **Cours** : 10 §10.3, §10.6

**Énoncé**
Which combination meets **BR3** with the **least development effort** (TR5)?

- A. Event Hubs → Eventstream → Activator rule with a Teams action
- B. Event Hubs → Spark Structured Streaming notebook → Teams webhook in Python
- C. Event Hubs → Pipeline scheduled every 5 minutes → Outlook activity
- D. Event Hubs → Eventstream → Real-Time Dashboard

**Réponse** : A

**Justifications**
- **A ✅** L'eventstream ingère les données sans code, et **Activator** évalue la règle (plus de 6 °C pendant 5 minutes, par frigo) puis envoie le message **Teams**.
- **B ❌** Cela fonctionne, mais demande beaucoup de code (TR5).
- **C ❌** Un pipeline planifié n'est pas du temps réel, et il n'envoie pas de Teams.
- **D ❌** Un dashboard affiche, mais **n'alerte pas**.

---

### CAS01-Q6
- **Type** : CAS (QCM)
- **Niveau** : 3
- **Cours** : 02 §2.3, 03 §3.2, §3.4

**Énoncé**
Which **two** actions meet **TR3** and **TR4**? (Each correct answer presents part of the solution.)

- A. Create a deployment pipeline with WS_Dev, WS_Test and WS_Prod, and configure default lakehouse deployment rules on the Test and Prod stages.
- B. Add the regional managers to WS_Prod as **Contributors** and implement row-level security on the gold tables.
- C. Add the regional managers to WS_Prod as **Viewers** (or share the warehouse with them) and implement row-level security on the gold tables.
- D. Create a separate warehouse per region.
- E. Connect WS_Test and WS_Prod to the same Git branch as WS_Dev instead of using a deployment pipeline.

**Réponse** : A, C

**Justifications**
- **A ✅** Le **deployment pipeline** promeut le contenu Dev → Test → Prod. Les **deployment rules** sur les stages cibles font pointer les notebooks vers le lakehouse du stage (TR3). WS_Dev est connecté à Azure DevOps pour le versionnement.
- **B ❌** Les **Contributors contournent la RLS** et peuvent modifier des items, ce qui viole TR4 deux fois.
- **C ✅** Les **Viewers** ne peuvent ni créer ni modifier, et la **RLS** s'applique à eux (TR4).
- **D ❌** Un warehouse par région est lourd à maintenir (TR5) et inutile, puisque la RLS existe.
- **E ❌** Connecter les trois workspaces à la même branche ne gère pas les lakehouses propres à chaque stage, et ce n'est pas la promotion contrôlée demandée.
