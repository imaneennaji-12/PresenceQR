# PresenceQR
Application web de gestion des présences par QR Code – ENSA Safi.

## Scanner le QR avec un téléphone

Le téléphone et le PC doivent être sur le même réseau Wi-Fi.

1. Sur le PC, lancer `ipconfig` et noter l'adresse IPv4.
2. Dans `backend/.env`, ajouter `URL_APP=http://ADRESSE-IPV4:5173`, puis relancer le backend.
3. Dans `frontend`, lancer `npm run dev -- --host`.
4. Sur le PC, ouvrir aussi l'application avec cette adresse.

Le QR code change toutes les 60 secondes : assez long pour scanner et confirmer, assez court pour limiter le partage d'une photo.

## Salles et signalements

L’administrateur ajoute les salles dans « Salles et signalements ». Le professeur choisit ensuite la salle d’une séance dans « Salles libres ». Le professeur signale un problème de connexion (l’étudiant le prévient) ; l’administrateur le marque « résolu ».
