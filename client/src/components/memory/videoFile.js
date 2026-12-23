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
    if (file.size > VIDEO_MAX) return reject(new Error('Video en fazla 25 MB olabilir.'))
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    function fail(text) {
      URL.revokeObjectURL(url)
      reject(new Error(text))
    }
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.onerror = () => fail('Bu video açılamadı. MP4 olarak kaydedip tekrar dene.')
    video.onloadedmetadata = () => {
      if (video.duration > VIDEO_SECONDS + 0.5) {
        return fail('Video en fazla ' + VIDEO_SECONDS + ' saniye olabilir. Daha kısa bir bölüm seç.')
      }
      // a little after the start, the very first frame is often black
      video.currentTime = Math.min(0.5, video.duration / 2)
    }
    video.onseeked = () => {
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(video.videoWidth * scale)
      canvas.height = Math.round(video.videoHeight * scale)
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(
        (poster) => {
          URL.revokeObjectURL(url)
          if (poster) resolve({ file, poster })
          else reject(new Error('Bu video açılamadı. MP4 olarak kaydedip tekrar dene.'))
        },
        'image/jpeg',
        0.85,
      )
    }
    video.src = url
  })
}
