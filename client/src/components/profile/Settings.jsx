import { useState } from 'react'
import { changePassword, deleteAccount, saveProfile, savePhoto, setPublic } from '../../services/profile.js'
import Box from './Box.jsx'
import { SITE_COLORS, applySiteColor, colorName } from './colors.js'

// one part of the settings window, with its own title
function Part({ title, children }) {
  return (
    <section className="pf-part">
      <h3 className="pf-part-title">{title}</h3>
      {children}
    </section>
  )
}

function Field({ label, hint, ...input }) {
  return (
    <label className="pf-field">
      <span className="font-semibold">{label}</span>
      {input.rows ? <textarea className="field" {...input} /> : <input className="field" {...input} />}
      {hint && <span className="text-sm text-muted">{hint}</span>}
    </label>
  )
}

// what happened after a button: { ok: 'text' } or { problem: 'text' }
function Result({ result }) {
  if (!result) return null
  return result.problem ? (
    <p role="alert" className="pf-problem">
      {result.problem}
    </p>
  ) : (
    <p role="status" className="pf-ok">
      {result.ok}
    </p>
  )
}

// name, username and bio
function InfoPart({ profile, onChanged }) {
  const [form, setForm] = useState({ name: profile.name, username: profile.username, bio: profile.bio || '' })
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setResult(null)
    saveProfile({ name: form.name, username: form.username.trim(), bio: form.bio })
      .then((saved) => {
        onChanged(saved)
        setResult({ ok: 'Kaydedildi.' })
      })
      .catch((err) =>
        setResult({
          problem:
            err.status === 409
              ? 'Bu kullanıcı adı alınmış, başka bir tane dene.'
              : err.status === 400
                ? 'Bilgilerini kontrol et. Kullanıcı adı en az 3 karakter olmalı.'
                : err.message,
        }),
      )
      .finally(() => setBusy(false))
  }

  return (
    <Part title="Bilgilerin">
      <form onSubmit={submit} className="pf-form">
        {/* the e-mail is how the account signs in, it can only be read here */}
        <p className="pf-field">
          <span className="font-semibold">E-posta</span>
          <span className="pf-readonly">{profile.email}</span>
          <span className="text-sm text-muted">Bu adresle giriş yaparsın. Sadece sen görürsün.</span>
        </p>
        <Field label="Adın" name="name" value={form.name} onChange={change} maxLength={40} pattern=".*\S.*" required />
        <Field
          label="Kullanıcı adı"
          name="username"
          value={form.username}
          onChange={change}
          minLength={3}
          maxLength={40}
          pattern="[\p{L}\p{N}_.\-]{3,40}"
          title="Harf, rakam, nokta, alt çizgi ya da tire. Boşluk olmaz."
          hint="Arkadaşların seni bu adla arar."
          autoCapitalize="none"
          required
        />
        <Field label="Biyografi" name="bio" value={form.bio} onChange={change} maxLength={200} rows={3} />
        <Result result={result} />
        <button className="btn pf-save" disabled={busy}>
          {busy ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </form>
    </Part>
  )
}

function PhotoPart({ profile, onChanged, onPickPhoto }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  function remove() {
    setBusy(true)
    setResult(null)
    savePhoto(null)
      .then((saved) => {
        onChanged(saved)
        setResult({ ok: 'Fotoğraf kaldırıldı.' })
      })
      .catch((err) => setResult({ problem: err.message }))
      .finally(() => setBusy(false))
  }

  return (
    <Part title="Profil fotoğrafı">
      <div className="pf-buttons is-left">
        <button type="button" className="btn btn-card btn-line" onClick={onPickPhoto}>
          {profile.avatarUrl ? 'Fotoğrafı değiştir' : 'Fotoğraf seç'}
        </button>
        {profile.avatarUrl && (
          <button type="button" className="pf-quiet" onClick={remove} disabled={busy}>
            Fotoğrafı kaldır
          </button>
        )}
      </div>
      <p className="text-sm text-muted">Profildeki polaroide tıklayarak da değiştirebilirsin.</p>
      <Result result={result} />
    </Part>
  )
}

// the colour is saved as soon as it is picked, the page behind shows it at once.
// the map and the list take the same colour
function ColorPart({ profile, onChanged }) {
  const [problem, setProblem] = useState('')
  const current = colorName(profile.color)

  function pick(color) {
    const old = profile.color
    setProblem('')
    onChanged({ color })
    applySiteColor(color)
    saveProfile({ color }).catch((err) => {
      onChanged({ color: old })
      applySiteColor(old)
      setProblem(err.message)
    })
  }

  return (
    <Part title="Sitenin arka plan rengi">
      <div className="pf-swatches" role="radiogroup" aria-label="Arka plan rengi">
        {Object.entries(SITE_COLORS).map(([key, color]) => (
          <label key={key} className="pf-swatch">
            <input
              type="radio"
              name="color"
              className="sr-only"
              checked={current === key}
              onChange={() => pick(key)}
            />
            <span className="pf-swatch-dot" style={{ background: color.bg }} />
            {color.label}
          </label>
        ))}
      </div>
      <p className="text-sm text-muted">
        Haritan, listen, profilin ve arkadaşlar sayfan bu renge döner. Renk sadece senin hesabında değişir,
        başkaları kendi seçtikleri rengi görür.
      </p>
      {problem && (
        <p role="alert" className="pf-problem">
          {problem}
        </p>
      )}
    </Part>
  )
}

// who can see the profile and the map
function PrivacyPart({ profile, onChanged }) {
  const [problem, setProblem] = useState('')
  const isPublic = profile.mapPrivacy === 'public'
  // an account from the first days can still have a fully closed map. it stays so until one of the two is picked
  const closed = profile.mapPrivacy === 'private'

  function pick(value) {
    setProblem('')
    const old = profile.mapPrivacy
    onChanged({ mapPrivacy: value ? 'public' : 'friends' })
    setPublic(value).catch((err) => {
      onChanged({ mapPrivacy: old })
      setProblem(err.message)
    })
  }

  const options = [
    [false, 'Gizli', 'Profilini ve haritanı sadece arkadaşların görür.'],
    [true, 'Herkese açık', 'Seni arayan herkes profilini ve haritanı görür.'],
  ]

  return (
    <Part title="Profilini ve haritanı kimler görsün?">
      <div className="pf-choices" role="radiogroup" aria-label="Profil ve harita gizliliği">
        {options.map(([value, name, text]) => (
          <label key={name} className="pf-choice">
            <input type="radio" name="privacy" checked={!closed && isPublic === value} onChange={() => pick(value)} />
            <span>
              <b>{name}</b>
              <span className="block text-sm text-muted">{text}</span>
            </span>
          </label>
        ))}
      </div>
      {closed && (
        <p role="status" className="pf-problem">
          Haritan şu an herkese kapalı, arkadaşların da göremiyor. Bu eski bir ayar, yukarıdan birini seçince değişir.
        </p>
      )}
      <p className="text-sm text-muted">
        “Sadece ben” dediğin anıları kimse görmez, “Arkadaşlar” dediklerini de yabancılar görmez. Aramada adın ve
        fotoğrafın her zaman çıkar.
      </p>
      {problem && (
        <p role="alert" className="pf-problem">
          {problem}
        </p>
      )}
    </Part>
  )
}

// may friends ask to join the memories of this user? saved as soon as it is switched
function SharingPart({ profile, onChanged }) {
  const [problem, setProblem] = useState('')
  const allowed = profile.allowSharing !== false

  function pick(value) {
    setProblem('')
    onChanged({ allowSharing: value })
    saveProfile({ allowSharing: value }).catch((err) => {
      onChanged({ allowSharing: !value })
      setProblem(err.message)
    })
  }

  return (
    <Part title="Ortak anılar">
      <label className="pf-choice">
        <input type="checkbox" checked={allowed} onChange={(e) => pick(e.target.checked)} />
        <span>
          <b>Arkadaşlarım anılarıma ortak olabilsin</b>
          <span className="block text-sm text-muted">
            {allowed
              ? 'Arkadaşların anılarında “Ortak ol” butonunu görür, sen onaylarsan ortak olurlar.'
              : 'Kapalı: “Ortak ol” butonu kimseye görünmez.'}
          </span>
        </span>
      </label>
      <p className="text-sm text-muted">Kapatsan da şimdiye kadarki ortak anıların bozulmaz.</p>
      {problem && (
        <p role="alert" className="pf-problem">
          {problem}
        </p>
      )}
    </Part>
  )
}

// may friends send time capsules to this user? saved as soon as it is switched
function CapsulePart({ profile, onChanged }) {
  const [problem, setProblem] = useState('')
  const allowed = profile.allowCapsules !== false

  function pick(value) {
    setProblem('')
    onChanged({ allowCapsules: value })
    saveProfile({ allowCapsules: value }).catch((err) => {
      onChanged({ allowCapsules: !value })
      setProblem(err.status === 503 ? 'Bu ayar şu an kaydedilemiyor. Biraz sonra tekrar dene.' : err.message)
    })
  }

  return (
    <Part title="Zaman kapsülleri">
      <label className="pf-choice">
        <input type="checkbox" checked={allowed} onChange={(e) => pick(e.target.checked)} />
        <span>
          <b>Arkadaşlarım bana kapsül gönderebilsin</b>
          <span className="block text-sm text-muted">
            {allowed
              ? 'Bir arkadaşın sana kapsül gönderince bildirim alırsın, kapsül senin yörüngende de döner.'
              : 'Kapalı: kimse sana kapsül gönderemez. Arkadaşların kapsül yaparken seni seçemez.'}
          </span>
        </span>
      </label>
      <p className="text-sm text-muted">
        Kapatsan da şimdiye kadar gelen kapsüller yerinde kalır, sen de göndermeye devam edebilirsin.
      </p>
      {problem && (
        <p role="alert" className="pf-problem">
          {problem}
        </p>
      )}
    </Part>
  )
}

function PasswordPart() {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const { oldPassword, newPassword, again } = Object.fromEntries(new FormData(form))
    if (newPassword !== again) return setResult({ problem: 'Yeni şifreler aynı değil.' })
    setBusy(true)
    setResult(null)
    changePassword(oldPassword, newPassword)
      .then(() => {
        form.reset()
        setResult({ ok: 'Şifren değişti.' })
      })
      .catch((err) => setResult({ problem: err.status === 403 ? 'Eski şifren yanlış.' : err.message }))
      .finally(() => setBusy(false))
  }

  return (
    <Part title="Şifre">
      <form onSubmit={submit} className="pf-form">
        <Field label="Eski şifren" name="oldPassword" type="password" autoComplete="current-password" required />
        <Field
          label="Yeni şifren"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          hint="En az 8 karakter."
          required
        />
        <Field label="Yeni şifren, tekrar" name="again" type="password" autoComplete="new-password" required />
        <Result result={result} />
        <button className="btn pf-save" disabled={busy}>
          {busy ? 'Değiştiriliyor…' : 'Şifreyi değiştir'}
        </button>
      </form>
    </Part>
  )
}

// deleting can not be undone, so it opens in two steps and asks for the password
function DeletePart() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setProblem('')
    deleteAccount(new FormData(e.currentTarget).get('password')).catch((err) => {
      setProblem(err.status === 403 ? 'Şifren yanlış.' : err.message)
      setBusy(false)
    })
  }

  return (
    <Part title="Hesabı sil">
      <p className="text-sm text-muted">
        Hesabın, anıların, fotoğrafların ve gönderdiğin kapsüller kalıcı olarak silinir. Geri getiremezsin.
      </p>
      {open ? (
        <form onSubmit={submit} className="pf-form">
          <Field label="Emin olmak için şifreni yaz" name="password" type="password" autoComplete="current-password" autoFocus required />
          {problem && (
            <p role="alert" className="pf-problem">
              {problem}
            </p>
          )}
          <div className="pf-buttons is-left">
            <button type="button" className="btn btn-card btn-line" onClick={() => setOpen(false)} disabled={busy}>
              Vazgeç
            </button>
            <button className="btn pf-delete" disabled={busy}>
              {busy ? 'Siliniyor…' : 'Hesabımı kalıcı olarak sil'}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="pf-quiet pf-danger" onClick={() => setOpen(true)}>
          Hesabımı silmek istiyorum
        </button>
      )}
    </Part>
  )
}

// the settings window of the profile. onChanged(changes) updates the profile on the page behind
function Settings({ profile, onChanged, onPickPhoto, onClose }) {
  return (
    <Box title="Ayarlar" wide onClose={onClose}>
      <InfoPart profile={profile} onChanged={onChanged} />
      <PhotoPart profile={profile} onChanged={onChanged} onPickPhoto={onPickPhoto} />
      <ColorPart profile={profile} onChanged={onChanged} />
      <PrivacyPart profile={profile} onChanged={onChanged} />
      <SharingPart profile={profile} onChanged={onChanged} />
      <CapsulePart profile={profile} onChanged={onChanged} />
      <PasswordPart />
      <DeletePart />
    </Box>
  )
}

export default Settings
