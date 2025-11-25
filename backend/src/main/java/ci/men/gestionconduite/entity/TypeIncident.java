package ci.men.gestionconduite.entity;

public enum TypeIncident {
    // Assiduité et ponctualité (6 points)
    RETARD,
    ABSENCE_INJUSTIFIEE,

    // Tenue et présentation (3 points)
    TENUE_NON_CONFORME,
    PROPRETE_INSUFFISANTE,

    // Moralité et intégrité (4 points)
    FRAUDE,
    TRICHERIE,
    VOL,
    EXTORSION,
    ATTOUCHEMENT_SEXUE,
    PORT_ARME,
    CONSOMMATION_ALCOOL_TABAC,
    CONSOMMATION_STUPEFIANTS,

    // Discipline (7 points)
    NON_RESPECT_INSTRUCTIONS,
    NON_RESPECT_REGLEMENT,
    ATROUPEMENT,
    SORTIE_NON_AUTORISEE,
    ABSENCE_REPAS, // Pour internes
    PERTURBATION_COURS,
    DESOBEISSANCE,
    DEGRADATION_INFRASTRUCTURE,
    AGGRESSION_VIOLENCE,
    DESTRUCTION_AUXILIAIRES,
    SUBTILISATION_AUXILIAIRES
}

