import React, { useEffect, useState } from 'react'

export default function ShoppingList({ selection }) {
  const [courses, setCourses] = useState(null)
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [exclusions, setExclusions] = useState([])

  useEffect(() => {
    if (!Array.isArray(selection) || selection.length === 0) {
      setCourses(null)
      return
    }

    setLoading(true)
    fetch('http://localhost:3001/api/recettes/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selection }),
    })
      .then(res => {
        if (!res.ok) throw new Error(`Erreur génération courses (${res.status})`)
        return res.json()
      })
      .then(data => {
        setCourses(data)
        setErreur(null)
      })
      .catch(err => {
        console.error('Détail erreur back →', err)
        setErreur("Impossible de générer la liste de courses.")
      })
      .finally(() => setLoading(false))
  }, [selection])

  const handleExclude = (ingredientName) => {
    setExclusions(prev => [...prev, ingredientName])
  }

  if (!selection || selection.length === 0) {
    return <p>Sélectionne des recettes pour générer la liste de courses.</p>
  }
  if (loading) return <p>Génération en cours...</p>
  if (erreur) return <p style={{ color: 'red' }}>{erreur}</p>

  return (
    <div>
      <h2>Liste de courses par lieu</h2>
      {courses ? (
        Object.entries(courses).map(([lieu, ingredients]) => {
          const àAfficher = ingredients.filter(ing => !exclusions.includes(ing.nom))
          if (àAfficher.length === 0) return null
          return (
            <div key={lieu} style={{ marginBottom: '1.5rem' }}>
              <h3>{lieu.charAt(0).toUpperCase() + lieu.slice(1)}</h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {àAfficher.map((ing, idx) => (
                  <li key={idx} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.25rem'
                  }}>
                    {/* Croix rouge (Unicode) pour exclure */}
                    <button
                      type="button"
                      onClick={() => handleExclude(ing.nom)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#e74c3c',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        lineHeight: '1',
                        marginRight: '0.5rem',
                      }}
                    >
                      ✖
                    </button>

                    {/* Nom et quantité */}
                    <span>
                      {ing.nom} : {ing.quantite.toFixed(2).replace('.', ',')} {ing.unite}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      ) : (
        <p>Aucune donnée à afficher.</p>
      )}
    </div>
  )
}
