# A5 : audit d’une évaluation produite par une IA

## Défauts relevés
1. Évaluation sur les données d’apprentissage (mêmes X et Y).
2. Aucun découpage apprentissage / validation / test, ni mélange.
3. Exactitude seule, sans précision, rappel ni matrice de confusion.
4. Aucune référence de comparaison.
5. Aucune graine notée.
6. Conclusion « utilisable en production » non justifiée.

## Démonstrations (`node src/audit_a5.js`, réseau à 8 neurones, 300 époques)
| Mesure | Exactitude | Rappel | F1 |
|---|---|---|---|
| Sur l’apprentissage | 0,802 | 0,457 | 0,567 |
| Sur la validation | 0,844 | 0,254 | 0,373 |
| Toujours « présent » (validation) | 0,817 | 0,000 | 0,000 |

Défaut 1 : le F1 passe de 0,567 à 0,373 hors apprentissage. Une partie de l’écart peut venir de la différence de taux d’absence entre les deux groupes (28,4 % contre 18,3 %).

Défaut 3 : l’exactitude de 0,844 paraît bonne, mais répondre toujours « présent » donne 0,817, et le réseau ne repère qu’une absence sur quatre.

## Compte rendu corrigé
Sur des étudiants non vus (validation, seuil 0,5), le réseau atteint une exactitude de 0,844, un rappel de 0,254 et un F1 de 0,373. Il dépasse à peine la réponse majoritaire en exactitude. Les données sont synthétiques : ces chiffres ne permettent pas de conclure qu’il est utilisable en production.