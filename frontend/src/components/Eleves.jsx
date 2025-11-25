import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { eleveService, classeService, poulsScolaireService } from '../services/api'
import SearchableSelect from './SearchableSelect'
import { getEcoleId, setEcoleId } from '../utils/session'

const Eleves = () => {
  const [searchParams] = useSearchParams()
  const [eleves, setEleves] = useState([])
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [ecoles, setEcoles] = useState([])
  const [ecoleSelectionnee, setEcoleSelectionnee] = useState(null)
  const [classeSelectionnee, setClasseSelectionnee] = useState(null)
  const [elevesExternes, setElevesExternes] = useState([])
  const [elevesFiltres, setElevesFiltres] = useState([])
  const [loadingElevesExternes, setLoadingElevesExternes] = useState(false)
  const [synchronizing, setSynchronizing] = useState(false)
  const [synchronizingClasses, setSynchronizingClasses] = useState(false)
  const [loadingClassesExternes, setLoadingClassesExternes] = useState(false)
  const [classesExternes, setClassesExternes] = useState([])
  const [anneeScolaire, setAnneeScolaire] = useState(null)
  const [triEleves, setTriEleves] = useState('matricule') // 'matricule' ou 'classe'
  const [rechercheEleve, setRechercheEleve] = useState('')

  useEffect(() => {
    const init = async () => {
      await loadEcoles()
      // Timeout de sécurité pour s'assurer que loading est toujours mis à false
      setTimeout(() => {
        setLoading(false)
      }, 5000) // 5 secondes max
    }
    init()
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
      console.log('useEffect ecoleSelectionnee: École sélectionnée', ecoleSelectionnee.ecoleid)
      loadData(ecoleSelectionnee.ecoleid).catch(error => {
        console.error('Erreur dans loadData:', error)
        setLoading(false)
      })
      // Charger les classes externes disponibles
      chargerClassesExternes(ecoleSelectionnee.ecoleid)
      // Charger l'année scolaire et les élèves externes
      const chargerAnneeEtEleves = async () => {
        try {
          const anneeRes = await poulsScolaireService.getAnneeScolaire(ecoleSelectionnee.ecoleid)
          if (anneeRes.data?.anneeOuverteCentraleId) {
            setAnneeScolaire(anneeRes.data)
            await chargerElevesExternes(ecoleSelectionnee.ecoleid, anneeRes.data.anneeOuverteCentraleId)
          }
        } catch (error) {
          console.error('Erreur lors du chargement de l\'année scolaire:', error)
        }
      }
      chargerAnneeEtEleves().catch(error => {
        console.error('Erreur dans chargerAnneeEtEleves:', error)
      })
    } else {
      console.log('useEffect ecoleSelectionnee: Aucune école sélectionnée')
      setEleves([])
      setClasses([])
      setClasseSelectionnee(null)
      setAnneeScolaire(null)
      setElevesExternes([])
      setElevesFiltres([])
      setClassesExternes([])
      setLoading(false) // Arrêter le chargement si aucune école n'est sélectionnée
    }
  }, [ecoleSelectionnee])

  // Le filtrage par classe est géré par useMemo (elevesFiltresParClasse)

  const loadEcoles = async () => {
    try {
      setLoading(true)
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
          setLoading(false)
        }
      } else {
        // Aucun identifiant d'école disponible
        setLoading(false)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des écoles:', error)
      setEcoles([])
      setLoading(false)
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
      await loadData(ecoleSelectionnee.ecoleid)
      // Recharger aussi les classes externes au cas où
      await chargerClassesExternes(ecoleSelectionnee.ecoleid)
    } catch (error) {
      console.error('Erreur lors de la synchronisation des classes:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors de la synchronisation'
      alert('Erreur lors de la synchronisation des classes: ' + errorMessage)
    } finally {
      setSynchronizingClasses(false)
    }
  }

  const getClasseLibelle = (eleve) => {
    if (eleve.brancheLibelle) return eleve.brancheLibelle
    if (eleve.classeLibelle) return eleve.classeLibelle
    if (eleve.classe?.libelle) return eleve.classe.libelle
    if (eleve.classe?.nom) return eleve.classe.nom
    return ''
  }

  const appliquerFiltresEtTri = (elevesList, tri, recherche) => {
    let filtres = [...elevesList]
    
    // Appliquer la recherche
    if (recherche && recherche.trim() !== '') {
      const terme = recherche.toLowerCase()
      filtres = filtres.filter(eleve => {
        const classeLibelle = getClasseLibelle(eleve)
        const matricule = eleve.matriculeEleve || eleve.matricule || ''
        const nom = eleve.nomEleve || eleve.nom || ''
        const prenom = eleve.prenomEleve || eleve.prenom || ''
        return matricule?.toLowerCase().includes(terme) ||
               nom?.toLowerCase().includes(terme) ||
               prenom?.toLowerCase().includes(terme) ||
               classeLibelle?.toLowerCase().includes(terme)
      })
    }
    
    // Appliquer le tri
    filtres.sort((a, b) => {
      if (tri === 'matricule') {
        const matriculeA = (a.matriculeEleve || a.matricule || '').toString()
        const matriculeB = (b.matriculeEleve || b.matricule || '').toString()
        return matriculeA.localeCompare(matriculeB)
      } else if (tri === 'classe') {
        const classeA = getClasseLibelle(a) || ''
        const classeB = getClasseLibelle(b) || ''
        if (classeA !== classeB) {
          return classeA.localeCompare(classeB)
        }
        const nomA = (a.nomEleve || a.nom || '').toString()
        const nomB = (b.nomEleve || b.nom || '').toString()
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
      alert(`Synchronisation réussie !\n\nÉlèves créés: ${result.elevesCrees}\nÉlèves mis à jour: ${result.elevesMisesAJour}`)
      await loadData(ecoleSelectionnee.ecoleid)
    } catch (error) {
      console.error('Erreur lors de la synchronisation:', error)
      let errorMessage = 'Erreur lors de la synchronisation'
      
      if (error.response) {
        // Erreur avec réponse du serveur
        const status = error.response.status
        const data = error.response.data
        
        if (status === 500) {
          errorMessage = 'Erreur serveur (500) lors de la synchronisation.\n\n'
          if (typeof data === 'string') {
            errorMessage += data
          } else if (data?.message) {
            errorMessage += data.message
          } else {
            errorMessage += 'Une erreur interne s\'est produite. Veuillez vérifier les logs du serveur ou contacter l\'administrateur.'
          }
        } else if (status === 400) {
          errorMessage = 'Requête invalide (400): ' + (typeof data === 'string' ? data : data?.message || 'Paramètres manquants ou invalides')
        } else {
          errorMessage = `Erreur ${status}: ${typeof data === 'string' ? data : data?.message || error.message}`
        }
      } else if (error.request) {
        errorMessage = 'Impossible de contacter le serveur. Vérifiez votre connexion réseau.'
      } else {
        errorMessage = error.message || 'Une erreur inattendue s\'est produite'
      }
      
      alert('Erreur lors de la synchronisation des élèves:\n\n' + errorMessage)
    } finally {
      setSynchronizing(false)
    }
  }

  const loadData = async (ecoleId) => {
    if (!ecoleId) {
      console.log('loadData: Aucune école sélectionnée, réinitialisation des données')
      setEleves([])
      setClasses([])
      setLoading(false)
      return
    }

    try {
      console.log('loadData: Chargement des données pour l\'école', ecoleId)
      setLoading(true)
      const [elevesRes, classesRes] = await Promise.all([
        eleveService.getAll(ecoleId),
        classeService.getAll(ecoleId),
      ])
      console.log('loadData: Réponses reçues', { elevesRes, classesRes })
      
      // S'assurer que les données sont des tableaux
      let elevesArray = Array.isArray(elevesRes.data) ? elevesRes.data : []
      let classesArray = Array.isArray(classesRes.data) ? classesRes.data : []
      
      console.log('loadData: Données brutes', { elevesArray: elevesArray.length, classesArray: classesArray.length })
      
      // Filtrer par école
      elevesArray = elevesArray.filter(eleve => 
        eleve.ecoleId == null || eleve.ecoleId === ecoleId
      )
      classesArray = classesArray.filter(classe => 
        classe.ecoleId == null || classe.ecoleId === ecoleId
      )
      
      console.log('loadData: Données filtrées', { elevesArray: elevesArray.length, classesArray: classesArray.length })
      
      setEleves(elevesArray)
      setClasses(classesArray)
    } catch (error) {
      console.error('Erreur lors du chargement:', error)
      setEleves([])
      setClasses([])
      alert('Erreur lors du chargement des données: ' + (error.response?.data?.message || error.message))
    } finally {
      console.log('loadData: Fin du chargement, setLoading(false)')
      setLoading(false)
    }
  }

  // Filtrer les classes selon l'école sélectionnée
  const classesFiltrees = useMemo(() => {
    if (!ecoleSelectionnee) return []
    return classes.filter(classe => classe.ecoleId === ecoleSelectionnee.ecoleid)
  }, [classes, ecoleSelectionnee])

  const handleClasseChange = (classeId) => {
    if (!classeId) {
      setClasseSelectionnee(null)
      return
    }
    const classe = classesFiltrees.find(c => c.id === parseInt(classeId))
    setClasseSelectionnee(classe || null)
  }

  // Filtrer les élèves selon la classe sélectionnée
  const elevesFiltresParClasse = useMemo(() => {
    if (!classeSelectionnee) {
      console.log('elevesFiltresParClasse: Aucune classe sélectionnée')
      return []
    }
    const filtres = eleves.filter(eleve => eleve.classe?.id === classeSelectionnee.id)
    console.log('elevesFiltresParClasse: Filtrage', { 
      totalEleves: eleves.length, 
      classeSelectionnee: classeSelectionnee.id, 
      filtres: filtres.length 
    })
    return filtres
  }, [eleves, classeSelectionnee])

  // Supprimé : les élèves doivent venir uniquement de l'API externe via synchronisation

  console.log('Eleves render:', { 
    loading, 
    ecoleSelectionnee: ecoleSelectionnee?.ecoleid, 
    classeSelectionnee: classeSelectionnee?.id,
    elevesCount: eleves.length,
    classesCount: classes.length,
    elevesFiltresParClasseCount: elevesFiltresParClasse.length
  })

  if (loading) return <div>Chargement...</div>

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2>Gestion des Élèves</h2>
        <p style={{ color: '#666', marginTop: '5px' }}>
          Les élèves doivent être synchronisés depuis l'API externe Pouls Scolaire.
          Sélectionnez une école et une classe pour afficher les élèves.
        </p>

        {/* Section de synchronisation des classes */}
        {ecoleSelectionnee && (
          <div className="card" style={{ marginBottom: '20px', padding: '15px' }}>
            <h4 style={{ marginBottom: '15px' }}>Synchroniser les classes depuis Pouls Scolaire</h4>
            
            <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#e7f3ff', border: '1px solid #2196F3', borderRadius: '4px' }}>
              <strong>École sélectionnée :</strong> {ecoleSelectionnee.ecoleclibelle} ({ecoleSelectionnee.ecolecode})
            </div>
            
            <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '15px' }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                {loadingClassesExternes ? (
                  <div style={{ padding: '8px', color: '#666' }}>Chargement des classes...</div>
                ) : (
                  <div style={{ padding: '8px', color: '#666' }}>
                    {classesExternes.length} classe(s) disponible(s)
                  </div>
                )}
              </div>
              {classesExternes.length > 0 && (
                <button 
                  className="btn btn-success" 
                  onClick={handleSynchroniserClasses}
                  disabled={synchronizingClasses || loadingClassesExternes}
                >
                  {synchronizingClasses ? 'Synchronisation...' : 'Synchroniser les classes'}
                </button>
              )}
            </div>

            {/* Message si aucune classe disponible */}
            {!loadingClassesExternes && classesExternes.length === 0 && (
              <div style={{ padding: '10px', backgroundColor: '#fff3cd', border: '1px solid #ffc107', borderRadius: '4px', color: '#856404' }}>
                Aucune classe disponible pour cette école dans l'API externe.
              </div>
            )}
          </div>
        )}

        {/* Section de synchronisation des élèves */}
        {ecoleSelectionnee && (
          <div className="card" style={{ marginBottom: '20px', padding: '15px' }}>
            <h4 style={{ marginBottom: '15px' }}>Synchroniser les élèves depuis Pouls Scolaire</h4>
            
            <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#e7f3ff', border: '1px solid #2196F3', borderRadius: '4px' }}>
              <strong>École sélectionnée :</strong> {ecoleSelectionnee.ecoleclibelle} ({ecoleSelectionnee.ecolecode})
            </div>
            
            <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '15px' }}>
              {ecoleSelectionnee && anneeScolaire && (
                <div style={{ flex: 1, minWidth: '200px' }}>
                  {loadingElevesExternes ? (
                    <div style={{ padding: '8px', color: '#666' }}>Chargement des élèves...</div>
                  ) : (
                    <div style={{ padding: '8px', color: '#666' }}>
                      {elevesExternes.length} élève(s) disponible(s)
                    </div>
                  )}
                </div>
              )}
              {ecoleSelectionnee && anneeScolaire && elevesExternes.length > 0 && (
                <button 
                  className="btn btn-success" 
                  onClick={handleSynchroniserEleves}
                  disabled={synchronizing || loadingElevesExternes}
                >
                  {synchronizing ? 'Synchronisation...' : 'Synchroniser les élèves'}
                </button>
              )}
            </div>

            {/* Affichage des élèves externes avec recherche et tri */}
            {ecoleSelectionnee && anneeScolaire && elevesExternes.length > 0 && (
              <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <input
                      type="text"
                      value={rechercheEleve}
                      onChange={(e) => handleRechercheEleveChange(e.target.value)}
                      placeholder="Rechercher par matricule, nom, prénom ou classe..."
                      style={{ width: '100%', padding: '8px' }}
                    />
                  </div>
                  <div>
                    <label style={{ marginRight: '5px' }}>Trier par:</label>
                    <select
                      value={triEleves}
                      onChange={(e) => handleTriChange(e.target.value)}
                      style={{ padding: '8px' }}
                    >
                      <option value="matricule">Matricule</option>
                      <option value="classe">Classe</option>
                    </select>
                  </div>
                </div>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  <strong>Élèves disponibles ({elevesFiltres.length}):</strong>
                  <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                    {elevesFiltres.slice(0, 20).map((eleve, index) => {
                      const matricule = eleve.matriculeEleve || eleve.matricule || ''
                      const nom = eleve.nomEleve || eleve.nom || ''
                      const prenom = eleve.prenomEleve || eleve.prenom || ''
                      const classeLibelle = getClasseLibelle(eleve)
                      return (
                        <li key={index} style={{ marginBottom: '5px' }}>
                          {matricule} - {nom} {prenom} {classeLibelle ? `(${classeLibelle})` : ''}
                        </li>
                      )
                    })}
                    {elevesFiltres.length > 20 && (
                      <li style={{ color: '#666', fontStyle: 'italic' }}>
                        ... et {elevesFiltres.length - 20} autre(s) élève(s)
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Section de filtrage par classe */}
        <div className="card" style={{ marginBottom: '15px', padding: '15px' }}>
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
                placeholder={ecoleSelectionnee ? "Sélectionner une classe..." : "Aucune école sélectionnée"}
                getOptionLabel={(option) => option.label}
                getOptionValue={(option) => option.value}
                searchFields={['nom', 'niveau']}
                displayFormat={(option) => option.label}
                disabled={!ecoleSelectionnee}
              />
            </div>
            {ecoleSelectionnee && classeSelectionnee && (
              <div style={{ flex: 1, minWidth: '150px' }}>
                <div style={{ padding: '8px', color: '#666' }}>
                  {elevesFiltresParClasse.length} élève(s) dans cette classe
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Matricule</th>
              <th>Nom</th>
              <th>Prénom</th>
              <th>Classe</th>
              <th>Interne</th>
            </tr>
          </thead>
          <tbody>
            {ecoleSelectionnee && classeSelectionnee ? (
              Array.isArray(elevesFiltresParClasse) && elevesFiltresParClasse.length > 0 ? (
                elevesFiltresParClasse.map((eleve) => (
                  <tr key={eleve.id}>
                    <td>{eleve.matricule}</td>
                    <td>{eleve.nom}</td>
                    <td>{eleve.prenom}</td>
                    <td>{eleve.classe?.nom ? `${eleve.classe.nom} - ${eleve.classe.niveau}` : 'Non assigné'}</td>
                    <td>{eleve.interne ? 'Oui' : 'Non'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>
                    Aucun élève dans cette classe. Veuillez synchroniser les élèves depuis Pouls Scolaire.
                  </td>
                </tr>
              )
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>
                  Veuillez sélectionner une école et une classe pour afficher les élèves.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Eleves

