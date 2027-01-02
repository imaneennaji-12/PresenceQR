-- Salles de cours (ajoutées par l'administrateur) et problèmes de connexion signalés
CREATE TABLE IF NOT EXISTS salles (
    id_salle BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom_salle VARCHAR(50) NOT NULL CHECK (length(trim(nom_salle)) > 0),
    est_active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_salles_nom ON salles (lower(nom_salle));

ALTER TABLE seances ADD COLUMN IF NOT EXISTS id_salle BIGINT REFERENCES salles (id_salle);

CREATE TABLE IF NOT EXISTS signalements (
    id_signalement BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_salle BIGINT NOT NULL REFERENCES salles (id_salle),
    id_auteur BIGINT NOT NULL REFERENCES utilisateurs (id_utilisateur),
    description VARCHAR(500) NOT NULL CHECK (length(trim(description)) >= 10),
    statut VARCHAR(20) NOT NULL DEFAULT 'ouvert' CHECK (statut IN ('ouvert', 'resolu')),
    date_creation TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    id_resolveur BIGINT REFERENCES utilisateurs (id_utilisateur),
    date_resolution TIMESTAMPTZ
);
