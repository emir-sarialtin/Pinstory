const { getMemoriesOfYear, getYears } = require('../models/memoryModel')
const { buildYearReview } = require('../services/yearReview')
const demoMemories = require('../data/demoMemories')

function readYear(req, res) {
  const year = Number(req.params.year)
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    res.status(400).json({ message: 'invalid year' })
    return null
  }
  return year
}

// GET /api/year-review -> years that have memories, for the "pick a year" screen
function listYears(req, res) {
  getYears(req.user.id)
    .then((years) => res.json(years))
    .catch(function (err) {
      console.error(err)
      res.status(500).json({ message: 'could not load years' })
    })
}

// GET /api/year-review/demo -> same thing for the sample data
function listDemoYears(req, res) {
  const years = [...new Set(demoMemories.map((m) => Number(m.memory_date.slice(0, 4))))]
  res.json(
    years
      .sort((a, b) => b - a)
      .map((year) => ({ year, count: demoMemories.filter((m) => m.memory_date.startsWith(String(year))).length })),
  )
}

// GET /api/year-review/:year -> review of the logged in user's memories
function getYearReview(req, res) {
  const year = readYear(req, res)
  if (year === null) return

  getMemoriesOfYear(req.user.id, year)
    .then((memories) => res.json(buildYearReview(memories, year)))
    .catch(function (err) {
      console.error(err)
      res.status(500).json({ message: 'could not load memories' })
    })
}

// GET /api/year-review/demo/:year -> same thing with sample data,
// works without a database or login (for the presentation / for testing)
function getDemoYearReview(req, res) {
  const year = readYear(req, res)
  if (year === null) return

  const memories = demoMemories.filter((m) => m.memory_date.startsWith(String(year)))
  res.json(buildYearReview(memories, year))
}

module.exports = { listYears, listDemoYears, getYearReview, getDemoYearReview }
