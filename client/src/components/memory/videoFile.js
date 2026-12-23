// a memory can have a short video instead of a photo. the limits are small on purpose,
// the free storage is shared by everyone
export const VIDEO_SECONDS = 20
export const VIDEO_MAX = 25 * 1024 * 1024
export const VIDEO_HINT = 'en fazla ' + VIDEO_SECONDS + ' saniye ve 25 MB'

export function isVideoFile(file) {
  return file.type.startsWith('video/')
}

// checks a chosen video and takes a still picture of it (shown in the list, on the globe
// and before the video starts). gives { file, poster } or an error with a text for the user
export function readVideo(file) {
  return new Promise((resolve, reject) => {
    if (file.size > VIDEO_MAX) {
      // phones film in very high quality, a few seconds can already be too big
      return reject(
        new Error('Video en fazla 25 MB olabilir. Daha kısa bir bölüm seç ya da videoyu daha düşük kalitede gönder.'),
      )
    }
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    const cantOpen = 'Bu video bu tarayıcıda açılamadı. Başka bir video seç ya da MP4 olarak kaydedip tekrar dene.'
    let done = false
    function finish(result, text) {
      if (done) return
      done = true
      clearTimeout(nudge)
      clearTimeout(giveUp)
      video.pause()
      URL.revokeObjectURL(url)
      if (result) resolve(result)
      else reject(new Error(text))
    }
    // the picture of the frame that is on the video right now
    function takePicture() {
      // no picture size: the browser only knows the sound of this file
      if (done || !video.videoWidth) return finish(null, cantOpen)
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(video.videoWidth * scale)
      canvas.height = Math.round(video.videoHeight * scale)
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((poster) => finish(poster && { file, poster }, cantOpen), 'image/jpeg', 0.85)
    }
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.onerror = () => finish(null, cantOpen)
    video.onloadedmetadata = () => {
      if (video.duration > VIDEO_SECONDS + 0.5) {
        return finish(null, 'Video en fazla ' + VIDEO_SECONDS + ' saniye olabilir. Daha kısa bir bölüm seç.')
      }
      // a little after the start, the very first frame is often black
      video.currentTime = Math.min(0.5, video.duration / 2)
    }
    video.onseeked = takePicture
    // some phones do not jump in a video that never played: play it for a moment instead
    const nudge = setTimeout(() => {
      video.ontimeupdate = () => video.currentTime > 0 && takePicture()
      video.play()?.catch(() => {})
    }, 3000)
    // never leave the form waiting
    const giveUp = setTimeout(() => finish(null, cantOpen), 12000)
    video.src = url
  })
}
