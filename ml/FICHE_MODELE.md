# Fiche du modèle : alerte d’assiduité

## Objectif
Estimer le risque d’absence d’un étudiant à la prochaine séance, pour proposer à l’enseignant une liste « à surveiller ». Le modèle ne décide et ne sanctionne rien.

## Modèle
Régression logistique sur 5 descripteurs : taux de présence récent (5 séances), taux global, absences consécutives, séance du matin, séance du soir. Poids : moins de 1 Kio. Seuil par défaut : 0,25, réglable. Calcul sur le serveur local.

## Données
Entièrement synthétiques. Jeu A : 210 étudiants, 9450 exemples, découpés par étudiant (70/15/15). Jeu B : 9450 exemples issus d’hypothèses différentes. Graines : A = 42, B = 1337, découpage = 7, entraînement = 1.

## Résultats
| Jeu | Méthode | Précision | Rappel | F1 |
|---|---|---|---|---|
| Test A | Règle (présence récente < 70 %) | 0,543 | 0,680 | 0,603 |
| Test A | Modèle | 0,549 | 0,666 | 0,602 |
| B | Règle | 0,387 | 0,531 | 0,448 |
| B | Modèle | 0,439 | 0,392 | 0,414 |

Matrice de confusion du modèle sur le test A : 293 absences repérées, 147 manquées, 241 fausses alertes, 714 présences bien prévues.

Cinq découpages (moyenne ± écart type) : précision 0,580 ± 0,124 ; rappel 0,562 ± 0,084 ; F1 0,563 ± 0,074 ; PR-AUC 0,614 ± 0,095.

Reproductibilité (validation, seuil 0,25) : F1 = 0,4760 pour cinq graines d’entraînement.

Comparaison sur la validation : régression (F1 0,476 ; PR-AUC 0,468) et réseau à 8 neurones (F1 0,470 ; PR-AUC 0,483). Performances proches : la régression est retenue car plus simple à expliquer.

## Erreurs observées
Les cinq erreurs les plus confiantes sont des fausses alertes : des étudiants avec 9 à 29 absences consécutives qui sont revenus. Le modèle n’anticipe pas un retour.

## Limites
- Il ne fait pas mieux que la règle simple.
- Ses performances baissent sur le jeu B.
- Les données synthétiques ne prouvent rien sur de vrais étudiants.
- Il faut au moins 3 séances d’historique.
- Le score affiché n’est pas une certitude.

## Usages déconseillés
Sanctionner, noter, exclure un étudiant, justifier une décision administrative ou montrer le score à d’autres que l’enseignant propriétaire de la séance.