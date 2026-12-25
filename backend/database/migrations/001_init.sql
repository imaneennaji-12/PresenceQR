
-- =====================================================
-- PROJET : PRESENCEQR
-- DATABASE : PostgreSQL 17
-- MIGRATION : 001_init.sql
-- DESCRIPTION : Creation initiale des tables
-- =====================================================

BEGIN;

-- =====================================================
-- 1. GROUPES
-- =====================================================

CREATE TABLE groupes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code TEXT GENERATED ALWAYS AS
        ('GRP-' || LPAD(id::TEXT, 6, '0')) STORED UNIQUE,
    nom VARCHAR(100) NOT NULL UNIQUE,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 2. MODULES
-- =====================================================

CREATE TABLE modules (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code TEXT GENERATED ALWAYS AS
        ('MOD-' || LPAD(id::TEXT, 6, '0')) STORED UNIQUE,
    intitule VARCHAR(150) NOT NULL UNIQUE,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 3. UTILISATEURS
-- =====================================================

CREATE TABLE utilisateurs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    mot_de_passe_hash TEXT NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'etudiant'
        CHECK (role IN (
            'etudiant',
            'enseignant',
            'administrateur'
        )),

    groupe_id BIGINT REFERENCES groupes(id),
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    doit_changer_mot_de_passe BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT ck_groupe_etudiant CHECK (
        role <> 'etudiant' OR groupe_id IS NOT NULL
    )
);

-- =====================================================
-- 4. ENSEIGNANTS ET MODULES
-- =====================================================

CREATE TABLE enseignant_modules (
    enseignant_id BIGINT NOT NULL
        REFERENCES utilisateurs(id),

    module_id BIGINT NOT NULL
        REFERENCES modules(id),

    PRIMARY KEY (enseignant_id, module_id)
);

-- =====================================================
-- 5. SEANCES
-- =====================================================

CREATE TABLE seances (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    module_id BIGINT NOT NULL REFERENCES modules(id),
    groupe_id BIGINT NOT NULL REFERENCES groupes(id),
    enseignant_id BIGINT NOT NULL REFERENCES utilisateurs(id),

    intitule VARCHAR(150) NOT NULL,
    debut TIMESTAMPTZ NOT NULL,
    fin TIMESTAMPTZ NOT NULL,

    statut VARCHAR(20) NOT NULL DEFAULT 'brouillon'
        CHECK (statut IN (
            'brouillon',
            'ouverte',
            'cloturee'
        )),

    delai_grace_minutes INTEGER NOT NULL DEFAULT 0,
    seuil_retard_minutes INTEGER NOT NULL DEFAULT 15,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT ck_dates_seance CHECK (fin > debut),
    CONSTRAINT ck_delai_grace CHECK (delai_grace_minutes >= 0),
    CONSTRAINT ck_seuil_retard CHECK (seuil_retard_minutes >= 0)
);

-- =====================================================
-- 6. SECRETS QR ET CODE COURT
-- =====================================================

CREATE TABLE seance_secrets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    seance_id BIGINT NOT NULL UNIQUE
        REFERENCES seances(id),

    jeton_qr_hash TEXT NOT NULL,
    code_court_hash TEXT NOT NULL,

    expire_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 7. PRESENCES
-- =====================================================

CREATE TABLE presences (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    seance_id BIGINT NOT NULL REFERENCES seances(id),
    etudiant_id BIGINT NOT NULL REFERENCES utilisateurs(id),

    heure_serveur TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    statut VARCHAR(20) NOT NULL
        CHECK (statut IN ('present', 'retard')),

    origine VARCHAR(20) NOT NULL
        CHECK (origine IN ('qr', 'code_court', 'manuel')),

    auteur_id BIGINT REFERENCES utilisateurs(id),

    CONSTRAINT uq_presence_etudiant_seance
        UNIQUE (seance_id, etudiant_id)
);

-- =====================================================
-- 8. JUSTIFICATIONS
-- =====================================================

CREATE TABLE justifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    seance_id BIGINT NOT NULL REFERENCES seances(id),
    etudiant_id BIGINT NOT NULL REFERENCES utilisateurs(id),

    motif TEXT NOT NULL,

    statut VARCHAR(20) NOT NULL DEFAULT 'en_attente'
        CHECK (statut IN (
            'en_attente',
            'acceptee',
            'refusee'
        )),

    commentaire_enseignant TEXT,

    traite_par_id BIGINT REFERENCES utilisateurs(id),
    traite_le TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_justification_etudiant_seance
        UNIQUE (seance_id, etudiant_id)
);

-- =====================================================
-- 9. JOURNAL D'AUDIT
-- =====================================================

CREATE TABLE journal_audit (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    auteur_id BIGINT REFERENCES utilisateurs(id),

    action VARCHAR(50) NOT NULL,
    table_concernee VARCHAR(100) NOT NULL,
    enregistrement_id TEXT,

    ancienne_valeur JSONB,
    nouvelle_valeur JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Protection contre UPDATE et DELETE du journal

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

-- =====================================================
-- 10. INDEX
-- =====================================================

CREATE INDEX idx_utilisateurs_groupe
    ON utilisateurs(groupe_id);

CREATE INDEX idx_seances_module
    ON seances(module_id);

CREATE INDEX idx_seances_groupe
    ON seances(groupe_id);

CREATE INDEX idx_presences_etudiant
    ON presences(etudiant_id);

CREATE INDEX idx_presences_seance
    ON presences(seance_id);

CREATE INDEX idx_justifications_etudiant
    ON justifications(etudiant_id);

COMMIT;
