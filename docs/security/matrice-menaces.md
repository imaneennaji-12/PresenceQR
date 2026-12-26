# Les risques que je vois pour PrésenceQR (A10, RC-33)

J'ai noté chaque risque avec la probabilité (P) et l'impact (I), de 1 à 3. Ce sont mes estimations, à revoir ensemble. Les tests AC sont dans matrice-acces.md et les tests L dans scenarios-tests.md.

| ID | Qui et comment | P×I | Contrôle | Test | Recette |
|----|----------------|-----|----------|------|---------|
| M01 | Absent utilise un QR photographié | 3×3 | Jeton court et renouvelé | L01, L03 | RC-07 |
| M02 | Tiers du réseau lit mot de passe ou session (HTTP) | 2×3 | Wi-Fi protégé, sessions courtes | Capture réseau (manuel) | RC-42 |
| M03 | Étudiant change un identifiant dans l'URL | 3×3 | Contrôle du propriétaire côté serveur | AC12 | RC-15 |
| M04 | Étudiant se donne le rôle enseignant | 2×3 | Liste blanche des champs | AC03 | RC-14 |
| M05 | Étudiant pointe au nom d'un autre | 2×3 | Identité tirée de la session | AC09 | RC-13 |
| M06 | Double pointage simultané | 2×2 | Contrainte UNIQUE (séance, étudiant) | L04 | RC-10 |
| M07 | Étudiant envoie sa propre heure | 2×3 | Heure du serveur | AC10 | RC-12 |
| M08 | Essais répétés de codes courts ou de mots de passe | 2×3 | Limitation de débit | AC16 | RC-22 |
| M09 | Personne hors liste crée un compte | 2×3 | Création réservée à l'admin | AC01 | RC-01, RC-02 |
| M10 | Personne retirée garde sa session | 2×2 | Compte vérifié à chaque requête | AC04 | RC-06 |
| M11 | Enseignant agit sur la séance d'un autre | 1×3 | Contrôle de propriété | AC07 | RC-29 (voisin) |
| M12 | Falsification du journal d'audit | 1×3 | Ajout seul (droits PostgreSQL) | AC14 | RC-31 |
| M13 | Étudiant lit les scores IA | 2×2 | Réservé au propriétaire | AC15 | RC-26 |
| M14 | Injection SQL | 2×3 | Requêtes paramétrées, validation | Entrées invalides | À ajouter |
| M15 | Secret trouvé dans Git ou dans le frontend | 2×3 | .env ignoré, aucun secret côté client | Recherche dans l'historique | RC-23, RC-45 |
| M16 | Saturation au moment du pointage | 2×2 | Limites et test de charge | Test de charge | RC-35 |

## Ce que notre application n'empêche pas

- Un étudiant présent peut envoyer le QR à un ami connecté au même réseau, qui pointe avant l'expiration. L'enseignant peut vérifier dans la salle, ou on peut filtrer les adresses (P1-F29), mais ce filtre se contourne.
- Rien n'empêche un étudiant de prêter son mot de passe.
- Comme on est en HTTP, quelqu'un sur le même réseau peut lire les échanges. Il faudrait un certificat local pour les chiffrer.
- La personne qui administre le serveur peut tout modifier dans la base, même le journal d'audit.
