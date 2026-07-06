<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

## Setting a custom logo

Place your logo image as `logo.png` in the project's `public/` folder (create it if missing). The app will automatically use `/logo.png` in the header and fall back to the built-in SVG if the image is not present or fails to load.

Example:

```bash
mkdir -p public
cp /path/to/your/logo.png public/logo.png
npm run dev
```

Use a square image for best results (e.g., 256x256 or 512x512). Supported formats: PNG, JPG, WebP.

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/e11de41d-2b71-4254-a210-27a123fc6405

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
