const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const recettesRoutes = require('./routes/recettes'); // 👈 ce fichier

const app = express();
// CORS : autoriser uniquement ton front (dev + prod)
const allowed = [
  'http://localhost:5173',                // Front local (Vite)
  process.env.FRONTEND_ORIGIN || ''       // Ton domaine en prod (à définir plus tard)
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // Autorise les requêtes sans Origin (ex: curl, Postman)
    if (!origin) return cb(null, true);
    // Autorise si l'origine est dans la liste
    if (allowed.includes(origin)) return cb(null, true);
    // Sinon, bloque
    cb(new Error(`Origin non autorisée par CORS: ${origin}`));
  }
}));

app.use(express.json());

// (optionnel) endpoint health
app.get('/health', (_req, res) => {
  res.json({ mongoState: mongoose.connection.readyState }); // 1 = connected
});

app.use('/api/recettes', recettesRoutes);

const PORT = process.env.PORT || 3001;

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 20000,
      family: 4, // utile sous Windows
    });
    console.log('✅ Connecté à MongoDB Atlas');

    app.listen(PORT, () => {
      console.log(`✅ Serveur lancé sur http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Erreur connexion MongoDB :', err);
    process.exit(1);
  }
}
start();
