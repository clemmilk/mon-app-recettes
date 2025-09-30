// frontend/src/components/RecipesImportExport.jsx
import React, { useState } from "react";

export default function RecipesImportExport() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleExport = () => {
    // ouvre le téléchargement du CSV
    window.location.href = "http://localhost:3001/api/recettes/export/csv";
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setBusy(true);
      setResult(null);
      setError(null);
      const text = await file.text();

      const res = await fetch("http://localhost:3001/api/recettes/import/csv", {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: text,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Erreur import (${res.status})`);
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || "Erreur lors de l’import");
    } finally {
      setBusy(false);
      e.target.value = ""; // reset input pour pouvoir ré-importer le même fichier
    }
  };

  return (
    <div style={{
      border: "1px solid #eee",
      padding: "12px",
      borderRadius: 10,
      background: "#fafafa",
      display: "grid",
      gap: 10
    }}>
      <h3>Exporter / Importer les recettes (CSV)</h3>

      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <button onClick={handleExport} style={btn("solid")} disabled={busy}>
          ⬇️ Exporter CSV
        </button>

        <label style={{ ...btn("outline"), display: "inline-block", cursor: "pointer" }}>
          ⬆️ Importer CSV
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleImport}
            style={{ display: "none" }}
          />
        </label>

        {busy && <span>Import en cours…</span>}
      </div>

      {result && (
        <p style={{ color: "#2ecc71", margin: 0 }}>
          {result.message} — Importées: <strong>{result.importees}</strong>, Doublons ignorés: <strong>{result.doublons}</strong>
        </p>
      )}
      {error && <p style={{ color: "red", margin: 0 }}>{error}</p>}
      <small style={{ color: "#666" }}>
        Format CSV : <code>nom,personnes,tags,ingredient_nom,ingredient_quantite,ingredient_unite,ingredient_lieu</code><br />
        Les tags sont séparés par <code>|</code>. Une ligne = un ingrédient.
      </small>
    </div>
  );
}

function btn(variant = "solid") {
  const base = {
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid transparent",
    background: "#2ecc71",
    color: "#fff",
    cursor: "pointer",
    fontSize: 14,
  };
  if (variant === "outline") {
    return { ...base, background: "#fff", color: "#333", border: "1px solid #ccc" };
  }
  return base;
}
