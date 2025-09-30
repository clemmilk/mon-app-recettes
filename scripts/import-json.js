require('dotenv').config()
const mongoose = require('mongoose')
const fs = require('fs')
const path = require('path')
const Recette = require('./models/Recette')

;(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 20000, family: 4 })
    const file = path.join(__dirname, 'data', 'recettes.json')
    const raw = fs.readFileSync(file, 'utf8')
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) throw new Error('Le JSON doit être un tableau')

    for (const r of arr) {
      await Recette.findOneAndUpdate(
        { nom: r.nom },
        {
          nom: r.nom,
          pour: r.pour || r.personnes || 4,
          ingredients: Array.isArray(r.ingredients) ? r.ingredients : [],
          tags: Array.isArray(r.tags) ? r.tags : [],
          lien: typeof r.lien === 'string' ? r.lien : undefined,
        },
        { upsert: true, runValidators: true }
      )
      console.log('Importé:', r.nom)
    }
    console.log('✅ Import terminé')
    process.exit(0)
  } catch (e) {
    console.error('❌ Import erreur:', e.message)
    process.exit(1)
  }
})()
