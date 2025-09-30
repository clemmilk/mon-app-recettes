require('dotenv').config()
const mongoose = require('mongoose')

;(async () => {
  try {
    console.log('URI OK ?', !!process.env.MONGODB_URI)
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 20000, family: 4 })
    console.log('✅ Test OK : connecté à Atlas')
    await mongoose.disconnect()
    process.exit(0)
  } catch (e) {
    console.error('❌ Test KO :', e.message)
    process.exit(1)
  }
})()
