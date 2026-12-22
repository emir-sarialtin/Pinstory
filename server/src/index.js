require('dotenv').config({ quiet: true })
const express = require('express')
const cors = require('cors')
const healthRoutes = require('./routes/healthRoutes')
const yearReviewRoutes = require('./routes/yearReviewRoutes')
const memoryRoutes = require('./routes/memoryRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const updateSchema = require('./config/updateSchema')

const app = express()
if (process.env.RENDER) app.set('trust proxy', 1)
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
const PORT = process.env.PORT || 5000

// let our frontend talk to us and read json bodies
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json())

// routes
app.use('/api/health', healthRoutes)
app.use('/api/year-review', yearReviewRoutes)
app.use('/api/memories', memoryRoutes)
app.use('/api/notifications', notificationRoutes)

app.use('/api', require('./routes/accounts'))
app.use((err, req, res, next) => {
  const status =
    err.code === '23505'
      ? 409
      : err.code === '23503'
        ? 404
        : err.name === 'MulterError'
          ? 413
          : err.status || 500
  res
    .status(status)
    .json({
      message:
        status >= 500
          ? 'Service unavailable'
          : status === 409
            ? 'Already exists'
            : status === 404
              ? 'Not found'
              : err.type
                ? 'Invalid request'
                : err.message,
      field: err.field, // only for a taken username or email
    })
})
// only start with an up to date database. if that fails Render keeps the old version running
if (require.main === module)
  updateSchema()
    .then(() => app.listen(PORT, () => console.log('server running on port ' + PORT)))
    .catch((err) => {
      console.error('could not update the database:', err.message)
      process.exit(1)
    })
module.exports = app
