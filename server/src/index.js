require('dotenv').config({ quiet: true })
const express = require('express')
const cors = require('cors')
const healthRoutes = require('./routes/healthRoutes')
const yearReviewRoutes = require('./routes/yearReviewRoutes')
const memoryRoutes = require('./routes/memoryRoutes')

const app = express()
const PORT = process.env.PORT || 5000

// let our frontend talk to us and read json bodies
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json())

// routes
app.use('/api/health', healthRoutes)
app.use('/api/year-review', yearReviewRoutes)
app.use('/api/memories', memoryRoutes)

app.listen(PORT, function () {
  console.log('server running on port ' + PORT)
})
