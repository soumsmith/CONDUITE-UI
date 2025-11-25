import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { incidentService, eleveService, classeService, poulsScolaireService } from '../services/api'
import SearchableSelect from './SearchableSelect'
import { getEcoleId, setEcoleId } from '../utils/session'

const TYPE_INCIDENTS = {
  RETARD: 'Retard',
  ABSENCE_INJUSTIFIEE: 'Absence injustifiée',
  TENUE_NON_CONFORME: 'Tenue non conforme',
  PROPRETE_INSUFFISANTE: 'Propreté insuffisante',
  FRAUDE: 'Fraude',
  TRICHERIE: 'Tricherie',
  VOL: 'Vol',
  EXTORSION: 'Extorsion',
  ATTOUCHEMENT_SEXUE: 'Attouchement/Sexe',
  PORT_ARME: 'Port d\'arme',
  CONSOMMATION_ALCOOL_TABAC: 'Consommation alcool/tabac',
  CONSOMMATION_STUPEFIANTS: 'Consommation stupéfiants',
  NON_RESPECT_INSTRUCTIONS: 'Non-respect des instructions',
  NON_RESPECT_REGLEMENT: 'Non-respect du règlement',
  ATROUPEMENT: 'Attroupement',
  SORTIE_NON_AUTORISEE: 'Sortie non autorisée',
  ABSENCE_REPAS: 'Absence aux repas',
  PERTURBATION_COURS: 'Perturbation des cours',
  DESOBEISSANCE: 'Désobéissance',
  DEGRADATION_INFRASTRUCTURE: 'Dégradation infrastructure',
  AGGRESSION_VIOLENCE: 'Agression/Violence',
  DESTRUCTION_AUXILIAIRES: 'Destruction auxiliaires',
  SUBTILISATION_AUXILIAIRES: 'Subtilisation auxiliaires',
}

const Incidents = () => {
  const [searchParams] = useSearchParams()
  const [incidents, setIncidents] = useState([])
  const [eleves, setEleves] = useState([])
  const [elevesExternes, setElevesExternes] = useState([])
  const [elevesFiltres, setElevesFiltres] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingElevesExternes, setLoadingElevesExternes] = useState(false)
  const [synchronizing, setSynchronizing] = useState(false)
  const [synchronizingClasses, setSynchronizingClasses] = useState(false)
  const [loadingClassesExternes, setLoadingClassesExternes] = useState(false)
  const [classesExternes, setClassesExternes] = useState([])
  const [ecoles, setEcoles] = useState([])
  const [ecoleSelectionnee, setEcoleSelectionnee] = useState(null)
  const [classeSelectionnee, setClasseSelectionnee] = useState(null)
  const [classes, setClasses] = useState([])
  const [anneeScolaire, setAnneeScolaire] = useState(null)
  const [triEleves, setTriEleves] = useState('matricule') // 'matricule' ou 'classe'
  const [rechercheEleve, setRechercheEleve] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingIncident, setEditingIncident] = useState(null)
  const [ecoleForm, setEcoleForm] = useState(null)
  const [classeForm, setClasseForm] = useState(null)
  const [classesForm, setClassesForm] = useState([])
  const [formData, setFormData] = useState({
    eleve: { id: null },
    type: '',
    dateHeure: new Date().toISOString().slice(0, 16),
    description: '',
    avertissementDonne: false,
    grave: false,
    heuresAbsence: null,
  })

  useEffect(() => {
    loadData()
    loadEcoles()
  }, [])

  // Réagir aux changements de searchParams (navigation entre menus)
  useEffect(() => {
    const ecoleId = getEcoleId(searchParams)
    if (ecoleId && ecoles.length > 0) {
      const ecole = ecoles.find(e => e.ecoleid === ecoleId)
      if (ecole && (!ecoleSelectionnee || ecoleSelectionnee.ecoleid !== ecoleId)) {
        handleEcoleChange(ecoleId)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, ecoles])

  const loadEcoles = async () => {
    try {
      const res = await poulsScolaireService.getAllEcoles()
      const ecolesArray = Array.isArray(res.data) ? res.data : []
      setEcoles(ecolesArray)
      
      // Récupérer l'identifiant d'école depuis l'URL ou la session
      const ecoleId = getEcoleId(searchParams)
      if (ecoleId) {
        // Attendre que les écoles soient chargées avant de chercher
        const ecole = ecolesArray.find(e => e.ecoleid === ecoleId)
        if (ecole) {
          await handleEcoleChange(ecoleId)
        } else {
          console.warn(`École avec l'ID ${ecoleId} non trouvée dans la liste des écoles disponibles`)
        }
      } else if (ecolesArray.length > 0) {
        // Si pas d'ID dans l'URL mais qu'il y a des écoles, vérifier la session
        // (getEcoleId a déjà vérifié la session, donc si on arrive ici, il n'y a pas d'ID)
        console.log('Aucun identifiant d\'école trouvé dans l\'URL ou la session')
      }
    } catch (error) {
      console.error('Erreur lors du chargement des écoles:', error)
    }
  }

  const handleEcoleChange = async (ecoleId) => {
    if (!ecoleId) {
      setEcoleSelectionnee(null)
      setClasseSelectionnee(null)
      setAnneeScolaire(null)
      setElevesExternes([])
      setElevesFiltres([])
      setClasses([])
      setClassesExternes([])
      return
    }

    const ecole = ecoles.find(e => e.ecoleid === ecoleId)
    if (!ecole) {
      console.warn(`École avec l'ID ${ecoleId} non trouvée`)
      return
    }
    
    setEcoleSelectionnee(ecole)
    setEcoleId(ecoleId) // Sauvegarder dans la session
    setClasseSelectionnee(null) // Réinitialiser la classe quand l'école change
    
    // Charger les classes synchronisées pour cette école
    await loadClasses(ecoleId)
    
    // Charger les classes externes disponibles
    await chargerClassesExternes(ecoleId)
    
    // Charger l'année scolaire
    try {
      const anneeRes = await poulsScolaireService.getAnneeScolaire(ecoleId)
      if (anneeRes.data?.anneeOuverteCentraleId) {
        setAnneeScolaire(anneeRes.data)
        await chargerElevesExternes(ecoleId, anneeRes.data.anneeOuverteCentraleId)
      }
    } catch (error) {
      console.error('Erreur lors du chargement de l\'année scolaire:', error)
      alert('Erreur lors du chargement de l\'année scolaire: ' + (error.response?.data?.message || error.message))
    }
  }

  const loadClasses = async (ecoleId) => {
    try {
      const res = await classeService.getAll(ecoleId)
      let classesArray = []
      if (res.data) {
        if (Array.isArray(res.data)) {
          classesArray = res.data
        } else if (res.data.data && Array.isArray(res.data.data)) {
          classesArray = res.data.data
        }
      }
      // Filtrer par école
      classesArray = classesArray.filter(classe => 
        classe.ecoleId == null || classe.ecoleId === ecoleId
      )
      setClasses(classesArray)
    } catch (error) {
      console.error('Erreur lors du chargement des classes:', error)
      setClasses([])
    }
  }

  const chargerClassesExternes = async (ecoleId) => {
    try {
      setLoadingClassesExternes(true)
      const res = await poulsScolaireService.getClasses(ecoleId)
      const classesArray = Array.isArray(res.data) ? res.data : []
      setClassesExternes(classesArray)
    } catch (error) {
      console.error('Erreur lors du chargement des classes externes:', error)
      setClassesExternes([])
    } finally {
      setLoadingClassesExternes(false)
    }
  }

  const handleSynchroniserClasses = async () => {
    if (!ecoleSelectionnee?.ecoleid) {
      alert('Veuillez sélectionner une école')
      return
    }

    if (classesExternes.length === 0) {
      alert('Aucune classe disponible pour cette école')
      return
    }

    if (!window.confirm(`Voulez-vous synchroniser les classes depuis Pouls Scolaire ?\n\nÉcole: ${ecoleSelectionnee.ecoleclibelle}\nClasses disponibles: ${classesExternes.length}`)) {
      return
    }

    try {
      setSynchronizingClasses(true)
      const response = await poulsScolaireService.synchroniserClasses(ecoleSelectionnee.ecoleid)
      const result = response.data
      alert(`Synchronisation réussie !\n\nClasses créées: ${result.classesCreees || 0}\nClasses mises à jour: ${result.classesMisesAJour || 0}`)
      // Recharger les classes synchronisées
      await loadClasses(ecoleSelectionnee.ecoleid)
    } catch (error) {
      console.error('Erreur lors de la synchronisation des classes:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors de la synchronisation'
      alert('Erreur lors de la synchronisation des classes: ' + errorMessage)
    } finally {
      setSynchronizingClasses(false)
    }
  }

  const chargerElevesExternes = async (ecoleId, anneeId) => {
    try {
      setLoadingElevesExternes(true)
      const res = await poulsScolaireService.getEleves(ecoleId, anneeId)
      const elevesArray = Array.isArray(res.data) ? res.data : []
      console.log('Élèves externes chargés:', elevesArray.length)
      setElevesExternes(elevesArray)
      appliquerFiltresEtTri(elevesArray, triEleves, rechercheEleve)
    } catch (error) {
      console.error('Erreur lors du chargement des élèves:', error)
      setElevesExternes([])
      setElevesFiltres([])
      alert('Erreur lors du chargement des élèves: ' + (error.response?.data?.message || error.message))
    } finally {
      setLoadingElevesExternes(false)
    }
  }

  const getClasseLibelle = (eleve) => {
    // Support des deux formats : nouveau format API (brancheLibelle) et ancien format
    if (eleve.brancheLibelle) return eleve.brancheLibelle
    if (eleve.classeLibelle) return eleve.classeLibelle
    if (eleve.classe?.libelle) return eleve.classe.libelle
    if (eleve.classe?.nom) return eleve.classe.nom
    return ''
  }

  const getMatricule = (eleve) => {
    return eleve.matriculeEleve || eleve.matricule || ''
  }

  const getNom = (eleve) => {
    return eleve.nomEleve || eleve.nom || ''
  }

  const getPrenom = (eleve) => {
    return eleve.prenomEleve || eleve.prenom || ''
  }

  const appliquerFiltresEtTri = (elevesList, tri, recherche) => {
    let filtres = [...elevesList]
    
    // Appliquer la recherche
    if (recherche && recherche.trim() !== '') {
      const terme = recherche.toLowerCase()
      filtres = filtres.filter(eleve => {
        const classeLibelle = getClasseLibelle(eleve)
        const matricule = getMatricule(eleve)
        const nom = getNom(eleve)
        const prenom = getPrenom(eleve)
        return matricule?.toLowerCase().includes(terme) ||
               nom?.toLowerCase().includes(terme) ||
               prenom?.toLowerCase().includes(terme) ||
               classeLibelle?.toLowerCase().includes(terme)
      })
    }
    
    // Appliquer le tri
    filtres.sort((a, b) => {
      if (tri === 'matricule') {
        const matriculeA = getMatricule(a) || ''
        const matriculeB = getMatricule(b) || ''
        return matriculeA.localeCompare(matriculeB)
      } else if (tri === 'classe') {
        const classeA = getClasseLibelle(a) || ''
        const classeB = getClasseLibelle(b) || ''
        if (classeA !== classeB) {
          return classeA.localeCompare(classeB)
        }
        const nomA = getNom(a) || ''
        const nomB = getNom(b) || ''
        return nomA.localeCompare(nomB)
      }
      return 0
    })
    
    setElevesFiltres(filtres)
  }

  const handleTriChange = (nouveauTri) => {
    setTriEleves(nouveauTri)
    appliquerFiltresEtTri(elevesExternes, nouveauTri, rechercheEleve)
  }

  const handleRechercheEleveChange = (terme) => {
    setRechercheEleve(terme)
    appliquerFiltresEtTri(elevesExternes, triEleves, terme)
  }

  const handleSynchroniserEleves = async () => {
    if (!ecoleSelectionnee?.ecoleid || !anneeScolaire?.anneeOuverteCentraleId) {
      alert('Veuillez sélectionner une école et une année scolaire')
      return
    }

    if (!window.confirm(`Voulez-vous synchroniser les élèves depuis Pouls Scolaire ?\n\nÉcole: ${ecoleSelectionnee.ecoleclibelle}\nÉlèves disponibles: ${elevesExternes.length}`)) {
      return
    }

    try {
      setSynchronizing(true)
      const response = await poulsScolaireService.synchroniserEleves(
        ecoleSelectionnee.ecoleid,
        anneeScolaire.anneeOuverteCentraleId
      )
      const result = response.data
      alert(`Synchronisation réussie !\n\nÉlèves créés: ${result.elevesCrees || 0}\nÉlèves mis à jour: ${result.elevesMisesAJour || 0}`)
      // Recharger les élèves pour la classe sélectionnée
      if (classeSelectionnee && ecoleSelectionnee) {
        await loadEleves(ecoleSelectionnee.ecoleid, classeSelectionnee.id)
      }
      await loadData()
    } catch (error) {
      console.error('Erreur lors de la synchronisation:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors de la synchronisation'
      alert('Erreur lors de la synchronisation: ' + errorMessage)
    } finally {
      setSynchronizing(false)
    }
  }

  const loadData = async () => {
    try {
      const [incidentsRes] = await Promise.all([
        incidentService.getAll(),
      ])
      // S'assurer que les données sont des tableaux
      setIncidents(Array.isArray(incidentsRes.data) ? incidentsRes.data : [])
      // Ne pas charger tous les élèves et classes ici, ils seront chargés selon la sélection
    } catch (error) {
      console.error('Erreur lors du chargement:', error)
      // En cas d'erreur, initialiser avec des tableaux vides
      setIncidents([])
      alert('Erreur lors du chargement des données: ' + (error.response?.data?.message || error.message))
    } finally {
      setLoading(false)
    }
  }

  // Filtrer les incidents selon l'école et la classe sélectionnées
  const incidentsFiltres = useMemo(() => {
    // Par défaut, ne rien afficher si aucune école n'est sélectionnée
    if (!ecoleSelectionnee) {
      return []
    }
    
    let filtres = [...incidents]
    
    console.log('Filtrage des incidents:', {
      totalIncidents: incidents.length,
      ecoleSelectionnee: ecoleSelectionnee?.ecoleid,
      classeSelectionnee: classeSelectionnee?.id,
      incidents: incidents.slice(0, 5).map(i => ({
        id: i.id,
        eleveId: i.eleve?.id,
        eleveEcoleId: i.eleve?.ecoleId,
        eleveClasseId: i.eleve?.classe?.id,
        eleveNom: i.eleve?.nom,
        elevePrenom: i.eleve?.prenom,
        eleveMatricule: i.eleve?.matricule,
        classeNom: i.eleve?.classe?.nom
      }))
    })
    
    // Filtrer par école
    filtres = filtres.filter(incident => {
      const eleveEcoleId = incident.eleve?.ecoleId
      // Si l'élève n'a pas d'ecoleId (données anciennes), l'exclure quand une école est sélectionnée
      if (eleveEcoleId == null || eleveEcoleId === undefined) {
        return false
      }
      // Comparer en convertissant en nombres pour éviter les problèmes de type
      return Number(eleveEcoleId) === Number(ecoleSelectionnee.ecoleid)
    })
    
    // Si une classe est sélectionnée, filtrer aussi par classe
    if (classeSelectionnee) {
      filtres = filtres.filter(incident => {
        const eleveClasseId = incident.eleve?.classe?.id
        if (eleveClasseId == null || eleveClasseId === undefined) {
          return false
        }
        // Comparer en convertissant en nombres pour éviter les problèmes de type
        return Number(eleveClasseId) === Number(classeSelectionnee.id)
      })
    }
    
    console.log('Incidents filtrés:', filtres.length, 'sur', incidents.length)
    return filtres
  }, [incidents, ecoleSelectionnee, classeSelectionnee])

  // Filtrer les classes selon l'école sélectionnée
  const classesFiltrees = useMemo(() => {
    if (!ecoleSelectionnee) return []
    return classes.filter(classe => 
      classe.ecoleId == null || classe.ecoleId === ecoleSelectionnee.ecoleid
    )
  }, [classes, ecoleSelectionnee])

  const handleClasseChange = async (classeId) => {
    if (!classeId) {
      setClasseSelectionnee(null)
      return
    }
    const classe = classesFiltrees.find(c => c.id === parseInt(classeId))
    setClasseSelectionnee(classe || null)
    
    // Charger les élèves pour cette classe après sélection
    if (classe && ecoleSelectionnee) {
      await loadEleves(ecoleSelectionnee.ecoleid, classe.id)
    }
  }

  const loadEleves = async (ecoleId, classeId) => {
    try {
      const res = await eleveService.getAll(ecoleId)
      let elevesArray = []
      if (res.data) {
        elevesArray = Array.isArray(res.data) ? res.data : []
      }
      // Filtrer par école et classe
      elevesArray = elevesArray.filter(eleve => {
        const matchEcole = eleve.ecoleId == null || eleve.ecoleId === ecoleId
        const matchClasse = classeId ? eleve.classe?.id === classeId : true
        return matchEcole && matchClasse
      })
      setEleves(elevesArray)
    } catch (error) {
      console.error('Erreur lors du chargement des élèves:', error)
      setEleves([])
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // S'assurer que eleve est un objet avec un id
      const eleveId = formData.eleve?.id || (typeof formData.eleve === 'number' ? formData.eleve : null)
      
      if (!eleveId) {
        alert('Veuillez sélectionner un élève')
        return
      }

      const dataToSend = {
        eleve: { id: eleveId },
        type: formData.type,
        dateHeure: formData.dateHeure,
        description: formData.description || null,
        avertissementDonne: formData.avertissementDonne || false,
        grave: formData.grave || false,
        heuresAbsence: formData.heuresAbsence ? parseFloat(formData.heuresAbsence) : null,
      }
      
      console.log('Données envoyées:', dataToSend)
      
      if (editingIncident) {
        await incidentService.update(editingIncident.id, dataToSend)
      } else {
        await incidentService.create(dataToSend)
      }
      // Recharger les données après création/modification
      await loadData()
      // Si une école et une classe sont sélectionnées, recharger aussi les élèves pour vérifier
      if (ecoleSelectionnee && classeSelectionnee) {
        await loadEleves(ecoleSelectionnee.ecoleid, classeSelectionnee.id)
      }
      resetForm()
      alert(editingIncident ? 'Incident modifié avec succès !' : 'Incident enregistré avec succès !')
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error)
      console.error('Détails de l\'erreur:', error.response?.data)
      const errorMessage = error.response?.data?.message || 
                          (typeof error.response?.data === 'string' ? error.response.data : JSON.stringify(error.response?.data)) ||
                          error.message || 
                          'Erreur lors de la sauvegarde'
      alert('Erreur lors de la sauvegarde: ' + errorMessage)
    }
  }

  const handleEdit = async (incident) => {
    try {
      // Charger les informations complètes de l'incident depuis l'API
      const response = await incidentService.getById(incident.id)
      const incidentComplet = response.data
      
      setEditingIncident(incidentComplet)
      
      // Pré-remplir le formulaire avec les données de l'incident
      if (incidentComplet) {
        const dateHeure = incidentComplet.dateHeure ? new Date(incidentComplet.dateHeure) : new Date()
        const dateStr = dateHeure.toISOString().slice(0, 10)
        const timeStr = dateHeure.toTimeString().slice(0, 5)
        
        // Pré-remplir l'école et la classe si l'élève a ces informations
        if (incidentComplet.eleve) {
          // Si l'élève a un ecoleId, trouver l'école correspondante
          if (incidentComplet.eleve.ecoleId) {
            const ecole = ecoles.find(e => e.ecoleid === incidentComplet.eleve.ecoleId)
            if (ecole) {
              setEcoleForm(ecole)
              // Charger les classes pour cette école
              try {
                const res = await classeService.getAll(ecole.ecoleid)
                const classesArray = Array.isArray(res.data) ? res.data : []
                setClassesForm(classesArray)
                
                // Si l'élève a une classe, la pré-sélectionner
                if (incidentComplet.eleve.classe && incidentComplet.eleve.classe.id) {
                  const classe = classesArray.find(c => c.id === incidentComplet.eleve.classe.id)
                  if (classe) {
                    setClasseForm(classe)
                    // Charger les élèves pour cette classe
                    await loadElevesForm(ecole.ecoleid, classe.id)
                  }
                }
              } catch (error) {
                console.error('Erreur lors du chargement des classes:', error)
              }
            }
          }
          
          // S'assurer que l'élève est ajouté à la liste des élèves si nécessaire
          const eleveExiste = eleves.find(e => e.id === incidentComplet.eleve.id)
          if (!eleveExiste && incidentComplet.eleve.matricule) {
            // Ajouter l'élève à la liste des élèves pour qu'il soit disponible dans le SearchableSelect
            setEleves(prev => {
              const existe = prev.find(e => e.id === incidentComplet.eleve.id)
              if (!existe) {
                return [...prev, incidentComplet.eleve]
              }
              return prev
            })
          }
        }
        
        setFormData({
          eleve: incidentComplet.eleve ? { id: incidentComplet.eleve.id } : { id: null },
          type: incidentComplet.type || '',
          dateHeure: `${dateStr}T${timeStr}`,
          description: incidentComplet.description || '',
          avertissementDonne: incidentComplet.avertissementDonne || false,
          grave: incidentComplet.grave || false,
          heuresAbsence: incidentComplet.heuresAbsence || null,
        })
      }
      
      setShowForm(true)
    } catch (error) {
      console.error('Erreur lors du chargement de l\'incident:', error)
      alert('Erreur lors du chargement de l\'incident: ' + (error.response?.data?.message || error.message))
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet incident ?')) {
      try {
        await incidentService.delete(id)
        loadData()
      } catch (error) {
        console.error('Erreur lors de la suppression:', error)
        alert('Erreur lors de la suppression')
      }
    }
  }

  const resetForm = () => {
    setFormData({
      eleve: { id: null },
      type: '',
      dateHeure: new Date().toISOString().slice(0, 16),
      description: '',
      avertissementDonne: false,
      grave: false,
      heuresAbsence: null,
    })
    setEcoleForm(null)
    setClasseForm(null)
    setClassesForm([])
    setEditingIncident(null)
    setShowForm(false)
  }

  // Initialiser l'école du formulaire avec l'école de la session
  useEffect(() => {
    if (showForm && ecoleSelectionnee && !ecoleForm) {
      setEcoleForm(ecoleSelectionnee)
      // Charger les classes pour cette école
      const loadClassesForForm = async () => {
        try {
          const res = await classeService.getAll(ecoleSelectionnee.ecoleid)
          const classesArray = Array.isArray(res.data) ? res.data : []
          setClassesForm(classesArray)
        } catch (error) {
          console.error('Erreur lors du chargement des classes:', error)
          setClassesForm([])
        }
      }
      loadClassesForForm()
    }
  }, [showForm, ecoleSelectionnee])

  // Charger les élèves pour le formulaire quand une classe est sélectionnée
  const loadElevesForm = async (ecoleId, classeId) => {
    try {
      const res = await eleveService.getAll(ecoleId)
      let elevesArray = []
      if (res.data) {
        elevesArray = Array.isArray(res.data) ? res.data : []
      }
      // Filtrer par école et classe
      elevesArray = elevesArray.filter(eleve => {
        const matchEcole = eleve.ecoleId == null || eleve.ecoleId === ecoleId
        const matchClasse = classeId ? eleve.classe?.id === classeId : true
        return matchEcole && matchClasse
      })
      // Mettre à jour la liste des élèves avec ceux de la classe sélectionnée
      setEleves(prev => {
        // Combiner les élèves existants avec les nouveaux, en évitant les doublons
        const elevesExistants = prev.filter(e => 
          !elevesArray.some(nouveau => nouveau.id === e.id)
        )
        return [...elevesExistants, ...elevesArray]
      })
    } catch (error) {
      console.error('Erreur lors du chargement des élèves:', error)
    }
  }

  // Filtrer les élèves selon l'école et la classe sélectionnées dans le formulaire
  const elevesFiltresForm = useMemo(() => {
    if (!ecoleSelectionnee) return eleves
    
    let filtres = eleves.filter(e => {
      // Vérifier si l'élève appartient à l'école sélectionnée
      if (e.ecoleId && e.ecoleId !== ecoleSelectionnee.ecoleid) {
        return false
      }
      // Si une classe est sélectionnée, filtrer aussi par classe
      if (classeForm && e.classe?.id !== classeForm.id) {
        return false
      }
      return true
    })
    
    return filtres
  }, [eleves, ecoleSelectionnee, classeForm])

  // Fonction pour calculer les points retranchés selon le barème
  const calculerPointsRetranches = () => {
    if (!formData.type) return null

    const type = formData.type
    const avertissementDonne = formData.avertissementDonne
    const grave = formData.grave
    const heuresAbsence = formData.heuresAbsence ? parseFloat(formData.heuresAbsence) : null

    // Si faute grave (Conseil de Discipline), note max 05/20
    if (grave) {
      return {
        message: 'Faute grave (Conseil de Discipline)',
        impact: 'Note de conduite maximale : 05/20',
        pointsRetranches: null,
        categorie: 'grave'
      }
    }

    // Assiduité et ponctualité (6 points max)
    if (type === 'ABSENCE_INJUSTIFIEE') {
      if (heuresAbsence !== null && heuresAbsence > 0) {
        if (heuresAbsence > 10) {
          return {
            message: 'Absence injustifiée',
            impact: `Plus de 10 heures d'absence : 0 point sur 6`,
            pointsRetranches: 6.0,
            categorie: 'Assiduité'
          }
        } else {
          const pointsRetranches = heuresAbsence * 0.5
          return {
            message: 'Absence injustifiée',
            impact: `${heuresAbsence}h d'absence : ${pointsRetranches.toFixed(1)} point(s) retranché(s) sur 6`,
            pointsRetranches: pointsRetranches,
            categorie: 'Assiduité'
          }
        }
      }
      return {
        message: 'Absence injustifiée',
        impact: 'Veuillez renseigner le nombre d\'heures d\'absence',
        pointsRetranches: null,
        categorie: 'Assiduité'
      }
    }

    // Tenue et présentation (3 points max)
    if (type === 'TENUE_NON_CONFORME' || type === 'PROPRETE_INSUFFISANTE') {
      if (avertissementDonne) {
        return {
          message: 'Tenue/Propreté',
          impact: 'Avertissement donné : 0.5 point retranché sur 3',
          pointsRetranches: 0.5,
          categorie: 'Tenue'
        }
      }
      return {
        message: 'Tenue/Propreté',
        impact: 'Aucun point retranché (avertissement non donné)',
        pointsRetranches: 0,
        categorie: 'Tenue'
      }
    }

    // Moralité et intégrité (4 points max)
    if (type === 'TRICHERIE' || type === 'CONSOMMATION_ALCOOL_TABAC') {
      return {
        message: 'Moralité',
        impact: '1.0 point retranché sur 4',
        pointsRetranches: 1.0,
        categorie: 'Moralité'
      }
    }

    // Fautes graves de moralité (doivent être gérées par le Conseil de Discipline)
    if (['FRAUDE', 'ATTOUCHEMENT_SEXUE', 'PORT_ARME', 'VOL', 'EXTORSION', 'CONSOMMATION_STUPEFIANTS'].includes(type)) {
      return {
        message: 'Faute grave de moralité',
        impact: 'Doit être gérée par le Conseil de Discipline (cocher "Faute grave")',
        pointsRetranches: null,
        categorie: 'Moralité'
      }
    }

    // Discipline (7 points max)
    if (['PERTURBATION_COURS', 'DESOBEISSANCE', 'ATROUPEMENT', 'SORTIE_NON_AUTORISEE', 
         'ABSENCE_REPAS', 'NON_RESPECT_INSTRUCTIONS', 'NON_RESPECT_REGLEMENT', 
         'DEGRADATION_INFRASTRUCTURE', 'AGGRESSION_VIOLENCE', 'DESTRUCTION_AUXILIAIRES', 
         'SUBTILISATION_AUXILIAIRES'].includes(type)) {
      if (avertissementDonne) {
        return {
          message: 'Discipline',
          impact: 'Avertissement donné : 1.0 point retranché sur 7',
          pointsRetranches: 1.0,
          categorie: 'Discipline'
        }
      }
      return {
        message: 'Discipline',
        impact: 'Aucun point retranché (avertissement non donné)',
        pointsRetranches: 0,
        categorie: 'Discipline'
      }
    }

    // Retard : après 3 retards, -0.5 point par retard supplémentaire
    if (type === 'RETARD') {
      return {
        message: 'Retard',
        impact: 'Les 3 premiers retards ne retranchent pas de points. À partir du 4ème retard : -0.5 point par retard supplémentaire sur 6',
        pointsRetranches: null, // Calculé en fonction du nombre total de retards
        categorie: 'Assiduité'
      }
    }

    return null
  }

  // Fonction pour calculer les points retranchés pour un incident dans le tableau
  const calculerPointsRetranchesPourIncident = (incident) => {
    if (!incident || !incident.type) return null

    const type = incident.type
    const avertissementDonne = incident.avertissementDonne
    const grave = incident.grave
    const heuresAbsence = incident.heuresAbsence ? parseFloat(incident.heuresAbsence) : null

    // Si faute grave (Conseil de Discipline), note max 05/20
    if (grave) {
      return {
        pointsRetranches: 'Faute grave',
        categorie: 'grave',
        description: 'Note max: 05/20'
      }
    }

    // Assiduité et ponctualité (6 points max)
    if (type === 'ABSENCE_INJUSTIFIEE') {
      if (heuresAbsence !== null && heuresAbsence > 0) {
        if (heuresAbsence > 10) {
          return {
            pointsRetranches: 6.0,
            categorie: 'Assiduité',
            description: '0 point sur 6'
          }
        } else {
          const pointsRetranches = heuresAbsence * 0.5
          return {
            pointsRetranches: pointsRetranches,
            categorie: 'Assiduité',
            description: `${heuresAbsence}h`
          }
        }
      }
      return {
        pointsRetranches: '-',
        categorie: 'Assiduité',
        description: 'Heures non renseignées'
      }
    }

    // Tenue et présentation (3 points max)
    if (type === 'TENUE_NON_CONFORME' || type === 'PROPRETE_INSUFFISANTE') {
      if (avertissementDonne) {
        return {
          pointsRetranches: 0.5,
          categorie: 'Tenue',
          description: 'Avec avertissement'
        }
      }
      return {
        pointsRetranches: 0,
        categorie: 'Tenue',
        description: 'Sans avertissement'
      }
    }

    // Moralité et intégrité (4 points max)
    if (type === 'TRICHERIE' || type === 'CONSOMMATION_ALCOOL_TABAC') {
      return {
        pointsRetranches: 1.0,
        categorie: 'Moralité',
        description: ''
      }
    }

    // Fautes graves de moralité (doivent être gérées par le Conseil de Discipline)
    if (['FRAUDE', 'ATTOUCHEMENT_SEXUE', 'PORT_ARME', 'VOL', 'EXTORSION', 'CONSOMMATION_STUPEFIANTS'].includes(type)) {
      return {
        pointsRetranches: 'Conseil',
        categorie: 'Moralité',
        description: 'Doit être géré par le Conseil'
      }
    }

    // Discipline (7 points max)
    if (['PERTURBATION_COURS', 'DESOBEISSANCE', 'ATROUPEMENT', 'SORTIE_NON_AUTORISEE', 
         'ABSENCE_REPAS', 'NON_RESPECT_INSTRUCTIONS', 'NON_RESPECT_REGLEMENT', 
         'DEGRADATION_INFRASTRUCTURE', 'AGGRESSION_VIOLENCE', 'DESTRUCTION_AUXILIAIRES', 
         'SUBTILISATION_AUXILIAIRES'].includes(type)) {
      if (avertissementDonne) {
        return {
          pointsRetranches: 1.0,
          categorie: 'Discipline',
          description: 'Avec avertissement'
        }
      }
      return {
        pointsRetranches: 0,
        categorie: 'Discipline',
        description: 'Sans avertissement'
      }
    }

    // Retard : variable selon le nombre total de retards
    if (type === 'RETARD') {
      return {
        pointsRetranches: 'Variable',
        categorie: 'Assiduité',
        description: 'Selon nombre total'
      }
    }

    return {
      pointsRetranches: '-',
      categorie: '',
      description: ''
    }
  }

  if (loading) return <div>Chargement...</div>

  // Combiner les élèves locaux et externes pour le formulaire
  const elevesDisponibles = elevesFiltres.length > 0 ? elevesFiltres : eleves

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <h2>Gestion des Incidents</h2>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Annuler' : 'Enregistrer un incident'}
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h3>{editingIncident ? 'Modifier' : 'Enregistrer'} un incident</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>École *</label>
              {ecoleSelectionnee ? (
                <div style={{ padding: '8px', backgroundColor: '#e7f3ff', border: '1px solid #2196F3', borderRadius: '4px' }}>
                  {ecoleSelectionnee.ecoleclibelle} ({ecoleSelectionnee.ecolecode})
                </div>
              ) : (
                <div style={{ padding: '8px', backgroundColor: '#fff3cd', border: '1px solid #ffc107', borderRadius: '4px', color: '#856404' }}>
                  Aucune école sélectionnée. L'identifiant de l'école doit être fourni dans l'URL (paramètre ecoleId).
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Classe *</label>
              <SearchableSelect
                options={classesForm.map((classe) => ({
                  id: classe.id,
                  value: classe.id,
                  label: `${classe.nom} - ${classe.niveau || ''}`,
                  nom: classe.nom,
                  niveau: classe.niveau,
                }))}
                value={classeForm?.id || ''}
                onChange={async (classeId) => {
                  const classe = classesForm.find(c => c.id === parseInt(classeId))
                  setClasseForm(classe || null)
                  // Réinitialiser la sélection d'élève quand la classe change
                  setFormData({ ...formData, eleve: { id: null } })
                  
                  // Charger les élèves pour cette classe après sélection
                  if (classe && ecoleForm) {
                    await loadElevesForm(ecoleForm.ecoleid, classe.id)
                  }
                }}
                placeholder={ecoleForm ? "Sélectionner une classe..." : "Sélectionnez d'abord une école"}
                getOptionLabel={(option) => option.label}
                getOptionValue={(option) => option.value}
                searchFields={['nom', 'niveau']}
                displayFormat={(option) => option.label}
                disabled={!ecoleForm}
                required
              />
            </div>
            <div className="form-group">
              <label>Élève *</label>
              {(() => {
                // Préparer les options pour le SearchableSelect
                // Filtrer d'abord les élèves selon l'école et la classe sélectionnées dans le formulaire
                const elevesPourForm = ecoleSelectionnee ? elevesFiltresForm : eleves
                
                // On combine les élèves locaux avec les élèves externes filtrés
                // Mais on n'utilise que les IDs locaux pour éviter les erreurs
                const optionsLocales = Array.isArray(elevesPourForm) ? elevesPourForm.map((eleve) => ({
                  id: eleve.id,
                  value: String(eleve.id),
                  label: `${eleve.matricule} - ${eleve.nom} ${eleve.prenom} (${eleve.classe?.nom || ''})`,
                  eleve: eleve,
                  matricule: eleve.matricule,
                  nom: eleve.nom,
                  prenom: eleve.prenom,
                  classeLibelle: eleve.classe?.nom,
                  isLocal: true,
                })) : []

                // Ajouter les élèves externes qui correspondent à des élèves locaux
                // ou qui peuvent être utilisés pour la recherche (mais on n'utilise que les IDs locaux)
                const optionsExternes = elevesFiltres.length > 0 
                  ? elevesFiltres
                      .map((eleve) => {
                        const matricule = getMatricule(eleve)
                        const eleveLocal = eleves.find(e => e.matricule === matricule)
                        // Ne garder que si l'élève existe localement
                        if (eleveLocal) {
                          const classeLibelle = getClasseLibelle(eleve)
                          const nom = getNom(eleve)
                          const prenom = getPrenom(eleve)
                          return {
                            id: eleveLocal.id,
                            value: String(eleveLocal.id),
                            label: `${matricule} - ${nom} ${prenom}${classeLibelle ? ` (${classeLibelle})` : ''}`,
                            eleve: eleveLocal,
                            matricule: matricule,
                            nom: nom,
                            prenom: prenom,
                            classeLibelle: classeLibelle,
                            isLocal: true,
                          }
                        }
                        return null
                      })
                      .filter(opt => opt !== null)
                  : []

                // Combiner et dédupliquer par ID
                let allOptions = [...optionsLocales, ...optionsExternes]
                
                // Si on est en mode édition et que l'élève de l'incident n'est pas dans les options, l'ajouter
                if (editingIncident && editingIncident.eleve && editingIncident.eleve.id) {
                  const eleveIncident = editingIncident.eleve
                  const eleveExiste = allOptions.some(opt => opt.id === eleveIncident.id)
                  if (!eleveExiste && eleveIncident.matricule) {
                    // Ajouter l'élève de l'incident aux options
                    allOptions.push({
                      id: eleveIncident.id,
                      value: String(eleveIncident.id),
                      label: `${eleveIncident.matricule} - ${eleveIncident.nom || ''} ${eleveIncident.prenom || ''}${eleveIncident.classe?.nom ? ` (${eleveIncident.classe.nom})` : ''}`,
                      eleve: eleveIncident,
                      matricule: eleveIncident.matricule,
                      nom: eleveIncident.nom || '',
                      prenom: eleveIncident.prenom || '',
                      classeLibelle: eleveIncident.classe?.nom || '',
                      isLocal: true,
                    })
                  }
                }
                
                const uniqueOptions = allOptions.filter((opt, index, self) => 
                  index === self.findIndex(o => o.id === opt.id)
                )

                const options = uniqueOptions.length > 0 ? uniqueOptions : optionsLocales

                return (
                  <>
                    <SearchableSelect
                      options={options}
                      value={formData.eleve?.id ? String(formData.eleve.id) : ''}
                      onChange={(eleveId) => {
                        if (eleveId) {
                          const eleveIdNum = parseInt(eleveId)
                          // Vérifier que l'élève existe dans la liste locale
                          const eleveLocal = eleves.find(e => e.id === eleveIdNum)
                          if (!eleveLocal) {
                            alert('Cet élève n\'est pas encore synchronisé dans la base locale. Veuillez d\'abord synchroniser les élèves depuis Pouls Scolaire.')
                            setFormData({ ...formData, eleve: { id: null } })
                            return
                          }
                          setFormData({ ...formData, eleve: { id: eleveIdNum } })
                        } else {
                          setFormData({ ...formData, eleve: { id: null } })
                        }
                      }}
                      placeholder="Rechercher un élève par matricule, nom, prénom ou classe..."
                      getOptionLabel={(option) => option.label}
                      getOptionValue={(option) => option.value}
                      searchFields={['matricule', 'nom', 'prenom', 'classeLibelle']}
                      displayFormat={(option) => option.label}
                      disabled={loading || loadingElevesExternes}
                      required
                    />
                    {elevesFiltres.length > 0 && (
                      <div style={{ marginTop: '5px', fontSize: '12px', color: '#666' }}>
                        {elevesFiltres.length} élève(s) disponible(s) depuis Pouls Scolaire
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
            <div className="form-group">
              <label>Type d'incident *</label>
              <select
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="">Sélectionner un type</option>
                {Object.entries(TYPE_INCIDENTS).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value}
                  </option>
                ))}
              </select>
              {formData.type && (() => {
                const pointsInfo = calculerPointsRetranches()
                if (pointsInfo) {
                  return (
                    <div style={{
                      marginTop: '10px',
                      padding: '10px',
                      backgroundColor: pointsInfo.categorie === 'grave' ? '#fff3cd' : '#e7f3ff',
                      border: `1px solid ${pointsInfo.categorie === 'grave' ? '#ffc107' : '#2196F3'}`,
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px', color: pointsInfo.categorie === 'grave' ? '#856404' : '#0d47a1' }}>
                        Barème - {pointsInfo.categorie}
                      </div>
                      <div style={{ color: pointsInfo.categorie === 'grave' ? '#856404' : '#1565c0' }}>
                        {pointsInfo.impact}
                      </div>
                      {pointsInfo.pointsRetranches !== null && pointsInfo.pointsRetranches > 0 && (
                        <div style={{ marginTop: '5px', fontSize: '12px', color: '#d32f2f', fontWeight: 'bold' }}>
                          Points retranchés : {pointsInfo.pointsRetranches.toFixed(1)}
                        </div>
                      )}
                    </div>
                  )
                }
                return null
              })()}
            </div>
            <div className="form-group">
              <label>Date et heure *</label>
              <input
                type="datetime-local"
                required
                value={formData.dateHeure}
                onChange={(e) => setFormData({ ...formData, dateHeure: e.target.value })}
              />
            </div>
            {formData.type === 'ABSENCE_INJUSTIFIEE' && (
              <div className="form-group">
                <label>Nombre d'heures d'absence</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={formData.heuresAbsence || ''}
                  onChange={(e) => setFormData({ ...formData, heuresAbsence: e.target.value })}
                />
              </div>
            )}
            <div className="form-group">
              <label>Description</label>
              <textarea
                rows="3"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={formData.avertissementDonne}
                  onChange={(e) => setFormData({ ...formData, avertissementDonne: e.target.checked })}
                />
                Avertissement donné
              </label>
            </div>
            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={formData.grave}
                  onChange={(e) => setFormData({ ...formData, grave: e.target.checked })}
                />
                Faute grave (Conseil de Discipline)
              </label>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn btn-primary">
                {editingIncident ? 'Modifier' : 'Enregistrer'}
              </button>
              <button type="button" className="btn" onClick={resetForm}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Section de filtrage par classe */}
      <div className="card" style={{ marginBottom: '20px', padding: '15px' }}>
        <h4 style={{ marginBottom: '15px' }}>Filtres d'affichage</h4>
        {ecoleSelectionnee && (
          <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#e7f3ff', border: '1px solid #2196F3', borderRadius: '4px' }}>
            <strong>École :</strong> {ecoleSelectionnee.ecoleclibelle} ({ecoleSelectionnee.ecolecode})
          </div>
        )}
        <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Classe *
            </label>
            <SearchableSelect
              options={classesFiltrees.map((classe) => ({
                id: classe.id,
                value: classe.id,
                label: `${classe.nom} - ${classe.niveau || ''}`,
                nom: classe.nom,
                niveau: classe.niveau,
              }))}
              value={classeSelectionnee?.id || ''}
              onChange={handleClasseChange}
              placeholder={ecoleSelectionnee ? "Sélectionner une classe..." : "Sélectionnez d'abord une école"}
              getOptionLabel={(option) => option.label}
              getOptionValue={(option) => option.value}
              searchFields={['nom', 'niveau']}
              displayFormat={(option) => option.label}
              disabled={!ecoleSelectionnee}
            />
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <div style={{ padding: '8px', color: '#666' }}>
              {incidentsFiltres.length} incident(s) affiché(s)
            </div>
          </div>
        </div>

        {/* Message de synchronisation si nécessaire */}
        {ecoleSelectionnee && (
          <>
            {classes.length === 0 && classesExternes.length > 0 && (
              <div style={{ 
                marginTop: '15px', 
                padding: '15px', 
                backgroundColor: '#fff3cd', 
                border: '1px solid #ffc107',
                borderRadius: '4px'
              }}>
                <div style={{ marginBottom: '10px' }}>
                  <strong style={{ color: '#856404' }}>
                    Aucune classe synchronisée pour cette école
                  </strong>
                </div>
                <p style={{ color: '#856404', marginBottom: '10px' }}>
                  Pour afficher les classes et les élèves, vous devez d'abord synchroniser les classes depuis l'API externe Pouls Scolaire.
                </p>
                <p style={{ color: '#856404', marginBottom: '15px' }}>
                  <strong>{classesExternes.length} classe(s)</strong> disponible(s) pour synchronisation.
                </p>
                <button 
                  className="btn btn-success" 
                  onClick={handleSynchroniserClasses}
                  disabled={synchronizingClasses || loadingClassesExternes}
                  style={{ fontSize: '14px', padding: '8px 16px' }}
                >
                  {synchronizingClasses ? 'Synchronisation en cours...' : 'Synchroniser les classes maintenant'}
                </button>
              </div>
            )}
            {classes.length === 0 && !loadingClassesExternes && classesExternes.length === 0 && (
              <div style={{ 
                marginTop: '15px', 
                padding: '15px', 
                backgroundColor: '#f8d7da', 
                border: '1px solid #f5c6cb',
                borderRadius: '4px',
                color: '#721c24'
              }}>
                <strong>Aucune classe disponible</strong> pour cette école dans l'API externe.
              </div>
            )}
          </>
        )}
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Date/Heure</th>
              <th>Matricule</th>
              <th>Élève</th>
              <th>Type</th>
              <th>Points retranchés</th>
              <th>Description</th>
              <th>Avertissement</th>
              <th>Grave</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(incidentsFiltres) && incidentsFiltres.length > 0 ? (
              incidentsFiltres.map((incident) => {
                const pointsInfo = calculerPointsRetranchesPourIncident(incident)
                return (
                  <tr key={incident.id}>
                    <td>{new Date(incident.dateHeure).toLocaleString('fr-FR')}</td>
                    <td>{incident.eleve?.matricule || '-'}</td>
                    <td>{incident.eleve?.nom} {incident.eleve?.prenom}</td>
                    <td>{TYPE_INCIDENTS[incident.type] || incident.type}</td>
                    <td>
                      {pointsInfo ? (
                        <div>
                          <div style={{ 
                            fontWeight: 'bold', 
                            color: typeof pointsInfo.pointsRetranches === 'number' && pointsInfo.pointsRetranches > 0 
                              ? '#d32f2f' 
                              : pointsInfo.pointsRetranches === 'Faute grave' || pointsInfo.pointsRetranches === 'Conseil'
                              ? '#f57c00'
                              : '#666'
                          }}>
                            {typeof pointsInfo.pointsRetranches === 'number' 
                              ? pointsInfo.pointsRetranches.toFixed(1) + ' pt'
                              : pointsInfo.pointsRetranches}
                          </div>
                          {pointsInfo.description && (
                            <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                              {pointsInfo.description}
                            </div>
                          )}
                          {pointsInfo.categorie && pointsInfo.categorie !== 'grave' && (
                            <div style={{ fontSize: '10px', color: '#999', fontStyle: 'italic' }}>
                              {pointsInfo.categorie}
                            </div>
                          )}
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>{incident.description || '-'}</td>
                    <td>{incident.avertissementDonne ? 'Oui' : 'Non'}</td>
                    <td>
                      {incident.grave ? (
                        <span className="badge badge-danger">Oui</span>
                      ) : (
                        <span className="badge badge-success">Non</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn-primary"
                        style={{ marginRight: '5px' }}
                        onClick={() => handleEdit(incident)}
                      >
                        Modifier
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDelete(incident.id)}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '20px' }}>
                  {ecoleSelectionnee 
                    ? (classeSelectionnee 
                        ? 'Aucun incident enregistré pour cette classe.'
                        : 'Aucun incident enregistré pour cette école. Sélectionnez une classe pour affiner la recherche.')
                    : 'Veuillez sélectionner une école pour afficher les incidents.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Incidents

