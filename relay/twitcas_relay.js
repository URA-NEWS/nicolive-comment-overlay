// ツイキャス コメントAPI中継(シンガポール等、米国以外のリージョンで動かす用)
// 認証情報は持たず、呼び出し元(overlay_server)が付けたAuthorizationをそのまま転送する。
// 転送先は apiv2.twitcasting.tv の /movies/:id/comments に固定。
const http = require('http');
const PORT = process.env.PORT || 10000;
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/healthz') { res.end('ok'); return; }
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(typeof obj === 'string' ? obj : JSON.stringify(obj)); };
  const movieId = url.searchParams.get('movieId') || '';
  const auth = req.headers['authorization'] || '';
  if (!/^\d+$/.test(movieId)) return send(400, { error: 'movieId required' });
  if (!/^Basic [A-Za-z0-9+/=]+$/.test(auth)) return send(401, { error: 'auth required' });
  const params = new URLSearchParams({ limit: '50' });
  const sliceId = url.searchParams.get('slice_id');
  if (sliceId && /^\d+$/.test(sliceId)) params.set('slice_id', sliceId);
  try {
    const r = await fetch(`https://apiv2.twitcasting.tv/movies/${movieId}/comments?${params}`, {
      headers: { 'Authorization': auth, 'X-Api-Version': '2.0', 'Accept': 'application/json', 'User-Agent': 'nicolive-comment-overlay-relay/1.0' },
    });
    send(r.status, await r.text());
  } catch (e) { send(502, { error: 'fetch failed', detail: String(e) }); }
}).listen(PORT, () => console.log('twitcas relay on', PORT));
