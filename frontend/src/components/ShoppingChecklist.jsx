import React, { useEffect, useMemo, useState } from 'react'

export default function ShoppingChecklist({ snapshot, onChange, onClear }) {
  if (!snapshot || !snapshot.itemsByLieu) {
    return (
      <div className="container">
        <h2 className="section-title">Mes courses</h2>
        <p>Aucune liste en cours.</p>
      </div>
    )
  }

  const [hideChecked, setHideChecked] = useState(false)
  const [collapsed, setCollapsed] = useState({})

  // Tous repliés par défaut
  useEffect(() => {
    const lieux = Object.keys(snapshot?.itemsByLieu ?? {})
    const init = Object.fromEntries(lieux.map(l => [l, true]))
    setCollapsed(init)
  }, [JSON.stringify(Object.keys(snapshot?.itemsByLieu ?? {}))])

  const stats = useMemo(() => {
    const byLieu = {}
    let total = 0, done = 0
    for (const [lieu, items] of Object.entries(snapshot?.itemsByLieu ?? {})) {
      const t = items.length
      const d = items.filter(i => i.checked).length
      byLieu[lieu] = { total: t, done: d }
      total += t; done += d
    }
    return { byLieu, total, done }
  }, [snapshot])

  const safeClone = (obj) => { try { if (typeof structuredClone === 'function') return structuredClone(obj) } catch {} return JSON.parse(JSON.stringify(obj)) }

  const toggleItem = (lieu, key) => {
    const next = safeClone(snapshot)
    const list = next.itemsByLieu?.[lieu]; if (!Array.isArray(list)) return
    const idx = list.findIndex(i => i.key === key)
    if (idx !== -1) list[idx].checked = !list[idx].checked
    onChange(next)
  }

  const checkAll = (value) => {
    const next = safeClone(snapshot)
    for (const list of Object.values(next.itemsByLieu ?? {})) list.forEach(i => { i.checked = value })
    onChange(next)
  }

  const expandAll = () => {
    const next = {}; for (const lieu of Object.keys(snapshot?.itemsByLieu ?? {})) next[lieu] = false; setCollapsed(next)
  }
  const collapseAll = () => {
    const next = {}; for (const lieu of Object.keys(snapshot?.itemsByLieu ?? {})) next[lieu] = true; setCollapsed(next)
  }

  const handleClear = () => {
    if (!window.confirm('Vider complètement la liste de courses ?')) return
    if (typeof onClear === 'function') onClear()
    else onChange({ ...snapshot, itemsByLieu: {} })
  }

  const capitalize = (s='') => s.charAt(0).toUpperCase() + s.slice(1)
  const formatQty = (n) => (Math.round((Number(n)+Number.EPSILON)*100)/100).toFixed(2).replace('.', ',')

  return (
    <div className="container">
      <header className="row-wrap" style={{ marginBottom: 12 }}>
        <h2 className="section-title" style={{ marginRight:'auto' }}>
          Mes courses <span style={{ fontSize:13, color:'var(--muted)' }}>({stats.done}/{stats.total} cochés)</span>
        </h2>

        <label className="row">
          <input type="checkbox" checked={hideChecked} onChange={(e)=>setHideChecked(e.target.checked)} />
          <span>Masquer cochés</span>
        </label>

        <button type="button" onClick={collapseAll} className="btn">Tout replier</button>
        <button type="button" onClick={expandAll} className="btn">Tout déplier</button>
        <button type="button" onClick={()=>checkAll(true)} className="btn btn-primary">Tout cocher</button>
        <button type="button" onClick={()=>checkAll(false)} className="btn">Tout décocher</button>
        <button type="button" onClick={handleClear} className="btn btn-danger">Vider la liste</button>
      </header>

      <div>
        {Object.entries(snapshot?.itemsByLieu ?? {}).map(([lieu, items]) => {
          const filtered = hideChecked ? items.filter(i => !i.checked) : items
          const s = stats.byLieu[lieu] || { done:0, total:0 }
          const isCollapsed = !!collapsed[lieu]

          return (
            <section key={lieu} style={{ marginBottom: 16 }}>
              <div className="sticky">
                <button
                  type="button"
                  onClick={() => setCollapsed(prev => ({ ...prev, [lieu]: !prev[lieu] }))}
                  aria-expanded={!isCollapsed}
                  className="accordion"
                >
                  <span style={{ width: 18, display:'inline-block', textAlign:'center' }}>
                    {isCollapsed ? '▶' : '▼'}
                  </span>
                  <span style={{ fontWeight: 600 }}>{capitalize(lieu)}</span>
                  <span style={{ marginLeft: 8, fontSize: 12, color:'var(--muted)' }}>
                    ({s.done}/{s.total})
                  </span>
                </button>
              </div>

              {!isCollapsed && (
                filtered.length > 0 ? (
                  <ul style={{ listStyle:'none', padding:0, margin:'8px 0 0 0' }}>
                    {filtered.map(item => (
                      <li
                        key={item.key}
                        onClick={()=>toggleItem(lieu, item.key)}
                        className="list-item"
                        style={{
                          marginBottom:8,
                          background: item.checked ? 'var(--card-alt)' : 'var(--card)',
                          textDecoration: item.checked ? 'line-through' : 'none',
                          color: item.checked ? '#888' : 'inherit',
                          touchAction:'manipulation',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={()=>toggleItem(lieu, item.key)}
                          onClick={(e)=>e.stopPropagation()}
                          style={{ width:20, height:20 }}
                          aria-label={`Cocher ${item.nom}`}
                        />
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                          <strong>{item.nom}</strong>
                          <span style={{ color:'var(--muted)' }}>
                            {formatQty(item.quantite)} {item.unite}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin:'8px 0 0 28px', color:'var(--muted)', fontSize:13 }}>
                    Aucun élément à afficher.
                  </p>
                )
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
