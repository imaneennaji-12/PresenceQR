
-- ============================================================
-- PROJET : PRESENCEQR
-- FICHIER : 001_initialisation_complete.sql
-- BASE DE DONNEES : PostgreSQL 17
-- DESCRIPTION : Initialisation complete de la base de donnees
-- ============================================================

BEGIN;

-- ============================================================
-- 1. TABLE : GROUPES
-- ============================================================

CREATE TABLE groupes (
    id_groupe BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    code_groupe TEXT GENERATED ALWAYS AS (
        'GRP-' || LPAD(id_groupe::TEXT, 6, '0')
    ) STORED,

    nom_groupe VARCHAR(150) NOT NULL UNIQUE,

    est_actif BOOLEAN NOT NULL DEFAULT TRUE,

    date_creation TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================================
-- 2. TABLE : MODULES
-- ============================================================

CREATE TABLE modules (
    id_module BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    code_module TEXT GENERATED ALWAYS AS (
        'MOD-' || LPAD(id_module::TEXT, 6, '0')
    ) STORED,

    nom_module VARCHAR(150) NOT NULL UNIQUE,

    est_actif BOOLEAN NOT NULL DEFAULT TRUE,

    date_creation TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================================
-- 3. TABLE : UTILISATEURS
-- ============================================================

CREATE TABLE utilisateurs (
    id_utilisateur BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    nom VARCHAR(150) NOT NULL,

    email VARCHAR(255) NOT NULL UNIQUE,

    mot_de_passe_hash TEXT NOT NULL,

    role VARCHAR(30) NOT NULL,

    id_groupe BIGINT,

    est_actif BOOLEAN NOT NULL DEFAULT TRUE,

    doit_changer_mot_de_passe BOOLEAN NOT NULL DEFAULT FALSE,

    date_creation TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_utilisateurs_groupe
        FOREIGN KEY (id_groupe)
        REFERENCES groupes(id_groupe),

    CONSTRAINT chk_utilisateurs_role
        CHECK (role IN ('etudiant', 'enseignant', 'administrateur')),

    CONSTRAINT chk_etudiant_groupe
        CHECK (role <> 'etudiant' OR id_groupe IS NOT NULL)
);


-- ============================================================
-- 4. TABLE : ENSEIGNANT_MODULES
-- Relation plusieurs-a-plusieurs entre enseignants et modules
-- ============================================================

CREATE TABLE enseignant_modules (
    id_enseignant BIGINT NOT NULL,

    id_module BIGINT NOT NULL,

    CONSTRAINT pk_enseignant_modules
        PRIMARY KEY (id_enseignant, id_module),

    CONSTRAINT fk_enseignant_modules_enseignant
        FOREIGN KEY (id_enseignant)
        REFERENCES utilisateurs(id_utilisateur),

    CONSTRAINT fk_enseignant_modules_module
        FOREIGN KEY (id_module)
        REFERENCES modules(id_module)
);


-- ============================================================
-- 5. TABLE : SEANCES
-- ============================================================

CREATE TABLE seances (
    id_session BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    id_module BIGINT NOT NULL,

    id_groupe BIGINT NOT NULL,

    id_enseignant BIGINT NOT NULL,

    nom_session VARCHAR(150) NOT NULL,

    date_heure_debut TIMESTAMPTZ NOT NULL,

    date_heure_fin TIMESTAMPTZ NOT NULL,

    statut VARCHAR(30) NOT NULL DEFAULT 'brouillon',

    delai_grace_minutes INTEGER NOT NULL DEFAULT 0,

    seuil_retard_minutes INTEGER NOT NULL DEFAULT 15,

    date_creation TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_seances_module
        FOREIGN KEY (id_module)
        REFERENCES modules(id_module),

    CONSTRAINT fk_seances_groupe
        FOREIGN KEY (id_groupe)
        REFERENCES groupes(id_groupe),

    CONSTRAINT fk_seances_enseignant
        FOREIGN KEY (id_enseignant)
        REFERENCES utilisateurs(id_utilisateur),

    CONSTRAINT chk_seances_statut
        CHECK (statut IN ('brouillon', 'ouverte', 'cloturee')),

    CONSTRAINT chk_seances_dates
        CHECK (date_heure_fin > date_heure_debut),

    CONSTRAINT chk_seances_delai_grace
        CHECK (delai_grace_minutes >= 0),

    CONSTRAINT chk_seances_seuil_retard
        CHECK (seuil_retard_minutes >= 0)
);


-- ============================================================
-- 6. TABLE : SEANCE_SECRETS
-- Stockage des empreintes des secrets QR et du code court
-- ============================================================

CREATE TABLE seance_secrets (
    id_seance_secret BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    id_session BIGINT NOT NULL UNIQUE,

    jeton_qr_hash TEXT NOT NULL,

    code_court_hash TEXT NOT NULL,

    date_expiration TIMESTAMPTZ NOT NULL,

    date_modification TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_seance_secrets_session
        FOREIGN KEY (id_session)
        REFERENCES seances(id_session)
);


-- ============================================================
-- 7. TABLE : PRESENCES
-- ============================================================

CREATE TABLE presences (
    id_presence BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    id_session BIGINT NOT NULL,

    id_etudiant BIGINT NOT NULL,

    date_heure_pointage TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    statut VARCHAR(30) NOT NULL,

    origine VARCHAR(30) NOT NULL,

    id_auteur BIGINT,

    CONSTRAINT fk_presences_session
        FOREIGN KEY (id_session)
        REFERENCES seances(id_session),

    CONSTRAINT fk_presences_etudiant
        FOREIGN KEY (id_etudiant)
        REFERENCES utilisateurs(id_utilisateur),

    CONSTRAINT fk_presences_auteur
        FOREIGN KEY (id_auteur)
        REFERENCES utilisateurs(id_utilisateur),

    CONSTRAINT chk_presences_statut
        CHECK (statut IN ('present', 'retard')),

    CONSTRAINT chk_presences_origine
        CHECK (origine IN ('qr', 'code_court', 'manuel')),

    CONSTRAINT uq_presence_session_etudiant
        UNIQUE (id_session, id_etudiant)
);


-- ============================================================
-- 8. TABLE : JUSTIFICATIONS
-- Une justification est liée à une séance et à un étudiant.
-- Elle ne nécessite pas une présence déjà enregistrée.
-- ============================================================

CREATE TABLE justifications (
    id_justification BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    id_session BIGINT NOT NULL,

    id_etudiant BIGINT NOT NULL,

    motif TEXT NOT NULL,

    statut VARCHAR(30) NOT NULL DEFAULT 'en_attente',

    commentaire_enseignant TEXT,

    id_enseignant_traitement BIGINT,

    date_traitement TIMESTAMPTZ,

    date_depot TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_justifications_session
        FOREIGN KEY (id_session)
        REFERENCES seances(id_session),

    CONSTRAINT fk_justifications_etudiant
        FOREIGN KEY (id_etudiant)
        REFERENCES utilisateurs(id_utilisateur),

    CONSTRAINT fk_justifications_enseignant
        FOREIGN KEY (id_enseignant_traitement)
        REFERENCES utilisateurs(id_utilisateur),

    CONSTRAINT chk_justifications_statut
        CHECK (statut IN ('en_attente', 'acceptee', 'refusee')),

    CONSTRAINT uq_justification_session_etudiant
        UNIQUE (id_session, id_etudiant)
);


-- ============================================================
-- 9. TABLE : JOURNAL_AUDIT
-- Conservation des traces des actions effectuees
-- ============================================================

CREATE TABLE journal_audit (
    id_audit BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    id_auteur BIGINT,

    action VARCHAR(150) NOT NULL,

    table_concernee VARCHAR(100) NOT NULL,

    enregistrement_id TEXT,

    ancienne_valeur JSONB,

    nouvelle_valeur JSONB,

    date_creation TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_journal_audit_auteur
        FOREIGN KEY (id_auteur)
        REFERENCES utilisateurs(id_utilisateur)
);


-- ============================================================
-- 10. INDEX
-- Amelioration des performances des recherches frequentes
-- ============================================================

CREATE INDEX idx_utilisateurs_groupe
    ON utilisateurs(id_groupe);

CREATE INDEX idx_seances_module
    ON seances(id_module);

CREATE INDEX idx_seances_groupe
    ON seances(id_groupe);

CREATE INDEX idx_presences_etudiant
    ON presences(id_etudiant);

CREATE INDEX idx_presences_session
    ON presences(id_session);

CREATE INDEX idx_justifications_etudiant
    ON justifications(id_etudiant);


-- ============================================================
-- 11. PROTECTION DU JOURNAL D'AUDIT
-- Interdire la modification et la suppression des evenements
-- ============================================================

CREATE OR REPLACE FUNCTION interdire_modification_audit()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION
        'Le journal audit est en ajout seul.';
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER trg_audit_immutable
BEFORE UPDATE OR DELETE ON journal_audit
FOR EACH ROW
EXECUTE FUNCTION interdire_modification_audit();


-- ============================================================
-- FIN DE LA MIGRATION
-- ============================================================

COMMIT;
