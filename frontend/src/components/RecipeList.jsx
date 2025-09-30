// frontend/src/components/RecipeList.jsx
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'

const TAGS = ['été', 'hiver', 'végé', 'viande', 'poisson', 'salade', 'dessert', 'tarte']

export default function RecipeList({ onSelectionMetaChange, onModifierRecette, onSuppression }) {
  const [recettes, setRecettes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [checked, setChecked] = useState(new Set())
  const [people, setPeople] = useState({})
  const [activeTags, setActiveTags] = useState(new Set())

  const loadRecettes = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api('/api/recettes')
      setRecettes(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error(e)
      setError("Impossible de charger les recettes.")
      setRecettes([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecettes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 🚩 remonte sélection + nb personnes
  useEffect(() => {
    onSelectionMetaChange?.({
      selection: Array.from(checked),
      peopleByRecipe: { ...people }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, people])

  const filteredRecettes = useMemo(() => {
    if (!activeTags.size) return recettes
    return recettes.filter(r => {
      const t = Array.isArray(r.tags) ? r.tags : []
      return Array.from(activeTags).every(tag => t.includes(tag))
    })
  }, [recettes, activeTags])

  const toggleChecked = (nom) => {
    setChecked(prev => {
      const next = new Set(prev)
      next.has(nom) ? next.delete(nom) : next.add(nom)
      return next
    })
  }

  const toggleTagFilter = (tag) => {
    setActiveTags(prev => {
      const next = new Set(prev)
      next.has(tag) ? next.delete(tag) : next.add(tag)
      return next
    })
  }

  const handlePeopleChange = (nom, val) => {
    const n = Math.max(1, Number(val) || 1)
    setPeople(prev => ({ ...prev, [nom]: n }))
  }

  const handleDelete = async (nom) => {
    if (!window.confirm(`Supprimer "${nom}" ?`)) return
    try {
      await api(`/api/recettes/${encodeURIComponent(nom)}`, { method: 'DELETE' })
      await loadRecettes()
      setChecked(prev => { const next = new Set(prev); next.delete(nom); return next })
      onSuppression?.()
    } catch (e) {
      console.error(e)
      alert('Suppression impossible.')
    }
  }

  if (loading) return <p>Chargement…</p>
  if (error) return <p style={{ color: 'crimson' }}>{error}</p>

  return (
    <div>
      {/* Filtres tags */}
      <div className="card" style={{ padding: 12, marginBottom: 12 }}>
        <div className="row-wrap" style={{ alignItems: 'center' }}>
          <strong style={{ marginRight: 8 }}>Filtres :</strong>
          {TAGS.map(tag => {
            const isOn = activeTags.has(tag)
            return (
              <label key={tag} className="row" style={{ gap: 6 }}>
                <input type="checkbox" checked={isOn} onChange={() => toggleTagFilter(tag)} />
                <span>{tag}</span>
              </label>
            )
          })}
          {activeTags.size > 0 && (
            <button type="button" className="btn" onClick={() => setActiveTags(new Set())}>
              Effacer filtres
            </button>
          )}
        </div>
      </div>

      {filteredRecettes.length === 0 ? (
        <p>Aucune recette ne correspond aux filtres sélectionnés.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {filteredRecettes.map((r) => {
            const isChecked = checked.has(r.nom)
            const pour = people[r.nom] ?? r.pour ?? 4
            return (
              <li key={r.nom} className="list-item" style={{ marginBottom: 8, alignItems: 'center' }}>
                {/* case à cocher */}
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleChecked(r.nom)}
                  aria-label={`Sélectionner ${r.nom}`}
                />

                {/* clic sur le nom = toggle sélection */}
                <button
                  type="button"
                  onClick={() => toggleChecked(r.nom)}
                  className="btn"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: '6px 8px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  aria-pressed={isChecked}
                  title={isChecked ? 'Désélectionner' : 'Sélectionner'}
                >
                  <strong>{r.nom}</strong>
                </button>

                <div className="row" style={{ marginLeft: 'auto', gap: 6 }}>
                  <label className="row" style={{ gap: 6 }}>
                    <span>Pour</span>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      value={pour}
                      onChange={(e) => handlePeopleChange(r.nom, e.target.value)}
                      style={{ width: 80, height: 36 }}
                    />
                    <span>pers.</span>
                  </label>

                  {r.lien && (
                    <a
                      href={r.lien}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn"
                      title="Voir recette"
                    >
                      Voir recette
                    </a>
                  )}

                  <button className="btn" onClick={() => onModifierRecette?.(r)} title="Modifier">
                    Modifier
                  </button>
                  <button className="btn btn-danger" onClick={() => handleDelete(r.nom)} title="Supprimer">
                    Supprimer
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
