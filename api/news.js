module.exports = async function handler(req, res) {
  try {
    const query = String((req.query && req.query.q) || "football").slice(0, 100);
    const url = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=en-KE&gl=KE&ceid=KE:en";
    const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!response.ok) return res.status(502).json({ error: "News provider unavailable." });
    const xml = await response.text();
    const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 12);
    const get = (block, name) => {
      const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + name + ">", "i"));
      return (match ? match[1] : "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
    };
    const imageFrom = block => {
      const patterns = [
        /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
        /<media:content[^>]+url=["']([^"']+)["']/i,
        /<enclosure[^>]+url=["']([^"']+)["']/i,
        /<img[^>]+src=["']([^"']+)["']/i
      ];
      for (const pattern of patterns) {
        const match = block.match(pattern);
        if (match) return match[1].replace(/&amp;/g, "&");
      }
      return "";
    };
    const items = blocks.map(entry => {
      const block = entry[1];
      const description = get(block, "description").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 240);
      return { title: get(block, "title"), link: get(block, "link"), pubDate: get(block, "pubDate"), source: get(block, "source"), image: imageFrom(block), summary: description };
    }).filter(item => item.title && item.link);
    // Google News RSS often omits image URLs. Use relevant Wikimedia Commons
    // thumbnails as a visual fallback, while keeping the headline/link attribution.
    await Promise.all(items.map(async item => {
      if (item.image) return;
      try {
        const terms = item.title.replace(/\s[-|–].*$/, "").slice(0, 90);
        const commons = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=" + encodeURIComponent(terms + " football") + "&gsrnamespace=6&gsrlimit=4&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json&origin=*";
        const imageResponse = await fetch(commons, { headers: { "User-Agent": "BrydenSportsHubKE/1.0 (football news thumbnails)" } });
        if (!imageResponse.ok) return;
        const imageData = await imageResponse.json();
        const pages = Object.values((imageData.query && imageData.query.pages) || {});
        const candidate = pages.find(page => page.imageinfo && page.imageinfo[0] && page.imageinfo[0].thumburl);
        if (candidate) item.image = candidate.imageinfo[0].thumburl;
      } catch (_) {}
    }));
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ items });
  } catch (error) {
    return res.status(502).json({ error: "News feed temporarily unavailable." });
  }
};