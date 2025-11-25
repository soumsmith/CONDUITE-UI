package ci.men.gestionconduite.service;

import ci.men.gestionconduite.entity.*;
import ci.men.gestionconduite.repository.IncidentRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.time.LocalDate;
import java.util.List;

@ApplicationScoped
public class CalculNoteConduiteService {

    @Inject
    IncidentRepository incidentRepository;

    /**
     * Calcule la note de conduite selon les règles du guide
     */
    public NoteConduite calculerNoteConduite(Eleve eleve, String trimestre, Integer anneeScolaire) {
        NoteConduite note = new NoteConduite();
        note.eleve = eleve;
        note.trimestre = trimestre;
        note.anneeScolaire = anneeScolaire;
        note.dateAttribution = LocalDate.now();

        // Récupérer tous les incidents du trimestre
        List<Incident> incidents = incidentRepository.findByEleveAndTrimestre(
            eleve.id, trimestre, anneeScolaire
        );

        // Initialiser les points maximums
        double pointsAssiduite = 6.0;
        double pointsTenue = 3.0;
        double pointsMoralite = 4.0;
        double pointsDiscipline = 7.0;

        // Vérifier si l'élève a été sanctionné par le Conseil de Discipline
        boolean sanctionConseilDiscipline = incidents.stream()
            .anyMatch(i -> i.grave != null && i.grave);

        if (sanctionConseilDiscipline) {
            note.sanctionConseilDiscipline = true;
            // Note max 05/20 si sanctionné par le Conseil de Discipline
            note.pointsAssiduite = 0.0;
            note.pointsTenue = 0.0;
            note.pointsMoralite = 0.0;
            note.pointsDiscipline = 5.0;
            note.noteTotale = 5.0;
            note.appreciation = "Blâme conduite";
            return note;
        }

        // Calculer les déductions par critère
        double totalHeuresAbsence = 0.0;
        boolean avertissementTenue = false;
        int nombreRetards = 0;

        for (Incident incident : incidents) {
            TypeIncident type = incident.type;

            switch (type) {
                // Assiduité et ponctualité
                case RETARD:
                    nombreRetards++;
                    break;
                case ABSENCE_INJUSTIFIEE:
                    double heures = incident.heuresAbsence != null ? incident.heuresAbsence : 1.0;
                    totalHeuresAbsence += heures;
                    break;

                // Tenue et présentation
                case TENUE_NON_CONFORME:
                case PROPRETE_INSUFFISANTE:
                    if (incident.avertissementDonne != null && incident.avertissementDonne) {
                        avertissementTenue = true;
                    }
                    break;

                // Moralité et intégrité
                case TRICHERIE:
                    pointsMoralite -= 1.0;
                    break;
                case CONSOMMATION_ALCOOL_TABAC:
                    pointsMoralite -= 1.0;
                    break;
                case FRAUDE:
                case ATTOUCHEMENT_SEXUE:
                case PORT_ARME:
                case VOL:
                case EXTORSION:
                case CONSOMMATION_STUPEFIANTS:
                    // Fautes graves - doivent être gérées par le Conseil de Discipline
                    break;

                // Discipline
                case PERTURBATION_COURS:
                case DESOBEISSANCE:
                case ATROUPEMENT:
                case SORTIE_NON_AUTORISEE:
                case ABSENCE_REPAS:
                case NON_RESPECT_INSTRUCTIONS:
                case NON_RESPECT_REGLEMENT:
                case DEGRADATION_INFRASTRUCTURE:
                case AGGRESSION_VIOLENCE:
                case DESTRUCTION_AUXILIAIRES:
                case SUBTILISATION_AUXILIAIRES:
                    if (incident.avertissementDonne != null && incident.avertissementDonne) {
                        pointsDiscipline -= 1.0;
                    }
                    break;
            }
        }

        // Calculer les points d'assiduité
        // 1h d'absence = -0.5 points, au-delà de 10h = 0 points
        if (totalHeuresAbsence > 10.0) {
            pointsAssiduite = 0.0;
        } else {
            pointsAssiduite -= (totalHeuresAbsence * 0.5);
        }
        
        // Calculer les déductions pour les retards
        // Après 3 retards : -0.5 point par retard supplémentaire
        // Exemple : 4 retards = -0.5 point, 5 retards = -1.0 point, etc.
        if (nombreRetards > 3) {
            double pointsRetards = (nombreRetards - 3) * 0.5;
            pointsAssiduite -= pointsRetards;
        }
        
        if (pointsAssiduite < 0) pointsAssiduite = 0.0;

        // Calculer les points de tenue
        // Après avertissement = -0.5 points
        if (avertissementTenue) {
            pointsTenue -= 0.5;
        }
        if (pointsTenue < 0) pointsTenue = 0.0;

        // S'assurer que les points ne sont pas négatifs
        if (pointsMoralite < 0) pointsMoralite = 0.0;
        if (pointsDiscipline < 0) pointsDiscipline = 0.0;

        // Calculer la note totale
        double noteTotale = pointsAssiduite + pointsTenue + pointsMoralite + pointsDiscipline;

        note.pointsAssiduite = Math.round(pointsAssiduite * 100.0) / 100.0;
        note.pointsTenue = Math.round(pointsTenue * 100.0) / 100.0;
        note.pointsMoralite = Math.round(pointsMoralite * 100.0) / 100.0;
        note.pointsDiscipline = Math.round(pointsDiscipline * 100.0) / 100.0;
        note.noteTotale = Math.round(noteTotale * 100.0) / 100.0;

        // Déterminer l'appréciation
        note.appreciation = determinerAppreciation(noteTotale);

        return note;
    }

    /**
     * Calcule les notes de conduite pour tous les élèves d'une classe
     */
    @Transactional
    public List<NoteConduite> calculerNotesPourClasse(Long classeId, String trimestre, Integer anneeScolaire) {
        List<Eleve> eleves = Eleve.find("classe.id", classeId).list();
        List<NoteConduite> notes = new java.util.ArrayList<>();
        
        // Calculer toutes les notes d'abord
        for (Eleve eleve : eleves) {
            // Vérifier si une note existe déjà pour ce trimestre
            NoteConduite noteExistante = NoteConduite.find(
                "eleve.id = ?1 AND trimestre = ?2 AND anneeScolaire = ?3",
                eleve.id, trimestre, anneeScolaire
            ).firstResult();
            
            if (noteExistante != null) {
                // Mettre à jour la note existante
                NoteConduite noteCalculee = calculerNoteConduite(eleve, trimestre, anneeScolaire);
                noteExistante.pointsAssiduite = noteCalculee.pointsAssiduite;
                noteExistante.pointsTenue = noteCalculee.pointsTenue;
                noteExistante.pointsMoralite = noteCalculee.pointsMoralite;
                noteExistante.pointsDiscipline = noteCalculee.pointsDiscipline;
                noteExistante.noteTotale = noteCalculee.noteTotale;
                noteExistante.appreciation = noteCalculee.appreciation;
                noteExistante.sanctionConseilDiscipline = noteCalculee.sanctionConseilDiscipline;
                noteExistante.dateAttribution = noteCalculee.dateAttribution;
                notes.add(noteExistante);
            } else {
                // Créer une nouvelle note
                NoteConduite note = calculerNoteConduite(eleve, trimestre, anneeScolaire);
                note.persist();
                notes.add(note);
            }
        }
        
        // Recharger toutes les notes existantes de la classe pour ce trimestre
        // Cela garantit que le rang est calculé uniquement sur les notes qui existent réellement
        List<NoteConduite> toutesLesNotes = NoteConduite.find(
            "SELECT n FROM NoteConduite n WHERE n.eleve.classe.id = ?1 AND n.trimestre = ?2 AND n.anneeScolaire = ?3",
            classeId, trimestre, anneeScolaire
        ).list();
        
        // Calculer et assigner les rangs uniquement sur les notes existantes
        calculerRangs(toutesLesNotes);
        
        // Forcer la persistance des modifications (notamment le rang)
        for (NoteConduite note : toutesLesNotes) {
            note.persist();
        }
        
        return notes;
    }

    /**
     * Calcule les notes de conduite pour tous les élèves de l'établissement
     */
    @Transactional
    public List<NoteConduite> calculerNotesPourTous(String trimestre, Integer anneeScolaire) {
        List<Eleve> eleves = Eleve.listAll();
        List<NoteConduite> notes = new java.util.ArrayList<>();
        
        // Calculer toutes les notes d'abord
        for (Eleve eleve : eleves) {
            // Vérifier si une note existe déjà pour ce trimestre
            NoteConduite noteExistante = NoteConduite.find(
                "eleve.id = ?1 AND trimestre = ?2 AND anneeScolaire = ?3",
                eleve.id, trimestre, anneeScolaire
            ).firstResult();
            
            if (noteExistante != null) {
                // Mettre à jour la note existante
                NoteConduite noteCalculee = calculerNoteConduite(eleve, trimestre, anneeScolaire);
                noteExistante.pointsAssiduite = noteCalculee.pointsAssiduite;
                noteExistante.pointsTenue = noteCalculee.pointsTenue;
                noteExistante.pointsMoralite = noteCalculee.pointsMoralite;
                noteExistante.pointsDiscipline = noteCalculee.pointsDiscipline;
                noteExistante.noteTotale = noteCalculee.noteTotale;
                noteExistante.appreciation = noteCalculee.appreciation;
                noteExistante.sanctionConseilDiscipline = noteCalculee.sanctionConseilDiscipline;
                noteExistante.dateAttribution = noteCalculee.dateAttribution;
                notes.add(noteExistante);
            } else {
                // Créer une nouvelle note
                NoteConduite note = calculerNoteConduite(eleve, trimestre, anneeScolaire);
                note.persist();
                notes.add(note);
            }
        }
        
        // Calculer et assigner les rangs par classe
        // Grouper les notes par classe
        java.util.Map<Long, List<NoteConduite>> notesParClasse = new java.util.HashMap<>();
        for (NoteConduite note : notes) {
            if (note.eleve != null && note.eleve.classe != null) {
                Long classeId = note.eleve.classe.id;
                notesParClasse.computeIfAbsent(classeId, k -> new java.util.ArrayList<>()).add(note);
            }
        }
        
        // Pour chaque classe, recharger toutes les notes existantes et calculer les rangs
        for (java.util.Map.Entry<Long, List<NoteConduite>> entry : notesParClasse.entrySet()) {
            Long classeId = entry.getKey();
            // Recharger toutes les notes existantes de la classe pour ce trimestre
            List<NoteConduite> toutesLesNotesClasse = NoteConduite.find(
                "SELECT n FROM NoteConduite n WHERE n.eleve.classe.id = ?1 AND n.trimestre = ?2 AND n.anneeScolaire = ?3",
                classeId, trimestre, anneeScolaire
            ).list();
            
            // Calculer les rangs uniquement sur les notes existantes
            calculerRangs(toutesLesNotesClasse);
            
            // Forcer la persistance des modifications (notamment le rang)
            for (NoteConduite note : toutesLesNotesClasse) {
                note.persist();
            }
        }
        
        return notes;
    }

    /**
     * Calcule et assigne les rangs aux notes d'une classe
     * Les notes doivent être triées par note totale décroissante
     */
    private void calculerRangs(List<NoteConduite> notes) {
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
        }
    }

    /**
     * Détermine l'appréciation selon la note
     */
    private String determinerAppreciation(double note) {
        if (note <= 5.0) {
            return "Blâme conduite";
        } else if (note < 10.0) {
            return "Mauvaise conduite";
        } else if (note >= 10.0 && note <= 12.0) {
            return "Conduite passable";
        } else if (note > 12.0 && note < 16.0) {
            return "Bonne conduite";
        } else {
            return "Très bonne conduite";
        }
    }
}

