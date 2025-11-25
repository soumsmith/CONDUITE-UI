package ci.men.gestionconduite.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public class EcoleExterne {
    @JsonProperty("ecoleid")
    public Long ecoleid;
    
    @JsonProperty("ecolecode")
    public String ecolecode;
    
    @JsonProperty("ecoleclibelle")
    public String ecoleclibelle;
}

