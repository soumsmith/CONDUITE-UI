package ci.men.gestionconduite.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "notes_conduite")
public class NoteConduite extends PanacheEntity {

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "eleve_id", nullable = false)
    @JsonIgnoreProperties({"notesConduite", "incidents"})
    public Eleve eleve;

    @Column(nullable = false)
    public String trimestre; // T1, T2, T3

    @Column(nullable = false)
    public Integer anneeScolaire;

    // Points par critère
    @Column(nullable = false)
    public Double pointsAssiduite = 6.0; // Max 6 points

    @Column(nullable = false)
    public Double pointsTenue = 3.0; // Max 3 points

    @Column(nullable = false)
    public Double pointsMoralite = 4.0; // Max 4 points

    @Column(nullable = false)
    public Double pointsDiscipline = 7.0; // Max 7 points

    // Note totale calculée
    @Column(nullable = false)
    public Double noteTotale;

    public String appreciation;

    public Boolean sanctionConseilDiscipline = false;

    // Rang de l'élève dans sa classe pour ce trimestre
    @Column(name = "rang")
    public Integer rang;

    @Column(nullable = false)
    public LocalDate dateAttribution;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attribue_par_id")
    public Utilisateur attribuePar;
}

