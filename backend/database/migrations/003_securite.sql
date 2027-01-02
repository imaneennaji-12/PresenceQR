-- Le journal d'audit ne peut pas être vidé
DROP TRIGGER IF EXISTS trg_audit_no_truncate ON journal_audit;
CREATE TRIGGER trg_audit_no_truncate BEFORE TRUNCATE ON journal_audit
FOR EACH STATEMENT EXECUTE FUNCTION interdire_modification_audit();

-- Rôle étudiant par défaut
ALTER TABLE utilisateurs ALTER COLUMN role SET DEFAULT 'etudiant';

-- Changement du mot de passe à la première connexion
ALTER TABLE utilisateurs ALTER COLUMN doit_changer_mot_de_passe SET DEFAULT TRUE;

-- Un seul compte par e-mail, sans tenir compte des majuscules
CREATE UNIQUE INDEX IF NOT EXISTS uq_utilisateurs_email_minuscule ON utilisateurs (lower(email));
