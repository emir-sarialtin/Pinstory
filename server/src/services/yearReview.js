// Builds the "year review" (yıl özeti) from a user's memories.
// No AI: captions come from templates, picked by simple rules
// (tags > people > emotion). Same input always gives the same review.

const MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

const EMOTION_LABELS = {
  nostalji: 'Nostalji',
  mutluluk: 'Mutluluk',
  huzun: 'Hüzün',
  ask: 'Aşk',
  heyecan: 'Heyecan',
  huzur: 'Huzur',
  gurur: 'Gurur',
  korku: 'Korku',
}

// max memories shown in one review, so it does not get too long
const MAX_MEMORY_SCENES = 12

const INTRO = [
  'Yeni bir yıl, boş bir harita. Bakalım neler biriktirdin…',
  'Takvim başa döndü. Bu yıl haritana neler iğnelendi?',
  'Bir yıl, bir sürü yer, bir sürü an. Hadi baştan alalım.',
]

// special tags win over everything else
const TAG_CAPTIONS = {
  mezuniyet: ['Bir dönem kapandı, yenisi başlıyor.', 'Kepler havaya, anılar haritaya.'],
  'dogum-gunu': ['Bir yaş daha… Mumları üfledik, dilekler tuttuk.', 'Pasta, mumlar ve en sevdiğin insanlar.'],
  kutlama: ['Kutlanacak çok şey vardı.', 'O gün herkes biraz daha mutluydu.'],
  vefat: ['Bazı vedalar hiç kolay olmuyor.', 'Kalbimizde hep bir yeri olacak.'],
  veda: ['Hoşça kal demek hiç kolay değil.', 'Bazı vedalar yeni başlangıçların habercisi.'],
}

const EMOTION_CAPTIONS = {
  nostalji: ['Bazı yerler insana eskiyi hatırlatır.', 'Zaman geçse de bu an hep aynı kalacak.', 'Eski bir şarkı gibi, tanıdık ve sıcak.'],
  mutluluk: ['Bu yılın en güzel günlerinden biri.', 'Gülmekten yanakların ağrıdığı o gün.', 'Mutluluk bazen tam da böyle bir şey.'],
  huzun: ['Zor zamanlardan da geçtik…', 'Her gün güneşli değildi, ama geçti.', 'Bazı günler ağırdı. Yine de buradasın.'],
  ask: ['Kalbin biraz hızlı attı.', 'Bazı anlar sadece ikimize ait.', 'Bu yerin artık başka bir anlamı var.'],
  heyecan: ['Kalbin yerinden çıkacak gibiydi!', 'Yeni bir şey, yeni bir sen.', 'O günün heyecanı hâlâ aklında.'],
  huzur: ['Durdun, nefes aldın, an tamamdı.', 'Bazen en güzeli hiçbir şey yapmamak.', 'Sessiz, sakin ve tam olması gerektiği gibi.'],
  gurur: ['Emeğinin karşılığını aldığın gün.', 'Başardın, ve bunu herkes gördü.', 'Bu anı hak ettin.'],
  korku: ['Dizlerin titredi, ama oradaydın.', 'Korktun, yine de geri dönmedin.', 'Bazı anlar insanın nefesini keser.'],
}

const WITH_PERSON = [
  '{name} ile güzel bir gün.',
  'Yanında {name} vardı.',
  '{name} ile biriktirdiğin bir an daha.',
]

const DEFAULT_CAPTIONS = [
  'Haritanda yeni bir nokta.',
  'Küçük ama unutulmaz bir an.',
  'Burada bir hikâye var.',
]

const OUTRO = {
  nostalji: 'Geçmiş güzeldi. Gelecek de öyle olacak.',
  mutluluk: 'Gülümseyerek kapanan bir yıl. Sıradaki daha da güzel olsun!',
  huzun: 'Zor bir yıldı, ama hepsini atlattın. Sıradaki sayfa senin.',
  ask: 'Sevgiyle dolu bir yıl. Haritan kalplerle dolsun.',
  heyecan: 'Hiç durmadın! Bakalım gelecek yıl seni nereye götürecek.',
  huzur: 'Sakin, dengeli, senin gibi bir yıl.',
  gurur: 'Başını dik tutabileceğin bir yıl. Devamı gelsin.',
  korku: 'Korkularının üstüne gittiğin bir yıl. Artık daha cesursun.',
  default: 'Haritanda daha nice anıya yer var.',
}

// pick from a list without using the same caption twice (until the list runs out)
function makePicker(seed) {
  const used = new Map() // list -> Set of used indexes

  return function pick(list, key) {
    if (!used.has(list) || used.get(list).size >= list.length) {
      used.set(list, new Set())
    }
    const taken = used.get(list)
    let i = (seed + key) % list.length
    while (taken.has(i)) {
      i = (i + 1) % list.length
    }
    taken.add(i)
    return list[i]
  }
}

// counts how many times each value appears, returns the biggest { name, count, tied, names }
// tied = another value has the same count (then "the most ..." is not really true),
// names = all values with that count
function topOf(values) {
  const counts = {}
  values.forEach(function (v) {
    if (v) counts[v] = (counts[v] || 0) + 1
  })
  let best = null
  Object.keys(counts).forEach(function (name) {
    if (!best || counts[name] > best.count) {
      best = { name: name, count: counts[name], tied: false, names: [name] }
    } else if (counts[name] === best.count) {
      best.tied = true
      best.names.push(name)
    }
  })
  return best
}

// memory_date is a 'YYYY-MM-DD' string (see config/db.js), so no timezone surprises
function monthOf(memory) {
  return Number(String(memory.memory_date).slice(5, 7)) - 1
}

function buildStats(memories) {
  const places = new Set(memories.map((m) => m.district || m.place_name).filter(Boolean))
  const cities = new Set(memories.map((m) => m.city).filter(Boolean))
  const people = memories.flatMap((m) => m.people || [])

  const topPerson = topOf(people)
  const topDistrict = topOf(memories.map((m) => m.district))
  const topEmotion = topOf(memories.map((m) => m.emotion))
  const busiest = topOf(memories.map((m) => String(monthOf(m))))

  return {
    total: memories.length,
    places: places.size,
    cities: cities.size,
    topPerson: topPerson,
    topDistrict: topDistrict,
    topEmotion: topEmotion && {
      key: topEmotion.name,
      label: EMOTION_LABELS[topEmotion.name],
      labels: topEmotion.names.map((name) => EMOTION_LABELS[name]),
      count: topEmotion.count,
    },
    busiestMonth: busiest && { month: Number(busiest.name), label: MONTHS[Number(busiest.name)], count: busiest.count, tied: busiest.tied },
  }
}

function specialTag(memory) {
  return (memory.tags || []).find((t) => TAG_CAPTIONS[t])
}

// if there are too many memories, keep the most "interesting" ones,
// but try to keep at least one per month so the year still feels complete
function pickHighlights(memories) {
  if (memories.length <= MAX_MEMORY_SCENES) return memories

  function score(m) {
    let s = 0
    if (specialTag(m)) s += 3
    if (m.photo_url) s += 2
    if (m.people && m.people.length) s += 1
    if (m.emotion) s += 1
    if (m.note) s += 0.5
    return s
  }

  const byScore = memories.slice().sort((a, b) => score(b) - score(a))
  const chosen = new Set()
  const monthsSeen = new Set()

  // best memory of each month first
  byScore.forEach(function (m) {
    if (chosen.size < MAX_MEMORY_SCENES && !monthsSeen.has(monthOf(m))) {
      chosen.add(m)
      monthsSeen.add(monthOf(m))
    }
  })
  // then fill the rest by score
  byScore.forEach(function (m) {
    if (chosen.size < MAX_MEMORY_SCENES) chosen.add(m)
  })

  return memories.filter((m) => chosen.has(m))
}

function captionFor(memory, ctx) {
  const tag = specialTag(memory)
  if (tag) return ctx.pick(TAG_CAPTIONS[tag], memory.id)

  const people = memory.people || []
  const top = ctx.stats.topPerson

  // first memory with the person you spent the most time with
  if (top && !top.tied && top.count > 1 && people.includes(top.name) && !ctx.seenPeople.has(top.name)) {
    return 'Her şey burada başladı: ' + top.name + ' ile bu yılın ilk anısı.'
  }

  if (memory.emotion && EMOTION_CAPTIONS[memory.emotion]) {
    return ctx.pick(EMOTION_CAPTIONS[memory.emotion], memory.id)
  }

  if (people.length) {
    return ctx.pick(WITH_PERSON, memory.id).replace('{name}', people[0])
  }

  return ctx.pick(DEFAULT_CAPTIONS, memory.id)
}

// memories: rows with memory_date, lat, lng, title, emotion, tags, people (array of names) ...
// returns { year, stats, scenes: [intro, memory..., stats, outro] }
// the outro has a short version of ALL memories, the film connects them with each other
function buildYearReview(memories, year) {
  const sorted = memories
    .slice()
    .sort((a, b) => String(a.memory_date).localeCompare(String(b.memory_date)))

  const stats = buildStats(sorted)
  const ctx = { stats: stats, pick: makePicker(Number(year)), seenPeople: new Set() }

  const scenes = [{ type: 'intro', year: Number(year), caption: ctx.pick(INTRO, 0) }]

  if (sorted.length === 0) {
    scenes.push({ type: 'outro', caption: 'Bu yıl haritan boş kaldı. Hadi ilk anını ekle!', memories: [] })
    return { year: Number(year), stats: stats, scenes: scenes }
  }

  // people are counted over ALL memories, so "seen" must also follow all of them
  const highlights = new Set(pickHighlights(sorted))
  let lastMonth = -1

  sorted.forEach(function (m) {
    if (highlights.has(m)) {
      const month = monthOf(m)
      scenes.push({
        type: 'memory',
        monthLabel: month !== lastMonth ? MONTHS[month] : null,
        caption: captionFor(m, ctx),
        memory: {
          id: m.id,
          title: m.title,
          note: m.note,
          date: m.memory_date,
          lat: m.lat,
          lng: m.lng,
          placeName: m.place_name,
          district: m.district,
          city: m.city,
          emotion: m.emotion,
          photoUrl: m.photo_url,
          videoUrl: m.video_url || null,
          musicUrl: m.music_url,
          people: m.people || [],
        },
      })
      lastMonth = month
    }
    ;(m.people || []).forEach((p) => ctx.seenPeople.add(p))
  })

  scenes.push({ type: 'stats', stats: stats })

  const mood = stats.topEmotion ? stats.topEmotion.key : 'default'
  scenes.push({
    type: 'outro',
    caption: OUTRO[mood] || OUTRO.default,
    memories: sorted.map((m) => ({
      id: m.id,
      title: m.title,
      date: m.memory_date,
      lat: m.lat,
      lng: m.lng,
      placeName: m.place_name,
      city: m.city,
      emotion: m.emotion,
      people: m.people || [],
    })),
  })

  return { year: Number(year), stats: stats, scenes: scenes }
}

module.exports = { buildYearReview, EMOTION_LABELS, MONTHS }
