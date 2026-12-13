# Étude de cas 03 — Northwind Finance

> Format examen. Durée conseillée : 15 minutes. 5 questions.

---

## Overview
Northwind Finance is a financial services company that is building a Fabric platform for regulatory reporting. It has three workspaces: **FIN_Dev**, **FIN_Test** and **FIN_Prod**.

## Existing environment
- Transaction data lands daily as **Parquet files** in an ADLS Gen2 account protected by a **firewall**.
- A lakehouse named **LH_Finance** holds bronze and silver tables, which are built with PySpark notebooks.
- A warehouse named **WH_Reporting** holds the gold star schema, which is built with stored procedures.
- Auditors use Power BI reports in **Direct Lake** mode on gold tables.

## Requirements
- **N1** — No secrets or personal credentials may be stored to access the ADLS Gen2 account.
- **N2** — Auditors must see customer email addresses **masked** (for example `aXXX@XXXX.com`), except the compliance team.
- **N3** — Engineers in the risk team must be able to **run** pipelines and **edit** notebooks in FIN_Prod, but must not manage workspace access.
- **N4** — When a pipeline fails in FIN_Prod, the on-call engineer must receive a Teams message, and the run must show as **Failed**.
- **N5** — Gold tables read by Direct Lake reports must be **optimized for read performance**.

---

## Questions

### CAS03-Q1
- **Type** : CAS (QCU)
- **Niveau** : 3
- **Cours** : 01 §1.7

**Énoncé**
How should LH_Finance access the ADLS Gen2 account to meet N1?

- A. A shortcut authenticated with the account key
- B. A shortcut authenticated with the workspace identity and trusted workspace access
- C. A SAS token in a notebook
- D. A personal user account in the connection

**Réponse** : B

**Justifications**
- **A ❌** La clé du compte est un secret.
- **B ✅** La **workspace identity** et le **trusted workspace access** franchissent le pare-feu sans aucun secret.
- **C ❌** Un jeton SAS est un secret, et le placer dans un notebook est une mauvaise pratique.
- **D ❌** N1 interdit les credentials personnels.

---

### CAS03-Q2
- **Type** : CAS (CODE)
- **Niveau** : 2
- **Cours** : 03 §3.4

**Énoncé**
Complete the statements to meet N2.

```sql
ALTER TABLE dbo.DimCustomer ALTER COLUMN Email ADD MASKED WITH (FUNCTION = '[ 1 ]');
GRANT [ 2 ] TO [ComplianceTeam];
```
- [1] : A. `email()` — B. `random(1,100)`
- [2] : C. `UNMASK` — D. `SELECT`

**Réponse** : [1] = A, [2] = C

**Justifications**
- **[1] A ✅** `email()` produit le format `aXXX@XXXX.com`. **B ❌** `random()` ne s'applique qu'aux types numériques.
- **[2] C ✅** **UNMASK** permet à l'équipe conformité de voir les vraies valeurs. **D ❌** SELECT donne accès aux données, mais elles restent masquées.

---

### CAS03-Q3
- **Type** : CAS (QCU)
- **Niveau** : 1
- **Cours** : 03 §3.2

**Énoncé**
Which workspace role should the risk engineers have in FIN_Prod to meet N3?

- A. Admin
- B. Member
- C. Contributor
- D. Viewer

**Réponse** : C

**Justifications**
- **A ❌** L'Admin gère l'accès et tous les paramètres : c'est trop.
- **B ❌** Le Member peut ajouter des utilisateurs, ce que N3 interdit.
- **C ✅** Le **Contributor** peut exécuter et modifier, sans gérer l'accès.
- **D ❌** Le Viewer ne peut ni exécuter ni modifier.

---

### CAS03-Q4
- **Type** : CAS (QCU)
- **Niveau** : 2
- **Cours** : 04 §4.2

**Énoncé**
How should you design each pipeline to meet N4?

- A. Teams activity on the **On failure** path of critical activities, followed by a **Fail** activity
- B. Teams activity on the **On completion** path
- C. Retry set to 10 on all activities
- D. Teams activity on the **On success** path

**Réponse** : A

**Justifications**
- **A ✅** Le chemin **On failure** envoie le message seulement en cas d'échec, et **Fail** garantit le statut Failed.
- **B ❌** Le message partirait aussi quand tout réussit.
- **C ❌** Les retries n'envoient aucune notification.
- **D ❌** C'est l'inverse de ce qui est demandé.

---

### CAS03-Q5
- **Type** : CAS (QCU)
- **Niveau** : 3
- **Cours** : 12 §12.1

**Énoncé**
The gold tables consumed in Direct Lake are written by Spark notebooks in a recently created workspace. What should you do to meet N5?

- A. Enable V-Order for these tables (readHeavyForPBI profile or table property) and run OPTIMIZE regularly
- B. Run VACUUM with 0 hours retention
- C. Partition every table by TransactionID
- D. Disable optimize write

**Réponse** : A

**Justifications**
- **A ✅** **V-Order** et la compaction optimisent les lectures Direct Lake. Dans un workspace récent, le profil par défaut (writeHeavy) désactive V-Order.
- **B ❌** C'est dangereux, et sans effet sur la vitesse de lecture.
- **C ❌** TransactionID a une très forte cardinalité : on obtiendrait une multitude de petits fichiers.
- **D ❌** Cela augmenterait le nombre de petits fichiers.
