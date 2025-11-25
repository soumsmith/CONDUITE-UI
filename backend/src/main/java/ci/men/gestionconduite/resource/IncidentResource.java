package ci.men.gestionconduite.resource;

import ci.men.gestionconduite.entity.Eleve;
import ci.men.gestionconduite.entity.Incident;
import ci.men.gestionconduite.entity.Utilisateur;
import ci.men.gestionconduite.repository.IncidentRepository;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;

@Path("/api/incidents")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class IncidentResource {

    @Inject
    IncidentRepository incidentRepository;

    @GET
    public List<Incident> getAll() {
        // Utiliser une requête avec JOIN FETCH pour charger la classe de l'élève
        return incidentRepository.findAllWithEleveAndClasse();
    }

    @GET
    @Path("/{id}")
    public Response getById(@PathParam("id") Long id) {
        Incident incident = incidentRepository.findByIdWithEleveAndClasse(id);
        if (incident == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        return Response.ok(incident).build();
    }

    @GET
    @Path("/eleve/{eleveId}")
    public List<Incident> getByEleve(@PathParam("eleveId") Long eleveId) {
        return incidentRepository.find("eleve.id", eleveId).list();
    }

    @POST
    @Transactional
    public Response create(Incident incident) {
        try {
            // Valider que l'élève est fourni
            if (incident.eleve == null || incident.eleve.id == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'élève est requis").build();
            }
            
            // Charger l'élève depuis la base de données
            Eleve eleve = Eleve.findById(incident.eleve.id);
            if (eleve == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Élève non trouvé avec l'ID: " + incident.eleve.id).build();
            }
            incident.eleve = eleve;
            
            // Valider que le type est fourni
            if (incident.type == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Le type d'incident est requis").build();
            }
            
            // Valider que la date/heure est fournie
            if (incident.dateHeure == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("La date et l'heure sont requises").build();
            }
            
            // Charger l'utilisateur si fourni
            if (incident.enregistrePar != null && incident.enregistrePar.id != null) {
                Utilisateur utilisateur = Utilisateur.findById(incident.enregistrePar.id);
                if (utilisateur != null) {
                    incident.enregistrePar = utilisateur;
                }
            }
            
            incidentRepository.persist(incident);
            // Recharger l'incident avec toutes les relations (JOIN FETCH) pour s'assurer que la classe est chargée
            Incident incidentCree = incidentRepository.findByIdWithEleveAndClasse(incident.id);
            if (incidentCree == null) {
                // Fallback si la requête ne trouve pas l'incident
                incidentCree = incident;
            }
            return Response.status(Response.Status.CREATED).entity(incidentCree).build();
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la création de l'incident: " + e.getMessage()).build();
        }
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, Incident incident) {
        Incident existing = incidentRepository.findByIdWithEleveAndClasse(id);
        if (existing == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        existing.type = incident.type;
        existing.description = incident.description;
        existing.avertissementDonne = incident.avertissementDonne;
        existing.grave = incident.grave;
        existing.heuresAbsence = incident.heuresAbsence;
        // Recharger l'incident avec toutes les relations pour s'assurer que la classe est chargée
        Incident incidentModifie = incidentRepository.findByIdWithEleveAndClasse(id);
        return Response.ok(incidentModifie != null ? incidentModifie : existing).build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        Incident incident = incidentRepository.findById(id);
        if (incident == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        incidentRepository.delete(incident);
        return Response.noContent().build();
    }
}

