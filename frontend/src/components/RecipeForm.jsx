// frontend/src/components/RecipeForm.jsx
import React, { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

const TAGS = ['été', 'hiver', 'végé', 'viande', 'poisson', 'salade', 'dessert', 'tarte']
const LIEUX = ['marché', 'supermarché', 'épicerie bio', 'boucherie', 'boulangerie', 'fromagerie', 'surgelé']

export default function RecipeForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const recetteInitiale = location.state?.recette || null

  const [nom, setNom] = useState(recetteInitiale?.nom ?? '')
  const [pour, setPour] = useState(recetteInitiale?.pour ?? 4)
  const [lien, setLien] = useState(recetteInitiale?.lien ?? '')
  const [tags, setTags] = useState(Array.isArray(recetteInitiale?.tags) ? recetteInitiale.tags : [])

  const [ingredients, setIngredients] = useState(() => {
    const src = Array.isArray(recetteInitiale?.ingredients) ? recetteInitiale.ingredients : []
    if (src.length === 0) return [emptyIng()]
    return src.map(i => ({
      nom: i?.nom ?? '',
      quantite: i?.quantite ?? '',
      unite: i?.unite ?? '',
      lieu: i?.lieu ?? 'supermarché',
    }))
  })

  const isEdit = !!recetteInitiale

  // --- Validation légère (n’empêche pas la saisie) ---
  const errors = useMemo(() => {
    const e = {}
    if (!nom.trim()) e.nom = 'Nom requis'
    if (!(Number(pour) > 0)) e.pour = 'Nombre invalide'
    if (lien && !isLikelyUrl(lien)) e.lien = 'URL invalide'
    return e
  }, [nom, pour, lien])

  // --- Helpers de mise à jour contrôlée (garantit la saisie) ---
  const updateIngredient = (index, patch) => {
    setIngredients(prev => {
      const next = prev.map((ing, i) => (i === index ? { ...ing, ...patch } : ing))
      return next
    })
  }
  const addIngredient = () => setIngredients(prev => [...prev, emptyIng()])
  const removeIngredient = (index) => {
    setIngredients(prev => (prev.length > 1 ? prev.filter((_, i) => i !== index) : [emptyIng()]))
  }
  const toggleTag = (t) => setTags(prev => (prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]))

  const handleSubmit = async (e) => {
    e.preventDefault()
    // on laisse soumettre même si des champs optionnels vides
    const payload = {
      nom: nom.trim(),
      pour: Math.max(1, Number(pour) || 1),
      lien: lien.trim() || undefined,
      tags,
      ingredients: ingredients
        .map(ing => ({
          nom: String(ing.nom ?? '').trim(),
          quantite: ing.quantite === '' ? 0 : Number(ing.quantite) || 0,
          unite: String(ing.unite ?? '').trim(),
          lieu: String(ing.lieu ?? '').trim() || 'supermarché',
        }))
        .filter(ing => ing.nom) // on enlève les lignes vides
    }

    try {
      if (isEdit) {
        await api(`/api/recettes/${encodeURIComponent(recetteInitiale.nom)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        alert('Recette mise à jour ✅')
      } else {
        await api('/api/recettes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        alert('Recette ajoutée ✅')
      }
      navigate('/')
    } catch (err) {
      console.error(err)
      alert("Impossible d'enregistrer la recette.")
    }
  }

  return (
    <div className="container">
      <h1 style={{ marginTop: 0 }}>{isEdit ? 'Modifier la recette' : 'Ajouter une recette'}</h1>

      <form onSubmit={handleSubmit} className="card" style={{ padding: 16 }}>
        {/* Nom */}
        <div className="field">
          <label>Nom de la recette</label>
          <input
            className="input"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder="Ex : Tarte aux fraises"
            autoFocus
          />
          {errors.nom && <small style={{ color: 'crimson' }}>{errors.nom}</small>}
        </div>

        {/* Pour */}
        <div className="field">
          <label>Quantité pour (personnes)</label>
          <input
            className="input"
            type="number"
            min={1}
            value={pour}
            onChange={(e) => setPour(e.target.value)}
          />
          {errors.pour && <small style={{ color: 'crimson' }}>{errors.pour}</small>}
        </div>

        {/* Lien */}
        <div className="field">
          <label>Lien (optionnel)</label>
          <input
            className="input"
            value={lien}
            onChange={(e) => setLien(e.target.value)}
            placeholder="https://exemple.com/ma-recette"
            inputMode="url"
          />
          {errors.lien && <small style={{ color: 'crimson' }}>{errors.lien}</small>}
        </div>

        {/* Tags en boutons */}
        <div className="field">
          <label>Tags</label>
          <div className="row-wrap">
            {TAGS.map((t) => {
              const active = tags.includes(t)
              return (
                <button
                  type="button"
                  key={t}
                  className={`btn ${active ? 'btn-primary' : ''}`}
                  onClick={() => toggleTag(t)}
                  aria-pressed={active}
                >
                  {t}
                </button>
              )
            })}
          </div>
        </div>

        {/* Ingrédients */}
        <div className="field">
          <label>Ingrédients</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ingredients.map((ing, idx) => (
              <div key={idx} className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
                <input
                  className="input"
                  style={{ flex: 2 }}
                  placeholder="Nom (ex: Fraises)"
                  value={ing.nom ?? ''}                         // ← garantit une string
                  onChange={(e) => updateIngredient(idx, { nom: e.target.value })}
                />
                <input
                  className="input"
                  style={{ width: 110 }}
                  type="number"
                  step="0.01"
                  placeholder="Qté"
                  value={ing.quantite ?? ''}                    // ← contrôlé
                  onChange={(e) => updateIngredient(idx, { quantite: e.target.value })}
                  inputMode="decimal"
                />
                <input
                  className="input"
                  style={{ width: 120 }}
                  placeholder="Unité (ex: g, ml, pièce)"
                  value={ing.unite ?? ''}
                  onChange={(e) => updateIngredient(idx, { unite: e.target.value })}
                />
                <select
                  className="select"
                  style={{ width: 170 }}
                  value={ing.lieu ?? 'supermarché'}
                  onChange={(e) => updateIngredient(idx, { lieu: e.target.value })}
                >
                  {LIEUX.map(l => <option key={l} value={l}>{capitalize(l)}</option>)}
                </select>

                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => removeIngredient(idx)}
                  title="Supprimer cet ingrédient"
                >
                  Supprimer
                </button>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 8 }}>
            <button type="button" className="btn" onClick={addIngredient}>+ Ajouter un ingrédient</button>
          </div>
        </div>

        {/* Actions */}
        <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="btn" onClick={() => navigate(-1)}>Annuler</button>
          <button type="submit" className="btn btn-primary">
            {isEdit ? 'Enregistrer les modifications' : 'Ajouter la recette'}
          </button>
        </div>
      </form>
    </div>
  )
}

/* Utils */
function emptyIng() {
  return { nom: '', quantite: '', unite: '', lieu: 'supermarché' }
}
function isLikelyUrl(str) {
  try { const u = new URL(str); return !!u.protocol && !!u.host } catch { return false }
}
function capitalize(s = '') { return s.charAt(0).toUpperCase() + s.slice(1) }
