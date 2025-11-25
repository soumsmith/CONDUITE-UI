import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { classeService, poulsScolaireService } from '../services/api'
import { getEcoleId, setEcoleId } from '../utils/session'

const Classes = () => {
  const [searchParams] = useSearchParams()
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [synchronizing, setSynchronizing] = useState(false)
  const [loadingClassesExternes, setLoadingClassesExternes] = useState(false)
  const [ecoles, setEcoles] = useState([])
  const [ecoleSelectionnee, setEcoleSelectionnee] = useState(null)
  const [classesExternes, setClassesExternes] = useState([])
  const [erreurChargement, setErreurChargement] = useState(null)
  // Supprimé : les classes doivent venir uniquement de l'API externe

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
        chargerClassesEcole(ecole.ecoleid)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, ecoles])

  useEffect(() => {
    if (ecoleSelectionnee) {
      console.log('useEffect: École sélectionnée, chargement des classes synchronisées', ecoleSelectionnee.ecoleid)
      loadData(ecoleSelectionnee.ecoleid)
    } else {
      // Réinitialiser si aucune école n'est sélectionnée
      setClasses([])
      setLoading(false)
    }
  }, [ecoleSelectionnee])

  const loadEcoles = async () => {
    try {
      setLoading(true)
      setErreurChargement(null)
      const res = await poulsScolaireService.getAllEcoles()
      console.log('Réponse API écoles:', res)
      const ecolesArray = Array.isArray(res.data) ? res.data : []
      console.log('Écoles chargées:', ecolesArray.length, ecolesArray)
      setEcoles(ecolesArray)
      
      // Récupérer l'identifiant d'école depuis l'URL ou la session
      const ecoleId = getEcoleId(searchParams)
      if (ecoleId) {
        const ecole = ecolesArray.find(e => e.ecoleid === ecoleId)
        if (ecole) {
          setEcoleSelectionnee(ecole)
          setEcoleId(ecoleId) // Sauvegarder dans la session
          // Charger les classes de l'école
          await chargerClassesEcole(ecole.ecoleid)
        } else {
          console.warn(`École avec l'ID ${ecoleId} non trouvée dans la liste des écoles disponibles`)
          setErreurChargement(`École avec l'ID ${ecoleId} non trouvée`)
          setLoading(false)
        }
      } else {
        // Aucun identifiant d'école disponible
        setErreurChargement('Aucun identifiant d\'école fourni. Veuillez passer l\'identifiant dans l\'URL (paramètre ecoleId).')
        setLoading(false)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des écoles:', error)
      console.error('Détails de l\'erreur:', error.response)
      setEcoles([])
      setLoading(false)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur inconnue'
      setErreurChargement('Erreur lors du chargement des écoles: ' + errorMessage)
      alert('Erreur lors du chargement des écoles: ' + errorMessage)
    }
  }

  const chargerClassesEcole = async (ecoleId) => {
    try {
      setLoadingClassesExternes(true)
      setErreurChargement(null)
      console.log('Chargement des classes pour l\'école ID:', ecoleId)
      const res = await poulsScolaireService.getClasses(ecoleId)
      console.log('Réponse API classes:', res)
      const classesArray = Array.isArray(res.data) ? res.data : []
      console.log('Classes chargées:', classesArray.length, classesArray)
      setClassesExternes(classesArray)
    } catch (error) {
      console.error('Erreur lors du chargement des classes:', error)
      console.error('Détails de l\'erreur:', error.response)
      setClassesExternes([])
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur inconnue'
      setErreurChargement('Erreur lors du chargement des classes: ' + errorMessage)
      alert('Erreur lors du chargement des classes: ' + errorMessage)
    } finally {
      setLoadingClassesExternes(false)
    }
  }


  const handleSynchroniser = async () => {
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
      setSynchronizing(true)
      const response = await poulsScolaireService.synchroniserClasses(ecoleSelectionnee.ecoleid)
      const result = response.data
      alert(`Synchronisation réussie !\n\nClasses créées: ${result.classesCreees || 0}\nClasses mises à jour: ${result.classesMisesAJour || 0}`)
      // Recharger les classes synchronisées après la synchronisation
      await loadData(ecoleSelectionnee.ecoleid)
      // Recharger aussi les classes externes au cas où
      await chargerClassesEcole(ecoleSelectionnee.ecoleid)
    } catch (error) {
      console.error('Erreur lors de la synchronisation:', error)
      const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Erreur lors de la synchronisation'
      alert('Erreur lors de la synchronisation: ' + errorMessage)
    } finally {
      setSynchronizing(false)
    }
  }

  const loadData = async (ecoleId) => {
    try {
      setLoading(true)
      const res = await classeService.getAll(ecoleId) // Passer null si aucune école n'est sélectionnée
      console.log('Réponse API classes complète:', res)
      console.log('Réponse API classes data:', res.data)
      // S'assurer que les données sont un tableau
      let classesArray = []
      if (res.data) {
        if (Array.isArray(res.data)) {
          classesArray = res.data
        } else if (res.data.data && Array.isArray(res.data.data)) {
          classesArray = res.data.data
        } else if (typeof res.data === 'object') {
          const keys = Object.keys(res.data)
          if (keys.length > 0 && Array.isArray(res.data[keys[0]])) {
            classesArray = res.data[keys[0]]
          }
        }
      }
      
      // Si une école est sélectionnée, filtrer côté client aussi (pour les données sans ecoleId)
      if (ecoleId) {
        classesArray = classesArray.filter(classe => 
          classe.ecoleId == null || classe.ecoleId === ecoleId
        )
      }
      
      console.log('Classes chargées pour l\'école', ecoleId || 'toutes', ':', classesArray.length, classesArray)
      setClasses(classesArray)
    } catch (error) {
      console.error('Erreur lors du chargement:', error)
      console.error('Détails:', error.response)
      setClasses([])
      alert('Erreur lors du chargement des données: ' + (error.response?.data?.message || error.message))
    } finally {
      setLoading(false)
    }
  }

  // Supprimé : les classes doivent venir uniquement de l'API externe via synchronisation

  if (loading) return <div>Chargement...</div>

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <div style={{ marginBottom: '15px' }}>
          <h2>Gestion des Classes</h2>
          <p style={{ color: '#666', marginTop: '5px' }}>
            Les classes doivent être synchronisées depuis l'API externe Pouls Scolaire.
            Sélectionnez une école pour afficher et gérer ses classes.
          </p>
        </div>

        {/* Section de synchronisation */}
        <div className="card" style={{ marginBottom: '15px', padding: '15px' }}>
          <h4 style={{ marginBottom: '15px' }}>Synchronisation depuis Pouls Scolaire</h4>
          
          {/* Affichage de l'école sélectionnée */}
          {ecoleSelectionnee ? (
            <>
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
                    onClick={handleSynchroniser}
                    disabled={synchronizing || loadingClassesExternes}
                  >
                    {synchronizing ? 'Synchronisation...' : 'Synchroniser les classes'}
                  </button>
                )}
              </div>

              {/* Affichage des classes externes */}
              {classesExternes.length > 0 && (
                <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                  <strong>Classes disponibles:</strong>
                  <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                    {classesExternes.map((classe, index) => (
                      <li key={index} style={{ marginBottom: '5px' }}>
                        {classe.libelle || classe.id}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <div style={{ padding: '15px', backgroundColor: '#fff3cd', border: '1px solid #ffc107', borderRadius: '4px', color: '#856404' }}>
              <strong>Information :</strong> Aucune école sélectionnée. L'identifiant de l'école doit être fourni dans l'URL (paramètre ecoleId).
            </div>
          )}

          {/* Affichage des erreurs */}
          {erreurChargement && (
            <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#fee', border: '1px solid #fcc', borderRadius: '4px', color: '#c00' }}>
              <strong>Erreur:</strong> {erreurChargement}
            </div>
          )}
        </div>
      </div>


      <div className="card">
        <h4 style={{ marginBottom: '15px' }}>
          {ecoleSelectionnee 
            ? `Classes synchronisées pour ${ecoleSelectionnee.ecoleclibelle}` 
            : 'Liste des Classes'}
        </h4>
        
        {ecoleSelectionnee ? (
          <>
            {Array.isArray(classes) && classes.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Niveau</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((classe) => (
                    <tr key={classe.id}>
                      <td>{classe.nom}</td>
                      <td>{classe.niveau}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ 
                padding: '30px', 
                textAlign: 'center', 
                backgroundColor: '#fff3cd', 
                border: '1px solid #ffc107',
                borderRadius: '4px'
              }}>
                <div style={{ marginBottom: '15px' }}>
                  <strong style={{ fontSize: '16px', color: '#856404' }}>
                    Aucune classe synchronisée pour cette école
                  </strong>
                </div>
                <p style={{ color: '#856404', marginBottom: '20px' }}>
                  Pour afficher les classes, vous devez d'abord synchroniser les classes depuis l'API externe Pouls Scolaire.
                </p>
                {classesExternes.length > 0 ? (
                  <div>
                    <p style={{ color: '#856404', marginBottom: '15px' }}>
                      <strong>{classesExternes.length} classe(s)</strong> disponible(s) pour synchronisation.
                    </p>
                    <button 
                      className="btn btn-success" 
                      onClick={handleSynchroniser}
                      disabled={synchronizing || loadingClassesExternes}
                      style={{ fontSize: '14px', padding: '10px 20px' }}
                    >
                      {synchronizing ? 'Synchronisation en cours...' : 'Synchroniser les classes maintenant'}
                    </button>
                  </div>
                ) : (
                  <div>
                    {loadingClassesExternes ? (
                      <p style={{ color: '#856404' }}>Chargement des classes disponibles...</p>
                    ) : (
                      <p style={{ color: '#856404' }}>
                        Aucune classe disponible pour cette école dans l'API externe.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div style={{ 
            padding: '30px', 
            textAlign: 'center', 
            color: '#666'
          }}>
            <p>
              Veuillez sélectionner une école ci-dessus pour afficher ses classes synchronisées.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Classes

