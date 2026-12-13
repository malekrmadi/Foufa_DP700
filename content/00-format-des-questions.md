# Format standard des questions (pour la banque et le futur site)

Chaque question suit **exactement** ce gabarit, pour pouvoir être importée automatiquement par le site.

```markdown
### Q05-012
- **Type** : QCU | QCM | OUI-NON | ORDRE | CODE | CAS
- **Niveau** : 1 (fondamental) | 2 (intermédiaire) | 3 (examen difficile)
- **Domaine** : D1 | D2 | D3
- **Compétence** : intitulé de la compétence du study guide
- **Cours** : 05 §5.1   (n° de chapitre + n° de section du cours)

**Énoncé**
Texte de la question (scénario en anglais-technique / français).

- A. ...
- B. ...
- C. ...
- D. ...

**Réponse** : B   (QCM : B, D — ORDRE : C → A → D → B — OUI-NON : Oui, Non, Oui)

**Justifications**
- **A ❌** pourquoi c'est faux.
- **B ✅** pourquoi c'est juste.
- **C ❌** ...
- **D ❌** ...

**À retenir** : une phrase.
```

## Les types

| Code | Type à l'examen | Rendu sur le site |
|---|---|---|
| QCU | Multiple choice, une seule réponse | Boutons radio |
| QCM | Multiple response (« Select two/three ») | Cases à cocher, le nombre attendu est indiqué |
| OUI-NON | « For each statement, select Yes if true » (souvent 3 affirmations) | Une ligne Oui/Non par affirmation |
| ORDRE | « Arrange the actions in sequence » (drag-and-drop) | Liste à réordonner |
| CODE | « Complete the code » (hot area / listes déroulantes) | Code avec trous à choix multiples |
| CAS | Question rattachée à une étude de cas | Panneau étude de cas + question |

## Les niveaux

| Niveau | Description | Proportion visée |
|---|---|---|
| 1 | Définition, « qu'est-ce que », un seul concept | 30 % |
| 2 | Scénario court, choisir le bon outil/la bonne option | 45 % |
| 3 | Scénario multi-contraintes, distracteurs proches, niveau réel de l'examen ou au-dessus | 25 % |

## Règles de rédaction (qualité)

1. Les questions sont **originales** et portent sur une compétence du study guide officiel. Ce ne sont **jamais** des questions d'examen réelles.
2. Chaque distracteur est **plausible** et correspond à une erreur réelle (confusion d'outil, mauvais rôle, mauvaise syntaxe).
3. Chaque option a sa justification, y compris la bonne.
4. Chaque question pointe vers la section précise du cours.
5. Quand une fonctionnalité est en **préversion**, ou qu'elle a changé récemment, on le signale dans la justification.
