// frontend/src/pages/HomePage.jsx
import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import RecipeList from '../components/RecipeList'
import { api } from '../lib/api'

export default function HomePage() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [listKey, setListKey] = useState(0)
  const [selection, setSelection] = useState(new Set())
  const [peopleByRecipe, setPeopleByRecipe] = useState({})

  /* -------- EXPORT -------- */

  async function fetchAllRecettes() {
    try {
      const data = await api('/api/recettes')
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error(e)
      alert("Impossible de charger les recettes pour l'export.")
      return []
    }
  }

  function download(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function toCsv(recettes) {
    const headers = [
      'nom','pour','lien','tags',
      'ingredient_nom','ingredient_quantite','ingredient_unite','ingredient_lieu',
    ]
    const lines = [headers.join(',')]

    for (const r of recettes) {
      const tags = Array.isArray(r.tags) ? r.tags.join('|') : ''
      const ings = Array.isArray(r.ingredients) ? r.ingredients : []
      if (ings.length === 0) {
        lines.push([
          csvCell(r.nom), r.pour ?? '', csvCell(r.lien ?? ''), csvCell(tags), '', '', '', ''
        ].join(','))
      } else {
        for (const ing of ings) {
          lines.push([
            csvCell(r.nom), r.pour ?? '', csvCell(r.lien ?? ''), csvCell(tags),
            csvCell(ing.nom ?? ''), ing.quantite ?? '', csvCell(ing.unite ?? ''), csvCell(ing.lieu ?? '')
          ].join(','))
        }
      }
    }
    return lines.join('\n')
  }
  function csvCell(v) { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s }

  async function handleExport(e) {
    const recettes = await fetchAllRecettes()
    if (recettes.length === 0) return alert('Aucune recette à exporter.')
    if (e?.altKey) {
      download('recettes.json', JSON.stringify(recettes, null, 2), 'application/json')
    } else {
      download('recettes.csv', toCsv(recettes), 'text/csv;charset=utf-8')
    }
  }

  /* -------- IMPORT -------- */

  function openImportDialog() { fileInputRef.current?.click() }

  async function handleFileChange(ev) {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    const name = file.name.toLowerCase()
    try {
      if (name.endsWith('.json')) await importJson(file)
      else if (name.endsWith('.csv')) await importCsv(file)
      else return alert("Format non reconnu. Importez un fichier .csv ou .json.")
      setListKey(k => k + 1)
      alert('Import terminé ✅')
    } catch (err) {
      console.error(err)
      alert(`Échec de l'import : ${err.message || err}`)
    }
  }

  async function importJson(file) {
    const text = await file.text()
    let recettes
    try { recettes = JSON.parse(text) } catch { throw new Error('JSON invalide') }
    if (!Array.isArray(recettes)) throw new Error('Le JSON doit contenir un tableau de recettes')
    await upsertRecettes(recettes)
  }

  async function importCsv(file) {
    const raw = await file.text()
    const rows = parseCsvFlexible(raw)
    if (!rows.length) throw new Error('CSV vide ou illisible')

    const map = new Map()
    for (const r of rows) {
      const nom = (r.nom || '').trim()
      if (!nom) continue

      const recette = map.get(nom) || {
        nom,
        pour: toInt(r.pour, 4),
        lien: (r.lien || '').trim() || undefined,
        tags: parseTags(r.tags),
        ingredients: []
      }

      const ingNom = (r.ingredient_nom || '').trim()
      if (ingNom) {
        recette.ingredients.push({
          nom: ingNom,
          quantite: toFloat(r.ingredient_quantite, 0),
          unite: (r.ingredient_unite || '').trim(),
          lieu: (r.ingredient_lieu || '').trim() || 'supermarché'
        })
      }
      map.set(nom, recette)
    }

    const recettes = Array.from(map.values())
    if (recettes.length === 0) throw new Error('Aucune recette valide trouvée')
    await upsertRecettes(recettes)
  }

  async function upsertRecettes(recettes) {
    let existantes = []
    try {
      const res = await api('/api/recettes')
      if (Array.isArray(res)) existantes = res
      else if (res && Array.isArray(res.data)) existantes = res.data
      else if (typeof res === 'string') {
        try { const parsed = JSON.parse(res); if (Array.isArray(parsed)) existantes = parsed } catch {}
      }
    } catch (e) {
      console.warn('Lecture des recettes existantes impossible (on continue vide) :', e)
    }

    const existingSet = new Set(
      existantes
        .map(r => (r && typeof r === 'object' ? r.nom : null))
        .filter(Boolean)
    )

    for (const r of recettes) {
      const payload = {
        nom: String(r.nom || '').trim(),
        pour: Math.max(1, Number(r.pour) || 4),
        lien: r.lien ? String(r.lien).trim() : undefined,
        tags: Array.isArray(r.tags) ? r.tags : [],
        ingredients: Array.isArray(r.ingredients)
          ? r.ingredients
              .map(i => ({
                nom: String(i.nom || '').trim(),
                quantite: Number(i.quantite) || 0,
                unite: String(i.unite || '').trim(),
                lieu: String(i.lieu || '').trim() || 'supermarché'
              }))
              .filter(i => i.nom)
          : []
      }
      if (!payload.nom) continue

      if (existingSet.has(payload.nom)) {
        await api(`/api/recettes/${encodeURIComponent(payload.nom)}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        })
      } else {
        await api('/api/recettes', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        })
      }
    }
  }

  /* ---- CSV helpers ---- */

  function parseCsvFlexible(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1)
    const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim() !== '')
    if (lines.length === 0) return []
    const headerLine = lines[0]
    const sep = [',', ';'].map(s => ({ s, n: splitCsvLine(headerLine, s).length })).sort((a,b)=>b.n-a.n)[0].s
    const headers = splitCsvLine(headerLine, sep).map(h => normalizeHeader(h))
    const out = []
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i], sep)
      if (cols.every(c => c.trim() === '')) continue
      const row = {}
      for (let j = 0; j < headers.length; j++) row[headers[j]] = (cols[j] ?? '').trim()
      out.push(row)
    }
    return out
  }
  function splitCsvLine(line, sep) {
    const out = []; let cur = ''; let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++ } else { inQuotes = !inQuotes }
      } else if (ch === sep && !inQuotes) { out.push(cur); cur = '' }
      else { cur += ch }
    }
    out.push(cur); return out
  }
  function normalizeHeader(h) {
    return String(h || '')
      .trim().toLowerCase().replace(/\s+/g,'_')
      .replace(/é|è|ê/g,'e').replace(/ô|ö|ò|ó/g,'o').replace(/à|â|ä/g,'a')
      .replace(/ù|û|ü/g,'u').replace(/ç/g,'c')
      .replace(/^pour_?$/,'pour')
      .replace(/^ingredient\s*nom$/,'ingredient_nom')
      .replace(/^ingredient\s*quantite$/,'ingredient_quantite')
      .replace(/^ingredient\s*unite$/,'ingredient_unite')
      .replace(/^ingredient\s*lieu$/,'ingredient_lieu')
  }
  function parseTags(v) {
    if (!v) return []
    const raw = String(v)
    const parts = raw.includes('|') ? raw.split('|') : raw.split(',')
    return parts.map(t => t.trim()).filter(Boolean)
  }
  function toInt(v, d=0){ const n=parseInt(String(v).trim(),10); return Number.isFinite(n)&&n>0?n:d }
  function toFloat(v,d=0){ if(v==null||v==='')return d; const n=parseFloat(String(v).replace(',','.')); return Number.isFinite(n)?n:d }

  /* -------- RENDER -------- */

  const nbSel = selection.size

  return (
    <div className="container">
      <div className="row" style={{ alignItems: 'center', marginBottom: 12 }}>
        <h1 style={{ margin: 0, flex: 1 }}>Recettes</h1>

        {/* Ordre : Générer → Ajouter → Importer → Exporter */}
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            disabled={nbSel === 0}
            onClick={() => {
              const selectionArray = Array.from(selection)
              localStorage.setItem('lastSelection', JSON.stringify(selectionArray))
              localStorage.setItem('peopleByRecipe', JSON.stringify(peopleByRecipe || {}))
              navigate('/courses', { state: { selection: selectionArray, peopleByRecipe } })
            }}
            title={nbSel === 0 ? 'Sélectionnez au moins une recette' : 'Générer la liste de courses'}
          >
            Générer la liste de courses
          </button>

          <button className="btn" onClick={() => navigate('/add')}>Ajouter une recette</button>

          <button className="btn" onClick={openImportDialog} title="Importer recettes (CSV ou JSON)">
            Importer recettes
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <button className="btn" onClick={handleExport} title="Exporter recettes (CSV, Alt+clic = JSON)">
            Exporter recettes
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 12 }}>
        <RecipeList
          key={listKey}
          onSelectionMetaChange={({ selection: selArr, peopleByRecipe: pbr }) => {
            setSelection(new Set(selArr || []))
            setPeopleByRecipe(pbr || {})
          }}
          onModifierRecette={(recette) => navigate('/add', { state: { recette } })}
          onSuppression={() => setListKey(k => k + 1)}
        />
      </div>
    </div>
  )
}
