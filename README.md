# Application de Gestion de la Note de Conduite

Application complète pour la gestion de la note de conduite selon le guide du Ministère de l'Éducation Nationale et de l'Alphabétisation de Côte d'Ivoire.

## Architecture

- **Backend** : Quarkus (Java)
- **Frontend** : React.js avec Vite
- **Base de données** : MySQL 8.0+

## Fonctionnalités

### Gestion des données de base
- Gestion des classes
- Gestion des élèves
- Enregistrement des incidents

### Calcul automatique des notes de conduite
Le système calcule automatiquement les notes selon les critères suivants :

#### Barème (20 points au total)
- **Assiduité et ponctualité** : 6 points
- **Tenue et présentation** : 3 points
- **Moralité et intégrité** : 4 points
- **Discipline** : 7 points

#### Règles de déduction
- 1 heure d'absence injustifiée = -0.5 points (au-delà de 10h = 0 points)
- Avertissement tenue/présentation = -0.5 points
- Tricherie = -1 point (moralité)
- Consommation alcool/tabac = -1 point (moralité)
- Après avertissement, autres actes d'indiscipline = -1 point (discipline)
- Fautes graves → Conseil de Discipline (note max 05/20)

#### Appréciations
- **Blâme conduite** : ≤ 05/20
- **Mauvaise conduite** : < 10/20
- **Conduite passable** : 10-12/20
- **Bonne conduite** : 12-15/20
- **Très bonne conduite** : ≥ 16/20

## Installation et démarrage

### Prérequis
- Java 17+
- Maven 3.8+
- MySQL 8.0+
- Node.js 18+
- npm ou yarn

### Configuration MySQL

Avant de démarrer l'application, vous devez configurer MySQL :

1. **Installer MySQL** (si ce n'est pas déjà fait)

2. **Créer la base de données et l'utilisateur** :
```sql
CREATE DATABASE IF NOT EXISTS gestionconduite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'gestionconduite'@'localhost' IDENTIFIED BY 'gestionconduite';
GRANT ALL PRIVILEGES ON gestionconduite.* TO 'gestionconduite'@'localhost';
FLUSH PRIVILEGES;
```

3. **Configurer les paramètres** dans `backend/src/main/resources/application.properties` si nécessaire :
   - Host : localhost
   - Port : 3306
   - Database : gestionconduite
   - Username : gestionconduite
   - Password : gestionconduite

Pour plus de détails, consultez `backend/README-MYSQL.md`

### Backend (Quarkus)

```bash
cd backend
mvn clean install
mvn quarkus:dev
```

Le backend sera accessible sur `http://localhost:8080`

**Note** : L'application créera automatiquement les tables au premier démarrage.

### Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

Le frontend sera accessible sur `http://localhost:3000`

## API Endpoints

### Élèves
- `GET /api/eleves` - Liste tous les élèves
- `GET /api/eleves/{id}` - Détails d'un élève
- `GET /api/eleves/classe/{classeId}` - Élèves d'une classe
- `POST /api/eleves` - Créer un élève
- `PUT /api/eleves/{id}` - Modifier un élève
- `DELETE /api/eleves/{id}` - Supprimer un élève

### Classes
- `GET /api/classes` - Liste toutes les classes
- `GET /api/classes/{id}` - Détails d'une classe
- `POST /api/classes` - Créer une classe
- `PUT /api/classes/{id}` - Modifier une classe
- `DELETE /api/classes/{id}` - Supprimer une classe

### Incidents
- `GET /api/incidents` - Liste tous les incidents
- `GET /api/incidents/{id}` - Détails d'un incident
- `GET /api/incidents/eleve/{eleveId}` - Incidents d'un élève
- `POST /api/incidents` - Enregistrer un incident
- `PUT /api/incidents/{id}` - Modifier un incident
- `DELETE /api/incidents/{id}` - Supprimer un incident

### Notes de conduite
- `GET /api/notes-conduite` - Liste toutes les notes
- `GET /api/notes-conduite/{id}` - Détails d'une note
- `GET /api/notes-conduite/eleve/{eleveId}` - Notes d'un élève
- `GET /api/notes-conduite/eleve/{eleveId}/trimestre/{trimestre}/annee/{annee}` - Note d'un trimestre
- `POST /api/notes-conduite/calculer?eleveId={id}&trimestre={T}&annee={annee}` - Calculer une note
- `POST /api/notes-conduite` - Créer une note manuellement
- `PUT /api/notes-conduite/{id}` - Modifier une note
- `DELETE /api/notes-conduite/{id}` - Supprimer une note

## Structure du projet

```
.
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/ci/men/gestionconduite/
│   │   │   │   ├── entity/          # Entités JPA
│   │   │   │   ├── repository/      # Repositories
│   │   │   │   ├── service/         # Services métier
│   │   │   │   └── resource/        # Endpoints REST
│   │   │   └── resources/
│   │   │       └── application.properties
│   │   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── components/              # Composants React
│   │   ├── services/                # Services API
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Intégration dans une autre application

L'application peut être intégrée dans une autre application en passant l'identifiant de l'école dans l'URL. L'école sera automatiquement sélectionnée et initialisée.

### Utilisation avec le paramètre `ecoleId`

Tous les composants de l'application acceptent le paramètre `ecoleId` dans l'URL :

#### Exemples d'URLs

- **Gestion des élèves** : `http://localhost:3000/?ecoleId=38`
- **Gestion des classes** : `http://localhost:3000/classes?ecoleId=38`
- **Gestion des incidents** : `http://localhost:3000/incidents?ecoleId=38`
- **Notes de conduite** : `http://localhost:3000/notes-conduite?ecoleId=38`

#### Fonctionnement

1. **Lecture automatique** : L'application lit automatiquement le paramètre `ecoleId` depuis l'URL
2. **Initialisation** : L'école correspondante est automatiquement sélectionnée
3. **Chargement des données** : Les classes, élèves et autres données liées à cette école sont chargées automatiquement
4. **Filtrage** : Toutes les données affichées sont filtrées pour cette école

#### Intégration dans une iframe

Vous pouvez intégrer l'application dans une autre application en utilisant une iframe :

```html
<iframe 
  src="http://localhost:3000/notes-conduite?ecoleId=38" 
  width="100%" 
  height="800px"
  frameborder="0">
</iframe>
```

#### Intégration via lien

Depuis votre application, vous pouvez rediriger vers l'application avec l'identifiant de l'école :

```javascript
// Exemple JavaScript
const ecoleId = 38; // ID de l'école depuis votre application
window.location.href = `http://localhost:3000/notes-conduite?ecoleId=${ecoleId}`;
```

#### Comportement

- Si `ecoleId` est présent dans l'URL et correspond à une école valide : l'école est automatiquement sélectionnée
- Si `ecoleId` est présent mais ne correspond à aucune école : un avertissement est affiché dans la console, l'utilisateur peut sélectionner manuellement
- Si `ecoleId` n'est pas présent : le comportement normal s'applique (sélection manuelle ou auto-sélection si une seule école)

## Notes importantes

- Les distinctions honorifiques (Félicitations, Encouragement, Tableau d'honneur) sont refusées aux élèves avec une note ≤ 10/20
- Les fautes graves doivent être signalées au Conseil de Discipline
- La note de conduite est gérée quotidiennement par le professeur principal de niveau
- L'attribution finale se fait lors du conseil de classe préliminaire

## Licence

Ce projet est développé pour le Ministère de l'Éducation Nationale et de l'Alphabétisation de Côte d'Ivoire.

