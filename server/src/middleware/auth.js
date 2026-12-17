const jwt = require('jsonwebtoken')

// checks the "Authorization: Bearer <token>" header
// put this before any route that needs a logged in user
function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.split(' ')[1]

  if (!token) {
    return res.status(401).json({ message: 'no token' })
  }

  jwt.verify(token, process.env.JWT_SECRET, function (err, payload) {
    if (err) {
      return res.status(401).json({ message: 'invalid token' })
    }
    req.user = payload
    next()
  })
}

module.exports = requireAuth
