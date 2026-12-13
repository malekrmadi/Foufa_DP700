# Chapitre 06 — Transformer avec PySpark & Spark SQL

> **Domaine** : D2 — Ingest and transform data
> **Durée estimée** : 3 h cours + 2 h pratique
> **Compétences du study guide** : *Ingest and transform batch data* — transform data by using PySpark, SQL and KQL; denormalize data; group and aggregate data; handle duplicate, missing and late-arriving data.

---

## 6.1 Les bases des notebooks dans Fabric

- Langages : **PySpark** (Python), **Spark SQL** (`%%sql`), Scala (`%%spark`), SparkR (`%%sparkr`), **T-SQL** (notebooks T-SQL sur un warehouse) et **Python pur** (notebook Python sans Spark, léger).
- **Default lakehouse** : le lakehouse attaché au notebook. Ses tables sont accessibles par leur simple nom, et ses fichiers par le chemin relatif `Files/...`.
- `spark` (la SparkSession) et `display()` sont disponibles automatiquement.

### Lire des données
```python
# Fichier CSV dans Files/ du lakehouse par défaut
df = (spark.read.format("csv")
        .option("header", "true")
        .option("inferSchema", "true")
        .load("Files/raw/sales/*.csv"))

# JSON (multiLine si un objet JSON tient sur plusieurs lignes)
dfj = spark.read.option("multiLine", "true").json("Files/raw/events/")

# Table Delta
dft = spark.read.table("silver_sales")          # ou spark.table("silver_sales")
dfp = spark.read.format("delta").load("Tables/silver_sales")

# Lakehouse d'un autre workspace (chemin ABFS)
dfo = spark.read.format("delta").load(
  "abfss://WS_Finance@onelake.dfs.fabric.microsoft.com/LH_Finance.Lakehouse/Tables/budget")
```

### Définir un schéma explicite (bonne pratique : plus rapide et plus sûr qu'inferSchema)
```python
from pyspark.sql.types import StructType, StructField, StringType, IntegerType, DateType, DecimalType
schema = StructType([
    StructField("OrderID", IntegerType(), False),
    StructField("OrderDate", DateType(), True),
    StructField("Amount", DecimalType(18, 2), True),
    StructField("Customer", StringType(), True)])
df = spark.read.csv("Files/raw/orders.csv", header=True, schema=schema)
```

### Écrire des données
```python
# Table managée (dans Tables/, visible par le SQL endpoint)
df.write.format("delta").mode("overwrite").saveAsTable("silver_sales")

# Modes d'écriture
#   "append"    : ajoute
#   "overwrite" : remplace tout
#   "ignore"    : ne fait rien si la table existe
#   "error" / "errorifexists" (défaut) : erreur si la table existe

# Partitionner (colonne à faible cardinalité, ex. année/mois)
df.write.format("delta").mode("overwrite").partitionBy("Year", "Month").saveAsTable("fact_sales")

# Évolution de schéma : ajouter les nouvelles colonnes
df.write.format("delta").mode("append").option("mergeSchema", "true").saveAsTable("silver_sales")

# Remplacer le schéma lors d'un overwrite
df.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable("silver_sales")
```
> ⚠️ **Écrire en Delta dans `Files/`** crée des fichiers Delta, mais **pas une table** visible dans le SQL endpoint. Pour obtenir une table : `saveAsTable`, ou écrire dans `Tables/<nom>`.

---

## 6.2 Les transformations essentielles

```python
from pyspark.sql import functions as F
from pyspark.sql.window import Window

df2 = (df
  .select("OrderID", "OrderDate", "Amount", "Customer")      # choisir des colonnes
  .withColumn("Year", F.year("OrderDate"))                   # ajouter ou modifier une colonne
  .withColumn("Amount", F.col("Amount").cast("decimal(18,2)"))
  .withColumnRenamed("Customer", "CustomerName")             # renommer
  .filter(F.col("Amount") > 0)                               # filtrer (= where)
  .drop("TempCol"))                                          # supprimer une colonne

# Conditions
df3 = df2.withColumn("Size",
        F.when(F.col("Amount") > 1000, "Large")
         .when(F.col("Amount") > 100, "Medium")
         .otherwise("Small"))

# Agréger
agg = (df2.groupBy("Year", "CustomerName")
          .agg(F.sum("Amount").alias("TotalAmount"),
               F.count("*").alias("NbOrders"),
               F.avg("Amount").alias("AvgAmount"),
               F.countDistinct("OrderID").alias("DistinctOrders")))

# Joindre (dénormaliser)
dim = spark.table("dim_customer")
joined = df2.join(dim, df2.CustomerName == dim.Name, "left")   # inner, left, right, full, left_anti, left_semi

# Petite table : forcer un broadcast join (évite un shuffle)
joined = df2.join(F.broadcast(dim), "CustomerID", "inner")
```

### Les types de jointures à connaître
| Jointure | Résultat |
|---|---|
| `inner` | Lignes présentes des deux côtés |
| `left` | Toutes les lignes de gauche (NULL si pas de correspondance) |
| `full` / `outer` | Toutes les lignes des deux côtés |
| `left_anti` | Lignes de gauche **sans** correspondance à droite (« nouveaux enregistrements », orphelins) |
| `left_semi` | Lignes de gauche **avec** correspondance (sans ajouter les colonnes de droite) |

### Données semi-structurées (JSON imbriqué)
```python
df_flat = (dfj
  .select("orderId", F.col("customer.name").alias("customerName"),   # champ imbriqué
          F.explode("items").alias("item"))                          # tableau → une ligne par élément
  .select("orderId", "customerName", "item.sku", "item.qty"))

# Parser une colonne string qui contient du JSON
df_parsed = df.withColumn("payload", F.from_json("raw_json", schema))
```

---

## 6.3 Doublons, valeurs manquantes et données en retard

```python
# Doublons exacts
df_dedup = df.dropDuplicates()
# Doublons sur une clé (garde une ligne arbitraire)
df_dedup = df.dropDuplicates(["OrderID"])

# Garder la DERNIÈRE version par clé (déterministe) : le pattern à connaître
w = Window.partitionBy("OrderID").orderBy(F.col("ModifiedDate").desc())
df_latest = (df.withColumn("rn", F.row_number().over(w))
               .filter("rn = 1").drop("rn"))

# Valeurs manquantes
df_clean = (df
  .na.fill({"Country": "Unknown", "Quantity": 0})   # = fillna
  .na.drop(subset=["OrderID"]))                     # supprimer les lignes sans clé
df_c = df.withColumn("City", F.coalesce("City", F.lit("N/A")))

# Lignes orphelines (faits sans dimension) → membre inféré / Unknown
orphans = facts.join(dim_customer, "CustomerCode", "left_anti")
```

---

## 6.4 Upsert avec MERGE (Delta)

### API Python (DeltaTable)
```python
from delta.tables import DeltaTable

target = DeltaTable.forName(spark, "silver_customer")
(target.alias("t")
  .merge(updates_df.alias("s"), "t.CustomerID = s.CustomerID")
  .whenMatchedUpdateAll()                                   # SCD1 : mettre à jour
  .whenNotMatchedInsertAll()                                # insérer les nouveaux
  .whenNotMatchedBySourceDelete()                           # (option) supprimer ceux absents de la source
  .execute())

# Mettre à jour seulement si quelque chose a changé
(target.alias("t").merge(updates_df.alias("s"), "t.CustomerID = s.CustomerID")
  .whenMatchedUpdate(condition="t.Email <> s.Email OR t.City <> s.City",
                     set={"Email": "s.Email", "City": "s.City", "UpdatedAt": "current_timestamp()"})
  .whenNotMatchedInsertAll()
  .execute())
```

### Spark SQL
```sql
%%sql
MERGE INTO silver_customer AS t
USING staging_customer AS s
ON t.CustomerID = s.CustomerID
WHEN MATCHED AND t.City <> s.City THEN UPDATE SET t.City = s.City
WHEN NOT MATCHED THEN INSERT *
WHEN NOT MATCHED BY SOURCE THEN DELETE;
```
> ⚠️ Le MERGE **échoue** si plusieurs lignes de la **source** correspondent à la même ligne cible. Il faut **dédoublonner la source avant** le MERGE.

---

## 6.5 Spark SQL et vues

```sql
%%sql
CREATE OR REPLACE TEMP VIEW v_sales AS
SELECT Year, SUM(Amount) AS Total FROM silver_sales GROUP BY Year;

CREATE TABLE IF NOT EXISTS gold_sales_year USING DELTA AS SELECT * FROM v_sales;   -- CTAS Spark
```
```python
df.createOrReplaceTempView("v_orders")   # rendre un DataFrame accessible en SQL
result = spark.sql("SELECT * FROM v_orders WHERE Amount > 100")
```

---

## 6.6 Delta Lake : fonctionnalités utiles

| Fonctionnalité | Commande |
|---|---|
| Historique des versions | `DESCRIBE HISTORY silver_sales` |
| **Time travel** | `SELECT * FROM silver_sales VERSION AS OF 5` / `TIMESTAMP AS OF '2026-01-01'` ; `spark.read.option("versionAsOf", 5)` |
| Restaurer | `RESTORE TABLE silver_sales TO VERSION AS OF 5` |
| Change Data Feed | `ALTER TABLE t SET TBLPROPERTIES (delta.enableChangeDataFeed = true)` puis `spark.read.option("readChangeFeed","true").option("startingVersion", 10).table("t")` |
| Compaction | `OPTIMIZE t` (Ch.12) |
| Nettoyage | `VACUUM t RETAIN 168 HOURS` (Ch.12) |
| Détails | `DESCRIBE DETAIL t` (nombre de fichiers, taille, partitions) |

---

## 🎯 Pièges de l'examen

1. **`dropDuplicates(["key"])`** ne garantit pas **quelle** ligne est gardée. Pour garder la plus récente : `row_number()` + `Window` triée en ordre décroissant.
2. **Les modes d'écriture** : `append` duplique les données si on relance le job. Pour un traitement **idempotent**, on utilise MERGE ou `overwrite`.
3. **mergeSchema** ajoute des colonnes. **overwriteSchema** remplace le schéma (avec `overwrite`).
4. **`left_anti`** sert à trouver les enregistrements **absents** de l'autre table.
5. **Partitionner une colonne à forte cardinalité** (comme CustomerID) crée des milliers de petits fichiers, ce qui dégrade les performances. On partitionne par date ou par année, seulement pour les grosses tables (plus de 1 To environ).
6. **`explode`** transforme un tableau en plusieurs lignes. `col("a.b")` lit un champ imbriqué.
7. Un MERGE dont la source contient des doublons sur la clé provoque une erreur. Il faut dédoublonner d'abord.

---

## 🗣️ Vocabulaire anglais

| Anglais | Français |
|---|---|
| DataFrame, schema, infer schema | Table distribuée, schéma, déduire le schéma |
| Transformation / action, lazy evaluation | Transformation / action, évaluation paresseuse |
| Partition by, shuffle, broadcast join | Partitionner, redistribution, jointure diffusée |
| Upsert, merge, idempotent | Insertion ou mise à jour, fusion, rejouable sans effet de bord |
| Time travel, restore, change data feed | Voyage dans le temps, restaurer, flux de changements |
| Explode, flatten, nested | Éclater, aplatir, imbriqué |

---

## 📄 FICHE SYNTHÈSE — Chapitre 06

| Besoin | Code |
|---|---|
| Lire un CSV avec en-tête | `spark.read.option("header","true").csv("Files/...")` |
| Écrire une table visible en SQL | `df.write.format("delta").mode("overwrite").saveAsTable("t")` |
| Ajouter des colonnes à une table | `.option("mergeSchema","true")` |
| Ajouter ou modifier une colonne | `withColumn("c", expr)` |
| Condition | `F.when(...).otherwise(...)` |
| Agréger | `groupBy(...).agg(F.sum(...).alias(...))` |
| Lignes sans correspondance | `join(..., "left_anti")` |
| Petite dimension | `F.broadcast(dim)` |
| Dernière version par clé | `row_number().over(Window.partitionBy(k).orderBy(desc(date)))`, puis `rn = 1` |
| Remplacer les NULL | `na.fill({...})` / `coalesce` |
| Tableau JSON en lignes | `F.explode("items")` |
| Upsert | `DeltaTable.forName(...).merge(...).whenMatchedUpdateAll().whenNotMatchedInsertAll().execute()` |
| Version précédente | `VERSION AS OF n` / `RESTORE TABLE` |

---

## 🃏 Flashcards

| # | Recto | Verso |
|---|---|---|
| 1 | Mode d'écriture par défaut ? | error / errorifexists |
| 2 | Option pour ajouter de nouvelles colonnes en append ? | mergeSchema = true |
| 3 | Différence entre `Files/` et `Tables/` en écriture Delta ? | Seul `Tables/` (ou saveAsTable) crée une table visible par le SQL endpoint |
| 4 | Jointure pour trouver les nouveaux enregistrements ? | left_anti |
| 5 | Comment éviter un shuffle quand on joint une petite table ? | broadcast join |
| 6 | Garder la ligne la plus récente par clé ? | row_number() sur une Window partitionnée par la clé, triée par date décroissante, filtre rn = 1 |
| 7 | Transformer un tableau JSON en lignes ? | explode |
| 8 | Méthode MERGE pour tout mettre à jour ? | whenMatchedUpdateAll() |
| 9 | Supprimer les lignes cibles absentes de la source ? | whenNotMatchedBySourceDelete() / WHEN NOT MATCHED BY SOURCE THEN DELETE |
| 10 | Erreur classique d'un MERGE ? | Plusieurs lignes source pour une même ligne cible |
| 11 | Voir l'historique d'une table Delta ? | DESCRIBE HISTORY |
| 12 | Lire une version passée ? | VERSION AS OF / TIMESTAMP AS OF |
| 13 | Rendre un DataFrame interrogeable en SQL ? | createOrReplaceTempView |
| 14 | Bonne colonne de partition ? | Faible cardinalité, souvent filtrée (date, année) |
