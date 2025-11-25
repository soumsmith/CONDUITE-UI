package ci.men.gestionconduite.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "incidents")
public class Incident extends PanacheEntity {

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "eleve_id", nullable = false)
    @JsonIgnoreProperties({"notesConduite", "incidents"})
    public Eleve eleve;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public TypeIncident type;

    @Column(nullable = false)
    public LocalDateTime dateHeure;

    public String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enregistre_par_id")
    public Utilisateur enregistrePar;

    public Boolean avertissementDonne = false;

    public Boolean grave = false; // Pour les fautes graves (Conseil de Discipline)

    public Double heuresAbsence; // Pour les absences injustifiées
}

