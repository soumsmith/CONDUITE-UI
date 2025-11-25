package ci.men.gestionconduite.resource;

import ci.men.gestionconduite.entity.Classe;
import ci.men.gestionconduite.entity.Eleve;
import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;

@Path("/api/eleves")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class EleveResource {

    @GET
    public Response getAll(@QueryParam("ecoleId") Long ecoleId) {
        try {
            List<Eleve> eleves;
            if (ecoleId != null) {
                // Filtrer par école
                eleves = Eleve.find("ecoleId", ecoleId).list();
            } else {
                // Récupérer tous les élèves
                eleves = Eleve.listAll();
            }
            return Response.ok(eleves).build();
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la récupération des élèves: " + e.getMessage()).build();
        }
    }

    @GET
    @Path("/{id}")
    public Response getById(@PathParam("id") Long id) {
        Eleve eleve = Eleve.findById(id);
        if (eleve == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        return Response.ok(eleve).build();
    }

    @GET
    @Path("/classe/{classeId}")
    public List<Eleve> getByClasse(@PathParam("classeId") Long classeId) {
        return Eleve.find("classe.id", classeId).list();
    }

    @POST
    @Transactional
    public Response create(Eleve eleve) {
        // Les élèves doivent être créés uniquement via la synchronisation depuis l'API externe
        return Response.status(Response.Status.METHOD_NOT_ALLOWED)
            .entity("La création manuelle d'élèves n'est pas autorisée. Veuillez utiliser la synchronisation depuis l'API externe Pouls Scolaire.").build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, Eleve eleve) {
        // Les élèves doivent être mis à jour uniquement via la synchronisation depuis l'API externe
        return Response.status(Response.Status.METHOD_NOT_ALLOWED)
            .entity("La modification manuelle d'élèves n'est pas autorisée. Les élèves sont synchronisés depuis l'API externe Pouls Scolaire.").build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        // Les élèves doivent être supprimés uniquement via la synchronisation depuis l'API externe
        return Response.status(Response.Status.METHOD_NOT_ALLOWED)
            .entity("La suppression manuelle d'élèves n'est pas autorisée. Les élèves sont gérés via la synchronisation depuis l'API externe Pouls Scolaire.").build();
    }
}

