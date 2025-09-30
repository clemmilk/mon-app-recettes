import React from "react"
import { useLocation, useNavigate } from "react-router-dom"
import RecipeForm from "../components/RecipeForm"

export default function AddRecipePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const recette = location.state?.recette // si présent → édition

  return (
    <div style={{ padding: "1.25rem", maxWidth: 780, margin: "0 auto" }}>
      <h1 style={{ marginTop: 0 }}>
        {recette ? "Modifier la recette" : "Ajouter une recette"}
      </h1>
      <RecipeForm
        recette={recette}
        onFinish={() => navigate("/")}
      />
    </div>
  )
}
