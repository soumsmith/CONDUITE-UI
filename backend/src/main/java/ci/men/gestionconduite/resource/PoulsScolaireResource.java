package ci.men.gestionconduite.resource;

import ci.men.gestionconduite.dto.AnneeScolaireExterne;
import ci.men.gestionconduite.dto.ClasseExterne;
import ci.men.gestionconduite.dto.EcoleExterne;
import ci.men.gestionconduite.dto.EleveExterne;
import ci.men.gestionconduite.dto.PeriodeExterne;
import ci.men.gestionconduite.entity.Classe;
import ci.men.gestionconduite.entity.Eleve;
import ci.men.gestionconduite.service.PoulsScolaireService;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.rest.client.inject.RestClient;

import java.util.ArrayList;
import java.util.List;

@Path("/api/pouls-scolaire")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class PoulsScolaireResource {

    @Inject
    @RestClient
    PoulsScolaireService poulsScolaireService;

    @GET
    @Path("/ecoles")
    public Response getAllEcoles() {
        try {
            System.out.println("Tentative de récupération de toutes les écoles depuis: https://api-pro.pouls-scolaire.net/api/connecte/ecole");
            List<EcoleExterne> ecoles = poulsScolaireService.getAllEcoles();
            System.out.println("Type de réponse: " + (ecoles != null ? ecoles.getClass().getName() : "null"));
            System.out.println("Nombre d'écoles récupérées: " + (ecoles != null ? ecoles.size() : 0));
            if (ecoles != null && !ecoles.isEmpty()) {
                System.out.println("Première école: " + ecoles.get(0).ecoleclibelle);
            }
            return Response.ok(ecoles != null ? ecoles : new ArrayList<>()).build();
        } catch (Exception e) {
            System.err.println("Erreur lors de la récupération des écoles: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la récupération des écoles: " + e.getMessage() + "\nDétails: " + e.getClass().getName()).build();
        }
    }

    @GET
    @Path("/classes")
    public Response getClasses(@QueryParam("ecoleId") Long ecoleId) {
        try {
            if (ecoleId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'ID de l'école est requis").build();
            }
            
            System.out.println("Tentative de récupération des classes pour l'école ID: " + ecoleId);
            System.out.println("URL appelée: https://api-pro.pouls-scolaire.net/api/classes/list-all-populate-by-ecole?ecole=" + ecoleId);
            List<ClasseExterne> classes = poulsScolaireService.getClassesByEcole(ecoleId);
            System.out.println("Type de réponse: " + (classes != null ? classes.getClass().getName() : "null"));
            System.out.println("Nombre de classes récupérées: " + (classes != null ? classes.size() : 0));
            if (classes != null && !classes.isEmpty()) {
                System.out.println("Première classe: " + classes.get(0).libelle);
            }
            return Response.ok(classes != null ? classes : new ArrayList<>()).build();
        } catch (Exception e) {
            System.err.println("Erreur lors de la récupération des classes: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la récupération des classes: " + e.getMessage() + "\nDétails: " + e.getClass().getName()).build();
        }
    }

    @POST
    @Path("/synchroniser-classes")
    @Transactional
    public Response synchroniserClasses(@QueryParam("ecoleId") Long ecoleId) {
        try {
            if (ecoleId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'ID de l'école est requis").build();
            }
            
            List<ClasseExterne> classesExternes = poulsScolaireService.getClassesByEcole(ecoleId);
            List<Classe> classesCreees = new ArrayList<>();
            int classesMisesAJour = 0;
            
            for (ClasseExterne classeExterne : classesExternes) {
                // Chercher si la classe existe déjà par son ID externe ou par son libellé
                Classe classeExistante = Classe.find("nom", classeExterne.libelle).firstResult();
                
                if (classeExistante == null) {
                    // Créer une nouvelle classe
                    Classe nouvelleClasse = new Classe();
                    nouvelleClasse.nom = classeExterne.libelle;
                    // Extraire le niveau depuis le libellé (ex: "TLE D" -> niveau = "Terminale")
                    nouvelleClasse.niveau = extraireNiveau(classeExterne.libelle);
                    nouvelleClasse.ecoleId = ecoleId; // Enregistrer l'ID de l'école
                    nouvelleClasse.classeExterneId = classeExterne.id; // Enregistrer l'ID externe de la classe
                    nouvelleClasse.persist();
                    classesCreees.add(nouvelleClasse);
                } else {
                    // Mettre à jour la classe existante
                    classeExistante.nom = classeExterne.libelle;
                    classeExistante.niveau = extraireNiveau(classeExterne.libelle);
                    classeExistante.ecoleId = ecoleId; // Mettre à jour l'ID de l'école
                    classeExistante.classeExterneId = classeExterne.id; // Mettre à jour l'ID externe de la classe
                    classesMisesAJour++;
                }
            }
            
            return Response.ok().entity(new SynchronisationResult(
                classesCreees.size(),
                classesMisesAJour,
                classesCreees
            )).build();
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la synchronisation: " + e.getMessage()).build();
        }
    }

    /**
     * Extrait le niveau depuis le libellé de la classe
     * Ex: "TLE D" -> "Terminale", "1ERE A" -> "1ère"
     */
    private String extraireNiveau(String libelle) {
        if (libelle == null || libelle.isEmpty()) {
            return "Non spécifié";
        }
        
        String libelleUpper = libelle.toUpperCase().trim();
        
        // Détecter les niveaux courants
        if (libelleUpper.startsWith("TLE") || libelleUpper.startsWith("TERMINALE")) {
            return "Terminale";
        } else if (libelleUpper.startsWith("1ERE") || libelleUpper.startsWith("1ÈRE") || libelleUpper.startsWith("PREMIERE")) {
            return "1ère";
        } else if (libelleUpper.startsWith("2NDE") || libelleUpper.startsWith("SECONDE")) {
            return "2nde";
        } else if (libelleUpper.startsWith("3EME") || libelleUpper.startsWith("3ÈME") || libelleUpper.startsWith("TROISIEME")) {
            return "3ème";
        } else if (libelleUpper.startsWith("4EME") || libelleUpper.startsWith("4ÈME") || libelleUpper.startsWith("QUATRIEME")) {
            return "4ème";
        } else if (libelleUpper.startsWith("5EME") || libelleUpper.startsWith("5ÈME") || libelleUpper.startsWith("CINQUIEME")) {
            return "5ème";
        } else if (libelleUpper.startsWith("6EME") || libelleUpper.startsWith("6ÈME") || libelleUpper.startsWith("SIXIEME")) {
            return "6ème";
        }
        
        // Si aucun niveau n'est détecté, retourner le libellé tel quel
        return libelle;
    }

    @GET
    @Path("/annee-scolaire")
    public Response getAnneeScolaireOuverte(@QueryParam("ecoleId") Long ecoleId) {
        try {
            if (ecoleId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'ID de l'école est requis").build();
            }
            
            System.out.println("=== DÉBUT RÉCUPÉRATION ANNÉE SCOLAIRE ===");
            System.out.println("École ID: " + ecoleId);
            System.out.println("URL appelée: https://api-pro.pouls-scolaire.net/api/annee/list-ouverte-to-ecole-dto?ecole=" + ecoleId);
            
            try {
                AnneeScolaireExterne annee = poulsScolaireService.getAnneeScolaireOuverte(ecoleId);
                System.out.println("Type de réponse: " + (annee != null ? annee.getClass().getName() : "null"));
                
                if (annee != null) {
                    System.out.println("Année scolaire récupérée:");
                    System.out.println("  - ecoleId: " + annee.ecoleId);
                    System.out.println("  - ecolelibelle: " + annee.ecolelibelle);
                    System.out.println("  - anneeOuverteCentraleId: " + annee.anneeOuverteCentraleId);
                    if (annee.anneeEcoleList != null && !annee.anneeEcoleList.isEmpty()) {
                        System.out.println("  - Nombre d'années: " + annee.anneeEcoleList.size());
                        for (AnneeScolaireExterne.AnneeEcole ae : annee.anneeEcoleList) {
                            System.out.println("    * anneeId: " + ae.anneeId + ", libelle: " + ae.anneeLibelle + ", statut: " + ae.statut);
                        }
                    }
                    
                    // S'assurer qu'on a au moins un ID
                    if (annee.anneeOuverteCentraleId == null) {
                        System.err.println("ATTENTION: Aucun ID d'année scolaire centrale trouvé dans la réponse");
                        return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                            .entity("La réponse de l'API ne contient pas d'ID d'année scolaire centrale valide").build();
                    }
                } else {
                    System.err.println("ATTENTION: La réponse de l'API est null");
                    return Response.status(Response.Status.NOT_FOUND)
                        .entity("Aucune année scolaire ouverte trouvée pour cette école").build();
                }
                
                System.out.println("=== FIN RÉCUPÉRATION ANNÉE SCOLAIRE ===");
                return Response.ok(annee).build();
            } catch (jakarta.ws.rs.ProcessingException pe) {
                System.err.println("Erreur de traitement de la réponse: " + pe.getMessage());
                pe.printStackTrace();
                Throwable cause = pe.getCause();
                if (cause != null) {
                    System.err.println("Cause: " + cause.getMessage());
                    cause.printStackTrace();
                }
                return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity("Erreur lors du traitement de la réponse de l'API externe: " + pe.getMessage() + 
                            (cause != null ? " (Cause: " + cause.getMessage() + ")" : "")).build();
            }
        } catch (Exception e) {
            System.err.println("=== ERREUR LORS DE LA RÉCUPÉRATION DE L'ANNÉE SCOLAIRE ===");
            System.err.println("Message: " + e.getMessage());
            System.err.println("Type: " + e.getClass().getName());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la récupération de l'année scolaire: " + e.getMessage() + 
                        " (Type: " + e.getClass().getName() + ")").build();
        }
    }

    @GET
    @Path("/eleves")
    public Response getEleves(@QueryParam("ecoleId") Long ecoleId, @QueryParam("anneeId") Long anneeId) {
        try {
            if (ecoleId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'ID de l'école est requis").build();
            }
            if (anneeId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'ID de l'année scolaire est requis").build();
            }
            
            System.out.println("=== DÉBUT RÉCUPÉRATION DES ÉLÈVES ===");
            System.out.println("École ID: " + ecoleId);
            System.out.println("Année ID: " + anneeId);
            System.out.println("URL appelée: https://api-pro.pouls-scolaire.net/api/inscriptions/list-eleve-classe/" + ecoleId + "/" + anneeId);
            
            List<EleveExterne> eleves = poulsScolaireService.getElevesByEcoleAndAnnee(ecoleId, anneeId);
            System.out.println("Type de réponse: " + (eleves != null ? eleves.getClass().getName() : "null"));
            System.out.println("Nombre d'élèves récupérés: " + (eleves != null ? eleves.size() : 0));
            if (eleves != null && !eleves.isEmpty()) {
                EleveExterne premier = eleves.get(0);
                System.out.println("Premier élève: " + premier.getNom() + " " + premier.getPrenom() + " (" + premier.getMatricule() + ")");
            }
            System.out.println("=== FIN RÉCUPÉRATION DES ÉLÈVES ===");
            return Response.ok(eleves != null ? eleves : new ArrayList<>()).build();
        } catch (Exception e) {
            System.err.println("Erreur lors de la récupération des élèves: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la récupération des élèves: " + e.getMessage()).build();
        }
    }

    @POST
    @Path("/synchroniser-eleves")
    @Transactional
    public Response synchroniserEleves(@QueryParam("ecoleId") Long ecoleId, @QueryParam("anneeId") Long anneeId) {
        try {
            if (ecoleId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'ID de l'école est requis").build();
            }
            if (anneeId == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("L'ID de l'année scolaire est requis").build();
            }
            
            System.out.println("Synchronisation des élèves pour l'école ID: " + ecoleId + " et l'année ID: " + anneeId);
            List<EleveExterne> elevesExternes = poulsScolaireService.getElevesByEcoleAndAnnee(ecoleId, anneeId);
            
            if (elevesExternes == null) {
                return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity("Impossible de récupérer les élèves depuis l'API externe. La réponse est null.").build();
            }
            
            System.out.println("Nombre d'élèves à synchroniser: " + elevesExternes.size());
            List<Eleve> elevesCrees = new ArrayList<>();
            int elevesMisesAJour = 0;
            
            int elevesErrones = 0;
            StringBuilder erreursDetails = new StringBuilder();
            
            for (EleveExterne eleveExterne : elevesExternes) {
                try {
                    // Utiliser les méthodes helper pour obtenir les valeurs
                    String matricule = eleveExterne.getMatricule();
                    String nom = eleveExterne.getNom();
                    String prenom = eleveExterne.getPrenom();
                    String dateNaissance = eleveExterne.getDateNaissance();
                    String classeLibelle = eleveExterne.getClasseLibelle();
                    
                    // Vérifier que les données minimales sont présentes
                    if ((matricule == null || matricule.isEmpty()) && (nom == null || nom.isEmpty())) {
                        elevesErrones++;
                        erreursDetails.append("Élève ignoré: matricule et nom manquants. ");
                        continue;
                    }
                    
                    // Chercher si l'élève existe déjà par son matricule
                    Eleve eleveExistant = null;
                    if (matricule != null && !matricule.isEmpty()) {
                        eleveExistant = Eleve.find("matricule", matricule).firstResult();
                    }
                    
                    // Trouver ou créer la classe
                    Classe classe = null;
                    if (classeLibelle != null && !classeLibelle.isEmpty()) {
                        classe = Classe.find("nom", classeLibelle).firstResult();
                        if (classe == null) {
                            try {
                                // Créer la classe si elle n'existe pas
                                classe = new Classe();
                                classe.nom = classeLibelle;
                                classe.niveau = extraireNiveau(classeLibelle);
                                classe.ecoleId = ecoleId; // Assigner l'ID de l'école
                                classe.persist();
                                System.out.println("Classe créée: " + classeLibelle);
                            } catch (Exception e) {
                                System.err.println("Erreur lors de la création de la classe " + classeLibelle + ": " + e.getMessage());
                                elevesErrones++;
                                erreursDetails.append("Erreur création classe ").append(classeLibelle).append(": ").append(e.getMessage()).append(". ");
                                continue;
                            }
                        }
                    }
                
                    if (eleveExistant == null) {
                        // Créer un nouvel élève
                        Eleve nouvelEleve = new Eleve();
                        nouvelEleve.nom = nom != null ? nom : "";
                        nouvelEleve.prenom = prenom != null ? prenom : "";
                        nouvelEleve.matricule = matricule != null ? matricule : "";
                        nouvelEleve.ecoleId = ecoleId; // Enregistrer l'ID de l'école
                        if (dateNaissance != null && !dateNaissance.isEmpty() && dateNaissance.length() >= 10) {
                            try {
                                // Format attendu: "2014-02-06"
                                nouvelEleve.dateNaissance = LocalDate.parse(dateNaissance.substring(0, 10));
                            } catch (Exception e) {
                                System.out.println("Erreur lors du parsing de la date: " + dateNaissance + " - " + e.getMessage());
                            }
                        }
                        if (classe != null) {
                            nouvelEleve.classe = classe;
                        }
                        nouvelEleve.persist();
                        elevesCrees.add(nouvelEleve);
                    } else {
                        // Mettre à jour l'élève existant
                        eleveExistant.nom = nom != null ? nom : eleveExistant.nom;
                        eleveExistant.prenom = prenom != null ? prenom : eleveExistant.prenom;
                        eleveExistant.ecoleId = ecoleId; // Mettre à jour l'ID de l'école
                        if (dateNaissance != null && !dateNaissance.isEmpty() && dateNaissance.length() >= 10) {
                            try {
                                eleveExistant.dateNaissance = LocalDate.parse(dateNaissance.substring(0, 10));
                            } catch (Exception e) {
                                System.out.println("Erreur lors du parsing de la date: " + dateNaissance + " - " + e.getMessage());
                            }
                        }
                        if (classe != null) {
                            eleveExistant.classe = classe;
                        }
                        elevesMisesAJour++;
                    }
                } catch (Exception e) {
                    elevesErrones++;
                    String eleveInfo = "Matricule: " + (eleveExterne.getMatricule() != null ? eleveExterne.getMatricule() : "N/A");
                    erreursDetails.append("Erreur pour ").append(eleveInfo).append(": ").append(e.getMessage()).append(". ");
                    System.err.println("Erreur lors du traitement de l'élève " + eleveInfo + ": " + e.getMessage());
                    e.printStackTrace();
                }
            }
            
            // Afficher un résumé des erreurs si nécessaire
            if (elevesErrones > 0) {
                System.err.println("Nombre d'élèves en erreur: " + elevesErrones);
                System.err.println("Détails: " + erreursDetails.toString());
            }
            
            return Response.ok().entity(new SynchronisationElevesResult(
                elevesCrees.size(),
                elevesMisesAJour,
                elevesCrees
            )).build();
        } catch (IllegalArgumentException e) {
            e.printStackTrace();
            return Response.status(Response.Status.BAD_REQUEST)
                .entity("Paramètre invalide: " + e.getMessage()).build();
        } catch (jakarta.persistence.PersistenceException e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur de base de données lors de la synchronisation: " + e.getMessage()).build();
        } catch (Exception e) {
            e.printStackTrace();
            String errorDetails = "Erreur lors de la synchronisation des élèves: " + e.getMessage();
            if (e.getCause() != null) {
                errorDetails += "\nCause: " + e.getCause().getMessage();
            }
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity(errorDetails).build();
        }
    }

    // Classe interne pour le résultat de synchronisation des élèves
    public static class SynchronisationElevesResult {
        public int elevesCrees;
        public int elevesMisesAJour;
        public List<Eleve> eleves;

        public SynchronisationElevesResult(int elevesCrees, int elevesMisesAJour, List<Eleve> eleves) {
            this.elevesCrees = elevesCrees;
            this.elevesMisesAJour = elevesMisesAJour;
            this.eleves = eleves;
        }
    }

    // Classe interne pour le résultat de synchronisation
    public static class SynchronisationResult {
        public int classesCreees;
        public int classesMisesAJour;
        public List<Classe> classes;

        public SynchronisationResult(int classesCreees, int classesMisesAJour, List<Classe> classes) {
            this.classesCreees = classesCreees;
            this.classesMisesAJour = classesMisesAJour;
            this.classes = classes;
        }
    }

    @GET
    @Path("/periodes")
    public Response getAllPeriodes() {
        try {
            List<PeriodeExterne> periodes = poulsScolaireService.getAllPeriodes();
            return Response.ok(periodes != null ? periodes : new ArrayList<>()).build();
        } catch (Exception e) {
            System.err.println("Erreur lors de la récupération des périodes: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Erreur lors de la récupération des périodes: " + e.getMessage()).build();
        }
    }
}

