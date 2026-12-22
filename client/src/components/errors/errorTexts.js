// the texts of the error notes, one for each thing that can go wrong
// code: the small label on top, hand: the handwritten line at the bottom
export const ERROR_TEXTS = {
  notFound: {
    code: 'Hata 404',
    title: 'Burası haritada yok',
    text: 'Aradığın sayfayı atlasın hiçbir paftasında bulamadık. Ya adres yanlış yazıldı ya da iğnesi yerinden düştü.',
    hand: 'Eski haritacılar böyle yerlere “burada ejderhalar var” yazarmış.',
  },
  server: {
    code: 'Sunucuya ulaşılamadı',
    title: 'Dilimin ucundaydı…',
    text: 'Anılarına şu an ulaşamıyoruz. Sunucumuz biraz kestiriyor olabilir, uyanması bir dakikayı bulabilir.',
    hand: 'Anıların yerinde duruyor, sadece hatırlamamız gecikti.',
  },
  offline: {
    code: 'İnternet yok',
    title: 'İp koptu',
    text: 'İnternet bağlantın gitmiş görünüyor. Bağlantı gelince kaldığın yerden devam ederiz.',
    hand: 'Sen ipin ucunu bul, biz iğneleri tutuyoruz.',
  },
  forbidden: {
    code: 'Hata 403',
    title: 'Bu sayfa mühürlü',
    text: 'Burası sadece yetkisi olanlara açık. Mührü kırmaya çalışma, haberimiz olur.',
    hand: 'Merak güzel şey, ama bu zarf sana yazılmamış.',
  },
  crash: {
    code: 'Beklenmedik hata',
    title: 'Sayfaya mürekkep döküldü',
    text: 'Bizim tarafta bir şey ters gitti, suç sende değil. Sayfayı yenileyince temiz bir kâğıtla devam ederiz.',
    hand: 'Söz, şişenin kapağını bir daha açık bırakmayacağız.',
  },
}

// which note fits the error of a failed request
export function errorKind(err) {
  if (!navigator.onLine) return 'offline'
  if (err?.status === 403) return 'forbidden'
  if (err?.status === 404) return 'notFound'
  return 'server'
}
