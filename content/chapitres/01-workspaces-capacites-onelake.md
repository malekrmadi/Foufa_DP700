# Chapitre 01 — Workspaces, capacités & OneLake

> **Domaine** : D1 — Implement and manage an analytics solution
> **Durée estimée** : 2 h cours + 1 h pratique
> **Compétences du study guide** : *Configure Microsoft Fabric workspace settings* — Spark workspace settings, domain workspace settings, OneLake workspace settings, data workflow workspace settings.

---

## 1.1 L'architecture de Fabric en 5 minutes

Microsoft Fabric est une plateforme **SaaS** unifiée. Tout repose sur trois couches :

```
┌─────────────────────────── TENANT (organisation) ───────────────────────────┐
│  Admin portal (paramètres tenant)          Domains (regroupement métier)     │
│                                                                              │
│  ┌──── CAPACITY (F2 … F2048) ─────┐   ┌──── CAPACITY ────┐                   │
│  │  Workspace A   Workspace B     │   │  Workspace C     │                   │
│  │  ├ Lakehouse   ├ Warehouse     │   │  ├ Eventhouse    │                   │
│  │  ├ Notebook    ├ Pipeline      │   │  └ Eventstream   │                   │
│  │  └ Semantic m. └ Dataflow Gen2 │   │                  │                   │
│  └────────────────────────────────┘   └──────────────────┘                   │
│                                                                              │
│  ═══════════════════ OneLake (un seul par tenant, format Delta) ═══════════  │
└──────────────────────────────────────────────────────────────────────────────┘
```

| Concept | Définition | Ce qu'il faut savoir pour l'examen |
|---|---|---|
| **Tenant** | L'organisation Microsoft Entra ID | Les paramètres tenant (Admin portal) s'appliquent à tout le monde, sauf délégation |
| **Capacity** | Ressources de calcul achetées (SKU **F**, mesurées en **CU** = Capacity Units) | Un workspace est **assigné à une capacité**. F64 et plus : les lecteurs Power BI n'ont pas besoin de licence Pro |
| **Workspace** | Conteneur collaboratif d'items | C'est l'unité de sécurité (rôles), de Git et de déploiement |
| **Item** | Lakehouse, Warehouse, Notebook, Pipeline… | Chaque item peut être partagé individuellement |
| **OneLake** | Le « OneDrive des données », unique par tenant, construit sur ADLS Gen2 | Tables au format **Delta Parquet**, accès via les API ADLS/ABFS |

**À retenir** : une capacité donne la puissance, un workspace fournit le contexte de sécurité et de collaboration, et OneLake stocke tout en une seule copie Delta.

---

## 1.2 Les capacités (SKU F)

- Les SKU vont de **F2 à F2048**. Le chiffre correspond au nombre de CU.
- L'**essai Fabric (trial)** est équivalent à une **F64**.
- Facturation **à l'usage (pay-as-you-go)** ou **réservée**. Une capacité pay-as-you-go peut être **mise en pause** : on ne paie plus le calcul, mais le stockage reste facturé.
- **Bursting** : un job peut consommer temporairement plus que la capacité nominale.
- **Smoothing** : cette consommation est ensuite **lissée** dans le temps (5 min pour les opérations interactives, 24 h pour les opérations en arrière-plan).
- **Throttling** : si la dette de consommation lissée devient trop importante, Fabric **ralentit** puis **rejette** les requêtes (détails au Ch.11).

**À retenir** : le bursting et le smoothing expliquent pourquoi un gros job ne plante pas tout de suite, mais peut provoquer du throttling plus tard.

---

## 1.3 Les paramètres Spark du workspace (*Spark workspace settings*)

Chemin : **Workspace settings → Data Engineering/Science → Spark settings**.

### Les pools

| Pool | Caractéristiques | Quand l'utiliser |
|---|---|---|
| **Starter pool** (par défaut) | Clusters **pré-chauffés**, démarrage en **quelques secondes**, nœuds *Medium* | Développement, la plupart des usages |
| **Custom pool** | Vous choisissez la **taille des nœuds** (Small → XXLarge), l'**autoscale** (min/max) et l'allocation dynamique des executors | Charges lourdes ou besoins mémoire spécifiques. Démarrage plus lent (2 à 3 min environ) |

- Le paramètre **« Customize compute configurations for items »** autorise les utilisateurs à modifier les ressources au niveau de chaque notebook ou environnement.
- Les pools de **capacité** (créés par un admin de capacité) peuvent être imposés aux workspaces.

### Les environnements (*Environment* item)

Un **Environment** regroupe :
1. **Les librairies** : publiques (PyPI/Conda) ou personnalisées (.whl, .jar, .tar.gz).
2. **Le calcul** : le pool et la taille des drivers et executors.
3. **Les propriétés Spark** : `spark.sql.*`, etc.
4. **La version du runtime** (Runtime 1.x = version de Spark, Delta et Python).

On peut définir un **default environment** pour tout le workspace. Un notebook peut aussi s'attacher à un environnement précis.

> ⚠️ **Les librairies personnalisées d'un environnement rallongent le démarrage de la session**, parce qu'il faut les installer au lancement. Pour un essai ponctuel, `%pip install` dans le notebook est pratique, mais l'installation n'est valable que pour la session en cours et **elle est désactivée par défaut quand le notebook est lancé par un pipeline**. En production, la bonne pratique est l'**Environment**.

### Autres paramètres Spark du workspace

| Paramètre | Effet |
|---|---|
| **High concurrency mode** (notebooks / pipelines) | Plusieurs notebooks **partagent la même session Spark** : démarrage quasi instantané à partir du 2ᵉ notebook, et économie de CU. Les sessions sont partagées seulement pour le même utilisateur, le même environnement et le même lakehouse par défaut |
| **Native execution engine** | Moteur vectorisé en C++ (Velox/Gluten) qui accélère les requêtes Spark sur Parquet/Delta sans changer le code |
| **Automatic log** (ML) | Autologging MLflow |
| **Job admission / reservation** | Gestion des jobs en file d'attente |
| **Session timeout** | Durée d'inactivité avant l'arrêt de la session (20 min par défaut) |

**À retenir** : starter pool = rapide ; custom pool = puissant et sur mesure ; environment = librairies + propriétés + calcul réutilisables ; high concurrency = partage de session.

---

## 1.4 Les domaines (*Domain workspace settings*)

Un **domaine** regroupe logiquement des workspaces par métier (Finance, RH, Ventes) pour mettre en place une approche **data mesh**.

| Rôle | Ce qu'il peut faire |
|---|---|
| **Fabric admin** (tenant) | Créer et supprimer des domaines, nommer les domain admins |
| **Domain admin** | Gérer le domaine : contributeurs, sous-domaines, certains paramètres délégués |
| **Domain contributor** | **Assigner ses workspaces** au domaine (il doit être admin du workspace) |

- Un workspace appartient à **un seul** domaine (ou sous-domaine).
- On peut assigner les workspaces par nom, par propriétaire ou par capacité.
- Certains paramètres tenant peuvent être **délégués** au niveau du domaine (par exemple les sensitivity labels par défaut ou la certification).
- Dans le OneLake catalog, les utilisateurs peuvent **filtrer par domaine**.

**À retenir** : les domaines servent à la gouvernance et à la découverte des données. Ils ne donnent **aucune permission** sur les données.

---

## 1.5 OneLake (*OneLake workspace settings*)

### Les principes
- **Un seul OneLake par tenant**. Chaque workspace est un conteneur, et chaque item un dossier.
- Format ouvert : **Delta Lake** (Parquet + journal de transactions `_delta_log`).
- Adresse ABFS : `abfss://<workspace>@onelake.dfs.fabric.microsoft.com/<item>.<itemtype>/Tables/...`
- Un lakehouse contient deux zones : **`Tables/`** (tables Delta gérées, visibles par le SQL analytics endpoint) et **`Files/`** (n'importe quels fichiers, zone de dépôt brute).

### Les shortcuts (raccourcis)
Un **shortcut** est un **pointeur** vers des données situées ailleurs, **sans copie**.

| Type de shortcut | Source |
|---|---|
| Interne (OneLake) | Un autre lakehouse, warehouse ou KQL DB de Fabric |
| Externe | **ADLS Gen2**, **Amazon S3**, **S3-compatible**, **Google Cloud Storage**, **Dataverse**, Azure Blob, OneDrive/SharePoint (selon les versions), ainsi que des sources on-premises via gateway |

- Un shortcut placé dans `Tables/` doit pointer vers un dossier **Delta** pour apparaître comme une table.
- Un shortcut placé dans `Files/` accepte n'importe quel format.
- **Sécurité** : un shortcut interne utilise l'identité de l'**utilisateur qui lit**. Un shortcut externe utilise la **connexion (credentials)** définie à sa création.
- **Shortcut caching** (paramètre OneLake du workspace) : met en cache les fichiers lus depuis S3, GCS ou S3-compatible pour réduire les frais de **sortie de données (egress)** et la latence. La rétention est configurable (1 à 28 jours).

### Autres paramètres OneLake
- **OneLake file explorer** : une application Windows qui synchronise OneLake comme OneDrive.
- **Users can access data stored in OneLake with apps external to Fabric** : paramètre tenant ou workspace qui autorise ou bloque l'accès par les API ADLS depuis l'extérieur (Azure Storage Explorer, Databricks…).

**À retenir** : utilisez un **shortcut** quand on vous demande d'éviter la duplication de données, et le **shortcut cache** quand on vous demande de réduire les frais d'egress vers S3 ou GCS.

---

## 1.6 Data workflow settings (*Apache Airflow job*)

- L'**Apache Airflow job** (anciennement *Data workflows*) exécute des DAG Airflow gérés dans Fabric.
- Les paramètres du workspace permettent de choisir le **pool Airflow** : *starter pool* (pour le développement, s'arrête quand il est inactif) ou *custom pool* (toujours actif, pour la production, avec une taille de calcul choisie).
- On s'en sert quand une équipe a **déjà des DAG Airflow en Python** ou a besoin d'une orchestration codée complexe.

**À retenir** : Airflow job = orchestration en code Python (DAG). Pipeline = orchestration low-code.

---

## 1.7 Workspace identity

- Une **identité managée** (service principal géré automatiquement) associée au workspace.
- Elle sert à **authentifier** les shortcuts ADLS Gen2 et les connexions de pipeline **sans secret ni compte personnel**, et à accéder à des comptes de stockage protégés par un pare-feu (*trusted workspace access*).

**À retenir** : si on vous demande d'éviter les credentials d'un utilisateur ou de gérer des secrets, pensez à la workspace identity.

---

## 🎯 Pièges de l'examen

1. **Starter pool vs custom pool** : quand on vous demande de *minimiser le temps de démarrage*, la réponse est le starter pool (ou high concurrency). Quand on vous demande des *nœuds plus gros ou une configuration spécifique*, c'est le custom pool.
2. **Les librairies** : quand une librairie doit être disponible pour **tous les notebooks** du workspace, de façon **persistante**, la réponse est un Environment défini comme environnement par défaut. Ce n'est pas `%pip install` dans chaque notebook.
3. **Les domaines ne sécurisent pas les données**. Ils organisent. La sécurité passe par les rôles workspace et les permissions (Ch.03).
4. **Shortcut ≠ copie**. Supprimer un shortcut ne supprime pas la source. En revanche, **supprimer des fichiers à travers un shortcut supprime les données dans la source**, si l'identité a les droits d'écriture.
5. Pour qu'un shortcut apparaisse **comme une table**, la cible doit être au format Delta et le shortcut créé dans `Tables/`.
6. L'**essai Fabric est une F64**. La pause n'existe que pour les capacités pay-as-you-go (Azure).

---

## 🗣️ Vocabulaire anglais de l'examen

| Anglais | Français |
|---|---|
| Starter pool / Custom pool | Pool de démarrage / Pool personnalisé |
| Node size, autoscale, dynamic allocation | Taille de nœud, mise à l'échelle auto, allocation dynamique |
| Environment, runtime | Environnement, version d'exécution |
| High concurrency mode | Mode haute concurrence (partage de session) |
| Shortcut, shortcut caching | Raccourci, cache de raccourci |
| Domain, subdomain, domain contributor | Domaine, sous-domaine, contributeur de domaine |
| Capacity, CU, throttling, bursting, smoothing | Capacité, unité de calcul, limitation, dépassement temporaire, lissage |
| Workspace identity | Identité de workspace |

---

## 📄 FICHE SYNTHÈSE — Chapitre 01

```
TENANT ─ un OneLake ─ des domaines (organisation, pas sécurité)
  └ CAPACITY (F2…F2048, trial = F64, CU, bursting → smoothing → throttling)
      └ WORKSPACE (rôles, Git, déploiement, paramètres Spark/OneLake/Airflow)
          └ ITEMS (Lakehouse = Tables/ + Files/, Warehouse, Eventhouse, Notebook…)
```

| Besoin | Réponse |
|---|---|
| Démarrage Spark le plus rapide | Starter pool |
| Plusieurs notebooks, une seule session | High concurrency mode |
| Nœuds plus gros, autoscale sur mesure | Custom pool |
| Même librairie pour tous les notebooks | Environment + default environment du workspace |
| Accélérer Spark sans modifier le code | Native execution engine |
| Regrouper les workspaces par métier | Domain (+ sous-domaines) |
| Lire des données S3/ADLS sans copie | Shortcut |
| Réduire les frais d'egress S3/GCS | Shortcut caching |
| Orchestration en DAG Python | Apache Airflow job |
| Authentification sans secret | Workspace identity |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Quelle capacité correspond à l'essai Fabric ? | F64 |
| 2 | Que contient un Environment ? | Librairies, configuration de calcul, propriétés Spark, version du runtime |
| 3 | Avantage du starter pool ? | Démarrage en quelques secondes (clusters pré-chauffés) |
| 4 | Que fait le high concurrency mode ? | Plusieurs notebooks partagent une même session Spark |
| 5 | Qui peut créer un domaine ? | Un Fabric admin |
| 6 | Qui peut assigner son workspace à un domaine ? | Un domain contributor qui est aussi admin du workspace |
| 7 | Les 2 zones d'un lakehouse ? | Tables/ (Delta gérées) et Files/ (fichiers bruts) |
| 8 | Identité utilisée par un shortcut OneLake interne ? | Celle de l'utilisateur qui lit (passthrough) |
| 9 | Identité utilisée par un shortcut externe (S3) ? | La connexion (credentials) définie à la création du shortcut |
| 10 | À quoi sert le shortcut caching ? | Réduire l'egress et la latence pour S3, GCS et S3-compatible |
| 11 | Format de stockage des tables dans OneLake ? | Delta Lake (Parquet + _delta_log) |
| 12 | Différence entre bursting et smoothing ? | Bursting = consommer plus que la capacité ; smoothing = lisser ce surplus dans le temps |
| 13 | Quand choisir un Apache Airflow job ? | Quand l'orchestration est déjà écrite en DAG Python |
| 14 | À quoi sert la workspace identity ? | Authentifier des connexions et shortcuts sans secret, et passer les pare-feux de stockage |
