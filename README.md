# Git-Commands

Every Git command, grown from one tree.

An interactive, rain-soaked tree of the full `git help -a` list in plain HTML, CSS and JavaScript. The most common commands sit at the heart as seeds in a sunflower, and every command family grows out from it as a branch: handy commands hang as leaves part-way out, and the low-level plumbing sits at the tips as buds.

**Live site:** https://trilicit.github.io/Git-Commands/

## The home page

`index.html` is a rainy forest with the tree slowly turning in it. Hover a branch to trace it, pick a branch to jump straight to it, or roll a random command. Links into the tree ripple out like a raindrop hitting water. It links to [KaleiaSmith.com](https://kaleiasmith.com).

## The tree

- **Most common at the centre.** `git status` is the very middle seed, then `add`, `commit`, `push` and the other everyday commands spiral out in order of how often you'll use them.
- **Branches grow out.** Each of the 11 command families is a named branch. Handy commands are leaves, plumbing is buds at the tips.
- **Zoom and pan.** Drag to move, Ctrl (or ⌘) + scroll or pinch to zoom, or use the buttons. Smaller labels appear as you zoom in.
- **Hover to trace.** Hovering a command lights its twig from the heart out to the leaf.
- **A real-life use case for every command.** Open any command for a real-world scenario, an example that types itself into a terminal, a pro tip, a copy button and a link to the official docs.
- **Search and filter.** Press `/` to search names, descriptions and use cases ("undo" finds `reset`, `revert` and friends). Press Enter to zoom the tree to the matches. Filter by Everyday, Handy or Under the hood.
- **Quiz.** Read a real-life situation and pick the command that solves it. Build a streak.
- **Learned progress.** Mark commands as learned and watch each branch fill in (saved in your browser).
- **List view.** Below the tree, every branch is listed leaf by leaf, which is handy on small screens.

The tree understands a few links: `#quiz` opens the quiz, `#line-po` zooms to a branch, and `#po-rebase` opens a single command.

## What's inside

| Branch | Commands |
| --- | --- |
| Main porcelain | 46 |
| Ancillary manipulators | 12 |
| Ancillary interrogators | 17 |
| Interacting with others | 10 |
| Low-level manipulators | 20 |
| Low-level interrogators | 25 |
| Syncing repositories | 11 |
| Internal helpers | 19 |
| Repository, command and file interfaces | 8 |
| File formats and protocols | 11 |
| External extras (Git for Windows and friends) | 7 |

That's 186 commands. Newer and experimental ones such as `git history`, `git repo`, `git backfill` and `git last-modified` are included, along with notes on deprecated ones like `git whatchanged`.

## Project layout

```
index.html                         home page (GitHub Pages entry point)
Git-Commands/
├── HTML/Git-Commands.html         the tree page
├── CSS/Theme.css                  shared rainforest theme, rain, buttons, tree drawing
├── CSS/Git-Commands.css           the tree page
├── CSS/Index.css                  the home page
├── JS/Git-Commands-Data.js        every command: description, use case, example, tip
├── JS/Tree.js                     draws the sunflower tree; zoom and pan
├── JS/Rain.js                     rain, the odd flash of lightning, ripple transition
├── JS/Git-Commands.js             tree page: search, list, command drawer, quiz
├── JS/Index.js                    home page: canopy, branches, random command
└── Logo/git-logo.png
```

To add or edit a command, change `JS/Git-Commands-Data.js`. The tree, list, counts and quiz all update from it. Branch colours live there too. To change which everyday commands sit closest to the centre, edit `EVERYDAY_ORDER` in `JS/Tree.js`.

## Run it

Open `index.html` in a browser. No build step is needed. Fonts (Fraunces, Figtree and Overpass Mono) load from jsDelivr. Rain, lightning and other motion switch off when your system asks for reduced motion.

To publish with GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.

Descriptions follow the [official Git reference](https://git-scm.com/docs/git).

Please let me know what you think if you come across this repository!
