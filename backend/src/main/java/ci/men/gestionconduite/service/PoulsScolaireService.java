package ci.men.gestionconduite.service;

import ci.men.gestionconduite.dto.AnneeScolaireExterne;
import ci.men.gestionconduite.dto.ClasseExterne;
import ci.men.gestionconduite.dto.EcoleExterne;
import ci.men.gestionconduite.dto.EleveExterne;
import ci.men.gestionconduite.dto.PeriodeExterne;
import ci.men.gestionconduite.dto.ExportNoteConduiteDto;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.QueryParam;
import org.eclipse.microprofile.rest.client.inject.RegisterRestClient;

import java.util.List;

@RegisterRestClient
public interface PoulsScolaireService {
    
    @GET
    @Path("/connecte/ecole")
    List<EcoleExterne> getAllEcoles();
    
    @GET
    @Path("/classes/list-all-populate-by-ecole")
    List<ClasseExterne> getClassesByEcole(@QueryParam("ecole") Long ecoleId);
    
    @GET
    @Path("/annee/list-ouverte-to-ecole-dto")
    AnneeScolaireExterne getAnneeScolaireOuverte(@QueryParam("ecole") Long ecoleId);
    
    @GET
    @Path("/inscriptions/list-eleve-classe/{idEcole}/{idAnnee}")
    List<EleveExterne> getElevesByEcoleAndAnnee(
        @PathParam("idEcole") Long idEcole,
        @PathParam("idAnnee") Long idAnnee
    );
    
    @GET
    @Path("/periodes/list")
    List<PeriodeExterne> getAllPeriodes();
    
    @POST
    @Path("/import-list-evaluation-classe")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.TEXT_PLAIN)
    String exporterNotesConduite(List<ExportNoteConduiteDto> notes);
}

