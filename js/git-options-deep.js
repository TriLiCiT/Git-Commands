/*
 * Command Galaxy: in-depth explanations for every Git option
 * ----------------------------------------------------------------------
 * Shown when an option card is opened in the guide, in the star map's option pop-out
 * and in the colour key's deep dives. The short one-liners in git-options.js stay
 * in use for tooltips and summaries.
 *
 *   GIT_OPTIONS_DEEP[subcommand][option]   plain text; option spelled exactly as in git-options.js
 */
window.GIT_OPTIONS_DEEP = {
  "status": {
    "-s, --short": "Switches to a compact view with one line per file and two status columns. The left column is the staging area and the right is your working folder: M means modified, A added, D deleted, R renamed, and ?? untracked. So \"M \" is staged, \" M\" is changed but not staged, and \"MM\" is both.",
    "-b, --branch": "Adds a branch line to the output, showing your branch, its upstream and how far ahead or behind it is, like ## main...origin/main [ahead 2]. Mostly used together with -s, since the normal long format already shows the branch.",
    "-sb": "Short format plus the branch line in one: the most popular way to run status. You get the branch and its ahead/behind count, then one line per changed file. It makes a perfect alias: git config --global alias.st \"status -sb\".",
    "-u, --untracked-files": "Controls how untracked files are shown: no hides them completely, normal (the default) shows new folders as a single entry, and all lists every file inside those folders. -uno speeds up status in huge repos and hides piles of build output you haven't ignored yet.",
    "--ignored": "Also lists the files that .gitignore (and the other ignore files) are hiding, in their own section. It's the quickest proof that .env, node_modules or build output really are being ignored, and it helps when a file seems to have vanished from status."
  },
  "add": {
    "-p, --patch": "Walks through your changes one \"hunk\" (block of changed lines) at a time and asks what to do: y stages it, n skips it, s splits it into smaller hunks, e lets you edit it, and q quits. It's the secret to clean commits: stage the real fix and leave debug prints and unrelated tweaks for later.",
    "-A, --all": "Stages every change in the whole repository: new files, edits and deletions, no matter which folder you're in. It's the \"stage absolutely everything\" option, so run git status first to make sure nothing unwanted (like a stray secret) comes along.",
    "-u, --update": "Stages edits and deletions of files Git already tracks, but leaves new untracked files alone. It's the safe choice when your folder has random new files you haven't decided about yet.",
    "-n, --dry-run": "Shows which files would be staged without actually staging anything. Combine it with other options to preview them, like git add -n . before a big add, so you can catch files that should have been ignored.",
    "-f, --force": "Stages a file even though an ignore rule says to skip it. Use it for the rare file that must be committed from inside an ignored folder. Once a file is tracked, ignore rules stop applying to it, so you won't need -f again for that file."
  },
  "commit": {
    "-m, --message": "Writes the commit message on the command line instead of opening an editor. Give it twice to add a body: the first -m becomes the subject line and the second a separate paragraph. Keep the subject short (about 50 characters) and say what changed; use the body for why.",
    "-a, --all": "Stages every modification and deletion of tracked files right before committing, so you can skip git add for quick fixes. New files are not included and still need git add first. Check git status before using it, so nothing unexpected sneaks into the commit.",
    "--amend": "Replaces the most recent commit with a new one that includes whatever you've staged, and lets you rewrite the message. Add --no-edit to keep the old message. The amended commit gets a new hash, so if you've already pushed it, you'd have to force-push, which is risky on shared branches.",
    "-v, --verbose": "Shows the full diff of what you're about to commit at the bottom of the message editor, so you can review the change while describing it. The diff is only for reading and isn't saved in the message.",
    "--no-verify": "Skips the pre-commit and commit-msg hooks, the checks a project runs before accepting a commit (like linters, formatters or tests). It's an emergency hatch for a broken or very slow hook, not a habit: the checks usually exist for good reasons, and CI may still run them.",
    "-S, --gpg-sign": "Signs the commit with your GPG key, or with an SSH key if gpg.format is set to ssh, so others can verify it really came from you. GitHub shows such commits as \"Verified\". Set commit.gpgSign to true to sign every commit automatically."
  },
  "push": {
    "-u, --set-upstream": "Links your local branch to the remote branch as its upstream, which is the first thing to do when pushing a new branch: git push -u origin feature. After that, plain git push, git pull and git status all know where the branch belongs.",
    "--force-with-lease": "Overwrites the remote branch, but only if it's still where your last fetch saw it. If a teammate pushed in the meantime, the push is refused instead of silently erasing their work. It's the right way to update a branch after a rebase or an amend.",
    "-f, --force": "Overwrites the remote branch with yours, no questions asked, even if that throws away commits someone else pushed. Prefer --force-with-lease, and only force-push branches you alone work on. Many teams protect main against force-pushes entirely.",
    "--tags": "Pushes all of your local tags along with the branch. Tags aren't pushed by default, so this is how releases like v1.2.0 reach the server. To push just one tag, name it instead: git push origin v1.2.0.",
    "--follow-tags": "Pushes annotated tags that point at commits you're pushing, but not lightweight or unrelated tags. That's usually exactly what you want for releases; set push.followTags to true and it happens automatically.",
    "-d, --delete": "Deletes a branch or tag on the remote: git push origin -d old-feature. Teammates' copies of origin/old-feature disappear the next time they fetch with --prune. Deleting your local branch is separate: git branch -d old-feature."
  },
  "pull": {
    "--rebase": "Fetches, then replays your local commits on top of the updated branch instead of creating a merge commit. The history stays a straight line, as if you'd started after the latest changes. Set pull.rebase to true to make it the default. Conflicts are resolved the rebase way, then git rebase --continue.",
    "--ff-only": "Only updates your branch if it can simply move forward to match the remote. If you have local commits the remote doesn't have, it refuses and tells you, instead of creating a surprise merge. Set pull.ff to only to make it the default.",
    "--no-rebase": "Integrates with a merge, even if your config says to rebase. Useful as a one-off when you usually rebase but want this particular pull to keep a merge commit, for example on a long-lived shared branch.",
    "--autostash": "Stashes your uncommitted changes before pulling and puts them back afterwards, so you can pull without committing or stashing by hand. If your changes conflict with what came in, Git tells you, and the stash is kept safely in the stash list."
  },
  "log": {
    "--oneline": "Shows each commit on a single line: the short hash and the subject. It turns pages of output into something you can skim in seconds, and it pairs beautifully with --graph and --all.",
    "--graph": "Draws text lines beside the commits to show branches and merges, so you can see how lines of work split apart and came back together. git log --oneline --graph --all is the classic \"show me the whole repo\" view, and worth an alias.",
    "--all": "Includes every branch, remote-tracking branch and tag, instead of only the history of the current branch. Combined with --graph it shows the shape of the entire repository, including work you haven't merged.",
    "-<n>": "Shows only the last n commits, like -5 or -1. git log -1 shows the latest commit with its full details, and git log --oneline -10 shows the last ten at a glance. It's the same as -n 5 or --max-count=5.",
    "-S": "The \"pickaxe\": finds commits where the number of times a piece of text appears changed, meaning the text was added or removed. git log -S \"sendInvite\" finds when a function first appeared and when it was deleted. Add -p to see the diffs, or use -G to search changed lines with a regular expression.",
    "--author": "Shows only commits whose author name or email matches the pattern (a regular expression, case-sensitive by default). Repeat it to match several people. Use --committer for whoever applied the commit, which can differ after rebases and cherry-picks.",
    "--since": "Shows only commits newer than a date, and --until only older ones. Dates can be exact (\"2026-12-01\") or relative (\"2 weeks ago\", \"yesterday\"). Perfect for weekly summaries and stand-up notes.",
    "-p, --patch": "Shows the full diff that each commit introduced, below its message. It's how you review exactly what changed over time; combine it with a path (git log -p -- src/app.js) to follow one file's evolution.",
    "--stat": "Lists the files each commit changed, with a count and a little bar of added and removed lines. It's a middle ground between messages only and full diffs, and shows quickly which commits touched what.",
    "--raw": "Lists each commit's changed files in Git's raw format: the old and new file modes and object IDs, plus a status letter (A, M, D, R). It's what the deprecated whatchanged used to show, and it's useful for scripts.",
    "--no-merges": "Leaves merge commits out of the output, so you only see commits that actually changed code. Handy for changelogs and when a history full of \"Merge branch...\" lines hides the real work.",
    "--color": "Forces coloured output even when log is writing to a pipe or a file, where Git normally drops colours. Pair it with less -R so the colours display properly: git log --color --graph | less -R.",
    "--follow": "Keeps following a single file's history across renames. Without it, git log -- newname stops at the commit where the file got its new name. It only works with exactly one file path."
  },
  "diff": {
    "--staged, --cached": "Compares the staging area with your last commit, showing exactly what git commit would record right now. Plain git diff shows the opposite: changes you haven't staged yet. Run it as a final review before every commit. The two names mean the same thing.",
    "--stat": "Replaces the full diff with a summary: each changed file, how many lines changed, and a bar of pluses and minuses, plus a total at the end. Great for sizing up a big change, or a branch comparison, before reading the details.",
    "--name-only": "Prints just the names of the changed files, one per line. Perfect for feeding into other tools: git diff --name-only main | xargs npx eslint lints only what your branch touched. --name-status adds a letter for added, modified or deleted.",
    "--word-diff": "Highlights changed words inside lines instead of showing whole lines removed and re-added. It makes edits to prose, documentation and long lines much easier to read, because you see exactly which words changed.",
    "-w, --ignore-all-space": "Ignores all whitespace differences when comparing lines, so reindenting or reformatting doesn't hide the real changes. Use it to review code after an auto-formatter has run, or when tabs and spaces got mixed."
  },
  "switch": {
    "-c, --create": "Creates a new branch starting from where you are (or from a commit you name after the new name) and switches to it in one step: git switch -c feature/login. It's the modern replacement for git checkout -b.",
    "-": "Switches back to the branch you were on before, just like cd - does for folders. Run it again to bounce back. It's handy when you hop between a feature branch and main to compare things.",
    "--detach": "Checks out a commit, tag or branch without being on a branch: you're in \"detached HEAD\" mode. It's for looking around, like testing an old release. If you make commits there, create a branch with git switch -c before leaving, or they become hard to find.",
    "-C, --force-create": "Creates the branch, or if it already exists, resets it to the starting point you give, then switches to it. It's a quick way to restart a branch from scratch, but any commits only that branch had are left behind (git reflog can still find them for a while)."
  },
  "branch": {
    "-a, --all": "Lists your local branches plus remote-tracking branches like remotes/origin/feature. It shows what exists on the server as of your last fetch, so run git fetch first to see the latest.",
    "-d, --delete": "Deletes a branch, but only if its work is already merged into its upstream (or into HEAD). If deleting it would lose commits, Git refuses and tells you. It only deletes your local branch; the remote one is deleted with git push origin -d name.",
    "-D": "Force-deletes a branch even if it isn't merged (short for --delete --force). Commits that only that branch had become unreachable, but git reflog can still find them for a few weeks if you change your mind.",
    "-m, --move": "Renames a branch: git branch -m old new, or git branch -m new to rename the current one. Its reflog is kept. To rename on the server too, push the new name with -u and delete the old one there with git push origin -d old.",
    "-vv": "Very verbose: shows every branch with its latest commit, its upstream in brackets and how far ahead or behind it is, like [origin/main: ahead 2]. Branches marked \"gone\" had their remote deleted, which makes them good candidates for cleanup.",
    "-r, --remotes": "Lists only remote-tracking branches (like origin/main), which are your local snapshot of the server's branches as of your last fetch. Add -d to delete stale ones, though git fetch --prune is the usual way."
  },
  "checkout": {
    "-b": "Creates a new branch and switches to it in one step: git checkout -b feature. You can add a starting point after the name. It's the classic form you'll see in countless tutorials; git switch -c does the same thing with a clearer name.",
    "--": "Marks the end of options and branch names: everything after -- is treated as a file path. git checkout -- file.txt throws away your unstaged edits to that file, restoring the staged version. It's also how you tell Git that a name is a file when a branch has the same name. git restore is the modern equivalent.",
    "-B": "Creates the branch, or resets it to the starting point if it already exists, then switches to it. It's checkout's version of git switch -C: useful for restarting a branch, but commits only that branch had are left behind."
  },
  "merge": {
    "--abort": "Stops a merge that hit conflicts and returns everything to how it was before the merge started. It's your escape hatch when a conflict looks bigger than expected. Commit or stash your own changes before merging, so the abort has a clean state to go back to.",
    "--no-ff": "Always creates a merge commit, even when Git could simply fast-forward. The feature's commits then stay grouped under one merge in the history, which makes it easy to see, and to revert, a whole feature at once. Many team workflows use it for merging into main.",
    "--squash": "Takes all the changes from the other branch and stages them as one change, without making a merge commit or recording the branch's history. You then run git commit yourself. It gives one tidy commit per feature, but Git won't know the branch was merged, so delete it with -D.",
    "--ff-only": "Only merges if it's a fast-forward, meaning your branch has no commits the other one lacks. Otherwise it refuses and does nothing. Useful for keeping main perfectly linear, or in scripts that should never create merge commits.",
    "--continue": "Finishes a merge after you've resolved the conflicts and staged the fixed files with git add. It creates the merge commit, much like running git commit. Run git status first to make sure no conflicts are left.",
    "-m": "Sets the message for the merge commit instead of the default \"Merge branch 'feature'\". Useful when the message should explain what the merge brings in, for example by naming the feature or ticket."
  },
  "fetch": {
    "-p, --prune": "Removes your remote-tracking branches (like origin/old-feature) whose branches were deleted on the server, while fetching. Without it, they pile up forever in git branch -a. Set fetch.prune to true to prune every time.",
    "--all": "Fetches from every remote you've configured, not just origin. Essential for forks, where you usually have origin (your copy) and upstream (the original project) and want both up to date.",
    "--tags": "Fetches all tags from the remote, as well as the usual branches. Normally Git only fetches tags that point at commits you're downloading anyway, so this catches tags on other commits too.",
    "--depth": "Limits fetching to the latest N commits of history, creating or deepening a shallow repository. Use git fetch --unshallow later to download the full history when you need it, for example for git blame or bisect."
  },
  "clone": {
    "--depth": "Makes a shallow clone with only the latest N commits: --depth 1 gets just the current snapshot, which is dramatically faster and smaller for big projects. Older history isn't there, so blame, log and bisect only see what you downloaded; git fetch --unshallow fills it in later.",
    "--filter": "Makes a partial clone: Git downloads the full history but skips some objects until they're actually needed. blob:none skips file contents of older commits (fetched on demand), and tree:0 is even leaner. Unlike --depth, every command still works; it just fetches what it needs.",
    "--recurse-submodules": "Also clones and checks out every submodule (and their submodules) in the same step, so the project is complete right away. Without it, submodule folders are empty until you run git submodule update --init --recursive.",
    "-b, --branch": "Checks out the named branch (or tag) after cloning, instead of the remote's default branch. It still clones every branch; add --single-branch to fetch only that one.",
    "--bare": "Creates a repository with no working folder: just the contents of .git, in a folder usually named project.git. That's the format used on servers that people push to, since nobody edits files there.",
    "--sparse": "Starts with only the files in the top folder checked out, using sparse-checkout. Then add the folders you need with git sparse-checkout add apps/web. Combined with --filter=blob:none, it's the fastest way to start work in a giant monorepo."
  },
  "stash": {
    "-m, --message": "Gives the stash a description, so git stash list shows \"On main: half-done login form\" instead of just the last commit. Use it with git stash push -m \"description\". Essential once you have more than one stash.",
    "-u, --include-untracked": "Also stashes untracked files, the brand-new files Git doesn't know about yet. Without it, those files stay in your working folder and can get in the way when you switch branches. --all goes further and includes ignored files too.",
    "-p, --patch": "Lets you choose which changes to stash, hunk by hunk, with the same y and n questions as git add -p. Everything you don't pick stays in your working folder.",
    "--keep-index": "Stashes your changes but leaves whatever is already staged in place. A classic use: test exactly what you're about to commit, with your other edits temporarily out of the way."
  },
  "restore": {
    "--staged, -S": "Unstages files: takes them out of the staging area but leaves your edits in the working folder. It's the undo for git add. Combine it with --worktree to unstage and discard the edits in one go.",
    "--source, -s": "Restores files as they were in a particular commit, branch or tag, instead of from the staging area. git restore --source=HEAD~3 app.js brings back an older version of one file without changing anything else.",
    "--worktree, -W": "Restores files in your working folder; this is the default when --staged isn't given. Unstaged edits to those files are thrown away for good, so make sure you don't need them.",
    "-p, --patch": "Lets you choose which changes to throw away, hunk by hunk, keeping the rest. Useful when a file has good changes and experiments mixed together."
  },
  "reset": {
    "--soft": "Moves the branch pointer to another commit, but keeps everything from the undone commits staged, ready to commit again. git reset --soft HEAD~3 followed by git commit squashes your last three commits into one.",
    "--mixed": "The default mode: moves the branch pointer and unstages the changes, but keeps them in your files. git reset HEAD~1 undoes the last commit and leaves its changes as ordinary edits, so you can restage them differently.",
    "--hard": "Moves the branch pointer and makes both the staging area and your working folder match that commit exactly. All uncommitted changes to tracked files are lost for good. Committed work can usually be found again with git reflog, but unsaved edits cannot.",
    "-p, --patch": "Unstages changes hunk by hunk, choosing which parts of what's staged to take back out. It's the reverse of git add -p, and your files themselves aren't touched."
  },
  "rebase": {
    "-i, --interactive": "Opens a to-do list of the commits being rebased, one per line. Change pick to reword (new message), edit (stop to change it), squash or fixup (merge into the commit above) or drop, and reorder lines to reorder commits. Save and close, and Git carries out the plan.",
    "--onto": "Moves a range of commits onto a different base. git rebase --onto main old-base feature takes the commits that are in feature but not in old-base, and replays them on top of main. It's how you move a branch that was started from the wrong place.",
    "--continue": "Carries on with the rebase after you've fixed a conflict and staged the files with git add. Git then replays the remaining commits. --skip drops the commit that's conflicting instead.",
    "--abort": "Cancels the rebase and puts your branch back exactly where it was before you started. Your escape hatch whenever a rebase turns into a conflict mess.",
    "--autosquash": "Automatically moves commits whose messages start with \"fixup!\" or \"squash!\" next to the commit they mention, and marks them, during an interactive rebase. Create them with git commit --fixup=<commit>, then git rebase -i --autosquash tidies everything up.",
    "-h": "Prints a short usage summary in the terminal, listing rebase's options, instead of opening the full manual. Every Git command supports -h; use git help rebase (or --help) for the complete manual page."
  },
  "init": {
    "-b, --initial-branch": "Names the first branch of the new repository, like main. Set it once for all future repositories with git config --global init.defaultBranch main, and you'll never need the option again.",
    "--bare": "Creates a repository without a working folder: the contents normally found inside .git are placed directly in the folder. Use it for a repository on a server that people push to and pull from, where nobody edits files directly."
  },
  "show": {
    "--stat": "Shows the commit's message followed by a summary of which files changed and how many lines, instead of the full diff. A quick way to see what a commit touched before diving into the details.",
    "--name-only": "Shows the commit's message followed by just the names of the changed files. Add --format= (with nothing after it) to get only the file list, which is handy in scripts."
  },
  "tag": {
    "-a, --annotate": "Creates an annotated tag: a full Git object storing the tagger's name, email, date and a message, rather than just a name. Use annotated tags for releases, because git describe uses them by default and they can be signed.",
    "-m, --message": "Sets the tag's message right on the command line, and implies -a, so the tag is annotated. Without it, Git opens an editor for the message.",
    "-s, --sign": "Creates a signed annotated tag using your GPG key (or SSH key, depending on gpg.format). Others can verify it with git verify-tag, which proves the release really came from you.",
    "-d, --delete": "Deletes a local tag. If the tag was already pushed, also delete it on the server with git push origin -d v1.0.0, and remember others may still have a copy.",
    "-l, --list": "Lists tags, optionally filtered by a pattern: git tag -l \"v1.*\". Add --sort=-v:refname to sort by version number, newest first. Plain git tag lists everything too."
  },
  "config": {
    "--global": "Reads or writes your personal settings in ~/.gitconfig, which apply to every repository on your machine. It's where your user.name, user.email, editor and aliases belong.",
    "--local": "Reads or writes settings for just the current repository, stored in .git/config. It's the default when writing, and local settings beat global ones, which makes it perfect for using a different email in work repositories.",
    "--system": "Reads or writes machine-wide settings that apply to every user (in /etc/gitconfig on Linux). Changing them needs sudo, and they're overridden by global and local settings.",
    "--list, -l": "Prints every setting currently in effect, from every level, as key=value lines. Add --show-origin to see which file each came from. When a key appears twice, the later line wins.",
    "--show-origin": "Shows the file each setting comes from next to it. It's the fastest way to track down a setting that \"won't change\" because another file is overriding it.",
    "--get": "Prints the value of one setting, like git config --get user.email, and exits with an error code if it isn't set, which is handy in scripts. Plain git config user.email does the same.",
    "--unset": "Removes a setting from the config file (local by default, so add --global for your personal ones). Useful for undoing a setting you added by mistake.",
    "-e, --edit": "Opens the config file in your editor, local by default, or ~/.gitconfig with --global. Handy for reviewing or tidying many settings at once instead of one command per setting."
  },
  "remote": {
    "-v, --verbose": "Lists every remote with its URLs, one line for fetching and one for pushing. Use it to check where you're about to push, whether a remote uses HTTPS or SSH, and whether a fork's upstream is set up."
  },
  "cherry-pick": {
    "-x": "Appends a line, \"(cherry picked from commit abc123...)\", to the new commit's message, recording where the change came from. Use it when copying fixes between public branches, like main and a release branch, so anyone can trace a hotfix back to its original commit.",
    "-n, --no-commit": "Applies the changes to your working folder and staging area, but doesn't create a commit. That lets you cherry-pick several commits and combine them into one, or adjust the result before committing it yourself.",
    "-e, --edit": "Opens your editor so you can change the commit message before the cherry-picked commit is created, for example to explain why the fix was copied to this branch.",
    "--continue": "Carries on after you've resolved a conflict and staged the fixed files. If you were picking several commits, Git moves on to the next one.",
    "--abort": "Cancels the cherry-pick and returns your branch to exactly how it was before you started, including when you were partway through a series of picks."
  },
  "revert": {
    "-m, --mainline": "Required when reverting a merge commit, because a merge has two parents and Git needs to know which side to keep. -m 1 means \"keep the branch that was merged into (usually main) and undo what the other branch brought in\". Note that re-merging that branch later won't bring the reverted changes back without reverting the revert.",
    "-n, --no-commit": "Applies the reversal to your files and staging area without committing. Useful for reverting several commits as a single commit, or for checking the result before committing.",
    "--no-edit": "Uses the default message (\"Revert \"original subject\"\") without opening an editor. Handy in scripts, or when the default message says everything that's needed."
  },
  "blame": {
    "-L": "Limits blame to a range of lines, like -L 40,60, or to a function with -L :functionName. Big files produce huge blame output, so narrowing it to the part you care about makes it readable.",
    "-w": "Ignores whitespace changes when working out who last touched a line. Without it, whoever reindented or reformatted a file \"owns\" every line. With it, you see who actually wrote the code.",
    "-C": "Detects lines moved or copied from other files in the same commit, and credits the original author. Use -C -C (or -CCC) to search further back. It's slower, but it finds who really wrote code that was moved during a refactor.",
    "-e, --show-email": "Shows author email addresses instead of names. Useful when several people share a name, or when you need to contact the author.",
    "--ignore-rev": "Pretends a specific commit never happened while blaming, so lines it touched are credited to whoever changed them before. Perfect for skipping a big reformatting commit. For permanent use, list such commits in a file and set blame.ignoreRevsFile."
  },
  "reflog": {
    "--date": "Shows when each reflog entry happened, in the format you choose: relative gives HEAD@{2 hours ago}, iso gives exact timestamps. It makes finding \"how the branch looked before lunch\" much easier.",
    "-n": "Shows only the last N entries of the reflog, like -n 20. Handy because a busy reflog grows long, and the move you're looking for is usually recent."
  },
  "help": {
    "-a, --all": "Lists every Git command available on your system, grouped by category, plus external commands found on your PATH (like git-lfs). It's the full list this galaxy is built from.",
    "-g, --guides": "Lists the concept guides, pages that explain ideas rather than commands: revisions, workflows, glossary, tutorials and more. Read one with git help revisions.",
    "-w, --web": "Opens the manual page in your web browser as HTML instead of in the terminal. The browser is set by help.browser or web.browser in your config."
  },
  "am": {
    "--3way": "Falls back to a three-way merge when a patch doesn't apply cleanly, using the blob IDs recorded in the patch to find the original versions. Conflicts then appear as normal conflict markers that you can resolve, instead of the patch simply failing."
  },
  "apply": {
    "--check": "Checks whether the patch would apply cleanly, without changing any files. It's the safe first step with a patch from someone else: if --check is happy, apply it for real."
  },
  "archive": {
    "--format": "Chooses the archive format: tar, zip, tar.gz or tgz. Without it, Git guesses from the -o file name, and falls back to tar. git archive --list shows every format your Git supports.",
    "-o, --output": "Writes the archive to a file instead of to standard output, and lets Git guess the format from the extension: git archive -o release.zip HEAD creates a zip file.",
    "--prefix": "Puts every file inside a folder within the archive, like --prefix=myapp-1.2/ (keep the trailing slash). Then extracting it creates one neat folder instead of scattering files all over the current folder.",
    "--remote": "Asks a remote repository to build the archive and send it back, without cloning anything. The server must allow it, and many hosts, including GitHub, don't."
  },
  "bundle": {
    "--all": "Includes every branch, tag and other ref in the bundle, so the receiver gets the whole repository. Without it, you list exactly which refs or commit ranges to include."
  },
  "cat-file": {
    "-p": "Pretty-prints an object based on its type: a commit's header and message, a tree's list of files and folders, or a blob's content. git cat-file -p HEAD^{tree} shows the top folder of the latest commit, exactly as Git stores it.",
    "-t": "Prints the object's type: commit, tree, blob or tag. Useful when you have a hash and don't know what it points to.",
    "-s": "Prints the object's size in bytes. For a blob, that's the size of that version of the file."
  },
  "check-attr": {
    "-a, --all": "Lists every attribute that applies to the path, instead of you having to name the attributes to check. It's the quickest way to see everything .gitattributes says about a file."
  },
  "check-ignore": {
    "-v, --verbose": "Shows exactly which rule ignores the path: the ignore file, the line number and the pattern. It turns \"why is this file ignored?\" into an instant answer."
  },
  "checkout-index": {
    "-a, --all": "Checks out every file listed in the index, rather than only the files you name.",
    "--prefix": "Writes the files under this prefix instead of over your working files. Keep the trailing slash: --prefix=export/ creates an export folder with a clean copy of everything that's staged."
  },
  "cherry": {
    "-v": "Shows each commit's subject next to the + and - markers, so you can see which changes still need to go upstream without looking up every hash."
  },
  "clean": {
    "-n, --dry-run": "Lists every file that would be deleted without deleting anything. Always run it first: git clean removes files Git never tracked, so there's no way to get them back afterwards.",
    "-f, --force": "Actually deletes the files. Git requires it by default (through the clean.requireForce setting) precisely because clean is irreversible, so it can't happen by accident.",
    "-d": "Also removes untracked folders, not just untracked files. Without it, a new folder full of untracked files is left alone.",
    "-x": "Also removes files your ignore rules hide, like build output, node_modules, logs and .env files. That gives a truly fresh working folder, but it will also delete local secrets and config you might want to keep. Use -X to remove only ignored files."
  },
  "column": {
    "--mode": "Chooses the layout: column fills columns before rows, row fills rows first, plain prints one item per line, and dense packs columns more tightly. Combine options with commas, like --mode=column,dense."
  },
  "commit-graph": {
    "--reachable": "Builds the commit-graph from every commit reachable from any branch, tag or other ref, which covers the whole history. It's the usual way to write it by hand.",
    "--changed-paths": "Adds changed-path Bloom filters to the commit-graph: compact data that records which paths each commit touched. That makes git log -- path and git blame much faster in big repositories, because Git can skip commits that didn't touch the file."
  },
  "commit-tree": {
    "-m": "Sets the new commit's message. Give it more than once for several paragraphs, just like git commit -m. Without it, the message is read from standard input.",
    "-p": "Names a parent for the new commit. Give one -p for a normal commit, two or more for a merge commit, or none at all for a root commit that starts a brand-new history."
  },
  "count-objects": {
    "-v, --verbose": "Adds packed object counts, the size of the packs, any garbage files and leftover objects, so you see the repository's full storage picture, not just loose objects.",
    "-H, --human-readable": "Prints sizes in KiB, MiB and GiB instead of kibibytes. git count-objects -vH is the classic way to answer \"how big is this repo?\""
  },
  "credential-manager": {
    "--version": "Prints the installed version of Git Credential Manager. Check it when sign-in misbehaves, since many fixes arrive in newer versions."
  },
  "cvsexportcommit": {
    "-w": "Names the CVS working copy to apply the commit to, so you can run the command from your Git repository instead of from inside the CVS checkout.",
    "-c": "Commits the change to CVS automatically once it has applied cleanly, instead of leaving it for you to review and commit by hand."
  },
  "cvsimport": {
    "-d": "Sets the CVS root, the location of the CVS repository, in the same format as CVSROOT, like :pserver:anon@cvs.example.com:/cvsroot. Without it, the CVSROOT environment variable is used.",
    "-C": "Sets the folder of the Git repository to import into. It's created if it doesn't exist, and running the import again later adds new CVS changes incrementally."
  },
  "daemon": {
    "--base-path": "Serves repositories relative to this folder, so git://server/project.git maps to /srv/git/project.git without exposing the real path in URLs.",
    "--export-all": "Serves every Git repository it finds, even those without a git-daemon-export-ok file. Convenient, but make sure nothing private lives under the served folders.",
    "--reuseaddr": "Lets the daemon restart immediately, without waiting for the operating system to free the old connection's port. Handy when you're restarting it often."
  },
  "describe": {
    "--tags": "Considers lightweight tags too, not just annotated ones. Use it when a project tags releases with plain git tag v1.0, otherwise describe may skip those tags or fail to find one."
  },
  "diagnose": {
    "-o, --output-directory": "Chooses the folder to save the diagnostic zip in, instead of the current folder. The file name includes a timestamp, so running it repeatedly doesn't overwrite earlier reports."
  },
  "diff-files": {
    "--name-only": "Prints only the names of files whose working copy differs from the staging area, one per line, which is ideal for scripts that need the list of unstaged changes."
  },
  "diff-index": {
    "--quiet": "Prints nothing and reports the result only through the exit code: 0 if nothing differs, 1 if something does. git diff-index --quiet HEAD -- is the standard script check for \"are there uncommitted changes?\" Run git update-index --refresh first for accurate results.",
    "--": "Separates the commit from the paths that follow, so Git never mistakes a file name for a revision. Everything after it limits the comparison to those paths."
  },
  "diff-pairs": {
    "-z": "Reads and writes NUL-separated records instead of newline-separated ones, so any file name works, even with spaces, quotes or newlines. Pair it with a diff-tree -z feeding the input.",
    "-p": "Outputs a full patch for each pair: the familiar diff with + and - lines, rather than the raw summary."
  },
  "diff-tree": {
    "-r": "Descends into subfolders, so changes deep inside the tree are listed as individual files. Without it, diff-tree only reports the top-level folders that changed.",
    "--name-only": "Prints just the paths of changed files, one per line. Combined with -r and --no-commit-id, it gives a clean list of the files a commit touched.",
    "--no-commit-id": "Leaves out the line with the commit's own ID that diff-tree prints first when given a single commit. That keeps the output a pure file list for scripts.",
    "-M": "Detects renamed files, reporting them as renames (R with a similarity score) instead of a deletion plus an addition. Give a percentage to tune how similar files must be: -M50%.",
    "-z": "Separates output records with NUL characters instead of newlines, and doesn't quote unusual file names. Use it whenever another program will read the output."
  },
  "difftool": {
    "--tool, -t": "Chooses the visual diff program for this run, like meld, kdiff3, vimdiff or vscode. Set your usual choice once with git config diff.tool, and use --tool to try a different one.",
    "-d, --dir-diff": "Compares whole folders at once: Git copies both versions into temporary folders and opens your tool on them, so you can browse all the changes together instead of file by file."
  },
  "fast-export": {
    "--all": "Exports every branch, tag and other ref, giving a complete stream of the repository's history. Without it, you name the branches or ranges to export."
  },
  "fetch-pack": {
    "--all": "Fetches every ref the remote advertises, instead of only the refs you list on the command line."
  },
  "filter-branch": {
    "--index-filter": "Runs a shell command on each commit's index (staging area) without checking files out, which makes it much faster than --tree-filter. The classic use: git rm --cached --ignore-unmatch secret.txt removes a file from every commit. git filter-repo does the same jobs far more safely and quickly."
  },
  "fmt-merge-msg": {
    "--log": "Adds one-line summaries of the merged commits (up to 20 by default) to the merge message, so the merge commit itself documents what came in. Set merge.log to get this in every merge."
  },
  "for-each-ref": {
    "--sort": "Sorts refs by a field, and a leading minus reverses it: --sort=-committerdate lists the most recently updated branches first, and --sort=version:refname orders version tags correctly. Repeat it to sort by several keys.",
    "--format": "Chooses what to print for each ref, using %(field) placeholders like %(refname:short), %(committerdate:relative), %(authorname) and %(upstream:track). It's how you build custom branch reports in one line."
  },
  "for-each-repo": {
    "--config": "Names the config key that holds the list of repository paths, like maintenance.repo. The key is multi-valued, so you can add as many repositories as you like with git config --add."
  },
  "format-patch": {
    "-<n>": "Makes patches for the last n commits, like -3 for the three most recent. Each commit becomes its own numbered file, like 0001-Fix-login.patch.",
    "--cover-letter": "Adds a 0000 email that introduces the whole series, with a summary and diffstat. You fill in the subject and description before sending. Mailing lists expect one for series of more than one or two patches.",
    "--stdout": "Prints all the patches to standard output instead of writing a file for each, ready to redirect into one file or pipe into another command.",
    "-M": "Detects renamed files, so a rename appears as a short \"rename from / rename to\" patch instead of deleting and re-adding the whole file. That keeps patches much smaller and easier to review."
  },
  "fsck": {
    "--full": "Checks every object, in pack files and alternate object stores too, not only loose objects. It's the thorough check to run after disk problems or when you suspect corruption. It's been the default for many years, so plain git fsck already does it; --no-full turns it off."
  },
  "grep": {
    "-n, --line-number": "Prefixes every match with its line number, in file:line: form, so you can jump straight to it in an editor.",
    "-i, --ignore-case": "Ignores case, so TODO, todo and Todo all match. Useful for searching comments and text, where capitalisation is inconsistent."
  },
  "hash-object": {
    "--stdin": "Reads the content to hash from standard input instead of a file, like echo 'hello' | git hash-object --stdin. Handy for experiments, or for storing generated content without writing a file.",
    "-w": "Actually writes the object into the repository's database, instead of only printing its ID. The content is then stored as a blob that trees and commits can refer to."
  },
  "instaweb": {
    "--stop": "Stops the web server that git instaweb started for this repository. Use it when you're done browsing, or before starting it again with different settings."
  },
  "interpret-trailers": {
    "--trailer": "Adds a trailer line to the message, like --trailer \"Reviewed-by: Sam <sam@example.com>\". Repeat it to add several. Git puts them together at the end of the message, following rules you can configure with the trailer settings."
  },
  "last-modified": {
    "--max-depth": "Limits how many folder levels last-modified descends. 0 reports only the entries directly inside the given paths, which is exactly what a file browser view of one folder needs.",
    "--": "Separates revisions from paths: everything after it is treated as a file or folder path, never as a branch or commit name."
  },
  "ls-files": {
    "--others, -o": "Lists untracked files, the ones Git doesn't know about. Combine it with --exclude-standard to leave out ignored files, which gives the same list status shows as untracked.",
    "--exclude-standard": "Applies the standard ignore rules (.gitignore files, .git/info/exclude and your global excludes file) when listing untracked or ignored files.",
    "--stage, -s": "Shows each file's mode (like 100644 or 100755), blob ID and stage number. Stage 0 is normal; during a merge conflict, stages 1, 2 and 3 hold the common ancestor, your version and their version."
  },
  "ls-remote": {
    "--tags": "Lists only tags (refs/tags/*). Annotated tags also show a ^{} line with the commit the tag points to. Great for checking which releases exist on a server without cloning it."
  },
  "ls-tree": {
    "-r": "Recurses into subfolders, so every file in the tree is listed with its full path, instead of only the top level with folders shown as trees.",
    "--name-only": "Prints only the paths, without modes, types and IDs. git ls-tree -r --name-only HEAD lists every file in the latest commit."
  },
  "mailsplit": {
    "-o": "Sets the folder for the split messages, written right after -o with no space: -o./patches. Each email becomes a numbered file inside that folder."
  },
  "merge-index": {
    "-a": "Runs the merge program on every file in the index that needs merging, instead of only the files you name."
  },
  "merge-tree": {
    "--write-tree": "Performs a real merge in memory and writes the merged result as a tree object, printing its ID. The exit code tells you whether it merged cleanly (0) or had conflicts (1), and conflicted files are listed in the output. It's the modern mode, and the old trivial mode is deprecated."
  },
  "notes": {
    "-m": "Sets the note's text on the command line, like git notes add -m \"Tested on staging\" abc123. Use it with append to add a paragraph to an existing note instead of replacing it."
  },
  "pack-refs": {
    "--all": "Packs every ref into the packed-refs file, branches included, not just tags. Tags rarely change, while branches move constantly, so packing them mainly pays off in repositories with thousands of branches."
  },
  "prune": {
    "-n, --dry-run": "Shows which unreachable objects would be removed without deleting anything. Since pruned objects are gone for good, it's worth a look before pruning by hand."
  },
  "quiltimport": {
    "--patches": "Points to the folder holding the quilt patches and their series file. It defaults to the QUILT_PATCHES environment variable, or a folder called patches."
  },
  "read-tree": {
    "--prefix": "Reads the tree into a subfolder of the index instead of its root, like --prefix=vendor/lib/ (keep the trailing slash). It's the old way to pull another project's files into a subfolder, as subtree merges do.",
    "-u": "Also updates the files in your working folder to match the index after a successful merge or read, instead of changing only the index."
  },
  "refs": {
    "--ref-format": "Chooses the ref storage format to migrate to: files (the classic loose files plus packed-refs) or reftable (a newer binary format that's faster with many refs and updates them all at once). Add --dry-run to try the migration first."
  },
  "repack": {
    "-a": "Packs every object into a single pack, instead of only packing loose objects into a new pack. Combined with -d, it consolidates all of a repository's packs into one.",
    "-d": "Deletes packs that became redundant after repacking, and runs git prune-packed to remove loose objects that are now packed. Without it, the old packs stay on disk."
  },
  "replace": {
    "-l, --list": "Lists the objects that currently have replacements, optionally filtered by a pattern. Use it to check which replacements are active before trusting what log shows.",
    "--graft": "Creates a replacement commit that's identical to the original except for its parents, which you list after it. It's the modern, safer way to do old-style grafts, such as stitching a project's old history onto a newer repository."
  },
  "replay": {
    "--onto": "Names the new base to replay the commits onto, like --onto main. The commits to move are given as a range afterwards, such as main..feature."
  },
  "rev-list": {
    "--count": "Prints how many commits match instead of listing them. git rev-list --count main..feature tells you how many commits feature is ahead of main, and git rev-list --count HEAD counts every commit on your branch.",
    "--all": "Starts from every ref (all branches, tags and remote-tracking branches) instead of only the commits you name. Used with --objects, it lists everything a repository contains.",
    "--objects": "Also lists the trees and blobs reachable from the listed commits, with the path where each blob appears. It's the starting point for finding the biggest files in a repository's history."
  },
  "rev-parse": {
    "--show-toplevel": "Prints the absolute path of the repository's top folder. Scripts use cd \"$(git rev-parse --show-toplevel)\" to run from the repository root, wherever they were started.",
    "--short": "Prints a shortened, still unique hash: git rev-parse --short HEAD gives something like 3f9a2b1. Handy for version strings and build names. Give a number for a minimum length: --short=10.",
    "--abbrev-ref": "Prints the short name instead of a hash: git rev-parse --abbrev-ref HEAD prints the current branch name, or HEAD when you're detached. @{u} gives the upstream's name.",
    "--is-inside-work-tree": "Prints true when the current folder is inside a repository's working folder, and false inside the .git folder. Outside any repository it fails with an error, so scripts usually check the exit code."
  },
  "rm": {
    "--cached": "Removes the file from Git's index, so it stops being tracked, but leaves it on your disk. It's the fix for a .env or build folder committed by mistake: run git rm --cached, add it to .gitignore and commit. Older commits still contain the file, so rotate any secrets it held.",
    "-r": "Removes folders recursively: every tracked file inside them. Combine it with --cached to stop tracking a whole folder while keeping it on disk, like git rm -r --cached node_modules."
  },
  "send-email": {
    "--to": "Sets who receives the patches, like a project's mailing list address. Repeat it for several recipients, and use --cc for people who should get copies, such as the maintainers of the code you changed.",
    "--dry-run": "Does everything except actually sending: it shows who would receive what. Always try it before a real send, since sent emails can't be recalled."
  },
  "shortlog": {
    "-s, --summary": "Shows only the number of commits per author, without listing their commit subjects. Combine it with -n for a leaderboard of contributors.",
    "-n, --numbered": "Sorts authors by how many commits they made, most first, instead of alphabetically.",
    "-e, --email": "Shows each author's email address next to their name. Together with a .mailmap file, it helps you spot the same person appearing under several addresses."
  },
  "show-ref": {
    "--heads": "Shows only branches (refs/heads). Newer Git versions call this option --branches, and --heads still works.",
    "--verify": "Requires an exact, full ref name, like refs/heads/main, instead of matching patterns. Combined with --quiet it becomes a precise existence check for scripts.",
    "--quiet, -q": "Prints nothing; only the exit code tells whether the ref exists. git show-ref --verify --quiet refs/heads/feature is a common script test before creating or deleting a branch."
  },
  "stripspace": {
    "--strip-comments, -s": "Also removes lines that start with the comment character (# by default, or whatever core.commentChar is set to), exactly like Git does with the help text in a commit message template."
  },
  "svn": {
    "--stdlayout, -s": "Tells git svn the Subversion repository uses the standard layout: trunk for the main line, branches/ for branches and tags/ for tags. They then become proper Git branches and tags instead of plain folders."
  },
  "update-index": {
    "--skip-worktree": "Tells Git to ignore your local changes to a tracked file: it stops showing up in status and won't be committed. Perfect for a config file you've changed only on your machine. Git may refuse to switch branches or pull if the file changes upstream, so undo it first in that case.",
    "--no-skip-worktree": "Clears the skip-worktree flag, so Git notices and shows your changes to the file again. Run it before pulling changes to that file, or when you decide to commit your edits after all.",
    "--chmod": "Sets (+x) or clears (-x) the executable bit for a file in the index, without touching the file on disk. Essential on Windows, where file systems don't have an executable bit: git update-index --chmod=+x deploy.sh makes the script executable for everyone who checks it out on Linux.",
    "--index-version": "Rewrites the index file in a different format version (2, 3 or 4). Version 4 compresses paths and makes the index smaller and faster in huge repositories. Most people never need to change it."
  },
  "url-parse": {
    "-c, --component": "Chooses which part of the URL to print: scheme, user, password, host, port or path. git url-parse -c host git@github.com:you/repo.git prints github.com, parsed the same way Git itself would."
  },
  "verify-pack": {
    "-v, --verbose": "Lists every object in the pack with its type, size, size inside the pack, offset and delta depth, followed by statistics. Sort its output by the third column to find the largest objects ever committed."
  },
  "history": {
    "--dry-run": "Shows the branch updates the command would make without changing anything, so you can check a history edit before committing to it. Because the command is experimental, check git help history for exactly what your version supports."
  },
  "backfill": {
    "--sparse": "Only downloads the missing file contents for paths inside your sparse-checkout, instead of every path in the repository. It's the natural pairing for a sparse, blobless clone of a monorepo."
  }
};
