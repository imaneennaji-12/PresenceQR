# Module IA – données synthétiques

Commandes (depuis `ml/`) : `npm run data` (génère les jeux), `npm test`.

**Origine** : entièrement synthétiques, aucune donnée réelle d’étudiant.
**Méthode** : `src/generate.js` ; 6 groupes de 35 étudiants, 4 modules, 12 semaines.

| Jeu | Graine | Lignes | Absents | Usage |
|---|---|---|---|---|
| dataset_A (train / validation / test) | 42 (découpage : 7) | 6615 / 1440 / 1395 | 28,4 % / 18,3 % / 31,5 % | développement et test |
| dataset_B (test_B) | 1337 | 9450 | 28,2 % | évaluation finale seulement (P1-I13) |

## Hypothèses A
Tendance personnelle (aléatoire) ; risque accru à 8h30, à 16h30, le vendredi, et après des absences consécutives (plafond : 3).

## Hypothèses B
Tendance personnelle plus faible ; 18 % des étudiants décrochent à partir d’une semaine tirée entre 3 et 10 ; fatigue croissante ; module 2 et lundi plus risqués ; ni effet de série ni effet du matin.

Les valeurs des coefficients sont des choix arbitraires, non mesurés.

## Entités
`sessions_*.csv` et `presences_*.csv` reprennent les noms `Session` et `Presence`. Une absence = aucune ligne `Presence`. Retard simulé : pointage plus de 10 minutes après le début (hypothèse). Séances de 2 h.

## Colonnes
`taux_recent` (5 dernières séances), `taux_global`, `absences_consecutives`, `creneau_matin`, `creneau_soir`, cible `absent`.
Les 3 premières séances d’un étudiant sont exclues (historique insuffisant).
`id_etudiant` et `split` ne sont pas des descripteurs.
