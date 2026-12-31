# Qui a le droit de faire quoi dans PrésenceQR (P1-S13)

Dans le tableau, A désigne l'administrateur, P l'enseignant de la séance ou du module, E l'étudiant pour ses propres données, S le serveur, et — veut dire que personne n'a le droit.

Sans connexion, on n'a accès à rien (S01). L'étoile marque les choix que le cahier des charges ne précise pas : on doit en discuter.

## 1. Les droits, donnée par donnée

| Donnée | Lister | Lire | Créer | Modifier | Supprimer | Tests |
|--------|--------|------|-------|----------|-----------|-------|
| Comptes | A | A, E et P (soi) | A | A (rôle, groupe, pas les siens) ; soi (mot de passe) | A (désactivation) | AC01 à AC04 |
| Modules, groupes, rattachements | A, P* et E* (les siens) | idem | A | A | A | AC05 |
| Séances | P, E* (son groupe) | P, E* (son groupe) | P rattaché au module | P | P* | AC06, AC07 |
| Jeton QR et code court | P | P | S | S | S | AC08 |
| Présences | P, E | P, E | E (pointage), P (ajout manuel) | P* | P (retrait manuel) | AC09 à AC12 |
| Justifications | P, E | P, E | E | P (décision) | —* | AC13 |
| Journal d'audit | A | A | S | — | — | AC14 |
| Alertes IA | P | P | S | — | — | AC15 |

Les mises à jour en direct doivent appliquer les mêmes droits que la lecture (S07).

## 2. Les tests que je vais écrire

Pour chaque contrôle, je teste un cas qui doit passer et un cas qui doit être refusé (S09).

| Test | Cas autorisé | Cas refusé | Règle | Statut |
|------|--------------|------------|-------|--------|
| AC01 | Admin importe la liste | Anonyme, étudiant, enseignant créent un compte | S15 | À écrire |
| AC02 | Utilisateur lit son profil | Étudiant liste ou lit les comptes d'autrui | S01 | À écrire |
| AC03 | Admin change le rôle d'un autre | Changement de son propre rôle ou groupe | S06 | À écrire |
| AC04 | Compte actif accède | Compte retiré, session encore ouverte | S01 | À écrire |
| AC05 | Admin crée un module | Enseignant ou étudiant le crée ou le modifie | S11 | À écrire |
| AC06 | Enseignant rattaché crée une séance | Enseignant non rattaché | S11 | À écrire |
| AC07 | Propriétaire ouvre et clôture | Autre enseignant | S05 | À écrire |
| AC08 | Propriétaire obtient le jeton | Étudiant le lit par liste, élément ou direct ; jeton faux ou expiré | S08 | À écrire |
| AC09 | Étudiant pointe (son groupe, séance ouverte) | Doublon, autre groupe, séance close, au nom d'un autre | S02 | À écrire |
| AC10 | Heure du serveur enregistrée | Heure envoyée par le client | S03 | À écrire |
| AC11 | Propriétaire retire une présence | Étudiant la modifie ou la supprime | S04 | À écrire |
| AC12 | Étudiant lit ses présences | Celles d'autrui : liste, élément, direct | S07 | À écrire |
| AC13 | Dépôt puis décision | Autre étudiant lit ou modifie ; autre enseignant décide | S01 | À écrire |
| AC14 | Admin lit le journal | Modification ou suppression par tous, lecture par non-admin | S12 | À écrire |
| AC15 | Propriétaire lit les alertes | Étudiant, autre enseignant, admin | P1-I14 | À écrire |
| AC16 | Quelques essais de connexion et de code | Au-delà du seuil | S16 | À écrire |
| AC17 | Connexion avec mot de passe valide | Mot de passe trop court ; aucune empreinte dans les réponses | S17 | À écrire |

Deux règles se vérifient en relisant le projet : le schéma et les contrôles sont bien dans Git (S10), et le code envoyé au navigateur ne contient aucun identifiant d'administration (S14).
