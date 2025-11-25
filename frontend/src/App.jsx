import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import Eleves from './components/Eleves'
import Incidents from './components/Incidents'
import NotesConduite from './components/NotesConduite'
import Classes from './components/Classes'
import { useSessionTimeout } from './hooks/useSessionTimeout'
import { resetSession, hasEcoleId, getTimeRemaining } from './utils/session'
import './index.css'

function App() {
  const [showSessionInfo, setShowSessionInfo] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(null)

  // Gérer le timeout de session (30 minutes d'inactivité)
  useSessionTimeout(30 * 60 * 1000, () => {
    alert('Votre session a expiré par inactivité. La page va être rechargée.')
    window.location.href = window.location.pathname
  })

  // Mettre à jour le temps restant toutes les minutes
  useEffect(() => {
    const updateTimeRemaining = () => {
      if (hasEcoleId()) {
        const remaining = getTimeRemaining()
        setTimeRemaining(remaining)
        setShowSessionInfo(true)
      } else {
        setShowSessionInfo(false)
        setTimeRemaining(null)
      }
    }

    updateTimeRemaining()
    const interval = setInterval(updateTimeRemaining, 60000) // Mettre à jour toutes les minutes

    return () => clearInterval(interval)
  }, [])

  const formatTimeRemaining = (ms) => {
    if (!ms || ms <= 0) return 'Expiré'
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    if (minutes > 0) {
      return `${minutes} min ${seconds}s`
    }
    return `${seconds}s`
  }

  const handleResetSession = () => {
    if (window.confirm('Êtes-vous sûr de vouloir vous déconnecter ? Vous devrez fournir à nouveau l\'identifiant de l\'école.')) {
      resetSession()
    }
  }

  return (
    <Router>
      <div className="container">
        <div className="header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h1>Gestion de la Note de Conduite</h1>
              <p>Ministère de l'Éducation Nationale et de l'Alphabétisation - Côte d'Ivoire</p>
            </div>
            {showSessionInfo && (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                {timeRemaining && timeRemaining > 0 && (
                  <div style={{ 
                    padding: '8px 12px', 
                    backgroundColor: timeRemaining < 5 * 60 * 1000 ? '#fff3cd' : '#e7f3ff', 
                    border: `1px solid ${timeRemaining < 5 * 60 * 1000 ? '#ffc107' : '#2196F3'}`, 
                    borderRadius: '4px',
                    fontSize: '12px'
                  }}>
                    <strong>Session :</strong> {formatTimeRemaining(timeRemaining)}
                  </div>
                )}
                <button
                  onClick={handleResetSession}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}
                  title="Se déconnecter"
                >
                  Se déconnecter
                </button>
              </div>
            )}
          </div>
        </div>

        <nav className="nav">
          <Link to="/">Élèves</Link>
          <Link to="/classes">Classes</Link>
          <Link to="/incidents">Incidents</Link>
          <Link to="/notes-conduite">Notes de Conduite</Link>
        </nav>

        <Routes>
          <Route path="/" element={<Eleves />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/incidents" element={<Incidents />} />
          <Route path="/notes-conduite" element={<NotesConduite />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App

