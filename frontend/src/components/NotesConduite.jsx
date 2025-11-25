import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { noteConduiteService, eleveService, classeService, poulsScolaireService } from '../services/api'
import SearchableSelect from './SearchableSelect'
import { getEcoleId, setEcoleId } from '../utils/session'

const NotesConduite = () => {
  const [searchParams] = useSearchParams()
  const [notes, setNotes] = useState([])
  const [eleves, setEleves] = useState([])
  const [classes, setClasses] = useState([])
  const [ecoles, setEcoles] = useState([])
  const [ecoleSelectionnee, setEcoleSelectionnee] = useState(null)
  const [classeSelectionnee, setClasseSelectionnee] = useState(null)
  const [loading, setLoading] = useState(true)
  const [calculating, setCalculating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [calculForm, setCalculForm] = useState(false)
  const [calculGroupeForm, setCalculGroupeForm] = useState(false)
  const [modeCalcul, setModeCalcul] = useState('id') // 'id' ou 'matricule'
  const [matriculeRecherche, setMatriculeRecherche] = useState('')
  const [showStats, setShowStats] = useState(true)
  const [rechercheMatricule, setRechercheMatricule] = useState('')
  const [periodes, setPeriodes] = useState([])
  const [anneeScolaire, setAnneeScolaire] = useState(null)
  const [showPreviewExport, setShowPreviewExport] = useState(false)
  const [previewData, setPreviewData] = useState(null)
  const [statsFilter, setStatsFilter] = useState({
    trimestre: 'T1',
    anneeScolaire: new Date().getFullYear(),
  })
  const [formData, setFormData] = useState({
    eleve: { id: null },
    classeId: null,
    trimestre: 'T1',
    anneeScolaire: new Date().getFullYear(),
  })

  useEffect(() => {
    loadData()
    loadEcoles()
    loadPeriodes()
  }, [])

  // Réagir aux changements de searchParams (navigation entre menus)
  useEffect(() => {
    const ecoleId = getEcoleId(searchParams)
    if (ecoleId && ecoles.length > 0) {
      const ecole = ecoles.find(e => e.ecoleid === ecoleId)
      if (ecole && (!ecoleSelectionnee || ecoleSelectionnee.ecoleid !== ecoleId)) {
        setEcoleSelectionnee(ecole)
        setEcoleId(ecoleId)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, ecoles])

  useEffect(() => {
    if (ecoleSelectionnee) {
      loadAnneeScolaire(ecoleSelectionnee.ecoleid)
    } else {
      setAnneeScolaire(null)
    }
  }, [ecoleSelectionnee])

  const loadEcoles = async () => {
    try {
      const res = await poulsScolaireService.getAllEcoles()
      const ecolesArray = Array.isArray(res.data) ? res.data : []
      setEcoles(ecolesArray)
      
      // Récupérer l'identifiant d'école depuis l'URL ou la session
      const ecoleId = getEcoleId(searchParams)
      if (ecoleId) {
        const ecole = ecolesArray.find(e => e.ecoleid === ecoleId)
        if (ecole) {
          setEcoleSelectionnee(ecole)
          setEcoleId(ecoleId) // Sauvegarder dans la session
        } else {
          console.warn(`École avec l'ID ${ecoleId} non trouvée dans la liste des écoles disponibles`)
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement des écoles:', error)
      setEcoles([])
    }
  }

  const loadPeriodes = async () => {
    try {
      const res = await poulsScolaireService.getAllPeriodes()
      const periodesArray = Array.isArray(res.data) ? res.data : []
      // Filtrer uniquement les périodes trimestrielles
      const periodesTrimestrielles = periodesArray.filter(p => 
        p.periodicite && p.periodicite.libelle === 'Trimestrielle'
      )
      setPeriodes(periodesTrimestrielles)
      // Définir la première période comme valeur par défaut
      if (periodesTrimestrielles.length > 0) {
        const premierePeriode = periodesTrimestrielles[0]
        const libellePeriode = premierePeriode.libelle || 'T1'
        setFormData(prev => ({
          ...prev,
          trimestre: libellePeriode
        }))
        // Mettre à jour aussi statsFilter pour qu'il corresponde au libellé de la période
        setStatsFilter(prev => ({
          ...prev,
          trimestre: libellePeriode
        }))
      }
    } catch (error) {
      console.error('Erreur lors du chargement des périodes:', error)
      setPeriodes([])
    }
  }

  const loadAnneeScolaire = async (ecoleId) => {
    try {
      const res = await poulsScolaireService.getAnneeScolaire(ecoleId)
      if (res.data) {
        setAnneeScolaire(res.data)
        // Extraire l'année depuis anneeLibelle si disponible
        if (res.data.anneeEcoleList && res.data.anneeEcoleList.length > 0) {
          const anneeLibelle = res.data.anneeEcoleList[0].anneeLibelle
          if (anneeLibelle) {
            // Extraire l'année (ex: "2024-2025" -> 2024)
            const anneeMatch = anneeLibelle.match(/(\d{4})/)
            if (anneeMatch) {
              const annee = parseInt(anneeMatch[1])
              setFormData(prev => ({
                ...prev,
                anneeScolaire: annee
              }))
              setStatsFilter(prev => ({
                ...prev,
                anneeScolaire: annee
              }))
            } else {
              // Si pas de format attendu, utiliser l'année actuelle
              const annee = new Date().getFullYear()
              setFormData(prev => ({
                ...prev,
                anneeScolaire: annee
              }))
              setStatsFilter(prev => ({
                ...prev,
                anneeScolaire: annee
              }))
            }
          }
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement de l\'année scolaire:', error)
      setAnneeScolaire(null)
    }
  }

  const loadData = async () => {
    try {
      const [notesRes, elevesRes, classesRes] = await Promise.all([
        noteConduiteService.getAll(),
        eleveService.getAll(),
        classeService.getAll(),
      ])
      // S'assurer que les données sont des tableaux
      setNotes(Array.isArray(notesRes.data) ? notesRes.data : [])
      setEleves(Array.isArray(elevesRes.data) ? elevesRes.data : [])
      setClasses(Array.isArray(classesRes.data) ? classesRes.data : [])
    } catch (error) {
      console.error('Erreur lors du chargement:', error)
      // En cas d'erreur, initialiser avec des tableaux vides
      setNotes([])
      setEleves([])
      setClasses([])
      alert('Erreur lors du chargement des données: ' + (error.response?.data?.message || error.message))
    } finally {
      setLoading(false)
    }
  }

  const handleCalculer = async (e) => {
    e.preventDefault()
    try {
      setCalculating(true)
      
      if (modeCalcul === 'matricule') {
        if (!matriculeRecherche || matriculeRecherche.trim() === '') {
          alert('Veuillez saisir un matricule')
          return
        }
        await noteConduiteService.calculerParMatricule(
          matriculeRecherche.trim(),
          formData.trimestre,
          formData.anneeScolaire
        )
      } else {
        if (!formData.eleve?.id) {
          alert('Veuillez sélectionner un élève')
          return
        }
        await noteConduiteService.calculer(
          formData.eleve.id,
          formData.trimestre,
          formData.anneeScolaire
        )
      }
      
      alert('Note de conduite calculée avec succès !')
      await loadData()
      setCalculForm(false)
      setMatriculeRecherche('')
    } catch (error) {
      console.error('Erreur lors du calcul:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors du calcul de la note de conduite'
      alert('Erreur lors du calcul: ' + errorMessage)
    } finally {
      setCalculating(false)
    }
  }

  const handleCalculerPourClasse = async (e) => {
    e.preventDefault()
    if (!formData.classeId) {
      alert('Veuillez sélectionner une classe')
      return
    }
    try {
      setCalculating(true)
      const response = await noteConduiteService.calculerPourClasse(
        formData.classeId,
        formData.trimestre,
        formData.anneeScolaire
      )
      const notesCalculees = Array.isArray(response.data) ? response.data : []
      console.log('Notes calculées:', notesCalculees.length, notesCalculees)
      alert(`${notesCalculees.length} note(s) de conduite calculée(s) avec succès pour la classe !`)
      // Recharger les données après le calcul
      await loadData()
      console.log('Données rechargées après calcul')
      setCalculGroupeForm(false)
    } catch (error) {
      console.error('Erreur lors du calcul groupé:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors du calcul groupé'
      alert('Erreur lors du calcul groupé: ' + errorMessage)
    } finally {
      setCalculating(false)
    }
  }

  const handleCalculerPourTous = async (e) => {
    e.preventDefault()
    if (!window.confirm(`Êtes-vous sûr de vouloir calculer les notes de conduite pour TOUS les élèves (trimestre ${formData.trimestre}, année ${formData.anneeScolaire}) ?`)) {
      return
    }
    try {
      setCalculating(true)
      const response = await noteConduiteService.calculerPourTous(
        formData.trimestre,
        formData.anneeScolaire
      )
      const notesCalculees = Array.isArray(response.data) ? response.data : []
      alert(`${notesCalculees.length} note(s) de conduite calculée(s) avec succès pour tous les élèves !`)
      await loadData()
      setCalculGroupeForm(false)
    } catch (error) {
      console.error('Erreur lors du calcul pour tous:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors du calcul pour tous'
      alert('Erreur lors du calcul pour tous: ' + errorMessage)
    } finally {
      setCalculating(false)
    }
  }

  // Préparer les données d'aperçu pour l'export
  const preparerApercuExport = async () => {
    if (!ecoleSelectionnee || !classeSelectionnee) {
      alert('Veuillez sélectionner une école et une classe')
      return
    }

    // Trouver la période correspondante dans la liste des périodes
    const periodeSelectionnee = periodes.find(p => p.libelle === statsFilter.trimestre)
    if (!periodeSelectionnee) {
      alert(`Période "${statsFilter.trimestre}" non trouvée dans la liste des périodes disponibles.`)
      return
    }

    // Utiliser le libellé de la période pour chercher les notes (les notes sont stockées avec le libellé complet)
    const libellePeriode = periodeSelectionnee.libelle

    // Vérifier qu'il y a des notes pour cette classe avec le trimestre et l'année sélectionnés
    const notesClasse = notesFiltrees.filter(note => 
      note.eleve?.classe?.id === classeSelectionnee.id &&
      note.trimestre === libellePeriode &&
      note.anneeScolaire === statsFilter.anneeScolaire
    )

    if (notesClasse.length === 0) {
      alert(`Aucune note de conduite trouvée pour cette classe, période "${libellePeriode}" et année ${statsFilter.anneeScolaire}. Veuillez d'abord calculer les notes.`)
      return
    }

    // Charger l'année scolaire pour obtenir anneeOuverteCentraleId
    let anneeId = null
    try {
      const anneeRes = await poulsScolaireService.getAnneeScolaire(ecoleSelectionnee.ecoleid)
      if (anneeRes.data?.anneeOuverteCentraleId) {
        anneeId = anneeRes.data.anneeOuverteCentraleId
      }
    } catch (error) {
      console.error('Erreur lors du chargement de l\'année scolaire:', error)
    }

    // Charger les classes externes pour obtenir l'ID externe de la classe
    let classeExterneId = classeSelectionnee.classeExterneId
    if (!classeExterneId) {
      try {
        const classesRes = await poulsScolaireService.getClasses(ecoleSelectionnee.ecoleid)
        const classesArray = Array.isArray(classesRes.data) ? classesRes.data : []
        const classeExterne = classesArray.find(c => 
          c.libelle && c.libelle === classeSelectionnee.nom
        )
        if (classeExterne) {
          classeExterneId = classeExterne.id
        }
      } catch (error) {
        console.error('Erreur lors du chargement des classes externes:', error)
      }
    }

    // Préparer les données d'export
    const donneesExport = notesClasse.map(note => ({
      periode: periodeSelectionnee.id,
      periodeLibelle: periodeSelectionnee.libelle,
      annee: anneeId,
      classe: classeExterneId,
      classeLibelle: classeSelectionnee.nom,
      matricule: note.eleve?.matricule || '',
      eleveNom: `${note.eleve?.nom || ''} ${note.eleve?.prenom || ''}`.trim(),
      matiereConduiteId: 12,
      noteConduite1: note.noteTotale ? Math.round(note.noteTotale) : 0,
      noteTotale: note.noteTotale || 0
    }))

    setPreviewData({
      ecole: ecoleSelectionnee.ecoleclibelle,
      classe: classeSelectionnee.nom,
      periode: libellePeriode,
      annee: statsFilter.anneeScolaire,
      periodeId: periodeSelectionnee.id,
      anneeId: anneeId,
      classeId: classeExterneId,
      donnees: donneesExport
    })
    setShowPreviewExport(true)
  }

  const handleExporterVersPoulsScolaire = async () => {
    if (!previewData) {
      return
    }

    try {
      setCalculating(true)
      setShowPreviewExport(false)
      
      // Utiliser le libellé de la période pour l'export (les notes sont stockées avec le libellé complet)
      const periodeSelectionnee = periodes.find(p => p.libelle === statsFilter.trimestre)
      const libellePeriode = periodeSelectionnee?.libelle || statsFilter.trimestre
      
      const response = await noteConduiteService.exporterVersPoulsScolaire(
        classeSelectionnee.id,
        libellePeriode,
        statsFilter.anneeScolaire,
        ecoleSelectionnee.ecoleid
      )
      alert(response.data || 'Export réussi vers Pouls Scolaire !')
      setPreviewData(null)
    } catch (error) {
      console.error('Erreur lors de l\'export:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors de l\'export'
      alert('Erreur lors de l\'export vers Pouls Scolaire: ' + errorMessage)
    } finally {
      setCalculating(false)
    }
  }

  const getAppreciationBadge = (appreciation) => {
    if (!appreciation) return null
    if (appreciation.includes('Blâme')) {
      return <span className="badge badge-danger">{appreciation}</span>
    } else if (appreciation.includes('Mauvaise')) {
      return <span className="badge badge-danger">{appreciation}</span>
    } else if (appreciation.includes('passable')) {
      return <span className="badge badge-warning">{appreciation}</span>
    } else if (appreciation.includes('Bonne')) {
      return <span className="badge badge-info">{appreciation}</span>
    } else if (appreciation.includes('Très bonne')) {
      return <span className="badge badge-success">{appreciation}</span>
    }
    return <span className="badge">{appreciation}</span>
  }


  const getNoteColor = (note) => {
    if (note >= 18) return '#28a745' // Vert (excellent)
    if (note >= 15) return '#17a2b8' // Bleu (bien)
    if (note >= 12) return '#ffc107' // Jaune (moyen)
    return '#dc3545' // Rouge (faible)
  }

  // Filtrer les notes selon l'école, la classe et le matricule
  const notesFiltrees = useMemo(() => {
    // Par défaut, ne rien afficher si aucune école ou classe n'est sélectionnée
    if (!ecoleSelectionnee || !classeSelectionnee) {
      return []
    }
    
    let filtres = [...notes]
    
    console.log('Filtrage des notes:', {
      totalNotes: notes.length,
      ecoleSelectionnee: ecoleSelectionnee?.ecoleid,
      classeSelectionnee: classeSelectionnee?.id,
      rechercheMatricule: rechercheMatricule,
      notes: notes.slice(0, 5).map(n => ({
        id: n.id,
        eleveId: n.eleve?.id,
        eleveEcoleId: n.eleve?.ecoleId,
        eleveClasseId: n.eleve?.classe?.id,
        eleveNom: n.eleve?.nom,
        elevePrenom: n.eleve?.prenom,
        eleveMatricule: n.eleve?.matricule,
        classeNom: n.eleve?.classe?.nom
      }))
    })
    
    // Filtrer par école
    filtres = filtres.filter(note => {
      const eleveEcoleId = note.eleve?.ecoleId
      // Si l'élève n'a pas d'ecoleId (données anciennes), l'exclure quand une école est sélectionnée
      if (eleveEcoleId == null || eleveEcoleId === undefined) {
        return false
      }
      // Comparer en convertissant en nombres pour éviter les problèmes de type
      const match = Number(eleveEcoleId) === Number(ecoleSelectionnee.ecoleid)
      if (!match) {
        console.log('Note exclue (école différente):', note.id, eleveEcoleId, 'vs', ecoleSelectionnee.ecoleid)
      }
      return match
    })
    
    // Filtrer par classe (obligatoire pour afficher)
    filtres = filtres.filter(note => {
      const eleveClasseId = note.eleve?.classe?.id
      if (eleveClasseId == null || eleveClasseId === undefined) {
        console.log('Note exclue (pas de classe):', note.id)
        return false
      }
      // Comparer en convertissant en nombres pour éviter les problèmes de type
      const match = Number(eleveClasseId) === Number(classeSelectionnee.id)
      if (!match) {
        console.log('Note exclue (classe différente):', note.id, eleveClasseId, 'vs', classeSelectionnee.id)
      }
      return match
    })
    
    // Filtrer par matricule si une recherche est effectuée
    if (rechercheMatricule && rechercheMatricule.trim() !== '') {
      const terme = rechercheMatricule.trim().toLowerCase()
      filtres = filtres.filter(note => {
        const matricule = note.eleve?.matricule || ''
        return matricule.toLowerCase().includes(terme)
      })
    }
    
    // Trier les notes par rang (du meilleur au moins bon) pour l'affichage
    // Le rang est déjà calculé dans la base de données pour toute la classe
    // On utilise le rang stocké en base, pas un rang relatif aux résultats filtrés
    filtres.sort((a, b) => {
      const rangA = a.rang || 999999 // Les notes sans rang vont à la fin
      const rangB = b.rang || 999999
      if (rangA !== rangB) {
        return rangA - rangB // Tri croissant par rang
      }
      // En cas d'égalité de rang (ex-aequo), trier par nom pour avoir un ordre cohérent
      const nomA = `${a.eleve?.nom || ''} ${a.eleve?.prenom || ''}`.trim()
      const nomB = `${b.eleve?.nom || ''} ${b.eleve?.prenom || ''}`.trim()
      return nomA.localeCompare(nomB)
    })
    
    console.log('Notes filtrées:', filtres.length, 'sur', notes.length)
    return filtres
  }, [notes, ecoleSelectionnee, classeSelectionnee, rechercheMatricule])

  // Filtrer les classes selon l'école sélectionnée
  const classesFiltrees = useMemo(() => {
    if (!ecoleSelectionnee) return []
    return classes.filter(classe => 
      classe.ecoleId == null || Number(classe.ecoleId) === Number(ecoleSelectionnee.ecoleid)
    )
  }, [classes, ecoleSelectionnee])


  const handleClasseChange = (classeId) => {
    if (!classeId) {
      setClasseSelectionnee(null)
      return
    }
    const classe = classesFiltrees.find(c => c.id === parseInt(classeId))
    setClasseSelectionnee(classe || null)
  }

  // Mémoriser les statistiques pour éviter les recalculs (utiliser notesFiltrees)
  const statistiquesParClasse = useMemo(() => {
    // Si aucune école ou classe n'est sélectionnée, ne pas afficher de statistiques
    if (!ecoleSelectionnee || !classeSelectionnee) {
      return {}
    }
    
    // Utiliser notesFiltrees qui sont déjà filtrées par école et classe
    const notesPourStats = notesFiltrees
    
    const stats = {}
    
    // Filtrer les notes selon le trimestre et l'année scolaire
    const notesFiltreesParTrimestre = notesPourStats.filter(note => 
      note.trimestre === statsFilter.trimestre && 
      note.anneeScolaire === statsFilter.anneeScolaire
    )

    // Grouper par classe - afficher uniquement la classe sélectionnée
    const classesPourStats = [classeSelectionnee]
    
    classesPourStats.forEach(classe => {
      const notesClasse = notesFiltreesParTrimestre.filter(note => 
        note.eleve?.classe?.id === classe.id
      )
      
      const elevesClasse = eleves.filter(eleve => eleve.classe?.id === classe.id)
      
      if (elevesClasse.length > 0) {
        const notesTotales = notesClasse.map(n => n.noteTotale || 0)
        const moyenne = notesTotales.length > 0 
          ? notesTotales.reduce((a, b) => a + b, 0) / notesTotales.length 
          : 0

        // Moyennes par critère
        const moyennesAssiduite = notesClasse.map(n => n.pointsAssiduite || 0)
        const moyennesTenue = notesClasse.map(n => n.pointsTenue || 0)
        const moyennesMoralite = notesClasse.map(n => n.pointsMoralite || 0)
        const moyennesDiscipline = notesClasse.map(n => n.pointsDiscipline || 0)

        const moyenneAssiduite = moyennesAssiduite.length > 0
          ? moyennesAssiduite.reduce((a, b) => a + b, 0) / moyennesAssiduite.length
          : 0
        const moyenneTenue = moyennesTenue.length > 0
          ? moyennesTenue.reduce((a, b) => a + b, 0) / moyennesTenue.length
          : 0
        const moyenneMoralite = moyennesMoralite.length > 0
          ? moyennesMoralite.reduce((a, b) => a + b, 0) / moyennesMoralite.length
          : 0
        const moyenneDiscipline = moyennesDiscipline.length > 0
          ? moyennesDiscipline.reduce((a, b) => a + b, 0) / moyennesDiscipline.length
          : 0

        // Distribution des notes
        const excellent = notesTotales.filter(n => n >= 18).length
        const bien = notesTotales.filter(n => n >= 15 && n < 18).length
        const moyen = notesTotales.filter(n => n >= 12 && n < 15).length
        const faible = notesTotales.filter(n => n < 12).length

        // Nombre d'élèves avec sanction Conseil de Discipline
        const avecSanction = notesClasse.filter(n => n.sanctionConseilDiscipline).length

        stats[classe.id] = {
          classe,
          totalEleves: elevesClasse.length,
          elevesAvecNotes: notesClasse.length,
          elevesSansNotes: elevesClasse.length - notesClasse.length,
          moyenne: Math.round(moyenne * 100) / 100,
          moyenneAssiduite: Math.round(moyenneAssiduite * 100) / 100,
          moyenneTenue: Math.round(moyenneTenue * 100) / 100,
          moyenneMoralite: Math.round(moyenneMoralite * 100) / 100,
          moyenneDiscipline: Math.round(moyenneDiscipline * 100) / 100,
          excellent,
          bien,
          moyen,
          faible,
          avecSanction,
          notesClasse,
        }
      }
    })

    return stats
  }, [notesFiltrees, classes, classesFiltrees, eleves, statsFilter.trimestre, statsFilter.anneeScolaire, ecoleSelectionnee, classeSelectionnee])

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette note de conduite ?')) {
      try {
        await noteConduiteService.delete(id)
        loadData()
      } catch (error) {
        console.error('Erreur lors de la suppression:', error)
        alert('Erreur lors de la suppression')
      }
    }
  }

  if (loading) return <div>Chargement...</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <h2>Gestion des Notes de Conduite</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            className="btn btn-info" 
            onClick={() => setShowStats(!showStats)}
          >
            {showStats ? 'Masquer' : 'Afficher'} les statistiques
          </button>
          <button 
            className="btn btn-success" 
            onClick={() => {
              setCalculForm(!calculForm)
              setCalculGroupeForm(false)
            }}
            disabled={calculating}
          >
            {calculForm ? 'Annuler' : 'Calculer une note'}
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              setCalculGroupeForm(!calculGroupeForm)
              setCalculForm(false)
            }}
            disabled={calculating}
          >
            {calculGroupeForm ? 'Annuler' : 'Calcul groupé'}
          </button>
        </div>
      </div>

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
              Classe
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
              {notesFiltrees.length} note(s) affichée(s)
            </div>
          </div>
        </div>
      </div>

      {showStats && ecoleSelectionnee && classeSelectionnee && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
            <h3>Tableau de bord - Statistiques pour {classeSelectionnee.nom} - {classeSelectionnee.niveau || ''}</h3>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div>
                <label style={{ marginRight: '5px' }}>Trimestre:</label>
                <select
                  value={statsFilter.trimestre}
                  onChange={(e) => setStatsFilter({ ...statsFilter, trimestre: e.target.value })}
                  style={{ padding: '5px', marginRight: '10px' }}
                >
                  <option value="T1">T1</option>
                  <option value="T2">T2</option>
                  <option value="T3">T3</option>
                </select>
              </div>
              <div>
                <label style={{ marginRight: '5px' }}>Année:</label>
                <input
                  type="number"
                  value={statsFilter.anneeScolaire}
                  onChange={(e) => setStatsFilter({ ...statsFilter, anneeScolaire: parseInt(e.target.value) })}
                  style={{ padding: '5px', width: '80px' }}
                />
              </div>
            </div>
          </div>

          {Object.keys(statistiquesParClasse).length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ marginBottom: 0 }}>
                <thead>
                  <tr>
                    <th>Classe</th>
                    <th>Total Élèves</th>
                    <th>Avec Notes</th>
                    <th>Sans Notes</th>
                    <th>Moyenne Générale</th>
                    <th>Moy. Assiduité</th>
                    <th>Moy. Tenue</th>
                    <th>Moy. Moralité</th>
                    <th>Moy. Discipline</th>
                    <th>Excellent (≥18)</th>
                    <th>Bien (15-17)</th>
                    <th>Moyen (12-14)</th>
                    <th>Faible (&lt;12)</th>
                    <th>Sanctions CD</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(statistiquesParClasse).map((stat) => (
                    <tr key={stat.classe.id}>
                      <td><strong>{stat.classe.nom}</strong><br />
                        <small style={{ color: '#666' }}>{stat.classe.niveau}</small>
                      </td>
                      <td>{stat.totalEleves}</td>
                      <td>
                        <span style={{ color: '#28a745', fontWeight: 'bold' }}>
                          {stat.elevesAvecNotes}
                        </span>
                      </td>
                      <td>
                        {stat.elevesSansNotes > 0 ? (
                          <span style={{ color: '#dc3545', fontWeight: 'bold' }}>
                            {stat.elevesSansNotes}
                          </span>
                        ) : (
                          <span style={{ color: '#666' }}>0</span>
                        )}
                      </td>
                      <td>
                        <strong style={{ 
                          color: getNoteColor(stat.moyenne),
                          fontSize: '16px'
                        }}>
                          {stat.moyenne.toFixed(2)}/20
                        </strong>
                      </td>
                      <td>{stat.moyenneAssiduite.toFixed(2)}/6</td>
                      <td>{stat.moyenneTenue.toFixed(2)}/3</td>
                      <td>{stat.moyenneMoralite.toFixed(2)}/4</td>
                      <td>{stat.moyenneDiscipline.toFixed(2)}/7</td>
                      <td>
                        <span style={{ color: '#28a745', fontWeight: 'bold' }}>
                          {stat.excellent}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: '#17a2b8', fontWeight: 'bold' }}>
                          {stat.bien}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: '#ffc107', fontWeight: 'bold' }}>
                          {stat.moyen}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: '#dc3545', fontWeight: 'bold' }}>
                          {stat.faible}
                        </span>
                      </td>
                      <td>
                        {stat.avecSanction > 0 ? (
                          <span className="badge badge-danger">{stat.avecSanction}</span>
                        ) : (
                          <span style={{ color: '#666' }}>0</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              {ecoleSelectionnee && classeSelectionnee
                ? `Aucune statistique disponible pour le trimestre ${statsFilter.trimestre} de l'année ${statsFilter.anneeScolaire} pour la classe ${classeSelectionnee.nom}.`
                : 'Veuillez sélectionner une école et une classe pour afficher les statistiques.'}
              <br />
              <small>Veuillez calculer les notes de conduite pour voir les statistiques.</small>
            </div>
          )}
        </div>
      )}

      {calculForm && (
        <div className="card">
          <h3>Calculer une note de conduite</h3>
          <p style={{ marginBottom: '15px', color: '#666' }}>
            La note sera calculée automatiquement selon les incidents enregistrés pour l'élève.
          </p>
          <form onSubmit={handleCalculer}>
            <div className="form-group">
              <label>Mode de sélection *</label>
              <select
                value={modeCalcul}
                onChange={(e) => {
                  setModeCalcul(e.target.value)
                  setFormData({ ...formData, eleve: { id: null } })
                  setMatriculeRecherche('')
                }}
                disabled={calculating}
              >
                <option value="id">Par sélection dans la liste</option>
                <option value="matricule">Par matricule</option>
              </select>
            </div>
            
            {modeCalcul === 'id' ? (
              <div className="form-group">
                <label>Élève *</label>
                <SearchableSelect
                  options={Array.isArray(eleves) ? eleves.map((eleve) => ({
                    id: eleve.id,
                    value: eleve.id,
                    label: `${eleve.matricule} - ${eleve.nom} ${eleve.prenom} (${eleve.classe?.nom || ''})`,
                    matricule: eleve.matricule,
                    nom: eleve.nom,
                    prenom: eleve.prenom,
                    classeLibelle: eleve.classe?.nom,
                  })) : []}
                  value={formData.eleve?.id || ''}
                  onChange={(eleveId) => setFormData({ ...formData, eleve: { id: eleveId ? parseInt(eleveId) : null } })}
                  placeholder="Rechercher un élève par matricule, nom, prénom ou classe..."
                  getOptionLabel={(option) => option.label}
                  getOptionValue={(option) => option.value}
                  searchFields={['matricule', 'nom', 'prenom', 'classeLibelle']}
                  displayFormat={(option) => option.label}
                  disabled={calculating}
                  required
                />
              </div>
            ) : (
              <div className="form-group">
                <label>Matricule de l'élève *</label>
                <input
                  type="text"
                  required
                  value={matriculeRecherche}
                  onChange={(e) => setMatriculeRecherche(e.target.value)}
                  placeholder="Saisir le matricule de l'élève"
                  disabled={calculating}
                />
              </div>
            )}
            <div className="form-group">
              <label>Trimestre *</label>
              <select
                required
                value={formData.trimestre}
                onChange={(e) => setFormData({ ...formData, trimestre: e.target.value })}
                disabled={calculating}
              >
                <option value="T1">T1 (1er trimestre)</option>
                <option value="T2">T2 (2ème trimestre)</option>
                <option value="T3">T3 (3ème trimestre)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Année scolaire *</label>
              <input
                type="number"
                required
                value={formData.anneeScolaire}
                onChange={(e) => setFormData({ ...formData, anneeScolaire: parseInt(e.target.value) })}
                disabled={calculating}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn btn-success" disabled={calculating}>
                {calculating ? 'Calcul en cours...' : 'Calculer'}
              </button>
              <button type="button" className="btn" onClick={() => setCalculForm(false)} disabled={calculating}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {calculGroupeForm && (
        <div className="card">
          <h3>Calcul groupé des notes de conduite</h3>
          <p style={{ marginBottom: '15px', color: '#666' }}>
            Calculez les notes de conduite pour tous les élèves d'une classe ou pour tous les élèves de l'établissement.
            Les notes existantes seront mises à jour automatiquement.
          </p>
          <form onSubmit={(e) => e.preventDefault()}>
            <div className="form-group">
              <label>Période *</label>
              <select
                required
                value={formData.trimestre}
                onChange={(e) => setFormData({ ...formData, trimestre: e.target.value })}
                disabled={calculating}
              >
                {periodes.length > 0 ? (
                  periodes.map((periode) => (
                    <option key={periode.id} value={periode.libelle}>
                      {periode.libelle}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="T1">T1 (1er trimestre)</option>
                    <option value="T2">T2 (2ème trimestre)</option>
                    <option value="T3">T3 (3ème trimestre)</option>
                  </>
                )}
              </select>
            </div>
            <div className="form-group">
              <label>Année scolaire *</label>
              <input
                type="text"
                required
                value={anneeScolaire && anneeScolaire.anneeEcoleList && anneeScolaire.anneeEcoleList.length > 0 
                  ? anneeScolaire.anneeEcoleList[0].anneeLibelle || formData.anneeScolaire
                  : formData.anneeScolaire}
                disabled={true}
                style={{ backgroundColor: '#f5f5f5', cursor: 'not-allowed' }}
              />
            </div>
            <div className="form-group">
              <label>Calculer pour :</label>
              <div style={{ display: 'flex', gap: '20px', marginTop: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Une classe spécifique</label>
                  <SearchableSelect
                    options={Array.isArray(classesFiltrees) ? classesFiltrees.map((classe) => ({
                      id: classe.id,
                      value: classe.id,
                      label: `${classe.nom} - ${classe.niveau || ''}`,
                      nom: classe.nom,
                      niveau: classe.niveau,
                    })) : []}
                    value={formData.classeId || ''}
                    onChange={(classeId) => setFormData({ ...formData, classeId: classeId ? parseInt(classeId) : null })}
                    placeholder={ecoleSelectionnee ? "Rechercher une classe par nom ou niveau..." : "Sélectionnez d'abord une école"}
                    getOptionLabel={(option) => option.label}
                    getOptionValue={(option) => option.value}
                    searchFields={['nom', 'niveau']}
                    displayFormat={(option) => option.label}
                    disabled={calculating || !ecoleSelectionnee}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleCalculerPourClasse}
                    disabled={calculating || !formData.classeId}
                    style={{ marginTop: '10px', width: '100%' }}
                  >
                    {calculating ? 'Calcul en cours...' : `Calculer pour la classe`}
                  </button>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Tous les élèves</label>
                  <div style={{ padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '4px', marginBottom: '10px' }}>
                    <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
                      Calcule les notes pour tous les élèves de l'établissement
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-warning"
                    onClick={handleCalculerPourTous}
                    disabled={calculating}
                    style={{ width: '100%' }}
                  >
                    {calculating ? 'Calcul en cours...' : 'Calculer pour tous les élèves'}
                  </button>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button type="button" className="btn" onClick={() => setCalculGroupeForm(false)} disabled={calculating}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
          <h4 style={{ marginBottom: '10px' }}>Barème de notation :</h4>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li>• Assiduité et ponctualité : 6 points</li>
            <li>• Tenue et présentation : 3 points</li>
            <li>• Moralité et intégrité : 4 points</li>
            <li>• Discipline : 7 points</li>
            <li><strong>Total : 20 points</strong></li>
          </ul>
        </div>

        {/* Recherche par matricule et Export */}
        {ecoleSelectionnee && classeSelectionnee && (
          <div style={{ marginBottom: '15px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
            <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '15px' }}>
              <div style={{ flex: 1, minWidth: '250px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Rechercher par matricule
                </label>
                <input
                  type="text"
                  value={rechercheMatricule}
                  onChange={(e) => setRechercheMatricule(e.target.value)}
                  placeholder="Saisir le matricule de l'élève..."
                  style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                />
              </div>
              {rechercheMatricule && (
                <div style={{ padding: '8px', color: '#666' }}>
                  {notesFiltrees.length} note(s) trouvée(s)
                </div>
              )}
              {rechercheMatricule && (
                <button
                  className="btn"
                  onClick={() => setRechercheMatricule('')}
                  style={{ padding: '8px 16px' }}
                >
                  Effacer
                </button>
              )}
            </div>
            {notesFiltrees.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button
                  className="btn btn-success"
                  onClick={preparerApercuExport}
                  disabled={calculating}
                  style={{ padding: '10px 20px', fontSize: '14px' }}
                >
                  {calculating ? 'Export en cours...' : 'Exporter vers Pouls Scolaire'}
                </button>
              </div>
            )}
          </div>
        )}

        <table className="table">
          <thead>
            <tr>
              <th>Rang</th>
              <th>Matricule</th>
              <th>Élève</th>
              <th>Trimestre</th>
              <th>Année</th>
              <th>Assiduité</th>
              <th>Tenue</th>
              <th>Moralité</th>
              <th>Discipline</th>
              <th>Note Totale</th>
              <th>Appréciation</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(notesFiltrees) && notesFiltrees.length > 0 ? (
              notesFiltrees.map((note) => (
                <tr key={note.id}>
                  <td>
                    <strong style={{ 
                      fontSize: '16px',
                      color: note.rang === 1 ? '#28a745' : note.rang <= 3 ? '#17a2b8' : '#333'
                    }}>
                      {note.rang || '-'}
                    </strong>
                  </td>
                  <td>{note.eleve?.matricule || '-'}</td>
                  <td>{note.eleve?.nom} {note.eleve?.prenom}</td>
                  <td>{note.trimestre}</td>
                  <td>{note.anneeScolaire}</td>
                  <td>{note.pointsAssiduite?.toFixed(2)}/6</td>
                  <td>{note.pointsTenue?.toFixed(2)}/3</td>
                  <td>{note.pointsMoralite?.toFixed(2)}/4</td>
                  <td>{note.pointsDiscipline?.toFixed(2)}/7</td>
                  <td><strong>{note.noteTotale?.toFixed(2)}/20</strong></td>
                  <td>{getAppreciationBadge(note.appreciation)}</td>
                  <td>
                    {note.sanctionConseilDiscipline && (
                      <span className="badge badge-danger" style={{ marginRight: '5px' }}>
                        Conseil Discipline
                      </span>
                    )}
                    <button
                      className="btn btn-danger"
                      onClick={() => handleDelete(note.id)}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="12" style={{ textAlign: 'center', padding: '20px' }}>
                  {ecoleSelectionnee 
                    ? (classeSelectionnee 
                        ? 'Aucune note de conduite enregistrée pour cette classe.'
                        : 'Veuillez sélectionner une classe pour afficher les notes de conduite.')
                    : 'Veuillez sélectionner une école et une classe pour afficher les notes de conduite.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal d'aperçu de l'export */}
      {showPreviewExport && previewData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '8px',
            padding: '20px',
            maxWidth: '90%',
            maxHeight: '90%',
            overflow: 'auto',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3>Aperçu de l'export vers Pouls Scolaire</h3>
              <button
                className="btn"
                onClick={() => {
                  setShowPreviewExport(false)
                  setPreviewData(null)
                }}
                style={{ padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
              <div><strong>École:</strong> {previewData.ecole}</div>
              <div><strong>Classe:</strong> {previewData.classe}</div>
              <div><strong>Période:</strong> {previewData.periode} (ID: {previewData.periodeId})</div>
              <div><strong>Année:</strong> {previewData.annee} (ID: {previewData.anneeId || 'N/A'})</div>
              <div><strong>Classe ID externe:</strong> {previewData.classeId || 'N/A'}</div>
              <div><strong>Nombre de notes:</strong> {previewData.donnees.length}</div>
            </div>

            <div style={{ marginBottom: '20px', maxHeight: '400px', overflow: 'auto' }}>
              <table className="table" style={{ fontSize: '12px' }}>
                <thead>
                  <tr>
                    <th>Matricule</th>
                    <th>Élève</th>
                    <th>Période ID</th>
                    <th>Année ID</th>
                    <th>Classe ID</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.donnees.map((donnee, index) => (
                    <tr key={index}>
                      <td>{donnee.matricule}</td>
                      <td>{donnee.eleveNom}</td>
                      <td>{donnee.periode}</td>
                      <td>{donnee.annee || 'N/A'}</td>
                      <td>{donnee.classe || 'N/A'}</td>
                      <td><strong>{donnee.noteConduite1}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                className="btn"
                onClick={() => {
                  setShowPreviewExport(false)
                  setPreviewData(null)
                }}
                disabled={calculating}
              >
                Annuler
              </button>
              <button
                className="btn btn-success"
                onClick={handleExporterVersPoulsScolaire}
                disabled={calculating}
              >
                {calculating ? 'Export en cours...' : 'Confirmer et exporter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default NotesConduite

