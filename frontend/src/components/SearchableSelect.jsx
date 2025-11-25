import React, { useState, useRef, useEffect } from 'react'

const SearchableSelect = ({
  options = [],
  value,
  onChange,
  placeholder = 'Rechercher et sélectionner...',
  getOptionLabel = (option) => option.label || option.toString(),
  getOptionValue = (option) => option.value || option.id || option,
  disabled = false,
  required = false,
  searchFields = [], // Champs à utiliser pour la recherche
  displayFormat = null, // Fonction pour formater l'affichage
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredOptions, setFilteredOptions] = useState(options)
  const wrapperRef = useRef(null)
  const inputRef = useRef(null)

  // Filtrer les options en fonction du terme de recherche
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredOptions(options)
    } else {
      const term = searchTerm.toLowerCase()
      const filtered = options.filter(option => {
        const label = getOptionLabel(option).toLowerCase()
        
        // Recherche dans les champs spécifiés
        if (searchFields.length > 0) {
          return searchFields.some(field => {
            const fieldValue = option[field]
            return fieldValue && fieldValue.toString().toLowerCase().includes(term)
          }) || label.includes(term)
        }
        
        return label.includes(term)
      })
      setFilteredOptions(filtered)
    }
  }, [searchTerm, options, getOptionLabel, searchFields])

  // Fermer le dropdown si on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
        // Ne pas réinitialiser searchTerm ici, on garde la valeur sélectionnée
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [isOpen])

  // Focus sur l'input quand le dropdown s'ouvre
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  // Trouver l'option sélectionnée (comparaison avec conversion de type pour gérer les nombres et chaînes)
  const selectedOption = options.find(opt => {
    const optValue = getOptionValue(opt)
    // Convertir les deux en chaînes pour la comparaison
    return String(optValue) === String(value) || optValue === value
  })

  const handleSelect = (option) => {
    onChange(getOptionValue(option))
    setIsOpen(false)
    setSearchTerm('')
  }

  const handleInputChange = (e) => {
    const newValue = e.target.value
    setSearchTerm(newValue)
    if (!isOpen) {
      setIsOpen(true)
    }
  }

  const handleInputFocus = (e) => {
    if (!disabled) {
      setIsOpen(true)
      // Vider le champ pour permettre la recherche
      setSearchTerm('')
      // Sélectionner tout le texte si une valeur est déjà sélectionnée
      setTimeout(() => {
        if (e.target) {
          e.target.select()
        }
      }, 0)
    }
  }

  const handleInputClick = (e) => {
    if (!disabled) {
      if (!isOpen) {
        setIsOpen(true)
        setSearchTerm('')
      }
      // Focus sur l'input pour permettre la saisie immédiate
      e.target.focus()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      setSearchTerm('')
    } else if (e.key === 'Enter' && filteredOptions.length === 1) {
      // Si une seule option est filtrée, la sélectionner avec Enter
      handleSelect(filteredOptions[0])
      e.preventDefault()
    }
  }

  const displayValue = selectedOption 
    ? (displayFormat ? displayFormat(selectedOption) : getOptionLabel(selectedOption))
    : ''

  // Déterminer la valeur à afficher dans l'input
  // Quand le dropdown est ouvert, on affiche toujours searchTerm pour permettre la recherche
  // Quand il est fermé, on affiche la valeur sélectionnée
  const inputValue = isOpen ? searchTerm : displayValue

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%' }}>
      <div
        style={{
          position: 'relative',
          cursor: disabled ? 'not-allowed' : 'text',
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onClick={handleInputClick}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          readOnly={false}
          autoComplete="off"
          style={{
            width: '100%',
            padding: '8px 30px 8px 8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px',
            cursor: disabled ? 'not-allowed' : 'text',
            backgroundColor: disabled ? '#f5f5f5' : 'white',
          }}
        />
        <span
          style={{
            position: 'absolute',
            right: '8px',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
            color: '#666',
          }}
        >
          {isOpen ? '▲' : '▼'}
        </span>
      </div>

      {isOpen && !disabled && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1000,
            backgroundColor: 'white',
            border: '1px solid #ddd',
            borderRadius: '4px',
            marginTop: '4px',
            maxHeight: '300px',
            overflowY: 'auto',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option, index) => {
              const optionValue = getOptionValue(option)
              const optionLabel = getOptionLabel(option)
              const isSelected = optionValue === value
              
              return (
                <div
                  key={optionValue || index}
                  onClick={() => handleSelect(option)}
                  style={{
                    padding: '10px',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? '#e3f2fd' : 'white',
                    borderBottom: '1px solid #f0f0f0',
                    transition: 'background-color 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.target.style.backgroundColor = '#f5f5f5'
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.target.style.backgroundColor = 'white'
                  }}
                >
                  {displayFormat ? displayFormat(option) : optionLabel}
                </div>
              )
            })
          ) : (
            <div
              style={{
                padding: '10px',
                textAlign: 'center',
                color: '#666',
                fontStyle: 'italic',
              }}
            >
              Aucun résultat trouvé
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SearchableSelect

