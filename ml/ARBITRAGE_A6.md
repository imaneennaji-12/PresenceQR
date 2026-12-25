# A6 : ce que valent nos chiffres

## Pourquoi les données synthétiques ne prouvent rien sur le terrain
Nous avons écrit les règles qui produisent les absences. Le modèle montre surtout qu’il retrouve une partie de nos hypothèses. De vrais étudiants peuvent s’absenter pour des raisons absentes de nos données (maladie, transport, emploi du temps, examens).

## Comparaison des deux générateurs
| Jeu | Précision | Rappel | F1 |
|---|---|---|---|
| Test A (mêmes hypothèses) | 0,549 | 0,666 | 0,602 |
| Jeu B (hypothèses différentes) | 0,439 | 0,392 | 0,414 |

Quand les comportements changent, le modèle repère 39 % des absences au lieu de 67 %.

## Conservation du score
Le score n’est pas stocké : il est recalculé à la demande. Il reste ainsi à jour après une correction de présence, et aucun historique de « risque » n’est conservé sur un étudiant.

## Qui peut le lire
Seul l’enseignant propriétaire de la séance. Le contrôle doit être appliqué et testé côté serveur.

## Effet d’une fausse alerte
Un étudiant assidu ce jour-là est signalé à tort : remarque injustifiée, perte de confiance, ou jugement de l’enseignant influencé. Aucune action n’est automatique et l’enseignant peut ignorer l’alerte.

## Usages déconseillés
Sanction, note, exclusion, refus de justification, classement des étudiants ou partage du score.