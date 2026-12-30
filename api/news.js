// Football headlines with publisher-supplied RSS thumbnails and article preview images.
module.exports = async function handler(req, res) {
  const query = String(req.query.q || "football").slice(0, 100);
  const decode = s => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();
  const tag = (block,name) => {
    const re = new RegExp("<"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)<\\/"+name+">","i");
    return decode((block.match(re)||[])[1]||"");
  };
  const attr = (block,name) => {
    const re = new RegExp("\\b"+name+"=[\\"']([^\\"']+)[\\"']","i");
    return decode((block.match(re)||[])[1]||"");
  };
  const findImage = block => {
    const desc=tag(block,"description");
    const encoded=tag(block,"content:encoded");
    return attr(block.match(/<media:thumbnail\b[^>]*>/i)?.[0]||"","url") ||
      attr(block.match(/<media:content\b[^>]*>/i)?.[0]||"","url") ||
      attr(block.match(/<enclosure\b[^>]*>/i)?.[0]||"","url") ||
      attr(desc.match(/<img\b[^>]*>/i)?.[0]||"","src") ||
      attr(encoded.match(/<img\b[^>]*>/i)?.[0]||"","src");
  };
  try {
    const url="https://news.google.com/rss/search?q="+encodeURIComponent(query)+"&hl=en-KE&gl=KE&ceid=KE:en";
    const response=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0 BrydenSportsHubKE/1.0"},signal:AbortSignal.timeout(9000)});
    if(!response.ok)throw new Error("RSS request failed");
    const xml=await response.text();
    const items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0,12).map(m=>{
      const b=m[1],description=tag(b,"description").replace(/<[^>]*>/g," ").replace(/\s+/g," ").slice(0,240);
      return {title:tag(b,"title"),link:tag(b,"link"),pubDate:tag(b,"pubDate"),source:tag(b,"source"),image:findImage(b),summary:description};
    }).filter(x=>x.title&&x.link);
    // Google News sometimes omits RSS thumbnails. Resolve a small number of article
    // pages and use their publisher-declared Open Graph preview image when available.
    await Promise.all(items.slice(0,8).map(async item=>{
      if(item.image)return;
      try{
        const page=await fetch(item.link,{headers:{"User-Agent":"Mozilla/5.0 (compatible; BrydenSportsHubKE/1.0)"},redirect:"follow",signal:AbortSignal.timeout(4500)});
        if(!page.ok)return;
        const html=(await page.text()).slice(0,180000);
        const meta=html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["'][^>]*>/i) ||
                   html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/i);
        if(meta?.[1])item.image=new URL(decode(meta[1]),page.url||item.link).href;
      }catch(_){}
    }));
    res.setHeader("Cache-Control","s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({items});
  } catch(e) {
    return res.status(502).json({error:"News feed temporarily unavailable."});
  }
};