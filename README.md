# Git-Commands

Every Git command, on one map.

An interactive transit map of the full `git help -a` list in plain HTML, CSS and JavaScript. Each command category is a colored line, and each command is a stop. Bigger stations are the commands you'll use every day; small ticks are the plumbing under the hood.

**Live site:** https://trilicit.github.io/Git-Commands/

## The home page

`index.html` is a space-themed launch pad: a live starfield, a Git branch-and-merge graph drawn as a clickable constellation, a planet for each command line (sized by how many commands it holds) and a random command to try. Jumping into the map plays a warp-speed transition. It links to [KaleiaSmith.com](https://kaleiasmith.com).

## What you can do on the map

- **Trace the map.** Hover a line in the hero map to light it up, and click any dot to open that command.
- **Open a stop.** Every command has a real-life scenario, an example that types itself into a terminal, a pro tip, a copy button and a link to the official docs.
- **Search and filter.** Press `/` to search. Searches cover names, descriptions and use cases, so "undo" finds `reset`, `revert` and friends. Filter by Everyday, Handy or Under the hood.
- **Take the quiz.** Read a real-life situation and pick the command that solves it. Build a streak.
- **Track what you've learned.** Mark stops as learned and watch each line's progress fill in (saved in your browser).
- **Use the keyboard.** `/` to search, `←` `→` to move between stops, `Esc` to close.
- **Share a command.** Every command has its own link, such as `Git-Commands.html#po-rebase`.

## What's inside

| Line | Commands |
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
index.html                         space-themed home page (GitHub Pages entry point)
Git-Commands/
├── HTML/Git-Commands.html         the map page
├── CSS/Git-Commands.css           the night-map look
├── CSS/Index.css                  the home page look
├── JS/Git-Commands-Data.js        every command: description, use case, example, tip
├── JS/Git-Commands.js             map, filters, stop drawer, quiz, confetti
├── JS/Index.js                    starfield, constellation, planets, warp jump
└── Logo/git-logo.png
```

To add or edit a command, change `JS/Git-Commands-Data.js`. The home page, map, lists, counts and quiz all update from it.

The map also understands a few links: `#quiz` opens the quiz, `#line-po` jumps to a line, and `#po-rebase` opens a single command.

## Run it

Open `index.html` in a browser. No build step is needed. Fonts (Unbounded, Overpass and Overpass Mono) load from jsDelivr.

To publish with GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.

Descriptions follow the [official Git reference](https://git-scm.com/docs/git).

Please let me know what you think if you come across this repository!
