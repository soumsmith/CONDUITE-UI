package ci.men.gestionconduite.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public class PeriodeExterne {
    
    public Long id;
    
    public String libelle;
    
    public Integer niveau;
    
    public String coef;
    
    public String isfinal;
    
    @JsonProperty("periodicite")
    public Periodicite periodicite;
    
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Periodicite {
        public Long id;
        public String code;
        public String libelle;
        public String ordre;
        public String isDefault;
    }
}

