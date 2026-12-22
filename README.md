# Arunima Chowdhury: portfolio

A one-page portfolio in HTML, CSS and TypeScript, without a framework.

## Files

| File | What it does |
|---|---|
| `index.html` | All the text on the page. Edit this to change your content. |
| `css/style.css` | Colours, fonts and layout. The colours are at the top. |
| `src/decoder.ts` | The demo's logic: which tokens each state allows, and which one is picked |
| `src/main.ts` | Connects the logic to the page: buttons, bars and automatic play |
| `js/` | The JavaScript made from `src/`. Do not edit it by hand. |
| `media/` | Project videos and their preview pictures |

## Run it on your computer

```bash
npm install      # once
npm run build    # after each change in src/
npm start        # then open http://localhost:8000
```

Opening `index.html` by double-clicking does not start the demo. Use `npm start`.

## Put it online with GitHub Pages

1. On GitHub, create a public repository named `Arunima1005.github.io`.
2. Upload everything in this folder, except `node_modules`.
3. Open the repository's Settings, then Pages. Deploy from the `main` branch, folder `/ (root)`.
4. After a few minutes the site is at https://arunima1005.github.io
