# Git-Commands: glowing jungle

This branch is a separate version of Git-Commands: Command Galaxy in its glowing jungle design. It covers 186 Git commands and 68 Linux, Arch and WSL terminal commands. Every command line is split into colour-coded parts, and each part is explained. Commands hang as blooms on glowing vines, spores drift up the screen, and every click strikes lightning.

The classic Git-Commands map is on the `MAIN` branch. This design also lives in the Terminal-Options repo, on its `nature` branch.

The page scrolls from top to bottom: the decoder and its colour key, the jungle map, then the field guide.

- **Decoder:** type any command, or pick one from the Examples menu, and watch it split into colours. Hover a part (or tap it on a phone) and its explanation lights up in the same colour. Click a command, option or operator to open its page. The colour key is a seven-petal flower beside the decoder (on narrower screens it folds into a slim strip of seven glowing pills): point at a colour to light it up in the decoder, click it to keep it lit.
- **Jungle map:** two canopy vines, Terminal on top and Git below. Every family of commands hangs down as a vine (big families split into strands), and each command glows on it as a bloom: everyday commands near the canopy and brightest, deep ones down at the tips. Zoom in and tiny green buds appear: a command's options. Tap a bloom and its options sprout around it; tap one to read its full explanation right on the map.
- **Field guide:** big neon cards for every command, grouped by family, with a light trail that runs round a card when you point at it. Search, use the Show menu to filter by how often you'd use a command, jump straight to a family from the Families menu, and mark commands as learned to light up their blooms. Each command's page slides out from the side, with chips at the top to jump to its overview, real-life use, example, options and pro tip.
- **Search everything:** press `/` or `Ctrl K` (or the Search button) for a palette that finds commands and options together. Try `rebase`, `-r`, or a command with an option like `tar -x`. Arrow keys move, Enter opens.
- **Quick menu:** the glowing button in the corner blooms into Surprise me, Search, Play, jump to the Terminal or Git vine, and spores on or off.
- **Deep dives everywhere:** in every colour key, in the decoder and in the examples, parts that have a full explanation get a Deep dive button. Stacked letters like `-czvf` get one explanation per letter.
- **Play:** "Decode it" hides the colours, and you click the part a question asks for. In "Which command?" you read a real-life story with the command's name hidden, then pick the command.

Every click fires a pulsar, a lightning strike and a few leaves in the colour of what you clicked. With reduced motion turned on in your system settings, the effects calm down to one soft ring and the spores stand still.

## The colour key

| Colour | Part | Example |
|---|---|---|
| Orange | Command | `ls`, `git`, `sudo` |
| Yellow | Subcommand or action | `commit`, `start` |
| Green | Option | `-l`, `--all` |
| Teal | Value an option needs | `644`, `"message"` |
| Violet | Argument | `file.txt`, `origin` |
| Pink | Operator | `\|`, `>`, `&&` |
| Grey | Comment | `# note` |

## Files

```
Git-Commands/  (branch glowing-jungle)
├── index.html          the page (no inline scripts)
├── css/app.css         all styles
├── fonts/              Fraunces, Figtree, JetBrains Mono (self-hosted, with licences)
└── js/
    ├── git-data.js     186 Git commands
    ├── git-about.js    an in-depth explanation for every Git command
    ├── git-options.js  Git options, actions and argument hints
    ├── git-options-deep.js  an in-depth explanation for every Git option
    ├── shell-data.js   68 terminal commands and their options
    ├── shell-about.js  an in-depth explanation for every terminal command
    ├── shell-options-deep.js  an in-depth explanation for every terminal option
    ├── anatomy.js      the colour-coding engine
    ├── fx.js           spores, fireflies, and the pulsar, lightning and leaves on every click
    ├── galaxy.js       the jungle map
    └── app.js          decoder, map, field guide, command page, search, quick menu, games
```

The page has no build step and no outside requests, so it runs under a strict Content-Security-Policy (`script-src 'self'`).

## Try it on your computer

The fonts don't load when you open `index.html` straight from the file system, so serve the folder instead:

```bash
cd ~/projects
git clone -b glowing-jungle https://github.com/TriLiCiT/Git-Commands.git git-commands-jungle
cd git-commands-jungle
python -m http.server 8080
```

Then open http://localhost:8080.

If Python isn't installed, run `npx serve .` (this needs Node.js).

## On trilicit.live

This branch is its own version on the Learn page: `https://trilicit.live/learn/git-commands/glowing-jungle/`. It appears within about three minutes of a push.

Keep these so it keeps working there:

- `index.html` at the top of the repo.
- Folder and file names in the same case as the links in the page (`css/app.css`, not `CSS/app.css`). Windows ignores case, but the server doesn't.
- Relative links (`css/app.css`, not `/css/app.css`).

Pages on the site run in a sandbox, so learned progress and game scores aren't saved between visits there. They are saved when you run the guide on your own computer.

## Android app

The "Get the Android app" button downloads the glowing jungle build of the app. GitHub builds it in the Terminal-Options repo from its `nature` branch, so the link stops working if that branch is deleted.

## Adding or editing commands

- **Git:** commands live in `js/git-data.js`, their "What it does" explanations in `js/git-about.js` and their options in `js/git-options.js` under `GIT_OPTIONS['name']`. Each option's full explanation lives in `js/git-options-deep.js`, under the subcommand and then the option, spelled exactly as in `git-options.js`.
- **Terminal:** add a stop to a constellation in `js/shell-data.js`. The comment at the top of that file explains every field.
  - Options are `[flag, short name, explanation, value it takes or null, example, real use]`.
  - The longer "What it does" text lives in `js/shell-about.js`, keyed by command name.
  - Each option's full explanation lives in `js/shell-options-deep.js`, under the command name and then the option exactly as written in `shell-data.js`. If one is missing, the guide falls back to the short explanation.

The map, the guide and the colour coding all pick up changes automatically.
