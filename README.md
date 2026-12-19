# Namjoon Suh

[Home](https://namjoonsuh.github.io/) · [Notes](https://namjoonsuh.github.io/notes/) · [Lectures](https://namjoonsuh.github.io/lectures/) · [Talks](https://namjoonsuh.github.io/talks/)

The editable Hugo project lives in [`_hugo/`](_hugo/). The prebuilt pages at the repository root support GitHub Pages branch publishing.

## Write a note

In [`_hugo/content/notes/`](_hugo/content/notes/) create a Markdown file with a short URL-friendly filename, for example `a-new-note.md`. Keep `_index.md` for the notes landing page. Use this starter and change the date before publishing.

```markdown
---
title: "A new note"
date: 2026-12-18
draft: false
description: "One sentence about the question this note explores."
tags: ["Diffusion", "Time series"]
art: paths
---

## Question

Write inline math as $p(x)$ or use a display.

$$
p(x) = \int p(x,z)\,dz
$$

## References
```

Choose `paths`, `wave`, `attention`, `contour`, or `density` for the illustration. Headings populate the table of contents. Code fences with a language enable highlighting. Hugo builds the archive, reading times, search index, and RSS feed from published notes.

This is a public repository. Keep private drafts on your own machine. Setting `draft: true` excludes the page from a production Hugo build but leaves any committed source visible on GitHub.

## Edit existing pages

- [Biography](_hugo/content/_index.md) and [homepage layout](_hugo/layouts/home.html)
- [Reading list](_hugo/data/reading.json)
- [Lectures](_hugo/data/courses.json) and [talks](_hugo/data/events.json)
- [Styles](_hugo/assets/css/extended/notes.css)

The homepage and the former `/publications/` URL point to Google Scholar. To change the profile link, edit `scholarURL` in [hugo.toml](_hugo/hugo.toml). The original [paper data](_hugo/data/papers.json) is retained for reference.

## Build

Use Python 3.12 or newer. The build script installs a checksum-verified version of PaperMod in the project and downloads Hugo 0.172.4 on Linux x86-64 if it is absent. For macOS or Windows, install Hugo 0.172.4 locally first.

```sh
python3 _hugo/scripts/build.py --serve
python3 _hugo/scripts/build.py
```

The first command opens a local development server with drafts. The second builds the public site in `_hugo/public` and checks all internal destinations, feeds, and the search index.

## Publish

[Publish Hugo](.github/workflows/publish.yml) builds every push to main, checks the result, then deploys the generated files. Wait for [Publish Hugo](https://github.com/namjoonsuh/namjoonsuh.github.io/actions/workflows/publish.yml) to complete. If branch publishing is still enabled, its static fallback can appear briefly before the Hugo deployment finishes. To use the workflow as your only publisher, select **GitHub Actions** in [Pages settings](https://github.com/namjoonsuh/namjoonsuh.github.io/settings/pages).

For branch publishing, build locally, copy the **contents** of `_hugo/public/` to the repository root, then commit the generated files along with your changes. Remove any obsolete output for renamed or deleted pages. Never copy the draft preview directory.

## Credits

Built with [Hugo](https://gohugo.io/) and [PaperMod](https://github.com/adityatelange/hugo-PaperMod). The Cabazon Dinosaurs photograph is by Sujin R. Lee. Font and theme licenses are included with the static assets.
