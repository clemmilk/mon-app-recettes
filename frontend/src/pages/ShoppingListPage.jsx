// frontend/src/pages/ShoppingListPage.jsx
import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

const CHECKLIST_STORAGE_KEY = 'shoppingChecklist_v1'

export default function ShoppingListPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const selectionFromNav = location.state?.selection
  const pbrFromNav = location.state?.peopleByRecipe

  const [selection] = useState(() => {
    if (Array.isArray(selectionFromNav) && selectionFromNav.length > 0) return selectionFromNav
    try {
      const raw = localStorage.getItem('lastSelection')
      const arr = raw ? JSON.parse(raw) : []
      return Array.isArray(arr) ? arr : []
    } catch { return [] }
  })

  const [peopleByRecipe] = useState(() => {
    if (pbrFromNav && typeof pbrFromNav === 'object') return pbrFromNav
    try {
      const raw = localStorage.getItem('peopleByRecipe')
      const obj = raw ? JSON.parse(raw) : {}
      return obj && typeof obj === 'object' ? obj : {}
    } catch { return {} }
  })

  const [courses, setCourses] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [checked, setChecked] = useState(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY)
      const arr = raw ? JSON.parse(raw) : []
      return new Set(Array.isArray(arr) ? arr : [])
    } catch { return new Set() }
  })

  const [collapsedByLieu, setCollapsedByLieu] = useState({})

  useEffect(() => {
    if (!Array.isArray(selection) || selection.length === 0) {
      setCourses(null)
      return
    }
    setLoading(true)
    setError(null)
    api('/api/recettes/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // 👇 on envoie aussi peopleByRecipe
      body: JSON.stringify({ selection, peopleByRecipe })
    })
      .then((data) => {
        setCourses(data || {})
        const initial = {}
        Object.keys(data || {}).forEach(lieu => { initial[lieu] = true }) // replié par défaut
        setCollapsedByLieu(initial)
      })
      .catch((err) => {
        console.error(err)
        setError("Impossible de générer la liste de courses.")
        setCourses(null)
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection?.join('|')])

  useEffect(() => {
    try { localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(Array.from(checked))) } catch {}
  }, [checked])

  const filteredCourses = useMemo(() => courses || {}, [courses])

  const itemKey = (lieu, ing) => `${lieu}||${ing.nom}||${ing.unite || ''}`

  const toggleChecked = (lieu, ing) => {
    const key = itemKey(lieu, ing)
    setChecked(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const clearChecklistOnly = () => {
    if (!window.confirm('Décocher tous les ingrédients ?')) return
    setChecked(new Set())
    try { localStorage.removeItem(CHECKLIST_STORAGE_KEY) } catch {}
  }

  const clearAllAndExit = () => {
    if (!window.confirm('Vider la liste complètement et revenir aux recettes ?')) return
    try {
      localStorage.removeItem(CHECKLIST_STORAGE_KEY)
      localStorage.removeItem('lastSelection')
      localStorage.removeItem('peopleByRecipe')
    } catch {}
    setChecked(new Set())
    setCourses(null)
    navigate('/')
  }

  if (!Array.isArray(selection) || selection.length === 0) {
    return (
      <div className="container">
        <h1>Mes courses</h1>
        <p>Aucune liste en cours.</p>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={() => navigate('/')}>Retour aux recettes</button>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="row" style={{ alignItems: 'center', marginBottom: 12 }}>
        <h1 style={{ margin: 0, flex: 1 }}>Mes courses</h1>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => navigate('/')}>← Retour</button>
          <button className="btn" onClick={clearChecklistOnly}>Tout décocher</button>
          <button className="btn btn-danger" onClick={clearAllAndExit}>Vider la liste</button>
          <button className="btn" onClick={() => setCollapsedByLieu(mapAll(collapsedByLieu, false))}>Tout déplier</button>
          <button className="btn" onClick={() => setCollapsedByLieu(mapAll(collapsedByLieu, true))}>Tout replier</button>
        </div>
      </div>

      {loading && <p>Génération en cours…</p>}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      {!loading && !error && (
        Object.keys(filteredCourses).length === 0 ? (
          <p>Aucun ingrédient à afficher.</p>
        ) : (
          <div className="card" style={{ padding: 12 }}>
            {Object.entries(filteredCourses).map(([lieu, list]) => {
              const collapsed = !!collapsedByLieu[lieu]
              return (
                <div key={lieu} style={{ marginBottom: '1rem', borderBottom: '1px solid #eee', paddingBottom: '0.75rem' }}>
                  <div
                    className="row"
                    style={{ alignItems: 'center', gap: 8, cursor: 'pointer' }}
                    onClick={() => setCollapsedByLieu(prev => ({ ...prev, [lieu]: !prev[lieu] }))}
                    aria-expanded={!collapsed}
                    title={collapsed ? 'Déplier' : 'Replier'}
                  >
                    <span>{collapsed ? '▶' : '▼'}</span>
                    <h3 style={{ margin: 0 }}>
                      {capitalize(lieu)} <span style={{ marginLeft: 8, opacity: 0.7, fontSize: 14 }}>({list.length})</span>
                    </h3>
                  </div>

                  {!collapsed && (
                    <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: 8 }}>
                      {list.map((ing) => {
                        const key = itemKey(lieu, ing)
                        const isChecked = checked.has(key)
                        return (
                          <li
                            key={key}
                            className="row"
                            style={{ alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}
                            onClick={() => toggleChecked(lieu, ing)}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleChecked(lieu, ing)}
                              aria-label={`Cocher ${ing.nom}`}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <span
                              style={{
                                textDecoration: isChecked ? 'line-through' : 'none',
                                opacity: isChecked ? 0.6 : 1
                              }}
                            >
                              {ing.nom}{renderQt(ing)}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        )
      )}
    </div>
  )
}

/* Utils */
function mapAll(obj, collapsed) {
  const next = { ...obj }
  Object.keys(next).forEach(k => { next[k] = collapsed })
  return next
}
function renderQt(ing) {
  const q = Number(ing.quantite) || 0
  const u = String(ing.unite || '')
  if (!q && !u) return null
  const qt = q ? ` : ${formatQty(q)}` : ' :'
  return <span> {qt}{u ? ` ${u}` : ''}</span>
}
function formatQty(n) { return Number(n).toFixed(2).replace(/\.00$/, '').replace('.', ',') }
function capitalize(s = '') { return s.charAt(0).toUpperCase() + s.slice(1) }
