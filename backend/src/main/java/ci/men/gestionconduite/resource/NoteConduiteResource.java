package ci.men.gestionconduite.resource;

import ci.men.gestionconduite.entity.Eleve;
import ci.men.gestionconduite.entity.NoteConduite;
import ci.men.gestionconduite.entity.Utilisateur;
import ci.men.gestionconduite.service.CalculNoteConduiteService;
import ci.men.gestionconduite.dto.ExportNoteConduiteDto;
import ci.men.gestionconduite.dto.PeriodeExterne;
import ci.men.gestionconduite.dto.AnneeScolaireExterne;
import ci.men.gestionconduite.dto.ClasseExterne;
import ci.men.gestionconduite.service.PoulsScolaireService;
import org.eclipse.microprofile.rest.client.inject.RestClient;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;
import java.util.ArrayList;
import java.util.stream.Collectors;

@Path("/api/notes-conduite")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class NoteConduiteResource {

    @Inject
    CalculNoteConduiteService calculNoteConduiteService;

    @Inject
    @RestClient
    PoulsScolaireService poulsScolaireService;

    /**
     * Recalcule les rangs pour toutes les notes d'une classe pour un trimestre donné
     * Note: Cette méthode est appelée depuis des méthodes @Transactional, donc la transaction est déjà active
     */
    private void recalculerRangPourClasse(Long classeId, String trimestre, Integer annee) {
        // Récupérer toutes les notes de la classe pour ce trimestre
        List<NoteConduite> notes = NoteConduite.find(
            "SELECT n FROM NoteConduite n WHERE n.eleve.classe.id = ?1 AND n.trimestre = ?2 AND n.anneeScolaire = ?3",
            classeId, trimestre, annee
        ).list();
        
        if (notes.isEmpty()) {
            return;
        }
        
        // Trier les notes par note totale décroissante, puis par nom en cas d'égalité
        notes.sort((a, b) -> {
            int compareNote = Double.compare(b.noteTotale, a.noteTotale);
            if (compareNote != 0) {
                return compareNote;
            }
            // En cas d'égalité, trier par nom
            String nomA = (a.eleve != null ? a.eleve.nom + " " + a.eleve.prenom : "");
            String nomB = (b.eleve != null ? b.eleve.nom + " " + b.eleve.prenom : "");
            return nomA.compareTo(nomB);
        });
        
        // Assigner les rangs en gérant les ex-aequo
        int rangActuel = 1;
        for (int i = 0; i < notes.size(); i++) {
            NoteConduite note = notes.get(i);
            if (i > 0) {
                NoteConduite notePrecedente = notes.get(i - 1);
                // Si la note est différente de la précédente, le rang augmente
                if (!note.noteTotale.equals(notePrecedente.noteTotale)) {
                    rangActuel = i + 1;
                }
                // Sinon, c'est un ex-aequo, on garde le même rang
            }
            note.rang = rangActuel;
            // Forcer la persistance de la modification
            note.persist();
        }
    }

    @GET
    public List<NoteConduite> getAll() {
        // Utiliser une requête avec JOIN FETCH pour charger la classe de l'élève
        return NoteConduite.find("SELECT DISTINCT n FROM NoteConduite n LEFT JOIN FETCH n.eleve e LEFT JOIN FETCH e.classe").list();
    }

    @GET
    @Path("/{id}")
    public Response getById(@PathParam("id") Long id) {
        NoteConduite note = NoteConduite.findById(id);
        if (note == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        return Response.ok(note).build();
    }

    @GET
    @Path("/eleve/{eleveId}")
    public List<NoteConduite> getByEleve(@PathParam("eleveId") Long eleveId) {
        return NoteConduite.find("eleve.id", eleveId).list();
    }

    @GET
    @Path("/eleve/{eleveId}/trimestre/{trimestre}/annee/{annee}")
    public Response getByEleveAndTrimestre(
            @PathParam("eleveId") Long eleveId,
            @PathParam("trimestre") String trimestre,
            @PathParam("annee") Integer annee) {
        NoteConduite note = NoteConduite.find(
            "eleve.id = ?1 AND trimestre = ?2 AND anneeScolaire = ?3",
            eleveId, trimestre, annee
        ).firstResult();
        if (note == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        return Response.ok(note).build();
    }

    @POST
    @Path("/calculer")
    @Transactional
    public Response calculerNoteConduite(
            @QueryParam("eleveId") Long eleveId,
            @QueryParam("trimestre") String trimestre,
            @QueryParam("annee") Integer annee) {
        Eleve eleve = Eleve.findById(eleveId);
        if (eleve == null) {
            return Response.status(Response.Status.NOT_FOUND)
                .entity("Élève non trouvé").build();
        }

        // Vérifier si une note existe déjà pour ce trimestre
        NoteConduite noteExistante = NoteConduite.find(
            "eleve.id = ?1 AND trimestre = ?2 AND anneeScolaire = ?3",
            eleveId, trimestre, annee
        ).firstResult();

        if (noteExistante != null) {
            // Mettre à jour la note existante
            NoteConduite noteCalculee = calculNoteConduiteService.calculerNoteConduite(eleve, trimestre, annee);
            noteExistante.pointsAssiduite = noteCalculee.pointsAssiduite;
            noteExistante.pointsTenue = noteCalculee.pointsTenue;
            noteExistante.pointsMoralite = noteCalculee.pointsMoralite;
            noteExistante.pointsDiscipline = noteCalculee.pointsDiscipline;
            noteExistante.noteTotale = noteCalculee.noteTotale;
            noteExistante.appreciation = noteCalculee.appreciation;
            noteExistante.sanctionConseilDiscipline = noteCalculee.sanctionConseilDiscipline;
            noteExistante.dateAttribution = noteCalculee.dateAttribution;
            // Recalculer le rang pour la classe de l'élève
            if (eleve.classe != null) {
                recalculerRangPourClasse(eleve.classe.id, trimestre, annee);
            }
            return Response.ok(noteExistante).build();
        } else {
            // Créer une nouvelle note
            NoteConduite note = calculNoteConduiteService.calculerNoteConduite(eleve, trimestre, annee);
            note.persist();
            // Recalculer le rang pour la classe de l'élève
            if (eleve.classe != null) {
                recalculerRangPourClasse(eleve.classe.id, trimestre, annee);
            }
            return Response.status(Response.Status.CREATED).entity(note).build();
        }
    }

    @POST
    @Path("/calculer/matricule")
    @Transactional
    public Response calculerNoteConduiteParMatricule(
            @QueryParam("matricule") String matricule,
            @QueryParam("trimestre") String trimestre,
            @QueryParam("annee") Integer annee) {
        if (matricule == null || matricule.trim().isEmpty()) {
            return Response.status(Response.Status.BAD_REQUEST)
                .entity("Le matricule est requis").build();
        }
        
        Eleve eleve = Eleve.find("matricule", matricule).firstResult();
        if (eleve == null) {
            return Response.status(Response.Status.NOT_FOUND)
                .entity("Élève non trouvé avec le matricule: " + matricule).build();
        }

        // Vérifier si une note existe déjà pour ce trimestre
        NoteConduite noteExistante = NoteConduite.find(
            "eleve.id = ?1 AND trimestre = ?2 AND anneeScolaire = ?3",
            eleve.id, trimestre, annee
        ).firstResult();

        if (noteExistante != null) {
            // Mettre à jour la note existante
            NoteConduite noteCalculee = calculNoteConduiteService.calculerNoteConduite(eleve, trimestre, annee);
            noteExistante.pointsAssiduite = noteCalculee.pointsAssiduite;
            noteExistante.pointsTenue = noteCalculee.pointsTenue;
            noteExistante.pointsMoralite = noteCalculee.pointsMoralite;
            noteExistante.pointsDiscipline = noteCalculee.pointsDiscipline;
            noteExistante.noteTotale = noteCalculee.noteTotale;
            noteExistante.appreciation = noteCalculee.appreciation;
            noteExistante.sanctionConseilDiscipline = noteCalculee.sanctionConseilDiscipline;
            noteExistante.dateAttribution = noteCalculee.dateAttribution;
            // Recalculer le rang pour la classe de l'élève
            if (eleve.classe != null) {
                recalculerRangPourClasse(eleve.classe.id, trimestre, annee);
            }
            return Response.ok(noteExistante).build();
        } else {
            // Créer une nouvelle note
            NoteConduite note = calculNoteConduiteService.calculerNoteConduite(eleve, trimestre, annee);
            note.persist();
            // Recalculer le rang pour la classe de l'élève
            if (eleve.classe != null) {
                recalculerRangPourClasse(eleve.classe.id, trimestre, annee);
            }
            return Response.status(Response.Status.CREATED).entity(note).build();
        }
    }

    @POST
    @Path("/calculer/classe")
    @Transactional
    public Response calculerNotesPourClasse(
            @QueryParam("classeId") Long classeId,
            @QueryParam("trimestre") String trimestre,
            @QueryParam("annee") Integer annee) {
        if (classeId == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                .entity("L'ID de la classe est requis").build();
        }
        
        List<NoteConduite> notes = calculNoteConduiteService.calculerNotesPourClasse(classeId, trimestre, annee);
        
        // Recharger TOUTES les notes de la classe depuis la base de données pour s'assurer que le rang est bien présent
        // Cela garantit que le rang est calculé uniquement sur les notes existantes de cette classe
        notes = NoteConduite.find(
            "SELECT DISTINCT n FROM NoteConduite n LEFT JOIN FETCH n.eleve e LEFT JOIN FETCH e.classe WHERE n.eleve.classe.id = ?1 AND n.trimestre = ?2 AND n.anneeScolaire = ?3",
            classeId, trimestre, annee
        ).list();
        
        return Response.ok(notes).build();
    }

    @POST
    @Path("/calculer/tous")
    @Transactional
    public Response calculerNotesPourTous(
            @QueryParam("trimestre") String trimestre,
            @QueryParam("annee") Integer annee) {
        List<NoteConduite> notes = calculNoteConduiteService.calculerNotesPourTous(trimestre, annee);
        // Forcer le chargement de la classe pour chaque élève dans les notes retournées
        for (NoteConduite note : notes) {
            if (note.eleve != null && note.eleve.classe != null) {
                // Accéder à la classe pour forcer le chargement (LAZY)
                note.eleve.classe.nom = note.eleve.classe.nom;
            }
        }
        return Response.ok(notes).build();
    }

    @POST
    @Path("/recalculer-rangs")
    @Transactional
    public Response recalculerRangs(
            @QueryParam("classeId") Long classeId,
            @QueryParam("trimestre") String trimestre,
            @QueryParam("annee") Integer annee) {
        if (classeId == null || trimestre == null || annee == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                .entity("Les paramètres classeId, trimestre et annee sont requis").build();
        }
        
        recalculerRangPourClasse(classeId, trimestre, annee);
        
        // Recharger les notes pour retourner les données à jour
        List<NoteConduite> notes = NoteConduite.find(
            "SELECT DISTINCT n FROM NoteConduite n LEFT JOIN FETCH n.eleve e LEFT JOIN FETCH e.classe WHERE n.eleve.classe.id = ?1 AND n.trimestre = ?2 AND n.anneeScolaire = ?3",
            classeId, trimestre, annee
        ).list();
        
        return Response.ok(notes).build();
    }

    @POST
    @Transactional
    public Response create(NoteConduite note) {
        if (note.eleve != null && note.eleve.id != null) {
            Eleve eleve = Eleve.findById(note.eleve.id);
            note.eleve = eleve;
        }
        if (note.attribuePar != null && note.attribuePar.id != null) {
            Utilisateur utilisateur = Utilisateur.findById(note.attribuePar.id);
            note.attribuePar = utilisateur;
        }
        note.persist();
        return Response.status(Response.Status.CREATED).entity(note).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, NoteConduite note) {
        NoteConduite existing = NoteConduite.findById(id);
        if (existing == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        existing.pointsAssiduite = note.pointsAssiduite;
        existing.pointsTenue = note.pointsTenue;
        existing.pointsMoralite = note.pointsMoralite;
        existing.pointsDiscipline = note.pointsDiscipline;
        existing.noteTotale = note.noteTotale;
        existing.appreciation = note.appreciation;
        existing.sanctionConseilDiscipline = note.sanctionConseilDiscipline;
        // Recalculer le rang pour la classe de l'élève si la note totale a changé
        if (existing.eleve != null && existing.eleve.classe != null) {
            recalculerRangPourClasse(existing.eleve.classe.id, existing.trimestre, existing.anneeScolaire);
        }
        return Response.ok(existing).build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        NoteConduite note = NoteConduite.findById(id);
        if (note == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        note.delete();
        return Response.noContent().build();
    }

    @POST
    @Path("/exporter-vers-pouls-scolaire")
    @Transactional
    public Response exporterVersPoulsScolaire(
            @QueryParam("classeId") Long classeId,
            @QueryParam("trimestre") String trimestre,
            @QueryParam("annee") Integer annee,
            @QueryParam("ecoleId") Long ecoleId) {
        try {
            if (classeId == null || trimestre == null || annee == null || ecoleId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Les paramètres classeId, trimestre, annee et ecoleId sont requis").build();
            }

            // Récupérer les notes de conduite pour la classe
            List<NoteConduite> notes = NoteConduite.find(
                "SELECT DISTINCT n FROM NoteConduite n LEFT JOIN FETCH n.eleve e LEFT JOIN FETCH e.classe WHERE n.eleve.classe.id = ?1 AND n.trimestre = ?2 AND n.anneeScolaire = ?3",
                classeId, trimestre, annee
            ).list();

            if (notes.isEmpty()) {
                return Response.status(Response.Status.NOT_FOUND)
                    .entity("Aucune note de conduite trouvée pour cette classe, trimestre et année").build();
            }

            // Charger les périodes pour mapper le libellé vers l'id
            List<PeriodeExterne> periodes = poulsScolaireService.getAllPeriodes();
            PeriodeExterne periodeTrouvee = periodes.stream()
                .filter(p -> p.libelle != null && p.libelle.equals(trimestre))
                .findFirst()
                .orElse(null);

            if (periodeTrouvee == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Période non trouvée: " + trimestre).build();
            }

            // Charger l'année scolaire pour obtenir anneeOuverteCentraleId
            AnneeScolaireExterne anneeScolaire = poulsScolaireService.getAnneeScolaireOuverte(ecoleId);
            if (anneeScolaire == null || anneeScolaire.anneeOuverteCentraleId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Année scolaire non trouvée pour l'école").build();
            }

            // Mapper les notes vers le format d'export
            List<ExportNoteConduiteDto> notesExport = new ArrayList<>();
            for (NoteConduite note : notes) {
                if (note.eleve != null && note.eleve.classe != null && note.eleve.matricule != null) {
                    // Utiliser l'ID externe de la classe si disponible, sinon récupérer depuis l'API
                    Long classeExterneId = note.eleve.classe.classeExterneId;
                    if (classeExterneId == null) {
                        // Si l'ID externe n'est pas stocké, le récupérer depuis l'API
                        List<ClasseExterne> classesExternes = poulsScolaireService.getClassesByEcole(ecoleId);
                        ClasseExterne classeExterne = classesExternes.stream()
                            .filter(c -> c.libelle != null && c.libelle.equals(note.eleve.classe.nom))
                            .findFirst()
                            .orElse(null);
                        if (classeExterne != null) {
                            classeExterneId = classeExterne.id;
                            // Mettre à jour l'ID externe dans la base de données
                            note.eleve.classe.classeExterneId = classeExterneId;
                        } else {
                            System.err.println("Classe externe non trouvée pour: " + note.eleve.classe.nom);
                            continue; // Ignorer cette note si la classe n'est pas trouvée
                        }
                    }

                    ExportNoteConduiteDto dto = new ExportNoteConduiteDto();
                    // Utiliser l'ID de la période sélectionnée
                    dto.periode = periodeTrouvee.id;
                    // Utiliser l'ID de l'année par défaut (anneeOuverteCentraleId)
                    dto.annee = anneeScolaire.anneeOuverteCentraleId;
                    // Utiliser l'ID externe de la classe sélectionnée
                    dto.classe = classeExterneId;
                    dto.matricule = note.eleve.matricule;
                    dto.matiereConduiteId = 12L; // ID fixe pour les notes de conduite
                    // Utiliser la note totale calculée, formatée en entier (sans décimales)
                    Double noteTotale = note.noteTotale != null ? note.noteTotale : 0.0;
                    dto.noteConduite1 = String.valueOf(noteTotale.intValue());
                    notesExport.add(dto);
                }
            }

            if (notesExport.isEmpty()) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Aucune note valide à exporter (vérifiez que les élèves ont un matricule)").build();
            }

            // Exporter vers Pouls Scolaire
            String resultat = poulsScolaireService.exporterNotesConduite(notesExport);

            return Response.ok()
                .entity("Export réussi: " + notesExport.size() + " note(s) exportée(s). Réponse: " + resultat)
                .build();

        } catch (Exception e) {
            System.err.println("Erreur lors de l'export vers Pouls Scolaire: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de l'export: " + e.getMessage()).build();
        }
    }
}

