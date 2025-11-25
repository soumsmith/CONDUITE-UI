package ci.men.gestionconduite.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.List;

@Entity
@Table(name = "eleves")
@JsonIgnoreProperties({"notesConduite", "incidents"})
public class Eleve extends PanacheEntity {
    @Column(nullable = false)
    public String nom;

    @Column(nullable = false)
    public String prenom;

    @Column(unique = true, nullable = false)
    public String matricule;

    public LocalDate dateNaissance;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "classe_id", nullable = false)
    public Classe classe;

    @Column(name = "ecole_id")
    public Long ecoleId; // ID de l'école externe (Pouls Scolaire)

    @OneToMany(mappedBy = "eleve", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    public List<NoteConduite> notesConduite;

    @OneToMany(mappedBy = "eleve", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    public List<Incident> incidents;

    public Boolean interne = false;
}
