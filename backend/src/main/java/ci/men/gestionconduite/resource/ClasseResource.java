package ci.men.gestionconduite.resource;

import ci.men.gestionconduite.entity.Classe;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;

@Path("/api/classes")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ClasseResource {

    @PersistenceContext
    EntityManager entityManager;

    @GET
    public Response getAll(@QueryParam("ecoleId") Long ecoleId) {
        try {
            List<Classe> classes;
            if (ecoleId != null) {
                // Filtrer par école
                classes = Classe.find("ecoleId", ecoleId).list();
            } else {
                // Récupérer toutes les classes
                classes = Classe.listAll();
            }
            return Response.ok(classes).build();
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la récupération des classes: " + e.getMessage()).build();
        }
    }

    @GET
    @Path("/{id}")
    public Response getById(@PathParam("id") Long id) {
        Classe classe = Classe.findById(id);
        if (classe == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        return Response.ok(classe).build();
    }

    @POST
    @Transactional
    public Response create(Classe classe) {
        // Les classes doivent être créées uniquement via la synchronisation depuis l'API externe
        return Response.status(Response.Status.METHOD_NOT_ALLOWED)
            .entity("La création manuelle de classes n'est pas autorisée. Veuillez utiliser la synchronisation depuis l'API externe Pouls Scolaire.").build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, Classe classe) {
        // Les classes doivent être mises à jour uniquement via la synchronisation depuis l'API externe
        return Response.status(Response.Status.METHOD_NOT_ALLOWED)
            .entity("La modification manuelle de classes n'est pas autorisée. Les classes sont synchronisées depuis l'API externe Pouls Scolaire.").build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        // Les classes doivent être supprimées uniquement via la synchronisation depuis l'API externe
        return Response.status(Response.Status.METHOD_NOT_ALLOWED)
            .entity("La suppression manuelle de classes n'est pas autorisée. Les classes sont gérées via la synchronisation depuis l'API externe Pouls Scolaire.").build();
    }
}

