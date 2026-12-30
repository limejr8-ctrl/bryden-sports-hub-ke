BRYDEN SPORTS HUB KE — VERCEL READY

WHAT'S INCLUDED
- Separate HTML pages for Home, Live, Fixtures, Leagues, Clubs, Players, Managers, Transfers, Statistics, News, Tactics and My Hub.
- API-Football serverless proxy at /api/football.js.
- Google News RSS proxy at /api/news.js.
- Responsive dark football design.

IMPORTANT
The football API connection only works after deployment to Vercel. Double-clicking index.html on your computer opens the design, but Vercel serverless functions do not run from a local file:// page.

DEPLOY
1. Upload this whole folder to a new GitHub repository (keep all folders and files).
2. In Vercel, choose Add New -> Project and import that repository.
3. In the Vercel project, open Settings -> Environment Variables.
4. Add:
   Name: API_FOOTBALL_KEY
   Value: your existing API-Football key
   Select Production (and Preview if wanted), then Save.
5. Deploy or redeploy the project.
6. Open the Vercel website URL. The Live, Fixtures, Leagues, Clubs, Players, Managers and Transfers pages will call the backend functions.

SECURITY
- Never put the API key in js/app.js, HTML, or any public file.
- Do not share the key in screenshots or chat.
- The key is read only by the Vercel server function from the environment variable.

FREE-PLAN NOTES
- API-Football free-plan request quotas and endpoint access are controlled by the provider and can change.
- Data availability varies by league, season and endpoint. If a request fails, check your API-Football dashboard quota and endpoint coverage.
- The site caches football responses briefly at Vercel to reduce repeated requests.
- Player photos and club badges appear when supplied by API-Football.
- News comes from Google News RSS and links to the original publishers; it is not part of API-Football.

LOCAL PREVIEW
You can double-click index.html to preview the design. For the real API connection, use the deployed Vercel URL.
