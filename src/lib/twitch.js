/**
 * Twitch EventSub WebSocket client.
 *
 * Listens for:
 *   • channel.cheer                                        (bits:read)
 *   • channel.channel_points_custom_reward_redemption.add  (channel:read:redemptions)
 *
 * Setup:
 *  1. Create a Twitch App at https://dev.twitch.tv/console
 *     Set the OAuth Redirect URI to your app's URL (e.g. http://localhost:5173)
 *  2. In Dashboard → Settings → Twitch, enter the Client ID and click Connect
 *  3. After OAuth, the token is stored in your browser
 *  4. Optionally set a "Reward Name" to match specific channel-point redeems
 */

export class TwitchEventSub {
  constructor({ accessToken, clientId, channelId, onCheer, onRedemption, onStatusChange }) {
    this.accessToken   = accessToken
    this.clientId      = clientId
    this.channelId     = channelId
    this.onCheer       = onCheer
    this.onRedemption  = onRedemption
    this.onStatusChange = onStatusChange || (() => {})
    this.ws            = null
    this.keepaliveTimer = null
  }

  connect() {
    this.onStatusChange('connecting')
    this._openWs('wss://eventsub.wss.twitch.tv/ws')
  }

  _openWs(url) {
    const ws = new WebSocket(url)
    ws.onmessage = (e) => this._handleMessage(JSON.parse(e.data))
    ws.onerror   = () => this.onStatusChange('error')
    ws.onclose   = () => {
      clearTimeout(this.keepaliveTimer)
      if (this.ws === ws) this.onStatusChange('disconnected')
    }
    this.ws = ws
  }

  async _handleMessage(msg) {
    const type = msg.metadata?.message_type
    if (type === 'session_welcome') {
      this._resetKeepalive(msg.payload.session.keepalive_timeout_seconds)
      await this._subscribeAll(msg.payload.session.id)
    }
    if (type === 'session_keepalive') {
      this._resetKeepalive(msg.payload?.session?.keepalive_timeout_seconds || 10)
    }
    if (type === 'notification') {
      const sub = msg.metadata.subscription_type
      if (sub === 'channel.cheer') {
        this.onCheer?.(msg.payload.event)
      }
      if (sub === 'channel.channel_points_custom_reward_redemption.add') {
        this.onRedemption?.(msg.payload.event)
      }
    }
    if (type === 'session_reconnect') {
      this.ws?.close()
      this._openWs(msg.payload.session.reconnect_url)
    }
    if (type === 'revocation') {
      this.onStatusChange('revoked')
    }
  }

  async _subscribeAll(sessionId) {
    const results = await Promise.allSettled([
      this._subscribe('channel.cheer', '1', sessionId),
      this._subscribe('channel.channel_points_custom_reward_redemption.add', '1', sessionId),
    ])
    const anyOk = results.some(r => r.status === 'fulfilled' && r.value)
    this.onStatusChange(anyOk ? 'connected' : 'error')
  }

  async _subscribe(type, version, sessionId) {
    try {
      const res = await fetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
        method: 'POST',
        headers: {
          'Client-Id':     this.clientId,
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type':  'application/json',
        },
        body: JSON.stringify({
          type,
          version,
          condition: { broadcaster_user_id: this.channelId },
          transport: { method: 'websocket', session_id: sessionId },
        }),
      })
      return res.ok
    } catch {
      return false
    }
  }

  _resetKeepalive(seconds) {
    clearTimeout(this.keepaliveTimer)
    this.keepaliveTimer = setTimeout(() => this.connect(), (seconds + 2) * 1000)
  }

  disconnect() {
    clearTimeout(this.keepaliveTimer)
    this.ws?.close()
    this.ws = null
    this.onStatusChange('disconnected')
  }
}

export async function getTwitchUserId(channelName, clientId, accessToken) {
  const res = await fetch(
    `https://api.twitch.tv/helix/users?login=${encodeURIComponent(channelName)}`,
    { headers: { 'Client-Id': clientId, 'Authorization': `Bearer ${accessToken}` } }
  )
  const data = await res.json()
  return data.data?.[0]?.id || null
}

// Both scopes needed: bits + channel points
export function buildTwitchOAuthUrl(clientId, redirectUri) {
  const params = new URLSearchParams({
    client_id:     clientId,
    redirect_uri:  redirectUri,
    response_type: 'token',
    scope:         'bits:read channel:read:redemptions',
  })
  return `https://id.twitch.tv/oauth2/authorize?${params}`
}

export function parseTwitchTokenFromHash() {
  const hash = window.location.hash.slice(1)
  const params = new URLSearchParams(hash)
  const token = params.get('access_token')
  if (token) {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    return token
  }
  return null
}
