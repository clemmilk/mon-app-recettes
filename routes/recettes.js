// routes/recettes.js
const express = require('express');
const router = express.Router();
const Recette = require('../models/Recette.js');

/**
 * ➕ Créer une recette
 * Body attendu:
 * {
 *   "nom": "Tarte aux pommes",
 *   "pour": 4,
 *   "ingredients": [{ "nom":"pomme","quantite":4,"unite":"pièce","lieu":"marché" }],
 *   "tags": ["dessert","tarte"],
 *   "lien": "https://exemple.com/recette"
 * }
 */
router.post('/', async (req, res) => {
  try {
    const { nom, pour, ingredients, tags, lien } = req.body;
    if (
      typeof nom !== 'string' ||
      typeof pour !== 'number' ||
      !Array.isArray(ingredients) ||
      !Array.isArray(tags)
    ) {
      return res.status(400).json({ message: 'Données invalides' });
    }

    const doc = await Recette.create({
      nom: nom.trim(),
      pour,
      ingredients,
      tags,
      lien: (typeof lien === 'string' && lien.trim()) ? lien.trim() : undefined,
    });

    res.status(201).json({ message: '✅ Recette ajoutée', recette: doc });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Une recette avec ce nom existe déjà.' });
    }
    console.error('POST /recettes error:', err);
    res.status(500).json({ message: 'Erreur interne' });
  }
});

/**
 * 📋 Lister toutes les recettes
 */
router.get('/', async (_req, res) => {
  try {
    const recettes = await Recette.find({}).sort({ nom: 1 }).lean().exec();
    res.json(recettes);
  } catch (err) {
    console.error('GET /recettes → ERREUR:', err);
    res.status(500).json({ message: 'Erreur interne', detail: String(err?.message || err) });
  }
});

/**
 * 🛒 Générer la liste de courses par lieux d'achat
 * Body attendu:
 * { "selection": [ "Tarte aux pommes", { "nom":"Pâtes au pesto", "personnes":6 } ] }
 */
router.post('/courses', async (req, res) => {
  try {
    const selection = req.body.selection;
    if (!Array.isArray(selection)) {
      return res.status(400).json({ message: "Paramètre 'selection' manquant ou invalide" });
    }

    // Récupère les recettes par nom
    const nomsDemandes = selection.map(item => (typeof item === 'string' ? item : item.nom));
    const recettes = await Recette.find({ nom: { $in: nomsDemandes } }).lean().exec();
    const byNom = new Map(recettes.map(r => [r.nom, r]));

    const coursesParLieu = {}; // { [lieu]: [{nom, quantite, unite}] }

    selection.forEach(item => {
      const nom = typeof item === 'string' ? item : item.nom;
      const r = byNom.get(nom);
      if (!r) return;

      const personnes = typeof item === 'string' ? r.pour : Number(item.personnes || r.pour);
      const facteur = personnes / r.pour;

      (r.ingredients || []).forEach(ing => {
        const lieu = ing.lieu;
        const unite = ing.unite || '';
        const qt = Number(ing.quantite || 0) * facteur;

        if (!coursesParLieu[lieu]) coursesParLieu[lieu] = [];

        const existant = coursesParLieu[lieu].find(x => x.nom === ing.nom && x.unite === unite);
        if (existant) {
          existant.quantite += qt;
        } else {
          coursesParLieu[lieu].push({ nom: ing.nom, quantite: qt, unite });
        }
      });
    });

    res.json(coursesParLieu);
  } catch (err) {
    console.error('POST /recettes/courses error:', err);
    res.status(500).json({ message: 'Erreur interne lors de la génération des courses.' });
  }
});

/**
 * ✏ Mettre à jour une recette par son nom (l’URL contient l'ancien nom)
 */
router.put('/:nom', async (req, res) => {
  try {
    const ancienNom = req.params.nom;
    const { nom, pour, ingredients, tags, lien } = req.body;

    if (
      typeof nom !== 'string' ||
      typeof pour !== 'number' ||
      !Array.isArray(ingredients) ||
      !Array.isArray(tags)
    ) {
      return res.status(400).json({ message: 'Données invalides' });
    }

    const maj = {
      nom: nom.trim(),
      pour,
      ingredients,
      tags,
      lien: (typeof lien === 'string' && lien.trim()) ? lien.trim() : undefined,
    };

    const updated = await Recette.findOneAndUpdate(
      { nom: ancienNom },
      maj,
      { new: true, runValidators: true }
    );

    if (!updated) return res.status(404).json({ message: 'Recette introuvable' });
    res.json({ message: '✅ Recette mise à jour', recette: updated });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Une recette avec ce nouveau nom existe déjà.' });
    }
    console.error('PUT /recettes/:nom error:', err);
    res.status(500).json({ message: 'Erreur interne' });
  }
});

/**
 * 🗑 Supprimer une recette par nom
 */
router.delete('/:nom', async (req, res) => {
  try {
    const nom = req.params.nom;
    const deleted = await Recette.deleteOne({ nom }).exec();
    if (deleted.deletedCount === 0) {
      return res.status(404).json({ message: 'Recette introuvable' });
    }
    res.json({ message: '✅ Recette supprimée' });
  } catch (err) {
    console.error('DELETE /recettes/:nom error:', err);
    res.status(500).json({ message: 'Erreur interne' });
  }
});

module.exports = router;
