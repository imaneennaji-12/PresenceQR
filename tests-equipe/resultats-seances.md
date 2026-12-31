# Résultats : seances

Date : 27/12/2026 18:47:15, branche develop (4352552)

**15 réussis, 7 échecs, 1 non testés**

| Partie | Vérification | Résultat | Détail |
|---|---|---|---|
| Séances et QR code (develop) | le professeur crée une séance | ✅ |  |
| Séances et QR code (develop) | pas de QR code avant l'ouverture | ✅ |  |
| Séances et QR code (develop) | ouverture de la séance | ✅ |  |
| Séances et QR code (develop) | impossible de l'ouvrir deux fois | ✅ |  |
| Séances et QR code (develop) | le code du QR n'est pas stocké en clair | ✅ |  |
| Séances et QR code (develop) | ajout manuel d'un étudiant d'un autre groupe refusé | ✅ |  |
| Séances et QR code (develop) | l'ajout manuel va dans le journal d'audit | ✅ |  |
| Séances et QR code (develop) | un autre site ne peut pas lire les réponses (CORS) | ❌ | autorisé pour * |
| Séances et QR code (develop) | le serveur n'annonce pas Express | ❌ |  |
| Séances et QR code (develop) | envoi énorme refusé proprement | ❌ | détails du code affichés |
| Séances et QR code (develop) | statut de présence inventé refusé | ✅ |  |
| Séances et QR code (develop) | présence en double refusée | ✅ |  |
| Séances et QR code (develop) | création pour un module non attribué refusée | ✅ |  |
| Séances et QR code (develop) | injection SQL dans le bilan refusée | ✅ |  |
| Séances et QR code (develop) | identifiant de séance piégé refusé | ✅ |  |
| Séances et QR code (develop) | plus de QR code après la clôture | ✅ |  |
| Séances et QR code (develop) | une séance clôturée ne se rouvre pas | ✅ |  |
| Séances et QR code (develop) | SÉCURITÉ : une personne non connectée est refusée | ❌ | 10 routes ouvertes sur 10 |
| Séances et QR code (develop) | un autre professeur / un étudiant sont refusés | non testé | la connexion n'est pas encore dans develop |
| Séances et QR code (develop) | date invalide refusée proprement | ❌ | statut 500 |
| Séances et QR code (develop) | requête mal écrite sans détails du code | ❌ | le code est affiché |
| Parties réunies : develop + étudiant | SÉCURITÉ : un étudiant ne peut pas obtenir le QR et le code | ❌ | il les obtient, et peut pointer sans être en classe |
| Parties réunies : develop + étudiant | le QR du professeur permet à l'étudiant de pointer | ✅ |  |
