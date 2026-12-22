// "Burcu" -> "Burcu'nun", "Emir" -> "Emir'in", "Işıl" -> "Işıl'ın"
// the ending follows the last vowel of the name
const ENDINGS = { a: 'ın', ı: 'ın', e: 'in', i: 'in', o: 'un', u: 'un', ö: 'ün', ü: 'ün' }

export function ownerForm(name) {
  const letters = name.toLocaleLowerCase('tr')
  const vowels = [...letters].filter((letter) => ENDINGS[letter])
  const ending = ENDINGS[vowels.at(-1)] || 'in'
  // a name that ends with a vowel needs an "n" in between
  const endsWithVowel = Boolean(ENDINGS[letters.at(-1)])
  return name + '’' + (endsWithVowel ? 'n' : '') + ending
}

// only the first name: "Burcu Esen" -> "Burcu"
export function firstName(name) {
  return name.trim().split(/\s+/)[0]
}
