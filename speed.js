// speed.js — robust per-channel + playlist support
console.log('[yt-auto-speed] start');

(function(){
  const LOG = (...a) => { try { console.log('[yt-auto-speed]', ...a); } catch(e){} };

  // read settings once (they can change via options page, so we re-read periodically)
  const readSettings = () => new Promise(res => chrome.storage.sync.get({ defaultSpeed: 1.75, channels: {} }, s => res(s)));

  // helper: try to get canonical channel id (UC...) from page (watch pages)
  const getChannelIdFromMeta = () => {
    const m = document.querySelector('meta[itemprop="channelId"]');
    if (m && m.content) return m.content;
    return null;
  };

  // helper: try to get channel id from channel links on page
  const getChannelIdFromLinks = () => {
    // search for common selectors that link to channel page
    const sel = [
      'ytd-channel-name a',
      'a[href*="/channel/"]',
      '#owner-name a',
      'ytd-video-owner-renderer a[href*="/channel/"]'
    ];
    for (const s of sel) {
      const el = document.querySelector(s);
      if (el && el.href) {
        try {
          const p = new URL(el.href).pathname.split('/').filter(Boolean);
          if (p[0] === 'channel' && p[1]) return p[1];
        } catch(e){}
      }
    }
    return null;
  };

  // fallback: try to extract owner name text (if user stored channel key as name/url substring)
  const getOwnerText = () => {
    const el = document.querySelector('ytd-channel-name, #owner-name, ytd-video-owner-renderer');
    if (!el) return null;
    try {
      return el.innerText || el.textContent || null;
    } catch(e){ return null; }
  };

  // find video element robustly (plain, shadow, embedded)
  const findVideoElement = () => {
    // direct
    let v = document.querySelector('video');
    if (v) return v;

    // search likely containers (shadow roots or custom players)
    const containers = document.querySelectorAll('ytd-player, ytd-watch-flexy, ytd-web-player, ytd-rich-item-renderer, ytd-item-section-renderer');
    for (const c of containers) {
      try {
        const root = c.shadowRoot || c;
        if (!root) continue;
        const sv = root.querySelector && root.querySelector('video');
        if (sv) return sv;
      } catch(e){}
    }

    // try iframe (rare for youtube's own players)
    const iframes = document.querySelectorAll('iframe');
    for (const f of iframes) {
      try {
        const doc = f.contentDocument || f.contentWindow?.document;
        if (doc) {
          const iv = doc.querySelector('video');
          if (iv) return iv;
        }
      } catch(e){}
    }

    return null;
  };

  // try to match settings channels: supports keys as UC id, full url, or substring
  const findDesiredSpeedFromSettings = (settings, pageInfo) => {
    // pageInfo: {channelId, href, ownerText}
    const { channelId, href, ownerText } = pageInfo;
    const ch = settings.channels || {};

    // 1) exact match by channelId (preferred)
    if (channelId && ch[channelId] !== undefined) return Number(ch[channelId]);

    // 2) try keys that look like UC... but stored differently
    for (const k of Object.keys(ch)) {
      if (!k) continue;
      // If key looks like UC... and channelId present, compare
      if (/^UC[0-9A-Za-z_-]{20,}$/.test(k) && channelId && k === channelId) return Number(ch[k]);
    }

    // 3) if user saved full URL or partial URL, match substring
    for (const k of Object.keys(ch)) {
      if (!k) continue;
      try {
        if (k.startsWith('http') && href.includes(k)) return Number(ch[k]);
        if (k.includes('/channel/') && href.includes(k.split('/channel/')[1])) return Number(ch[k]);
        if (href.includes(k)) return Number(ch[k]);
        // match owner text if user saved plain name
        if (ownerText && k.toLowerCase().includes(ownerText.trim().toLowerCase())) return Number(ch[k]);
      } catch(e){}
    }

    // no match
    return null;
  };

  // core: read settings, decide desired speed and apply to video element
  const attemptApply = async () => {
    try {
      const settings = await readSettings();
      const href = location.href || '';
      const channelId = getChannelIdFromMeta() || getChannelIdFromLinks();
      const ownerText = getOwnerText();
      const pageInfo = { channelId, href, ownerText };

      // compute desired speed
      let desired = findDesiredSpeedFromSettings(settings, pageInfo);
      if (desired === null) desired = Number(settings.defaultSpeed || 1.0);

      if (!desired || isNaN(desired)) return;

      const v = findVideoElement();
      if (v) {
        if (Math.abs(v.playbackRate - desired) > 0.001) {
          try {
            v.playbackRate = desired;
            LOG('set playbackRate to', desired, '(channelId=' + String(channelId) + ')');
          } catch(e) {
            console.error('[yt-auto-speed] failed to set playbackRate', e);
          }
        } else {
          LOG('playbackRate already', v.playbackRate);
        }
      } else {
        LOG('no video element found yet (href=', href, ')');
      }
    } catch (err) {
      console.error('[yt-auto-speed] attemptApply error', err);
    }
  };

  // run immediately and also watch for SPA navigation / DOM changes
  attemptApply();
  const intervalId = setInterval(attemptApply, 900);

  const mo = new MutationObserver(attemptApply);
  mo.observe(document.documentElement || document.body, { childList: true, subtree: true });

  // cleanup guard after 15 minutes
  setTimeout(() => { clearInterval(intervalId); mo.disconnect(); }, 15 * 60 * 1000);

})();
