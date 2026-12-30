// Secondary football-data.org v4 gateway. Token stays server-side.
const CODES={"39":"PL","140":"PD","78":"BL1","135":"SA","61":"FL1","2":"CL"};
module.exports=async function(req,res){
 if(req.method!=="GET")return res.status(405).json({error:"Method not allowed"});
 const token=process.env.FOOTBALL_DATA_TOKEN;
 if(!token)return res.status(200).json({source:"football-data.org",available:false,message:"Add FOOTBALL_DATA_TOKEN in Vercel environment variables."});
 const q=req.query||{},resource=String(q.resource||""),league=String(q.league||""),code=CODES[league];
 const paths={
  standings:code?"/competitions/"+code+"/standings"+(q.season?"?season="+encodeURIComponent(q.season):""):"",
  scorers:code?"/competitions/"+code+"/scorers"+(q.season?"?season="+encodeURIComponent(q.season):""):"",
  teams:code?"/competitions/"+code+"/teams"+(q.season?"?season="+encodeURIComponent(q.season):""):"",
  team:q.teamId?"/teams/"+encodeURIComponent(q.teamId):"",
  matches:code?"/competitions/"+code+"/matches"+(q.dateFrom||q.dateTo?"?"+[q.dateFrom?"dateFrom="+encodeURIComponent(q.dateFrom):"",q.dateTo?"dateTo="+encodeURIComponent(q.dateTo):""].filter(Boolean).join("&"):""):"",
  head2head:q.matchId?"/matches/"+encodeURIComponent(q.matchId)+"/head2head?limit=10":""
 };
 const path=paths[resource];
 if(!path)return res.status(400).json({error:"Unsupported resource or missing competition/match/team identifier."});
 res.setHeader("Cache-Control","s-maxage=900, stale-while-revalidate=1800");
 try{
  const upstream=await fetch("https://api.football-data.org/v4"+path,{headers:{"X-Auth-Token":token,"Accept":"application/json"},signal:AbortSignal.timeout(10000)});
  const data=await upstream.json();
  if(!upstream.ok)return res.status(200).json({source:"football-data.org",available:false,status:upstream.status,message:upstream.status===403?"This data is not included in your football-data.org plan or competition coverage.":upstream.status===429?"football-data.org request limit reached. Please wait before refreshing.":upstream.status===404?"No record is available for this competition or match.":"The secondary provider could not return this data."});
  return res.status(200).json({source:"football-data.org",available:true,...data});
 }catch(e){return res.status(200).json({source:"football-data.org",available:false,message:"Could not reach football-data.org. Please try again shortly."});}
};