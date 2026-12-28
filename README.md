# Harsh Verma — Interactive portfolio

## Run locally

Extract the complete ZIP and open index.html in a current browser. No build, package installation, API keys or network connection are required for the site itself. External links open their respective services.

To use a local server, run `python -m http.server 8000` from the directory containing index.html, then visit http://localhost:8000/. The site also works in a GitHub Pages subdirectory. Deploy the contents of this folder together, preserving filename case.

## Editing

- index.html contains the section order, introduction, biography and footer.
- scripts/content.js contains the projects, skills, certificates and contact destinations. Each skill's optional final number refers to a project by zero-based position. Update those references when reordering projects.
- scripts/site.js handles scrolling, dialog navigation, the certificate wheel, and the project carousel.
- scripts/orbit.js creates the WebGL 2 gyroscope. assets/orbit.png is its still fallback.
- styles/base.css controls the palette, navigation and landing screen. styles/sections.css covers the rest of the experience.
- assets/work contains project media and the portrait. assets/cert contains original credentials and smaller WebP previews with matching base names.

## Controls

Drag the rings or focus them and use arrow keys. The Motion button pauses animation. The site respects reduced-motion preferences. Select books to read them. Swipe or use the carousel arrows, then select a project. On desktop, scroll in the project viewer to see more images. On mobile, scroll vertically. Escape closes a viewer. Tap a certificate for details and an original document link.

## Before publishing

Review the public phone number, email, certificate details and photos. Only the website directory is intended for deployment. Do not publish the original Data directory, configuration files, databases or development credentials. Project icons and source excerpts identify software projects without screenshots. The C programming PDF was identical to the 3D printing PDF, so only the latter is displayed.

