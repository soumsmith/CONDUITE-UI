package ci.men.gestionconduite.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AnneeScolaireExterne {
    @JsonProperty("ecoleId")
    public Long ecoleId;
    
    @JsonProperty("ecolelibelle")
    public String ecolelibelle;
    
    @JsonProperty("anneeOuverteCentraleId")
    public Long anneeOuverteCentraleId;
    
    @JsonProperty("anneeEcoleList")
    public List<AnneeEcole> anneeEcoleList;
    
    public static class AnneeEcole {
        @JsonProperty("anneeId")
        public Long anneeId;
        
        @JsonProperty("anneeLibelle")
        public String anneeLibelle;
        
        @JsonProperty("statut")
        public String statut;
    }
}

