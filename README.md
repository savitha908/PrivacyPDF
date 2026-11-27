# PrivacyPDF

PrivacyPDF is a free, open-source starter website for common PDF tasks. It is designed to process selected PDF files locally in the user's browser using `pdf-lib`.

## Included tools

- Merge PDF files
- Extract selected pages (e.g. `1, 3-5, 8`)
- Clear common document metadata fields
- Inspect page count and common metadata

## Run locally

This is a static website. You do not need Python or a backend.

1. Download or clone this repository.
2. Open `index.html` in a modern browser, or serve the folder locally:

   ```bash
   python -m http.server 8000
   ```

3. Visit `http://localhost:8000`.

The PDF library is loaded from a CDN in this starter. An internet connection is needed to load the library. For production, pin and self-host the library to reduce third-party runtime dependencies.

## Deploy with GitHub Pages

1. Create a public GitHub repository named `PrivacyPDF`.
2. Upload `index.html`, `styles.css`, and `app.js` (plus this README and LICENSE).
3. In the repository, open **Settings → Pages**.
4. Under Build and deployment, select **Deploy from a branch**.
5. Choose `main` and `/ (root)`, then Save.
6. GitHub Pages will provide a public URL such as `https://yourname.github.io/PrivacyPDF/`.

## Deploy with Firebase Hosting

Install Node.js, then install the Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
```

Choose the project you created in Firebase Console, set the public directory to the project folder (or a `public` folder containing the three website files), and configure as a single-page app: **No** is fine for this static one-page site. Then deploy:

```bash
firebase deploy
```

Firebase will provide a public `web.app` URL. Review Firebase's current pricing and hosting limits before production use.

## Privacy and security notes

- PDF bytes are handled in the browser by this app; there is no PrivacyPDF file-upload backend in this project.
- The page loads `pdf-lib` from a third-party CDN and Google Fonts. For stronger supply-chain/privacy controls, self-host assets and pin versions with integrity checks.
- This starter does not provide secure redaction. Clearing metadata is not the same as removing sensitive text from pages.
- Metadata clearing targets common fields only. PDFs may contain additional metadata, embedded files, annotations, form data, or hidden content.
- Always test with non-sensitive sample PDFs before using important documents. Keep originals.

## Roadmap

- Add PDF preview and page thumbnails
- Add stronger metadata inspection and cleanup
- Add client-side compression where technically supported
- Add accessibility improvements and automated tests
- Add true content redaction with verification

## License

MIT. See `LICENSE`.
