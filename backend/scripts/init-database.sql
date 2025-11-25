-- Script d'initialisation de la base de données
-- Gestion de la Note de Conduite
-- Ministère de l'Éducation Nationale et de l'Alphabétisation - Côte d'Ivoire

-- Créer la base de données
CREATE DATABASE IF NOT EXISTS gestionconduite 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;

-- Utiliser la base de données
USE gestionconduite;

-- Créer l'utilisateur (optionnel - vous pouvez utiliser root)
CREATE USER IF NOT EXISTS 'gestionconduite'@'localhost' IDENTIFIED BY 'gestionconduite';

-- Accorder les privilèges
GRANT ALL PRIVILEGES ON gestionconduite.* TO 'gestionconduite'@'localhost';
FLUSH PRIVILEGES;

-- Les tables seront créées automatiquement par Hibernate au premier démarrage
-- avec la configuration database.generation=update

-- Initialisation des tables de séquence pour les entités PanacheEntity
-- Ces tables sont nécessaires pour la génération automatique des IDs

-- Initialisation des tables de séquence pour les entités PanacheEntity
-- Ces tables sont nécessaires pour la génération automatique des IDs

-- Table de séquence pour les classes
CREATE TABLE IF NOT EXISTS classes_SEQ (
    next_val BIGINT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO classes_SEQ (next_val) VALUES (1);

-- Table de séquence pour les élèves
CREATE TABLE IF NOT EXISTS eleves_SEQ (
    next_val BIGINT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO eleves_SEQ (next_val) VALUES (1);

-- Table de séquence pour les utilisateurs
CREATE TABLE IF NOT EXISTS utilisateurs_SEQ (
    next_val BIGINT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO utilisateurs_SEQ (next_val) VALUES (1);

-- Table de séquence pour les incidents
CREATE TABLE IF NOT EXISTS incidents_SEQ (
    next_val BIGINT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO incidents_SEQ (next_val) VALUES (1);

-- Table de séquence pour les notes de conduite
CREATE TABLE IF NOT EXISTS notes_conduite_SEQ (
    next_val BIGINT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO notes_conduite_SEQ (next_val) VALUES (1);

-- Vérification
SHOW DATABASES LIKE 'gestionconduite';
SELECT 'Base de données créée avec succès!' AS Message;

