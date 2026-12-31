# Mes scénarios de tests pour PrésenceQR

Je remplis les colonnes « Résultat obtenu » et « Statut » au fur et à mesure (À tester, Réussi, Échoué ou À corriger).

Pour les codes d'erreur, je pars sur 401 si on n'est pas connecté, 403 si on n'a pas le droit, 400 pour une donnée invalide, 409 pour un doublon et 429 pour trop d'essais. On doit encore le confirmer en équipe.

## 1. Ce que je vérifie fonction par fonction

| ID | Partie | Scénario | Résultat attendu | Résultat obtenu | Statut |
|----|--------|----------|------------------|-----------------|--------|
| F01 | Authentification | Connexion avec identifiants valides | Connexion acceptée | | À tester |
| T01 | Authentification | Mot de passe incorrect | 401, message neutre | | À tester |
| F02 | Authentification | Déconnexion puis réutilisation de la session | 401 | | À tester |
| F03 | Utilisateurs | L'admin crée un compte | Compte créé | | À tester |
| T02 | Rôles | Un étudiant appelle l'API admin | 403 | | À tester |
| F04 | Import CSV | Fichier valide | Tous les comptes créés | | À tester |
| F05 | Import CSV | Colonne manquante, doublon ou rôle inconnu | Erreur claire, pas d'import incohérent | | À tester |
| F06 | Séances | L'enseignant crée, ouvre puis clôture sa séance | États mis à jour | | À tester |
| T06 | Séances | Un enseignant non propriétaire modifie la séance | 403 | | À tester |
| F07 | QR Code | Jeton valide | Pointage accepté | | À tester |
| T04 | QR Code | Jeton expiré | Pointage refusé | | À tester |
| F08 | QR Code | Ancien jeton après renouvellement | Pointage refusé | | À tester |
| F09 | QR Code | Jeton falsifié ou d'une autre séance | Pointage refusé | | À tester |
| F10 | Pointage | Étudiant du groupe, séance ouverte | Confirmation, heure du serveur | | À tester |
| T03 | Pointage | Double pointage | 409, une seule ligne en base | | À tester |
| F11 | Pointage | Étudiant d'un autre groupe | Refusé | | À tester |
| F12 | Pointage | Séance non ouverte ou clôturée | Refusé | | À tester |
| T05 | Présences | Le client envoie sa propre heure | Valeur ignorée ou requête refusée | | À tester |
| T07 | Historique | Un étudiant consulte l'historique d'un autre | 403 | | À tester |
| F13 | Administration | L'admin gère groupes et modules | Modifications enregistrées | | À tester |
| F14 | Administration | Un enseignant tente la même action | 403 | | À tester |
| F15 | Justifications | Dépôt par l'étudiant puis acceptation | Statut « acceptée » | | À tester |
| F16 | Justifications | Refus d'une justification | Statut « refusée » | | À tester |
| F17 | Justifications | Un étudiant valide sa propre justification | 403 | | À tester |
| F18 | IA | L'enseignant autorisé consulte ses alertes | Alertes affichées | | À tester |
| T08 | IA | Un étudiant consulte une alerte IA | 403 | | À tester |

| F19 | Comptes | Changement du mot de passe | Nouveau accepté, ancien refusé | | À tester |
| F20 | Comptes | Réinitialisation par l'admin | Nouveau accepté, ancien refusé | | À tester |
| F21 | Présences | L'enseignant ajoute ou retire une présence | Entrée au journal d'audit | | À tester |
| F22 | Code court | Saisie du code affiché | Mêmes contrôles que le QR | | À tester |
| F23 | Export | PDF de la feuille de présence | En-tête, liste, totaux cohérents | | À tester |
| F24 | Séances | Délai de grâce dépassé | Pointage refusé sans action de l'enseignant | | À tester |

## 2. Les tests de logique à automatiser

Le cahier des charges en demande au moins huit.

| ID | Test | Entrée | Résultat attendu |
|----|------|--------|------------------|
| L01 | QR expiré | Heure courante après l'expiration | Refusé |
| L02 | QR valide | Heure courante avant l'expiration | Accepté |
| L03 | Renouvellement | Ancien jeton | Refusé |
| L04 | Double pointage | Deux pointages, dont deux simultanés | Un seul enregistré |
| L05 | Heure serveur | Heure fausse envoyée par le client | Heure du serveur enregistrée |
| L06 | Présent / en retard | Juste avant, à et juste après la limite | Statut correct aux trois points |
| L07 | Taux d'assiduité | 0 séance ; 3 présences sur 4 | Pas de division par zéro ; 75 % |
| L08 | Caractéristiques IA | Historique connu | Valeurs égales au calcul manuel |

Il me manque encore trois réponses de l'équipe : combien de temps le QR reste valide, à partir de quand on est en retard, et si une absence justifiée compte dans le taux.

## 3. La recette (section 16 du cahier des charges)

On la jouera sur le serveur de l'école avec les comptes de test. Je garderai une capture ou une courte note pour chaque scénario.

| N° | Scénario | Résultat attendu | Trace observée | Statut |
|----|----------|------------------|----------------|--------|
| RC-01 | Personne hors liste se connecte | Refus explicite, aucune donnée | | À tester |
| RC-02 | Création de compte par requête directe | Refusée | | À tester |
| RC-03 | Changement du mot de passe initial | Ancien refusé | | À tester |
| RC-04 | Étudiant ouvre un écran enseignant | Redirigé | | À tester |
| RC-05 | Import CSV avec lignes erronées | Valides créées, rejets motivés | | À tester |
| RC-06 | Personne retirée avec session ouverte | Accès refusé | | À tester |
| RC-07 | Ouverture de séance et lecture du QR au Wi-Fi | Bonne page de pointage | | À tester |
| RC-08 | Non connecté lit le QR | Connexion puis retour au pointage | | À tester |
| RC-09 | Confirmation de présence | Liste mise à jour en direct | | À tester |
| RC-10 | Second pointage | Refus, une seule présence | | À tester |
| RC-11 | Pointage après clôture | Refus interface et serveur | | À tester |
| RC-12 | Horloge décalée ou heure envoyée | Heure du serveur conservée | | À tester |
| RC-13 | Présence au nom d'un autre | Refusée | | À tester |
| RC-14 | Modification de son rôle ou groupe | Refusée | | À tester |
| RC-15 | Lecture des présences d'autrui | Rien n'est renvoyé | | À tester |
| RC-16 | Export de la feuille | PDF complet et cohérent | | À tester |
| RC-17 | Rechargement d'une adresse de séance | Page affichée | | À tester |
| RC-18 | Écran de téléphone | Pas de défilement horizontal | | À tester |
| RC-19 | Tests d'accès depuis un clone neuf | Tous passent, couverture lisible | | À tester |
| RC-20 | Reconstruction depuis le dépôt | Même structure, mêmes contrôles | | À tester |
| RC-21 | Saisie du code court | Mêmes contrôles | | À tester |
| RC-22 | Codes erronés en rafale | Limiteur au seuil annoncé | | À tester |
| RC-23 | Recherche d'identifiants dans le code client | Aucun | | À tester |
| RC-24 | Entraînement relancé | Reproductible, écart mesuré | | À tester |
| RC-25 | Évaluation sur les deux générateurs | Métriques dans la fiche | | À tester |
| RC-26 | Étudiant tente de lire une alerte | Refusé | | À tester |
| RC-27 | Fichiers du modèle retirés | Application utilisable, alerte indisponible | | À tester |
| RC-28 | Lecture de la fiche du modèle | Fiche complète | | À tester |
| RC-29 | Enseignant non rattaché crée une séance | Refus interface et serveur | | À tester |
| RC-30 | Justification refusée | Visible du seul étudiant concerné | | À tester |
| RC-31 | Retrait manuel puis audit | Entrée présente, non modifiable | | À tester |
| RC-32 | Pointage après délai de grâce | Refusé | | À tester |
| RC-33 | Matrice des menaces | 12 abus au moins, reliés | | À tester |
| RC-34 | Accès depuis un réseau extérieur | Injoignable | | À tester |
| RC-35 | Charge : un groupe en une minute | Aucun pointage perdu | | À tester |
| RC-36 | Réinitialisation du mot de passe | Ancien refusé | | À tester |
| RC-37 | Démarrage à froid | Service fonctionnel, durée notée | | À tester |
| RC-38 | Arrêt brutal | Redémarrage seul, données intactes | | À tester |
| RC-39 | Restauration sur une autre machine | Données et contrôles retrouvés | | À tester |
| RC-40 | Réseau extérieur coupé | Aucune requête externe | | À tester |
| RC-41 | Accès depuis un téléphone | Parcours utilisable | | À tester |
| RC-42 | Observation du trafic | Données en clair identifiées | | À tester |
| RC-43 | Installation selon le README | Tout se lance, tests passent | | À tester |
| RC-44 | Historique Git et backlog | Continu et relié | | À tester |
| RC-45 | Recherche de secrets dans Git | Aucun | | À tester |
| RC-46 | Parcours au clavier | Possible sans souris | | À tester |
| RC-47 | Mesures de performance | Chiffres et outil cités | | À tester |
