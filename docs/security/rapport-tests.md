# Mon rapport : tests de PrésenceQR

**AARAB Ouahiba**, 27 décembre 2026

## Ce que j'ai testé

- La connexion et la déconnexion
- Ce que chaque rôle a le droit de voir
- La protection des mots de passe
- Le blocage après trop d'essais
- Les demandes anormales
- La base de données

## Résultat

**59 tests réussis** et **6 problèmes connus**, pas encore corrigés.

![Résultat des tests](captures/01-tests.png)

Détail de quelques tests de connexion et de base de données :

![Détail des tests](captures/02-tests-connexion.png)

## Ce qu'il faut corriger

**Base de données**
- Le journal d'audit peut être vidé.
- Un rôle est donné automatiquement.
- Le changement du premier mot de passe n'est pas obligatoire par défaut.
- Un même e-mail passe deux fois avec des majuscules.
- Certains noms sont différents de nos PDF.

**Serveur**
- Une erreur affiche des détails du code.
- Le serveur dit qu'il utilise Express.
- `creer-compte.js` utilise les anciens noms.

**Module IA**
- Il attend `CLOTUREE` au lieu de `cloturee`.
- Il attend les dates en texte.

**Partie administrateur** (première vérification sur une copie)
- Les accès sont bien protégés.
- Elle utilise les anciens noms.
- Certaines demandes provoquent une erreur 500.
- Le journal d'audit n'enregistre pas tout.
- L'e-mail peut être changé sans mot de passe.

## Ce qui n'est pas encore testé

Les pages à l'écran, les séances, le QR code et le pointage.

## Détails

[Scénarios](scenarios-tests.md) · [Matrice d'accès](matrice-acces.md) · [Matrice de menaces](matrice-menaces.md)
