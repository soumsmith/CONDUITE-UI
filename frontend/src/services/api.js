import axios from 'axios'
import { updateActivity } from '../utils/session'

const VITE_API_URL = 'https://api-conduite.pouls-scolaire.net/api'

const api = axios.create({
  baseURL: VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Intercepteur pour mettre à jour l'activité lors des requêtes API réussies
api.interceptors.response.use(
  (response) => {
    // Mettre à jour l'activité à chaque requête réussie
    updateActivity()
    return response
  },
  (error) => {
    // Même en cas d'erreur, mettre à jour l'activité (l'utilisateur a interagi)
    updateActivity()
    return Promise.reject(error)
  }
)

export const eleveService = {
  getAll: (ecoleId) => api.get('/eleves', ecoleId ? { params: { ecoleId } } : {}),
  getById: (id) => api.get(`/eleves/${id}`),
  getByClasse: (classeId) => api.get(`/eleves/classe/${classeId}`),
  create: (eleve) => api.post('/eleves', eleve),
  update: (id, eleve) => api.put(`/eleves/${id}`, eleve),
  delete: (id) => api.delete(`/eleves/${id}`),
}

export const classeService = {
  getAll: (ecoleId) => api.get('/classes', { params: { ...(ecoleId ? { ecoleId } : {}), _t: Date.now() } }),
  getById: (id) => api.get(`/classes/${id}`),
  create: (classe) => api.post('/classes', classe),
  update: (id, classe) => api.put(`/classes/${id}`, classe),
  delete: (id) => api.delete(`/classes/${id}`),
}

export const poulsScolaireService = {
  getAllEcoles: () => api.get('/pouls-scolaire/ecoles'),
  getClasses: (ecoleId) => api.get('/pouls-scolaire/classes', { params: { ecoleId } }),
  synchroniserClasses: (ecoleId) => api.post('/pouls-scolaire/synchroniser-classes', null, { params: { ecoleId } }),
  getAnneeScolaire: (ecoleId) => api.get('/pouls-scolaire/annee-scolaire', { params: { ecoleId } }),
  getEleves: (ecoleId, anneeId) => api.get('/pouls-scolaire/eleves', { params: { ecoleId, anneeId } }),
  synchroniserEleves: (ecoleId, anneeId) => api.post('/pouls-scolaire/synchroniser-eleves', null, { params: { ecoleId, anneeId } }),
  getAllPeriodes: () => api.get('/pouls-scolaire/periodes'),
}

export const incidentService = {
  getAll: () => api.get('/incidents'),
  getById: (id) => api.get(`/incidents/${id}`),
  getByEleve: (eleveId) => api.get(`/incidents/eleve/${eleveId}`),
  create: (incident) => api.post('/incidents', incident),
  update: (id, incident) => api.put(`/incidents/${id}`, incident),
  delete: (id) => api.delete(`/incidents/${id}`),
}

export const noteConduiteService = {
  getAll: () => api.get('/notes-conduite'),
  getById: (id) => api.get(`/notes-conduite/${id}`),
  getByEleve: (eleveId) => api.get(`/notes-conduite/eleve/${eleveId}`),
  getByEleveAndTrimestre: (eleveId, trimestre, annee) =>
    api.get(`/notes-conduite/eleve/${eleveId}/trimestre/${trimestre}/annee/${annee}`),
  calculer: (eleveId, trimestre, annee) =>
    api.post(`/notes-conduite/calculer?eleveId=${eleveId}&trimestre=${trimestre}&annee=${annee}`),
  calculerParMatricule: (matricule, trimestre, annee) =>
    api.post(`/notes-conduite/calculer/matricule?matricule=${matricule}&trimestre=${trimestre}&annee=${annee}`),
  calculerPourClasse: (classeId, trimestre, annee) =>
    api.post(`/notes-conduite/calculer/classe?classeId=${classeId}&trimestre=${trimestre}&annee=${annee}`),
  calculerPourTous: (trimestre, annee) =>
    api.post(`/notes-conduite/calculer/tous?trimestre=${trimestre}&annee=${annee}`),
  exporterVersPoulsScolaire: (classeId, trimestre, annee, ecoleId) =>
    api.post(`/notes-conduite/exporter-vers-pouls-scolaire?classeId=${classeId}&trimestre=${trimestre}&annee=${annee}&ecoleId=${ecoleId}`),
  create: (note) => api.post('/notes-conduite', note),
  update: (id, note) => api.put(`/notes-conduite/${id}`, note),
  delete: (id) => api.delete(`/notes-conduite/${id}`),
}

export default api

