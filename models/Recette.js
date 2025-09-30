// models/Recette.js
const mongoose = require('mongoose');

const IngredientSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true },
  quantite: { type: Number, required: true, default: 0 },
  unite: { type: String, default: '' },
  lieu: { type: String, required: true }, // marché, supermarché, etc.
});

const RecetteSchema = new mongoose.Schema({
  nom: { type: String, required: true, unique: true, trim: true },
  pour: { type: Number, required: true, default: 4 },
  ingredients: { type: [IngredientSchema], default: [] },
  tags: { type: [String], default: [] },
  lien: { type: String },
}, { timestamps: true });

// ⚠️ On exporte UNIQUEMENT le modèle, rien d'autre
module.exports = mongoose.model('Recette', RecetteSchema);
