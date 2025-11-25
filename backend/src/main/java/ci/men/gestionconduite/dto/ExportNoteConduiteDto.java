package ci.men.gestionconduite.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public class ExportNoteConduiteDto {
    
    @JsonProperty("periode")
    public Long periode;
    
    @JsonProperty("annee")
    public Long annee;
    
    @JsonProperty("classe")
    public Long classe;
    
    @JsonProperty("matricule")
    public String matricule;
    
    @JsonProperty("matiereConduiteId")
    public Long matiereConduiteId = 12L; // ID fixe pour les notes de conduite
    
    @JsonProperty("noteConduite1")
    public String noteConduite1;
}

