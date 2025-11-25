package ci.men.gestionconduite.repository;

import ci.men.gestionconduite.entity.Incident;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.time.LocalDate;
import java.util.List;

@ApplicationScoped
public class IncidentRepository implements PanacheRepository<Incident> {

    @PersistenceContext
    EntityManager entityManager;

    public List<Incident> findByEleveAndTrimestre(Long eleveId, String trimestre, Integer anneeScolaire) {
        LocalDate debutTrimestre = getDebutTrimestre(trimestre, anneeScolaire);
        LocalDate finTrimestre = getFinTrimestre(trimestre, anneeScolaire);

        return find("eleve.id = ?1 AND dateHeure >= ?2 AND dateHeure <= ?3",
            eleveId, debutTrimestre.atStartOfDay(), finTrimestre.atTime(23, 59, 59))
            .list();
    }

    public List<Incident> findByEleve(Long eleveId) {
        return find("eleve.id", eleveId).list();
    }

    public List<Incident> findAllWithEleveAndClasse() {
        // Utiliser EntityManager pour forcer le chargement avec JOIN FETCH
        return entityManager.createQuery(
            "SELECT DISTINCT i FROM Incident i " +
            "LEFT JOIN FETCH i.eleve e " +
            "LEFT JOIN FETCH e.classe c",
            Incident.class
        ).getResultList();
    }

    public Incident findByIdWithEleveAndClasse(Long id) {
        // Utiliser EntityManager pour forcer le chargement avec JOIN FETCH
        List<Incident> incidents = entityManager.createQuery(
            "SELECT DISTINCT i FROM Incident i " +
            "LEFT JOIN FETCH i.eleve e " +
            "LEFT JOIN FETCH e.classe c " +
            "WHERE i.id = ?1",
            Incident.class
        ).setParameter(1, id).getResultList();
        return incidents.isEmpty() ? null : incidents.get(0);
    }

    private LocalDate getDebutTrimestre(String trimestre, Integer annee) {
        // Simplification : ajuster selon le calendrier scolaire ivoirien
        switch (trimestre) {
            case "T1":
                return LocalDate.of(annee, 9, 1); // Septembre
            case "T2":
                return LocalDate.of(annee, 12, 1); // Décembre
            case "T3":
                return LocalDate.of(annee + 1, 3, 1); // Mars
            default:
                return LocalDate.of(annee, 9, 1);
        }
    }

    private LocalDate getFinTrimestre(String trimestre, Integer annee) {
        switch (trimestre) {
            case "T1":
                return LocalDate.of(annee, 11, 30);
            case "T2":
                return LocalDate.of(annee + 1, 2, 28);
            case "T3":
                return LocalDate.of(annee + 1, 6, 30);
            default:
                return LocalDate.of(annee, 11, 30);
        }
    }
}

