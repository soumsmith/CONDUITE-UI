package ci.men.gestionconduite.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public class EleveExterne {
    @JsonProperty("idEleveInscrit")
    public Long idEleveInscrit;
    
    @JsonProperty("inscriptionsidEleve")
    public Long inscriptionsidEleve;
    
    @JsonProperty("matriculeEleve")
    public String matriculeEleve;
    
    @JsonProperty("nomEleve")
    public String nomEleve;
    
    @JsonProperty("prenomEleve")
    public String prenomEleve;
    
    @JsonProperty("date_naissanceEleve")
    public String date_naissanceEleve;
    
    @JsonProperty("brancheLibelle")
    public String brancheLibelle;
    
    @JsonProperty("brancheid")
    public Long brancheid;
    
    @JsonProperty("sexeEleve")
    public String sexeEleve;
    
    @JsonProperty("lieu_naissance")
    public String lieu_naissance;
    
    @JsonProperty("inscriptions_status")
    public String inscriptions_status;
    
    @JsonProperty("inscriptions_statut_eleve")
    public String inscriptions_statut_eleve;
    
    // Méthode helper pour obtenir le matricule (alias pour compatibilité)
    public String getMatricule() {
        return matriculeEleve;
    }
    
    // Méthode helper pour obtenir le nom (alias pour compatibilité)
    public String getNom() {
        return nomEleve;
    }
    
    // Méthode helper pour obtenir le prénom (alias pour compatibilité)
    public String getPrenom() {
        return prenomEleve;
    }
    
    // Méthode helper pour obtenir la date de naissance (alias pour compatibilité)
    public String getDateNaissance() {
        return date_naissanceEleve;
    }
    
    // Méthode helper pour obtenir le libellé de la classe
    public String getClasseLibelle() {
        return brancheLibelle;
    }
    
    // Méthode helper pour obtenir l'ID de la classe
    public Long getClasseId() {
        return brancheid;
    }
    
    // Méthode helper pour obtenir l'ID de l'élève (utiliser idEleveInscrit ou inscriptionsidEleve)
    public Long getId() {
        return idEleveInscrit != null ? idEleveInscrit : inscriptionsidEleve;
    }
}

