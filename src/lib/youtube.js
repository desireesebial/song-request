/**
 * Extracts a YouTube video ID from a full URL.
 * Supports:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://youtube.com/watch?v=VIDEO_ID&...
 */
export function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return null
  const trimmed = url.trim()
  if (!trimmed) return null
  try {
    const u = new URL(trimmed)
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.slice(1).split(/[?#]/)[0]
      return id || null
    }
    if (u.hostname === 'www.youtube.com' || u.hostname === 'youtube.com') {
      return u.searchParams.get('v') || null
    }
    return null
  } catch {
    return null
  }
}

export function getThumbnailUrl(url) {
  const id = extractYouTubeId(url)
  if (!id) return null
  return `https://img.youtube.com/vi/${id}/mqdefault.jpg`
}

/**
 * Returns true if url is a valid YouTube URL or empty string (field is optional).
 */
export function isValidYouTubeUrl(url) {
  if (!url || url.trim() === '') return true
  return extractYouTubeId(url) !== null
}

export function openYouTube(url) {
  if (url) window.open(url, '_blank', 'noopener,noreferrer')
}
