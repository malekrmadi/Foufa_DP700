# Chapitre 07 — Transformer avec T-SQL (Warehouse)

> **Domaine** : D2 — Ingest and transform data
> **Durée estimée** : 2 h 30 cours + 1 h 30 pratique
> **Compétences du study guide** : *Ingest and transform batch data* — transform data by using T-SQL; ingest data by using pipelines; implement full and incremental loads in a data warehouse.

---

## 7.1 Le Warehouse Fabric en bref

- Moteur SQL **distribué** (*Polaris*), stockage **Delta Parquet dans OneLake**.
- **DDL et DML complets** : CREATE, ALTER, INSERT, UPDATE, DELETE, MERGE, CTAS, procédures, vues, fonctions.
- **Transactions ACID multi-tables** (isolation **snapshot**).
- Aucun index à gérer (pas d'index cluster ni non cluster) : le moteur optimise automatiquement.
- Les **contraintes** PRIMARY KEY, UNIQUE et FOREIGN KEY existent seulement en mode **`NONCLUSTERED … NOT ENFORCED`** : elles aident l'optimiseur, mais **ne bloquent pas les doublons**.

```sql
CREATE TABLE dbo.DimProduct (
    ProductKey   INT          NOT NULL,
    ProductCode  VARCHAR(20)  NOT NULL,
    ProductName  VARCHAR(200) NULL,
    ListPrice    DECIMAL(18,2) NULL,
    ModifiedAt   DATETIME2(6) NULL
);
ALTER TABLE dbo.DimProduct
  ADD CONSTRAINT PK_DimProduct PRIMARY KEY NONCLUSTERED (ProductKey) NOT ENFORCED;
```

> ⚠️ **Types de données** : le warehouse Fabric ne prend pas en charge certains types SQL Server classiques. Historiquement : `datetime` (→ `datetime2`), `money` (→ `decimal`), `nvarchar/nchar` (→ `varchar/char`, collation UTF-8), `tinyint` (→ `smallint`), `xml`, `geography`, `text`. Le support évolue : vérifiez la page *Data types in Fabric Data Warehouse*.

---

## 7.2 Ingérer dans un Warehouse

| Méthode | Quand l'utiliser |
|---|---|
| **COPY INTO** | **Le plus performant** pour charger des fichiers (Parquet, CSV) depuis **ADLS Gen2, Azure Blob ou OneLake** en T-SQL |
| **CTAS** (`CREATE TABLE AS SELECT`) | Créer et remplir une table à partir d'une requête (y compris depuis un lakehouse, en cross-database) |
| **INSERT … SELECT** | Ajouter des lignes à une table existante |
| **Pipeline (Copy activity)** | Sources variées (plus de 100 connecteurs), orchestration |
| **Dataflow Gen2** | Low-code |
| **Requête cross-database** | Lire un lakehouse du **même workspace** directement en T-SQL |

### COPY INTO
```sql
COPY INTO dbo.StgSales
FROM 'https://contosolake.dfs.core.windows.net/raw/sales/2026/*.parquet'
WITH (
    FILE_TYPE = 'PARQUET',
    CREDENTIAL = (IDENTITY = 'Shared Access Signature', SECRET = '<sas-token>')
);

COPY INTO dbo.StgCustomers
FROM 'https://contosolake.blob.core.windows.net/raw/customers.csv'
WITH (
    FILE_TYPE = 'CSV',
    FIRSTROW = 2,                 -- ignorer l'en-tête
    FIELDTERMINATOR = ',',
    ROWTERMINATOR = '0x0A',
    ERRORFILE = 'https://.../errors/',   -- lignes rejetées
    MAXERRORS = 10
);
```

### CTAS et cross-database
```sql
-- Le lakehouse LH_Silver est dans le même workspace : nom en 3 parties
CREATE TABLE dbo.FactSales AS
SELECT s.OrderID, d.DateKey, p.ProductKey, s.Quantity, s.Amount
FROM LH_Silver.dbo.sales AS s
JOIN dbo.DimDate    AS d ON d.[Date] = CAST(s.OrderDate AS DATE)
JOIN dbo.DimProduct AS p ON p.ProductCode = s.ProductCode;
```
- **Cross-database query** : `<item>.<schema>.<table>`, entre **warehouses et SQL analytics endpoints du même workspace** (un shortcut permet d'aller au-delà).
- Elle permet de **lire le lakehouse et d'écrire dans le warehouse** en une seule instruction.

---

## 7.3 Transformer avec T-SQL

### MERGE (upsert)
```sql
MERGE dbo.DimCustomer AS t
USING stg.Customer AS s
   ON t.CustomerCode = s.CustomerCode
WHEN MATCHED AND (t.City <> s.City OR t.Email <> s.Email) THEN
    UPDATE SET t.City = s.City, t.Email = s.Email, t.ModifiedAt = SYSUTCDATETIME()
WHEN NOT MATCHED BY TARGET THEN
    INSERT (CustomerCode, City, Email, ModifiedAt)
    VALUES (s.CustomerCode, s.City, s.Email, SYSUTCDATETIME())
WHEN NOT MATCHED BY SOURCE THEN
    DELETE;
```
> L'alternative classique, toujours valable : `UPDATE … FROM … JOIN`, puis `INSERT … SELECT … WHERE NOT EXISTS`.

### Dédoublonner
```sql
WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY OrderID ORDER BY ModifiedAt DESC) AS rn
  FROM stg.Orders
)
SELECT * FROM ranked WHERE rn = 1;
```

### Fonctions utiles
| Besoin | T-SQL |
|---|---|
| Valeur de remplacement | `COALESCE(City, 'Unknown')`, `ISNULL(x, 0)` |
| Conversion qui ne plante pas | `TRY_CAST(x AS INT)`, `TRY_CONVERT` |
| Fenêtres | `ROW_NUMBER()`, `RANK()`, `LAG()`, `LEAD()`, `SUM() OVER (PARTITION BY … ORDER BY …)` |
| Dates | `DATEADD`, `DATEDIFF`, `EOMONTH`, `DATE_TRUNC` / `DATETRUNC` |
| Agrégats | `GROUP BY`, `GROUPING SETS`, `ROLLUP`, `CUBE` |
| JSON | `JSON_VALUE`, `OPENJSON` |

### Procédures stockées : industrialiser
```sql
CREATE PROCEDURE etl.usp_LoadFactSales @LoadDate DATE
AS
BEGIN
    BEGIN TRANSACTION;
        DELETE FROM dbo.FactSales WHERE OrderDate = @LoadDate;      -- rendre le chargement rejouable (idempotent)
        INSERT INTO dbo.FactSales (...)
        SELECT ... FROM LH_Silver.dbo.sales WHERE OrderDate = @LoadDate;
    COMMIT TRANSACTION;
END;
```
On l'appelle depuis un pipeline avec l'activité **Stored procedure** (ou **Script**).

---

## 7.4 Fonctionnalités propres au Warehouse Fabric

| Fonctionnalité | Description | Syntaxe |
|---|---|---|
| **Zero-copy clone** | Copie **instantanée** d'une table **sans dupliquer les données** (les métadonnées pointent vers les mêmes fichiers). Utile pour des tests, des sauvegardes logiques ou des snapshots d'audit | `CREATE TABLE dbo.Sales_Test AS CLONE OF dbo.Sales;` et dans le passé : `… AS CLONE OF dbo.Sales AT '2026-03-01T10:00:00';` |
| **Time travel** | Interroger l'état d'une table **dans le passé** (dans la limite de la rétention, 30 jours par défaut) | `SELECT * FROM dbo.Sales OPTION (FOR TIMESTAMP AS OF '2026-03-01T10:00:00');` |
| **Restore points** | Restaurer **tout le warehouse** à un point dans le temps. Points système (automatiques, environ toutes les 8 h) ou points utilisateur | Interface : *Restore points* |
| **Warehouse snapshots** | Vue **en lecture seule** et figée du warehouse à un instant donné, pour que les rapports restent stables pendant un ETL | Item *Warehouse snapshot* |
| **Statistiques** | Créées **automatiquement**. On peut faire un `UPDATE STATISTICS` manuel après un gros chargement | `CREATE STATISTICS …`, `UPDATE STATISTICS dbo.T` |
| **Result set caching** | Met en cache le résultat de requêtes répétées | Paramètre du warehouse |

---

## 7.5 Le SQL analytics endpoint d'un lakehouse

| Possible | Impossible |
|---|---|
| SELECT sur les tables Delta | INSERT, UPDATE, DELETE, MERGE sur les tables |
| CREATE VIEW, CREATE FUNCTION, CREATE PROCEDURE (lecture) | CREATE TABLE (les tables viennent de Spark) |
| Sécurité : GRANT, DENY, RLS, CLS, DDM | |
| Requêtes cross-database | |

> ⚠️ **Latence de synchronisation des métadonnées** : une nouvelle table ou une nouvelle colonne créée par Spark peut mettre un peu de temps à apparaître dans le SQL endpoint. On peut forcer une **actualisation** (*Refresh* / API de synchronisation des métadonnées).

---

## 🎯 Pièges de l'examen

1. **Les contraintes ne sont pas appliquées** : une PK `NOT ENFORCED` laisse entrer les doublons. La déduplication est **votre** responsabilité dans l'ETL.
2. **COPY INTO** est la méthode T-SQL la plus rapide **depuis des fichiers**. Mais pour copier une **base SQL Server**, on passe par un pipeline.
3. **Cross-database** : nom en **3 parties**, dans le **même workspace**.
4. **Clone** = aucune copie physique, instantané. **Time travel** = lecture seule dans le passé. **Restore point** = restaurer tout le warehouse.
5. **Écrire dans un lakehouse en T-SQL** est impossible (SQL endpoint en lecture seule). Il faut un warehouse, ou Spark.
6. Pour un chargement **rejouable** (*idempotent*), on supprime puis on insère la partition, ou on fait un MERGE, dans une **transaction**.
7. `TRY_CAST` renvoie NULL au lieu d'une erreur. C'est utile pour isoler les lignes invalides.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| CTAS (Create Table As Select) | Créer une table à partir d'une requête |
| COPY INTO, credential, error file | Chargement en masse, identifiants, fichier de rejets |
| Cross-database query, three-part name | Requête inter-bases, nom en trois parties |
| Zero-copy clone, time travel, restore point | Clone sans copie, voyage dans le temps, point de restauration |
| NOT ENFORCED constraint | Contrainte non appliquée |
| Idempotent load | Chargement rejouable |

---

## 📄 FICHE SYNTHÈSE — Chapitre 07

| Besoin | Réponse |
|---|---|
| Charger des Parquet ou CSV depuis ADLS en T-SQL, au plus vite | `COPY INTO … WITH (FILE_TYPE = …)` |
| Créer une table à partir d'une requête | CTAS |
| Lire un lakehouse depuis le warehouse | Cross-database : `LH.dbo.table` (même workspace) |
| Upsert | MERGE, ou UPDATE + INSERT … WHERE NOT EXISTS |
| Dédoublonner | `ROW_NUMBER() OVER (PARTITION BY … ORDER BY … DESC)`, `rn = 1` |
| Copie de test instantanée | `CREATE TABLE … AS CLONE OF …` |
| Interroger hier | `OPTION (FOR TIMESTAMP AS OF '…')` |
| Annuler un mauvais chargement sur tout le warehouse | Restore point |
| Rapports stables pendant l'ETL | Warehouse snapshot |
| Écrire dans le lakehouse en SQL | ❌ Impossible : Spark, ou un warehouse |
| Clé primaire | `PRIMARY KEY NONCLUSTERED … NOT ENFORCED` |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Une PK du warehouse empêche-t-elle les doublons ? | Non (NOT ENFORCED) |
| 2 | Commande T-SQL la plus rapide pour charger des fichiers ? | COPY INTO |
| 3 | Comment ignorer la ligne d'en-tête d'un CSV dans COPY INTO ? | FIRSTROW = 2 |
| 4 | Format d'une requête cross-database ? | item.schema.table (même workspace) |
| 5 | Le zero-copy clone duplique-t-il les fichiers ? | Non, il partage les fichiers via les métadonnées |
| 6 | Syntaxe du time travel dans le warehouse ? | `OPTION (FOR TIMESTAMP AS OF '...')` |
| 7 | Différence entre time travel et restore point ? | Time travel = lire le passé d'une requête ; restore point = restaurer tout le warehouse |
| 8 | Niveau d'isolation des transactions ? | Snapshot |
| 9 | Peut-on faire un INSERT dans une table via le SQL endpoint d'un lakehouse ? | Non |
| 10 | Fonction de conversion qui renvoie NULL au lieu d'une erreur ? | TRY_CAST / TRY_CONVERT |
| 11 | Activité de pipeline pour appeler une procédure ? | Stored procedure (ou Script) |
| 12 | Que faire si une nouvelle table Spark n'apparaît pas dans le SQL endpoint ? | Actualiser / synchroniser les métadonnées |
