# valo.lc v1

Fresh diary; original test entries are not included. Upload all files including hidden `.github` and `.nojekyll` to the new repository root (main branch). Keep the custom domain valo.lc. In Settings > Pages choose GitHub Actions as the source, then run Build and deploy diary from Actions if needed. The workflow uses the built-in GITHUB_TOKEN, not a separate workflow secret. Allow Actions contents write access and deployment to github-pages. Avoid simultaneous manual pushes during a build; if a push conflicts, rerun the workflow on the latest main.

Open /admin/ from the homepage. Enter your actual owner/repository, main, and a fine-grained personal access token limited to this repository with Contents read/write. Do not commit the token. Drafts are stored locally; public posts are committed to posts/. Edit or delete from the individual entry's Edit entry link, then load using your GitHub settings. All published content and Git history are public in a public repository. Deletion removes the live page but not Git history. Drafts are not encrypted.

Theme files: themes/vice-city/home.css and entry.css. Templates: templates/. Editor: admin/. Build: scripts/build.py. Monthly metadata: data/YYYY/MM.json. Feed currently embeds all posts and paginates in the browser, as the original did. Permalinks are reserved in permalinks.json; changing a date changes archive membership but not the original permalink. Do not edit generated pages directly.

Local test: pip install -r requirements.txt; python scripts/build.py; python -m http.server 8000. Open http://localhost:8000. Publishing requires real GitHub credentials and HTTPS (or localhost). No live GitHub deployment has been tested.
