# Guide de dépannage

## Problème : Timeout lors de l'acquisition d'une connexion JDBC

### Symptômes
```
JDBCException: Unable to acquire JDBC Connection [Acquisition timeout while waiting for new connection]
```

### Solutions

#### 1. Vérifier que MySQL est démarré

**Windows :**
```powershell
# Vérifier le service MySQL
Get-Service -Name MySQL*

# Démarrer MySQL si nécessaire
Start-Service -Name MySQL80
# ou
net start MySQL80
```

**Linux :**
```bash
# Vérifier le statut
sudo systemctl status mysql

# Démarrer MySQL
sudo systemctl start mysql
```

**macOS :**
```bash
# Vérifier le statut
brew services list

# Démarrer MySQL
brew services start mysql
```

#### 2. Vérifier la connexion MySQL

```bash
mysql -u gestionconduite -p gestionconduite
```

Si la connexion échoue, vérifiez :
- Les identifiants dans `application.properties`
- Que l'utilisateur existe et a les bons privilèges
- Que la base de données existe

#### 3. Créer la base de données et l'utilisateur

```sql
-- Se connecter en tant que root
mysql -u root -p

-- Créer la base de données
CREATE DATABASE IF NOT EXISTS gestionconduite 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;

-- Créer l'utilisateur
CREATE USER IF NOT EXISTS 'gestionconduite'@'localhost' IDENTIFIED BY 'gestionconduite';

-- Accorder les privilèges
GRANT ALL PRIVILEGES ON gestionconduite.* TO 'gestionconduite'@'localhost';
FLUSH PRIVILEGES;
```

#### 4. Vérifier les paramètres de connexion

Dans `application.properties`, vérifiez :
- `quarkus.datasource.jdbc.url` : l'URL est correcte
- `quarkus.datasource.username` : le nom d'utilisateur est correct
- `quarkus.datasource.password` : le mot de passe est correct
- Le port MySQL (par défaut 3306)

#### 5. Augmenter le timeout d'acquisition

Si MySQL est lent à répondre, augmentez le timeout dans `application.properties` :
```properties
quarkus.datasource.jdbc.acquisition-timeout=120
```

#### 6. Vérifier les connexions actives

```sql
-- Voir les connexions actives
SHOW PROCESSLIST;

-- Voir le nombre maximum de connexions
SHOW VARIABLES LIKE 'max_connections';
```

#### 7. Redémarrer l'application

Après avoir modifié la configuration :
```bash
cd backend
mvn clean quarkus:dev
```

### Configuration recommandée du pool

Pour le développement :
```properties
quarkus.datasource.jdbc.initial-size=2
quarkus.datasource.jdbc.min-size=2
quarkus.datasource.jdbc.max-size=10
quarkus.datasource.jdbc.acquisition-timeout=60
```

Pour la production :
```properties
quarkus.datasource.jdbc.initial-size=5
quarkus.datasource.jdbc.min-size=5
quarkus.datasource.jdbc.max-size=20
quarkus.datasource.jdbc.acquisition-timeout=60
```

