-- Script d'initialisation des tables de séquence
-- Gestion de la Note de Conduite
-- Ministère de l'Éducation Nationale et de l'Alphabétisation - Côte d'Ivoire
--
-- Ce script initialise les tables de séquence nécessaires pour la génération
-- automatique des IDs par Hibernate/PanacheEntity
--
-- Utilisation: mysql -u gestionconduite -p gestionconduite < init-sequences.sql

USE gestionconduite;

-- Table de séquence pour les classes
CREATE TABLE IF NOT EXISTS classes_SEQ (
    next_val BIGINT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initialiser la valeur si la table est vide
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
SELECT 'Tables de séquence initialisées avec succès!' AS Message;
SELECT 'classes_SEQ' AS TableName, next_val AS NextValue FROM classes_SEQ
UNION ALL
SELECT 'eleves_SEQ', next_val FROM eleves_SEQ
UNION ALL
SELECT 'utilisateurs_SEQ', next_val FROM utilisateurs_SEQ
UNION ALL
SELECT 'incidents_SEQ', next_val FROM incidents_SEQ
UNION ALL
SELECT 'notes_conduite_SEQ', next_val FROM notes_conduite_SEQ;

