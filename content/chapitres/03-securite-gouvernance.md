# Chapitre 03 — Sécurité & gouvernance

> **Domaine** : D1 — Implement and manage an analytics solution
> **Durée estimée** : 3 h cours + 1 h 30 pratique (un des chapitres **les plus testés**)
> **Compétences du study guide** : *Configure security and governance* — workspace-level access controls, item-level access controls, row-level/column-level/object-level/folder-level (file-level) access controls, dynamic data masking, sensitivity labels, endorsement, workspace logging.

---

## 3.1 Les 4 couches de la sécurité Fabric

```
 1. WORKSPACE  ── rôles : Admin > Member > Contributor > Viewer
 2. ITEM       ── partage d'un item : Read, ReadData, ReadAll, Build…
 3. DONNÉES    ── T-SQL (GRANT/DENY, RLS, CLS, DDM) dans Warehouse / SQL endpoint
                  OneLake security (rôles sur dossiers/tables, RLS/CLS) dans Lakehouse
 4. GOUVERNANCE ── sensitivity labels, endorsement, domaines, audit/monitoring
```

**Règle d'or de l'examen** : appliquer le **principe du moindre privilège** (*least privilege*). La bonne réponse est le **plus petit** rôle ou la plus petite permission qui satisfait l'exigence.

---

## 3.2 Les rôles du workspace

| Capacité | Admin | Member | Contributor | Viewer |
|---|:-:|:-:|:-:|:-:|
| Supprimer le workspace, modifier ses paramètres, gérer les Admins | ✅ | ❌ | ❌ | ❌ |
| Ajouter des Members, Contributors et Viewers | ✅ | ✅ | ❌ | ❌ |
| Partager des items, publier des apps | ✅ | ✅ | ❌ | ❌ |
| Créer, modifier, supprimer du contenu (notebooks, pipelines, tables…) | ✅ | ✅ | ✅ | ❌ |
| Exécuter des notebooks et des pipelines, planifier | ✅ | ✅ | ✅ | ❌ |
| Lire les données via Spark / OneLake (ReadAll) | ✅ | ✅ | ✅ | ❌* |
| Interroger le Warehouse / SQL endpoint en T-SQL | ✅ | ✅ | ✅ | ✅ (soumis à la sécurité T-SQL) |
| Voir les items et rapports | ✅ | ✅ | ✅ | ✅ |

\* Un Viewer n'accède aux fichiers OneLake que si un **rôle OneLake security** le lui permet.

> ⚠️ **Admin, Member et Contributor contournent la sécurité fine** (RLS, CLS, DDM, OneLake security) : ils ont un accès complet aux données. Pour que la RLS, la CLS ou le masquage s'appliquent à un utilisateur, il doit être **Viewer**, ou n'avoir **aucun rôle** dans le workspace et recevoir un **partage d'item**.

**À retenir** : Contributor = construire. Viewer = consommer. Les Contributors et au-dessus voient toutes les données.

---

## 3.3 Les permissions au niveau de l'item (*item-level access*)

On partage un item (**Share**) **sans donner accès au workspace**. Pour un Lakehouse ou un Warehouse :

| Permission | Ce qu'elle permet |
|---|---|
| **Read** (toujours accordée) | Se connecter à l'item et voir ses métadonnées. **Aucune donnée** sans permission supplémentaire, sauf ce que le T-SQL autorise (GRANT) |
| **ReadData** | Lire **toutes les tables** via le **SQL analytics endpoint** ou le Warehouse en T-SQL |
| **ReadAll** | Lire **les fichiers OneLake** directement (Spark, API OneLake, Files/) |
| **Build** | Construire des rapports sur le semantic model associé |
| **Write** | (Warehouse) écrire des données |
| **Reshare** | Repartager l'item |

**Cas typiques** :
- « Un analyste doit interroger les tables en SQL, **sans accès au reste du workspace** » → partager le Lakehouse avec **ReadData**.
- « Un data scientist d'une autre équipe doit lire les fichiers Delta dans **son propre notebook** » → partager avec **ReadAll**.
- « Un utilisateur ne doit voir **qu'une table** » → partager avec **Read** seulement, puis faire un `GRANT SELECT` sur cette table en T-SQL.

---

## 3.4 La sécurité T-SQL fine (Warehouse et SQL analytics endpoint)

Elle s'applique au **Warehouse** et au **SQL analytics endpoint** d'un lakehouse (où elle est en lecture seule pour les données, mais configurable pour la sécurité).

### Object-level security (OLS) : GRANT / DENY / REVOKE
```sql
GRANT SELECT ON dbo.Sales TO [analyst@contoso.com];
DENY  SELECT ON dbo.Salaries TO [analyst@contoso.com];   -- DENY l'emporte toujours sur GRANT
GRANT EXECUTE ON dbo.usp_LoadSales TO [etl_group];
```

### Column-level security (CLS)
```sql
-- Accorder seulement certaines colonnes (les autres sont refusées)
GRANT SELECT ON dbo.Customers (CustomerID, Name, City) TO [support_team];
```
Si l'utilisateur fait `SELECT *`, il obtient une **erreur** : il ne reçoit pas un résultat partiel.

### Row-level security (RLS)
Deux étapes : une **fonction de prédicat** (inline table-valued function), puis une **security policy**.
```sql
CREATE SCHEMA Security;
GO
CREATE FUNCTION Security.fn_region_filter(@Region AS varchar(50))
    RETURNS TABLE
WITH SCHEMABINDING
AS
    RETURN SELECT 1 AS fn_result
    WHERE @Region = (SELECT Region FROM dbo.UserRegion WHERE UserEmail = USER_NAME())
       OR USER_NAME() = 'manager@contoso.com';
GO
CREATE SECURITY POLICY Security.RegionPolicy
    ADD FILTER PREDICATE Security.fn_region_filter(Region) ON dbo.Sales
    WITH (STATE = ON);
```
- Fabric prend en charge les **FILTER predicates** (filtrer en lecture). Les BLOCK predicates ne sont pas pris en charge.
- `USER_NAME()` ou `SUSER_SNAME()` renvoie l'UPN de l'utilisateur connecté.

### Dynamic Data Masking (DDM)
Il **masque** les valeurs à l'affichage **sans modifier les données**.
```sql
ALTER TABLE dbo.Customers
  ALTER COLUMN Email ADD MASKED WITH (FUNCTION = 'email()');          -- aXXX@XXXX.com
ALTER TABLE dbo.Customers
  ALTER COLUMN Phone ADD MASKED WITH (FUNCTION = 'partial(0,"XXX-XXX-",4)');  -- XXX-XXX-1234
ALTER TABLE dbo.Customers
  ALTER COLUMN CreditLimit ADD MASKED WITH (FUNCTION = 'random(1, 100)');
ALTER TABLE dbo.Customers
  ALTER COLUMN BirthDate ADD MASKED WITH (FUNCTION = 'default()');    -- 1900-01-01, 0, 'xxxx'

GRANT UNMASK TO [hr_team];   -- voir les valeurs réelles
```

| Fonction | Résultat |
|---|---|
| `default()` | Masque complet selon le type (`xxxx`, `0`, `1900-01-01`) |
| `email()` | `aXXX@XXXX.com` (garde la 1ʳᵉ lettre) |
| `partial(prefix, padding, suffix)` | Garde N caractères au début et à la fin |
| `random(min, max)` | Nombre aléatoire (types numériques) |

> ⚠️ Le DDM **n'est pas une protection forte** : un utilisateur peut déduire des valeurs avec des filtres (`WHERE Salary > 5000`). Pour **interdire** l'accès à une colonne, utilisez la **CLS**.

### Comment choisir

| Exigence | Mécanisme |
|---|---|
| Interdire une **table** entière | OLS : `DENY SELECT`, ou ne pas faire de GRANT |
| Interdire une **colonne** (erreur si on la demande) | CLS : `GRANT SELECT (col1, col2)` |
| **Cacher partiellement** une valeur (ex. 4 derniers chiffres) | DDM `partial()` |
| Chaque utilisateur ne voit que **ses lignes** | RLS (fonction + security policy) |

---

## 3.5 OneLake security (Lakehouse : dossiers et fichiers)

Anciennement appelé **OneLake data access roles**.
- On définit des **rôles** dans le lakehouse (**Manage OneLake security**). Chaque rôle donne accès à des **dossiers ou tables précis** (sécurité *folder-level / file-level*), avec possibilité d'ajouter de la **RLS et de la CLS** au niveau OneLake.
- Ces rôles s'appliquent quel que soit le moteur de lecture : **Spark, API OneLake, shortcuts**, et le SQL analytics endpoint en mode identité utilisateur.
- Un rôle par défaut, **DefaultReader**, donne l'accès à tout aux utilisateurs qui ont ReadAll. Pour restreindre, on **retire les utilisateurs** de ce rôle (ou on le supprime) et on crée des rôles ciblés.
- Comme pour le T-SQL, ces rôles ne restreignent **pas** les Admins, Members ni Contributors.

**À retenir** : sécurité fine en T-SQL = Warehouse / SQL endpoint. Sécurité de **dossiers et fichiers** pour Spark et OneLake = **OneLake security**.

---

## 3.6 Gouvernance : sensitivity labels, endorsement, audit

### Sensitivity labels (Microsoft Purview Information Protection)
- Étiquettes : *Public, General, Confidential, Highly Confidential*…
- Appliquées aux **items** (lakehouse, rapport, semantic model…).
- **Héritage en aval** (*downstream inheritance*) : un rapport créé à partir d'un modèle *Confidential* hérite du label.
- Le label **suit l'export** (Excel, PDF, PowerPoint), avec chiffrement si le label le prévoit.
- Les admins peuvent imposer un **labeling obligatoire** (*mandatory labeling*) et un **label par défaut**.

### Endorsement (approbation)
| Niveau | Qui peut l'appliquer | Signification |
|---|---|---|
| **Promoted** | Tout utilisateur avec des droits d'écriture sur l'item (Contributor et plus) | « Je recommande ce contenu » |
| **Certified** | Seulement les **reviewers autorisés** par l'admin Fabric (tenant setting) | « Validé officiellement, de confiance » |
| **Master data** | Seulement les utilisateurs **désignés** par l'admin | « Source de référence » (données de base) |

L'endorsement **ne donne aucune permission**. Il améliore la **découverte** et la **confiance** dans le OneLake catalog.

### Workspace logging et audit
- **Workspace monitoring** : une Eventhouse de monitoring créée dans le workspace, qui collecte les **logs et métriques** des items (requêtes, opérations), interrogeables en KQL (Ch.11).
- **Audit logs (Microsoft Purview)** : qui a fait quoi au niveau du tenant (accès, partage, export).
- **Purview hub** dans Fabric : une vue d'ensemble des labels et de l'endorsement.
- **Lineage view** et **impact analysis** : voir les dépendances avant de modifier un item.

---

## 🎯 Pièges de l'examen

1. **RLS, CLS ou DDM qui « ne marche pas »** : l'utilisateur est **Contributor** (ou plus) dans le workspace. La correction est de le passer **Viewer**, ou de lui partager l'item sans rôle workspace.
2. **ReadData ou ReadAll** : SQL = ReadData. Spark ou fichiers = ReadAll.
3. **Masquer ou interdire** : le DDM masque mais reste contournable par inférence. La CLS interdit.
4. **DENY l'emporte** sur GRANT.
5. **Certified** demande une autorisation de l'admin, ce que **Promoted** ne demande pas.
6. **Moindre privilège** : si on demande à quelqu'un d'« exécuter des pipelines », c'est **Contributor** (pas Member, ni Admin). S'il doit « ajouter des utilisateurs au workspace », c'est **Member**.
7. Dans le **SQL analytics endpoint** d'un lakehouse, on peut créer des vues, des fonctions et de la sécurité T-SQL, mais **pas** modifier les données des tables (INSERT, UPDATE, DELETE impossibles).

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| Least privilege | Moindre privilège |
| Row-level / Column-level / Object-level security | Sécurité au niveau ligne / colonne / objet |
| Filter predicate, security policy | Prédicat de filtre, stratégie de sécurité |
| Dynamic data masking, UNMASK | Masquage dynamique, permission de démasquage |
| Sensitivity label, downstream inheritance | Étiquette de confidentialité, héritage en aval |
| Endorsement: Promoted / Certified / Master data | Approbation : promu / certifié / données de référence |
| OneLake security (data access roles) | Rôles d'accès aux données OneLake |

---

## 📄 FICHE SYNTHÈSE — Chapitre 03

| Besoin | Réponse |
|---|---|
| Créer et exécuter du contenu, sans gérer l'accès | **Contributor** |
| Ajouter des utilisateurs, partager des items | **Member** |
| Gérer les paramètres du workspace, ajouter des admins | **Admin** |
| Consulter, avec la RLS appliquée | **Viewer** |
| Requêtes SQL sur toutes les tables d'un item partagé | Share + **ReadData** |
| Lire les fichiers Delta avec Spark depuis un autre workspace | Share + **ReadAll** |
| Une seule table | Share (Read) + `GRANT SELECT ON table` |
| Lignes par utilisateur | RLS : fonction inline `WITH SCHEMABINDING` + `CREATE SECURITY POLICY … FILTER PREDICATE` |
| Interdire des colonnes | `GRANT SELECT ON t(col1, col2)` |
| Masquer l'e-mail ou les 4 derniers chiffres | DDM `email()` / `partial()`, + `GRANT UNMASK` pour les exceptions |
| Restreindre des dossiers du lakehouse pour Spark | OneLake security (rôles, retrait de DefaultReader) |
| Marquer comme fiable | Promoted (libre) / Certified (reviewers autorisés) |
| Classifier comme confidentiel | Sensitivity label (Purview) |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Rôle minimum pour exécuter un pipeline ? | Contributor |
| 2 | Rôle minimum pour ajouter un Contributor ? | Member |
| 3 | Les rôles qui ignorent la RLS et le DDM ? | Admin, Member, Contributor |
| 4 | Permission pour lire en SQL via le SQL endpoint ? | ReadData |
| 5 | Permission pour lire les fichiers OneLake avec Spark ? | ReadAll |
| 6 | Les 2 objets nécessaires à une RLS ? | Une fonction inline table-valued (prédicat) et une SECURITY POLICY |
| 7 | Type de prédicat pris en charge par Fabric ? | FILTER (pas BLOCK) |
| 8 | Syntaxe de la CLS ? | `GRANT SELECT ON dbo.T (col1, col2) TO user` |
| 9 | Permission qui permet de voir les données masquées ? | UNMASK |
| 10 | Les 4 fonctions de DDM ? | default(), email(), partial(), random() |
| 11 | DENY ou GRANT, qui l'emporte ? | DENY |
| 12 | Nom du rôle OneLake par défaut ? | DefaultReader |
| 13 | Qui peut certifier un item ? | Les utilisateurs autorisés par l'admin Fabric |
| 14 | Que garantit l'héritage des sensitivity labels ? | Les items créés en aval reçoivent le label de leur source |
| 15 | Peut-on faire un UPDATE via le SQL endpoint d'un lakehouse ? | Non, il est en lecture seule pour les données |
