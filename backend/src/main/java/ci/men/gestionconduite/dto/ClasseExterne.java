package ci.men.gestionconduite.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public class ClasseExterne {
    @JsonProperty("id")
    public Long id;
    
    @JsonProperty("libelle")
    public String libelle;
    
    @JsonProperty("code")
    public String code;
    
    @JsonProperty("effectif")
    public Integer effectif;
    
    // Nested objects - on ne les utilise pas directement mais ils sont dans la réponse
    @JsonProperty("branche")
    public Object branche;
    
    @JsonProperty("ecole")
    public Object ecole;
}

