// Pages Direct Upload returns the entire MP4 even for a single byte range.
// Restrict this handler to the approved 14.25 MiB video via _routes.json.
export default {
  async fetch(request, env) {
    const path = "/assets/teaser/pyhare_tr01_r4_720p.mp4";
    if (new URL(request.url).pathname !== path || request.method !== "GET") {
      return env.ASSETS.fetch(request);
    }
    const res = await env.ASSETS.fetch(new URL(path, request.url).href);
    if (res.status !== 200) return res;
    const headers = new Headers(res.headers);
    headers.set("Accept-Ranges", "bytes");
    const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
    const validator = request.headers.get("If-Range");
    if (!match || (!match[1] && !match[2]) || (validator && validator !== headers.get("ETag"))) {
      return new Response(res.body, {headers});
    }
    const size = 14936773;
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (start > end) {
      await res.body.cancel();
      return new Response(null, {status: 416, headers: {"Content-Range": "bytes */" + size}});
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    const body = start === 0 && end === size - 1
      ? res.body : (await res.arrayBuffer()).slice(start, end + 1);
    return new Response(body, {status: 206, headers});
  }
};
