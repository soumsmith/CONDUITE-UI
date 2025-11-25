package ci.men.gestionconduite.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.*;
import java.util.List;

@Entity
@Table(name = "classes")
@JsonIgnoreProperties({"eleves", "professeurPrincipal"})
public class Classe extends PanacheEntity {

    @Column(nullable = false)
    public String nom;

    @Column(nullable = false)
    public String niveau; // Ex: 6ème, 5ème, 4ème, 3ème, 2nde, 1ère, Terminale

    @Column(name = "ecole_id")
    public Long ecoleId; // ID de l'école externe (Pouls Scolaire)

    @Column(name = "classe_externe_id")
    public Long classeExterneId; // ID de la classe dans Pouls Scolaire

    @OneToMany(mappedBy = "classe", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    public List<Eleve> eleves;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "professeur_principal_id")
    public Utilisateur professeurPrincipal;
}

