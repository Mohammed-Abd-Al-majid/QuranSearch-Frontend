# QuranSearch Frontend · مِرقاة

Arabic-first Margin Notes reader for the QuranSearch ASP.NET API. Start the API on port 8085, then run this command in the frontend repository:

```bash
python3 -m http.server 5173 --bind 127.0.0.1
```

Open http://127.0.0.1:5173. Use a QuranSearch account or create one from the sign-in dialog. The frontend can be hosted as static files. For deployment set the quran-api meta value in index.html to the public HTTPS API origin or an empty string for a same-origin reverse proxy. The backend must permit the frontend origin for cross-origin requests.

The reader shares query and result ID in the URL. Linked verse and tafsir content comes from the returned search results. Search requires authentication, and the API has no independent verse-detail endpoint. Amiri Quran and Noto Sans Arabic load through Google Fonts with local fallbacks.
