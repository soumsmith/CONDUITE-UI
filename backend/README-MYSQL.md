# Configuration MySQL

## Prérequis

1. Installer MySQL 8.0 ou supérieur
2. Créer une base de données et un utilisateur

## Installation de MySQL

### Windows
Télécharger et installer depuis : https://dev.mysql.com/downloads/mysql/

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
sudo systemctl enable mysql
```

### macOS
```bash
brew install mysql
brew services start mysql
```

## Configuration de la base de données

### 1. Se connecter à MySQL

```bash
mysql -u root -p
```

### 2. Créer la base de données et l'utilisateur

```sql
-- Créer la base de données
CREATE DATABASE IF NOT EXISTS gestionconduite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Créer un utilisateur (optionnel, vous pouvez utiliser root)
CREATE USER IF NOT EXISTS 'gestionconduite'@'localhost' IDENTIFIED BY 'gestionconduite';

-- Accorder les privilèges
GRANT ALL PRIVILEGES ON gestionconduite.* TO 'gestionconduite'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Vérifier la connexion

```sql
USE gestionconduite;
SHOW TABLES;
```

## Configuration de l'application

### Fichier application.properties

Les paramètres par défaut sont :
- **Host** : localhost
- **Port** : 3306
- **Database** : gestionconduite
- **Username** : gestionconduite
- **Password** : gestionconduite

Vous pouvez modifier ces valeurs dans `src/main/resources/application.properties`

### Variables d'environnement (Production)

Pour la production, utilisez des variables d'environnement :

```bash
export DB_HOST=localhost
export DB_PORT=3306
export DB_NAME=gestionconduite
export DB_USERNAME=gestionconduite
export DB_PASSWORD=votre_mot_de_passe_securise
```

Puis lancez avec le profil de production :
```bash
mvn quarkus:dev -Dquarkus.profile=prod
```

## Démarrer l'application

```bash
cd backend
mvn clean install
mvn quarkus:dev
```

L'application créera automatiquement les tables au premier démarrage si `database.generation=update` est configuré.

### 4. Initialiser les tables de séquence (IMPORTANT)

Les entités utilisent `PanacheEntity` qui nécessite des tables de séquence pour générer les IDs. 
Vous devez exécuter le script d'initialisation :

```bash
mysql -u gestionconduite -p gestionconduite < scripts/init-sequences.sql
```

Ou manuellement dans MySQL :

```sql
USE gestionconduite;
SOURCE scripts/init-sequences.sql;
```

Ce script crée et initialise les tables de séquence suivantes :
- `classes_SEQ`
- `eleves_SEQ`
- `utilisateurs_SEQ`
- `incidents_SEQ`
- `notes_conduite_SEQ`

**Note importante** : Si vous obtenez l'erreur `could not read a hi value - you need to populate the table: classes_SEQ`, 
cela signifie que les tables de séquence n'ont pas été initialisées. Exécutez le script ci-dessus.

## Vérification

Une fois l'application démarrée, vous pouvez vérifier que les tables sont créées :

```sql
USE gestionconduite;
SHOW TABLES;
```

Vous devriez voir :
- classes
- eleves
- incidents
- notes_conduite
- utilisateurs
- classes_SEQ
- eleves_SEQ
- utilisateurs_SEQ
- incidents_SEQ
- notes_conduite_SEQ

## Résolution de problèmes

### Erreur de connexion
- Vérifiez que MySQL est démarré : `sudo systemctl status mysql` (Linux) ou `brew services list` (macOS)
- Vérifiez les identifiants dans `application.properties`
- Vérifiez que l'utilisateur a les bons privilèges

### Erreur de timezone
Si vous avez une erreur de timezone, ajoutez `?serverTimezone=UTC` à l'URL JDBC (déjà inclus dans la config).

### Erreur de SSL
En développement, SSL est désactivé. En production, configurez SSL correctement.

### Erreur "could not read a hi value - you need to populate the table: classes_SEQ"
Cette erreur indique que les tables de séquence n'ont pas été initialisées. 

**Solution** : Exécutez le script d'initialisation des séquences :

```bash
mysql -u gestionconduite -p gestionconduite < scripts/init-sequences.sql
```

Ou connectez-vous à MySQL et exécutez :

```sql
USE gestionconduite;

-- Créer et initialiser les tables de séquence
CREATE TABLE IF NOT EXISTS classes_SEQ (next_val BIGINT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO classes_SEQ (next_val) VALUES (1);

CREATE TABLE IF NOT EXISTS eleves_SEQ (next_val BIGINT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO eleves_SEQ (next_val) VALUES (1);

CREATE TABLE IF NOT EXISTS utilisateurs_SEQ (next_val BIGINT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO utilisateurs_SEQ (next_val) VALUES (1);

CREATE TABLE IF NOT EXISTS incidents_SEQ (next_val BIGINT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO incidents_SEQ (next_val) VALUES (1);

CREATE TABLE IF NOT EXISTS notes_conduite_SEQ (next_val BIGINT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO notes_conduite_SEQ (next_val) VALUES (1);
```

