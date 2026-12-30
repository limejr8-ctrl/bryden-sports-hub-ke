// Public Google News RSS headlines. This is separate from API-Football.
module.exports = async function handler(req, res) {
  const query = String(req.query.q || "football").slice(0, 100);
  try {
    const url = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=en-KE&gl=KE&ceid=KE:en";
    const r = await fetch(url, { headers: { "User-Agent": "BrydenSportsHubKE/1.0" } });
    const xml = await r.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 20).map(m => {
      const block = m[1];
      const get = tag => ((block.match(new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)<\\/" + tag + ">")) || [,""])[1] || "").replace(/<!\[CDATA\[|\]\]>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
      const description=get("description").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&amp;/g,"&");
      const image=(description.match(/<img[^>]+src=["']([^"']+)/i)||[])[1]||((block.match(/<media:content[^>]+url=["']([^"']+)/i)||[])[1])||"";
      return { title: get("title"), link: get("link"), pubDate: get("pubDate"), source: get("source"), image };
    });
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ items });
  } catch (e) { return res.status(502).json({ error: "News feed temporarily unavailable." }); }
};
