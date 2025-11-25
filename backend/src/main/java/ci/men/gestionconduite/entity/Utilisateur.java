package ci.men.gestionconduite.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.*;
import java.util.List;

@Entity
@Table(name = "utilisateurs")
@JsonIgnoreProperties({"classesDirigees"})
public class Utilisateur extends PanacheEntity {

    @Column(nullable = false, unique = true)
    public String username;

    @Column(nullable = false)
    public String password;

    @Column(nullable = false)
    public String nom;

    @Column(nullable = false)
    public String prenom;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public Role role;

    @OneToMany(mappedBy = "professeurPrincipal", fetch = FetchType.LAZY)
    public List<Classe> classesDirigees;

    public enum Role {
        ADMIN,
        PROFESSEUR_PRINCIPAL,
        PROFESSEUR,
        INSPECTEUR,
        CHEF_ETABLISSEMENT
    }
}

