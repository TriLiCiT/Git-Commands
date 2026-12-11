/*
 * Command Galaxy: in-depth explanations for every terminal option
 * ----------------------------------------------------------------------
 * Shown on each option card in the guide. The short one-liners in shell-data.js stay
 * in use for tooltips and the star map.
 *
 *   SHELL_OPTIONS_DEEP[command][option]   plain text; option spelled exactly as in shell-data.js
 */
window.SHELL_OPTIONS_DEEP = {
  "pwd": {
    "-P": "Prints the physical path: every symlink along the way is resolved, so you see where the folder really lives on disk. If ~/site is a link to /var/www/site and you cd into it, plain pwd shows /home/you/site but pwd -P shows /var/www/site. Scripts use it to find the real location before copying or deleting anything.",
    "-L": "Prints the logical path: folder names exactly as you navigated them, symlinks included, taken from the $PWD variable the shell keeps up to date. This is already bash's default, so you'd only type -L to make a script's intent explicit."
  },
  "ls": {
    "-l": "Switches to the long listing: one entry per line with the type and permissions (like drwxr-xr-x), the number of hard links, the owner, the group, the size in bytes, the last modification time and the name. Symlinks show where they point (name -> target). It's the view for answering \"what is this, who owns it, and can I change it?\"",
    "-a": "Shows every entry, including hidden ones whose names start with a dot: config files like .bashrc, .git folders and .env files. It also lists . (the folder itself) and .. (its parent). -A shows the hidden files without . and .., which is tidier.",
    "-h": "Prints sizes in human-readable units (K, M, G) instead of raw byte counts, rounded to something short like 4.0K or 1.3G. It only changes anything when sizes are shown, so pair it with -l: ls -lh. The units are powers of 1024.",
    "-t": "Sorts by modification time, newest first, instead of alphabetically. It's the quickest way to find what changed most recently: the file you just downloaded or the log still being written. Add -r to put the newest at the bottom, right above your prompt.",
    "-r": "Reverses whatever order is in effect: Z to A for names, oldest first with -t, smallest first with -S. ls -ltr is a classic: the most recently changed files end up at the bottom, next to your prompt, so they never scroll off screen.",
    "-S": "Sorts by file size, largest first. With -l and -h (ls -lhS) you can spot space hogs at a glance. It only looks at the entries in that one folder, and a folder's own listed size isn't the size of its contents, so use du -sh * for that.",
    "-R": "Lists the folder and then every subfolder inside it, recursively, each under its own heading. On a real project that can mean thousands of lines (node_modules alone can explode it). tree shows the same information as a readable outline, and find is better for searching.",
    "-1": "Forces exactly one name per line with nothing else, even in the terminal. When ls output goes into a pipe it already does this automatically, but -1 makes the intent clear. Handy for counting (ls -1 | wc -l) or building lists for other commands."
  },
  "cd": {
    "-": "Jumps back to the folder you were in before your last cd and prints its path, like a browser's back button. Run it again to bounce back. The shell keeps the previous folder in the $OLDPWD variable. Perfect for toggling between two distant folders.",
    "~": "The tilde isn't really a cd option: the shell expands it into your home folder (/home/you) before cd ever sees it, so it works in any command. ~/Downloads is the Downloads folder in your home, and ~alice is alice's home folder. cd ~ and a plain cd do the same thing.",
    "..": "Two dots are a real entry inside every folder that points to its parent, so cd .. moves up one level. Chain them with slashes: ../.. is two levels up, and ../shared is a neighbouring folder called shared. A single dot (.) means the current folder.",
    "-P": "Makes cd resolve symlinks and move to the real, physical folder instead of keeping the symlinked path. After cd -P current, where current links to releases/v2, both pwd and your prompt show releases/v2. It also makes a later cd .. go to the real parent folder."
  },
  "tree": {
    "-L": "Limits how many folder levels tree descends. tree -L 1 shows only the folder's direct contents, and -L 2 adds one level of subfolders. On real projects it's the difference between a readable overview and thousands of lines, so it's the option you'll use most.",
    "-a": "Includes hidden files and folders (names starting with a dot), which tree skips by default. Expect .git and all its internals to appear, so pair it with -I .git or -L to keep things readable.",
    "-d": "Lists folders only, leaving out every file. It shows a project's skeleton without the noise of individual files, which is a nice way to document a folder layout in a README.",
    "-I": "Skips anything whose name matches the pattern, so big folders like node_modules, dist or .git don't flood the output. Separate several patterns with | and quote the whole thing, so the shell doesn't treat | as a pipe: tree -I 'node_modules|dist'."
  },
  "mkdir": {
    "-p": "Creates every missing folder along the path, so mkdir -p a/b/c works even if a doesn't exist yet, and stays silent when the folder already exists instead of failing. That makes it safe to run twice, which is why scripts and setup guides use it almost everywhere.",
    "-v": "Prints a \"created directory\" line for each folder mkdir makes. With -p it reveals exactly which parent folders were missing, which is reassuring in scripts and when building structures with brace expansion.",
    "-m": "Sets the new folder's permissions straight away, in the same form chmod uses (like 700), instead of the default from your umask. mkdir -m 700 creates a private folder only you can open, with no moment where others could peek. With -p, the mode applies only to the last folder."
  },
  "touch": {
    "-c": "Updates the timestamps only if the file already exists, and never creates a new one. Without it, a typo in the name quietly creates an empty file. Scripts use it to bump a file's time, for example to trigger a rebuild, without the risk of making stray files.",
    "-d": "Sets the timestamp to a date you choose instead of now. GNU touch understands many formats, from \"2026-01-01 09:00\" to friendly phrases like \"yesterday\" or \"2 hours ago\". Useful for testing anything that depends on file age, like cleanup scripts built on find -mtime.",
    "-r": "Copies the timestamps from a reference file onto your target. Handy after editing or converting a file, such as a photo, when you want the new version to keep the original's date so it still sorts in the right place."
  },
  "cp": {
    "-r": "Copies folders recursively: the folder, every file inside it and every subfolder. Without it, cp skips directories with \"omitting directory\". The copies are new files owned by you with fresh timestamps; for a faithful copy use -a, which includes -r.",
    "-a": "Archive mode: a recursive copy that preserves everything it can, including permissions, timestamps, symlinks (copied as links rather than followed) and, when run as root, ownership. It's the right choice for backups and for moving a project or config folder somewhere else intact.",
    "-i": "Asks for confirmation (y or n) before overwriting any existing file. It's a seatbelt against typos in the destination. Some people alias cp to cp -i; if you do, the plain version is still available as \\cp.",
    "-n": "No clobber: never overwrites an existing file, silently skipping it instead. Great for merging new files into a folder without touching what's already there, like adding photos to a backup without replacing earlier copies.",
    "-u": "Update: copies a file only when the destination is missing or older than the source, judged by modification time. Repeated copies become fast because unchanged files are skipped, which turns cp into a simple one-way sync. For anything serious, rsync is smarter.",
    "-v": "Verbose: prints a line for every file copied, like 'a.txt' -> 'backup/a.txt'. It shows progress on big copies and leaves a record of exactly what happened, which is useful in scripts."
  },
  "mv": {
    "-i": "Asks before overwriting an existing file at the destination. Since mv replaces files silently by default, one typo can destroy a file you wanted to keep, so -i is cheap insurance, especially with wildcards.",
    "-n": "No clobber: never overwrites an existing file, and skips any move that would replace one. Use it when sorting files into folders that may already contain files with the same names.",
    "-v": "Prints each move as it happens, like renamed 'a.jpg' -> 'photos/a.jpg'. Handy with wildcards, where you otherwise can't see which files matched and where they went.",
    "-u": "Moves a file only when the destination is missing or older than the source. Useful when combining copies of the same files from different places and you want to keep whichever is newest."
  },
  "rm": {
    "-r": "Recursive: deletes a folder together with everything inside it, all the way down. Without it, rm refuses to remove directories. Nothing goes to a recycle bin, so check the path first, for example by running ls on it, before you run rm -r.",
    "-f": "Force: never asks for confirmation, ignores files that don't exist and removes read-only files without prompting. With -r it becomes rm -rf, which deletes anything it's pointed at without a single question. Convenient for build folders like node_modules, dangerous everywhere else: double-check paths and variables.",
    "-i": "Asks before deleting every single file. Safe but tedious for more than a handful of files, which is exactly when -I is the better choice. Some people alias rm to rm -i as a seatbelt.",
    "-I": "Asks once before deleting more than three files or before any recursive delete, then gets on with it. It catches the \"oops, wrong folder\" moment without nagging about every file, which makes it a smart thing to alias rm to.",
    "-v": "Prints each file and folder as it's removed. On big deletes you see progress, and afterwards you have a record of exactly what disappeared.",
    "-d": "Removes empty directories, like rmdir, while still refusing to delete folders that have anything in them. A safe way to clean up empty folders without risking their contents."
  },
  "ln": {
    "-s": "Creates a symbolic link (symlink) instead of a hard link: a small file that stores a path to the target. Opening the link opens the target, and ls -l shows it as name -> target. Symlinks can point to folders and across drives, but they break if the target moves. Order: target first, then the link's name.",
    "-f": "Force: if something already exists at the link's name, it's removed and replaced by the new link. ln -sfn new-version current is the classic way to switch a \"current\" link during deployments; the extra -n makes ln replace an existing link to a folder instead of creating the new link inside that folder.",
    "-v": "Prints each link it creates, like 'app.json' -> 'config/app.json', so you can confirm the link points where you meant.",
    "-r": "Stores a relative path in the symlink (like ../config/app.json) instead of an absolute one. Relative links keep working when you move, copy or mount the whole folder tree somewhere else, which is ideal for links inside a project."
  },
  "cat": {
    "-n": "Numbers every output line, blank ones included, starting at 1. Handy for talking about code (\"look at line 42\") or checking a short file's length. Use -b to number only the lines that aren't empty.",
    "-A": "Shows invisible characters: $ marks the end of each line, ^I is a tab and ^M is a carriage return, the leftover from Windows line endings. That last one is behind the classic \"bad interpreter\" error when a script edited on Windows won't run on Linux.",
    "-s": "Squeezes runs of blank lines down to a single blank line. Useful for reading text with big gaps, like copy-pasted pages, without changing the file itself."
  },
  "less": {
    "-N": "Shows line numbers down the left edge. Useful when someone says \"the error is on line 300\": type 300g to jump straight there. You can also toggle numbers while less is open by typing -N and pressing Enter.",
    "-S": "Chops long lines instead of wrapping them, so each line of the file stays one line on screen; scroll sideways with the left and right arrows. Great for wide CSV files, logs and tables, which become unreadable when they wrap.",
    "-R": "Lets colour codes through so coloured output stays coloured, instead of showing up as ESC[31m garbage. Use it when piping coloured output into less, like grep --color=always or git log --color.",
    "+F": "Starts less in follow mode: like tail -f, it shows new lines as they're written. The difference is that you can press Ctrl+C to stop following, scroll and search around, then press F to resume. q quits.",
    "-i": "Makes searches ignore case, unless your search contains a capital letter, in which case it matches case exactly (\"smart case\"). /error finds Error and ERROR, while /Error finds only Error. Capital -I always ignores case."
  },
  "head": {
    "-n": "Sets how many lines to show (10 by default). head -n 20 shows 20 lines, and head -20 is an older shorthand for the same thing. A negative number flips the meaning: head -n -5 prints everything except the last five lines.",
    "-c": "Counts bytes instead of lines. head -c 100 prints the first 100 bytes, which is handy for peeking at the start of a binary file (often piped into xxd to see it as hex) or a file with no line breaks at all.",
    "-q": "Quiet: when head is given several files, it normally prints a ==> filename <== header before each one. -q drops the headers, so the output is just the lines, ready to pipe into another command."
  },
  "tail": {
    "-n": "Sets how many lines from the end to show (10 by default). A plus sign changes the meaning: tail -n +2 prints everything from line 2 onward, the classic trick for skipping a CSV's header row.",
    "-f": "Follow: after printing the last lines, tail keeps the file open and prints new lines as they're written, until you press Ctrl+C. It's the standard way to watch a log live while you reproduce a bug. If the log gets rotated (renamed and replaced), -f keeps watching the old file; -F handles that.",
    "-F": "Follow by name, and keep retrying: if the file is renamed, deleted or replaced, as log rotation does, tail notices and reopens the new file with the same name. It also waits patiently for a file that doesn't exist yet. The safer choice for system logs.",
    "-c": "Counts bytes instead of lines: tail -c 200 shows the last 200 bytes. Useful for files without line breaks, like a minified file, or to see how a binary file ends."
  },
  "wc": {
    "-l": "Counts lines (strictly, newline characters). It's the most used wc option by far: at the end of a pipe it counts results, like ls | wc -l for files. A last line without a trailing newline isn't counted.",
    "-w": "Counts words, where a word is anything separated by spaces, tabs or newlines. Good for essays and README word counts. Punctuation sticks to its word, so treat it as a rough count.",
    "-c": "Counts bytes, which is the file's size. For plain English text that equals the number of characters, but accented letters and emoji take several bytes each in UTF-8.",
    "-m": "Counts characters, treating multi-byte characters like é or emoji as one each, so it's the right count for character limits. It can differ from -c whenever the text isn't plain ASCII."
  },
  "grep": {
    "-r": "Searches recursively: every file in the folder and all its subfolders. Give it a starting folder (grep -r TODO .); with no folder, it searches the current one. It doesn't follow symlinks it finds along the way; -R does. Binary files just report \"binary file matches\", and -I skips them.",
    "-n": "Prefixes each matching line with its line number, like app.js:42:. Editors and IDEs understand that file:line format, so you can jump straight to the match. Almost always worth adding.",
    "-i": "Ignores case, so error matches error, Error and ERROR. Useful for logs and text where capitalisation isn't consistent.",
    "-v": "Inverts the match: prints only the lines that do NOT match. It filters out noise, like comment lines (grep -v '^#') or a chatty debug message, and chains nicely: grep error app.log | grep -v timeout.",
    "-w": "Only matches the pattern as a whole word, with non-word characters (or the line's edges) on both sides. grep -w id finds id but not width or valid. Very useful for short names that also appear inside longer words.",
    "-l": "Prints only the names of files that contain at least one match, once each, instead of the matching lines. Perfect for feeding into other commands, like xargs sed -i to edit every file that mentions something. -L does the opposite: files without a match.",
    "-E": "Switches to extended regular expressions, where | (or), + (one or more), ? (optional), {n} (repeat) and ( ) groups work without backslashes. grep -E 'error|fail' finds either word. egrep is an old name for the same thing.",
    "-C": "Shows N lines of context before and after each match, with -- between groups. -A N shows only lines after (great for stack traces) and -B N only lines before. Context turns a lonely error line into something you can actually understand.",
    "--include": "With -r, only searches files whose names match the pattern, like \"*.js\". Quote the pattern so the shell doesn't expand it. --exclude does the opposite, and --exclude-dir skips whole folders like node_modules."
  },
  "find": {
    "-name": "Matches the file name (not the full path) against a shell-style pattern: * for anything, ? for one character, [ ] for a set. It's case-sensitive. Always quote the pattern (\"*.js\"), or the shell may expand it into names from the current folder before find even runs.",
    "-iname": "Works like -name but ignores upper and lower case, so \"*.jpg\" also matches PHOTO.JPG. Essential for photos, downloads and anything from Windows, where capitalisation is often inconsistent.",
    "-type": "Filters by the kind of entry: f for regular files, d for directories, l for symlinks. find . -type d -name node_modules finds folders only, so a file that happens to share the name won't match.",
    "-size": "Filters by size: +100M means bigger than 100 MB, -1k smaller than 1 KB, and a plain number means exactly that size (rounded up to the unit). Units are c (bytes), k, M and G. find ~ -size +500M is the classic hunt for huge files.",
    "-mtime": "Filters by modification age in days: +30 means older than 30 days, -1 means changed within the last day. find counts in whole days, so use -mmin for minutes. Great with -delete for clearing out old logs and temporary files.",
    "-maxdepth": "Limits how deep find goes: 1 means only the starting folder's direct contents, 2 adds one level of subfolders. Put it right after the starting folder, before other tests, or GNU find warns you. It keeps searches fast and focused.",
    "-exec": "Runs a command for every result, with {} replaced by the found path. End it with \\; to run once per file, or + to pass many files to one run, which is much faster. Test it first by putting echo in front: -exec echo rm {} \\; shows what would happen without doing it.",
    "-print0": "Prints each result followed by a NUL character instead of a newline. File names can contain spaces and even newlines, but never NUL, so this is the bulletproof way to hand results to xargs -0.",
    "-delete": "Deletes every match: fast and safe with odd file names, but with no confirmation and no undo. Always run the same find without -delete first to check the list, and put -delete last, because find works left to right and -delete placed before your tests would delete everything it visits."
  },
  "which": {
    "-a": "Prints every matching program on your PATH, in order, not just the first one that would run. When two versions are installed (say /usr/bin/python and ~/.local/bin/python), it shows which one wins and what it's hiding."
  },
  "xargs": {
    "-0": "Splits input on NUL characters instead of spaces, newlines and quotes, so file names with spaces, quotes or newlines stay whole. Pair it with tools that output NUL-separated lists: find -print0, grep -lZ or git ls-files -z.",
    "-I": "Runs the command once per input line, replacing every occurrence of the placeholder (usually {}) with that line. The item can go anywhere in the command, not just at the end, and even appear twice: xargs -I {} cp {} {}.bak. It's slower because it starts one command per item.",
    "-n": "Passes at most N items to each run of the command, starting a new run for the next batch. -n 1 runs the command once per item, which some commands need because they only accept one argument at a time.",
    "-P": "Runs up to N commands in parallel instead of one after another. With -n 1 -P 4, four downloads or conversions run at once. Output from parallel jobs can get mixed together, so send each job's output to its own file if that matters."
  },
  "sort": {
    "-n": "Compares lines by numeric value instead of character by character, so 10 comes after 9, not after 1. It reads the number at the start of the line (or of the key chosen with -k). Use it for counts, scores, byte sizes and IDs.",
    "-r": "Reverses the result: largest numbers or the end of the alphabet first. Combine with -n for \"top N\" lists: sort -rn | head shows the biggest values. It works with every other sort mode.",
    "-h": "Human-numeric sort: understands sizes like 512K, 12M and 3G and orders them correctly, so 2M comes after 900K. Made for sorting the output of du -h and df -h, which plain -n gets wrong.",
    "-f": "Treats lower case as upper case while comparing, so apple, Apple and APPLE sort together instead of capitals clumping first. Useful for names and word lists.",
    "-u": "Keeps only the first of each group of equal lines, removing duplicates while sorting, like sort | uniq in one step. With -k, lines count as equal when their keys match, even if the rest of the line differs.",
    "-k": "Sorts by a key (a field, or a range of fields) instead of the whole line. -k2 means \"from field 2 to the end of the line\", while -k2,2 means only field 2. Add modifiers to one key: -k3,3nr sorts by field 3 numerically, biggest first.",
    "-t": "Sets the character that separates fields for -k, instead of the default (any run of spaces). sort -t, -k3 -n data.csv sorts a CSV by its third column. It's a single character, so quoted CSV fields that contain commas will confuse it."
  },
  "uniq": {
    "-c": "Prefixes each output line with how many times it appeared in a row. After sort, that's a frequency count, and sort | uniq -c | sort -rn ranks the most common lines first: top visitors, most frequent errors, most used commands.",
    "-d": "Prints only the lines that appear more than once (one copy of each). After sort, it finds duplicates: email addresses entered twice, repeated IDs, the same file listed twice.",
    "-u": "Prints only the lines that appear exactly once, dropping every line that was repeated. After sort, it finds the odd ones out, like the one server missing from another list.",
    "-i": "Ignores case when comparing, so Apple and apple count as the same line. Sort with -f first so differently capitalised copies end up next to each other."
  },
  "cut": {
    "-d": "Sets the delimiter: the single character that separates fields (a tab by default). Use -d, for CSV, -d: for /etc/passwd and PATH-style lists, or -d' ' for single spaces. Several spaces in a row count as several empty fields, which is when awk is the better tool.",
    "-f": "Chooses which fields to keep: one (2), a list (1,3), a range (2-4) or open-ended (3- for field 3 onward). Fields come out in their original order, whatever order you list them in. Lines without the delimiter are printed whole unless you add -s.",
    "-c": "Keeps characters at certain positions instead of fields: -c1-10 keeps the first ten characters of each line, -c5- everything from the fifth. Good for fixed-width formats, like log timestamps that sit at the same position on every line."
  },
  "sed": {
    "-i": "Edits the file in place: the result replaces the file's contents instead of being printed. Add a suffix (-i.bak) to keep a backup of the original, because there's no undo otherwise. Run the same command without -i first and check the output. On macOS, -i needs an argument, even an empty one ('').",
    "-n": "Turns off sed's automatic printing of every line, so only lines you explicitly print with the p command appear. sed -n '10,20p' prints lines 10 to 20, and sed -n '/ERROR/p' behaves like grep.",
    "-E": "Uses extended regular expressions, where ( ), +, ?, | and { } work without backslashes. That makes capture groups readable: s/([0-9]+)px/\\1rem/ captures the number and reuses it as \\1 in the replacement. -r is an older GNU spelling of the same option.",
    "s/old/new/g": "The substitute command: s/find/replace/ replaces the first match of a regular expression on each line. Flags go at the end: g replaces every match on the line, I ignores case, and a number like 2 replaces only the second match. In the replacement, & means \"whatever matched\". Any character can be the separator: s|/usr|/opt|g.",
    "/pattern/d": "Deletes every line that matches the regular expression and prints the rest. /^#/d removes comment lines and /^$/d removes empty lines. Add ! to invert it: /pattern/!d keeps only the matching lines. Combine with -i to change the file."
  },
  "awk": {
    "-F": "Sets the field separator: a single character (-F:) or even a regular expression (-F'[,;]'). By default awk splits on any run of spaces and tabs, which is perfect for command output but wrong for CSV or /etc/passwd. That's when -F comes in.",
    "-v": "Defines a variable before the program runs, passing a value in from outside: -v min=100 makes min available inside the program. It's the safe way to use shell variables in awk, rather than pasting them into the quoted program text.",
    "'{print $N}'": "The classic awk program prints a field from every line: $1 is the first field, $NF the last and $0 the whole line. Separate fields with commas to print them with a space between: '{print $1, $3}'. Put a pattern before the braces to act only on certain lines: '/error/ {print $2}'."
  },
  "chmod": {
    "+x": "Adds execute permission, which lets the file run as a program (./script.sh). Without u, g or o in front, it adds execute for owner, group and others, minus whatever your umask blocks. A script also needs a first line like #!/bin/bash (the shebang) so the system knows which program should run it.",
    "644": "Owner can read and write (6 = 4 + 2), while group and others can only read (4). It's the standard permission for ordinary files: documents, web pages and config files. Web servers can read and serve them, but only you can change them.",
    "755": "Owner can read, write and execute (7 = 4 + 2 + 1), while group and others can read and execute (5 = 4 + 1). It's the standard for folders and scripts: everyone can enter the folder or run the script, but only you can change it. On folders, x means \"allowed to enter\".",
    "600": "Only the owner can read and write, and nobody else can do anything with it, not even read it. It's required for SSH private keys (SSH refuses keys that others can read), and the right choice for .env files, tokens and anything secret.",
    "-R": "Applies the change recursively to a folder and everything inside it. Careful with numbers: chmod -R 755 makes every file executable too. To treat folders and files differently, use a capital X: chmod -R u=rwX,go=rX adds execute only to folders and to files that were already executable.",
    "u/g/o": "Symbolic mode letters say who: u is the owner (user), g the group, o others, and a all three. Then + adds, - removes and = sets exactly, followed by r, w or x. chmod go-w removes write access for everyone but you, and chmod u=rw,go= makes a file private. Separate several changes with commas."
  },
  "chown": {
    "-R": "Changes ownership recursively for a folder and everything inside it. It's the classic rescue after using sudo by mistake: sudo chown -R $USER: ~/project gives your files back to you. Never point it at system folders like /usr, which can break your system.",
    "user:group": "Sets the owner and the group at once. Leave out the group (alice) to change only the owner, write :devs to change only the group, or end with a colon (alice:) to use that user's login group. Only root can change a file's owner, so this needs sudo.",
    "--reference": "Copies the owner and group from an existing file onto your targets, so you don't have to look them up. Handy when adding a file to a web folder: make it match the files that are already being served."
  },
  "sudo": {
    "-i": "Starts an interactive login shell as root (or as the -u user), loading that user's environment and starting in their home folder. Use it when you need several admin commands in a row, then type exit to go back. Everything in that shell runs as root, so take extra care.",
    "-u": "Runs the command as a different user instead of root. sudo -u postgres psql runs the database client as the postgres user, and running commands as the web server's user is a great way to test file permissions.",
    "-E": "Keeps your environment variables (like http_proxy) when running the command, instead of sudo's clean, reset environment. It only works if the sudo rules allow it, and PATH is often still reset for safety.",
    "-k": "Forgets sudo's cached password, so the next sudo command asks for it again. Good practice before stepping away from a terminal where you've just used sudo, or at the end of a script.",
    "-l": "Lists the commands you're allowed to run with sudo on this machine, according to the sudoers rules. Useful on servers to check what your account can do, or why sudo is refusing something."
  },
  "ps": {
    "aux": "Three BSD-style options written without a dash: a shows processes from all users, u uses the user-oriented columns (USER, PID, %CPU, %MEM, VSZ, RSS, START, TIME and COMMAND), and x includes processes with no terminal, like services and daemons. Together they show everything running on the machine.",
    "-e": "Selects every process on the system, the same as -A. On its own it prints a short format, so it's usually paired with -o to choose columns: ps -eo pid,user,%cpu,%mem,cmd.",
    "-ef": "Every process (-e) in full format (-f): UID, PID, PPID (the parent's PID), start time, terminal and the full command line. The parent PID is the useful extra, because it shows which process launched which.",
    "--sort": "Sorts the output by one or more columns; a leading minus means descending. ps aux --sort=-%mem | head lists the memory hogs, and --sort=-%cpu the CPU hogs. Column names are the same keywords -o uses, like pid, etime or rss.",
    "-p": "Shows only the processes with the given PIDs (comma-separated). Combine it with -o to ask a precise question, like how long a process has been running: ps -p 4821 -o pid,etime,cmd.",
    "-o": "Chooses exactly which columns to print, using keywords like pid, ppid, user, %cpu, %mem, rss (memory in KB), etime (time since it started) and cmd. Write pid= to hide that column's header, which makes the output easy for scripts to read."
  },
  "htop": {
    "-u": "Shows only processes owned by one user. htop -u www-data focuses on the web server, and htop -u $USER hides system processes so you only see your own programs. Inside htop, press u to pick a user.",
    "-p": "Shows only the processes with these PIDs (comma-separated), with their live CPU and memory use. Perfect for watching one specific app or server without the noise of everything else.",
    "-d": "Sets the refresh delay in tenths of a second: -d 10 refreshes every second, -d 50 every five seconds. A slower refresh uses less CPU and makes values easier to read; a faster one catches short spikes.",
    "-t": "Starts in tree view, with each process nested under the process that started it. It reveals relationships, like which shell launched which program, or all the workers of one web server. Press F5 to toggle the tree while htop is running."
  },
  "kill": {
    "-15": "Sends TERM (signal 15), which is also the default when you don't name a signal. It asks the process to shut down cleanly: save its state, finish writing files, close connections and remove temporary files. Well-behaved programs exit within moments, so always try this first.",
    "-9": "Sends KILL (signal 9). The process can't catch, block or ignore it: the kernel ends it on the spot, with no chance to clean up, which can leave temporary files, lock files or half-written data behind. Use it only when TERM doesn't work.",
    "-HUP": "Sends HUP (\"hang up\", signal 1). Originally it meant \"your terminal disconnected\", but many servers and daemons, like nginx, treat it as \"reload your configuration\" without dropping connections. Programs that don't handle it simply exit.",
    "-l": "Lists every signal's name and number, like 1) SIGHUP, 2) SIGINT, 9) SIGKILL and 15) SIGTERM. Names and numbers are interchangeable: kill -TERM, kill -15 and kill -SIGTERM all mean the same. kill -l 9 translates a number into its name."
  },
  "pkill": {
    "-f": "Matches the pattern against the full command line instead of just the process name. pkill -f \"node server.js\" stops that one script while leaving other node programs alone. Check first with pgrep -af, because the pattern can match more than you expect.",
    "-u": "Only signals processes owned by the given user (or users, comma-separated). Combine it with a name to be precise: pkill -u guest firefox. On its own, pkill -u name signals every process that user owns.",
    "-9": "Sends KILL instead of the default TERM, so matching processes are ended immediately with no cleanup. Like kill -9, it's the last resort for programs that ignore a normal pkill."
  },
  "df": {
    "-h": "Shows sizes in human-readable units (K, M, G, T, in powers of 1024) instead of 1K blocks; df -h is how almost everyone runs it. -H uses powers of 1000, the way drive makers count, which is why a \"1 TB\" drive shows as about 931G with -h.",
    "-T": "Adds a column with each filesystem's type: ext4 or btrfs for Linux drives, tmpfs for folders that live in RAM, 9p or drvfs for Windows drives under WSL, vfat for many USB sticks. Helpful for understanding what each mount really is.",
    "-i": "Reports inodes instead of space. Every file and folder uses one inode, and a filesystem has a fixed number of them, so millions of tiny files (caches, sessions, mail queues) can trigger \"No space left on device\" even when df -h shows free gigabytes."
  },
  "du": {
    "-s": "Summarise: prints one total per argument instead of a line for every subfolder. du -sh * gives one line per item in the current folder, the quickest way to see what's big, and du -sh . gives a single total for the whole folder.",
    "-h": "Prints sizes as K, M and G. When sorting, pair it with sort -h, not sort -n, since only -h understands the units: du -sh * | sort -h puts the biggest items last.",
    "-d, --max-depth": "Reports totals only for folders up to N levels below the starting point, while still counting everything deeper into those totals. du -h -d 1 shows each top-level subfolder's size: a middle ground between -s and the full listing.",
    "-c": "Adds a grand total line at the end. Useful with wildcards, like du -ch *.mp4, to see the size of every video and of all of them together.",
    "--exclude": "Skips files and folders that match a pattern, leaving them out of the totals. du -sh --exclude=node_modules . shows how big a project is without its dependencies. Repeat it to exclude several patterns."
  },
  "free": {
    "-h": "Prints memory in human-readable units (Mi and Gi, powers of 1024) instead of kibibytes; free -h is the everyday way to check memory. Remember that the available column, not the free one, tells you how much room is really left.",
    "-s": "Repeats the report every N seconds until you press Ctrl+C, so you can watch memory change while an app starts or runs. Combine it with -h, and add -c to stop after a set number of reports."
  },
  "uname": {
    "-a": "Prints everything uname knows in one line: kernel name, hostname, kernel release, kernel version (with its build date), machine architecture and operating system. It's the line bug reports ask for.",
    "-r": "Prints only the kernel release, like 6.12.10-arch1-1, or something ending in microsoft-standard-WSL2 on WSL. Use it to check which kernel is running, for example after an update, when the new kernel won't be active until you reboot.",
    "-m": "Prints the hardware architecture: x86_64 for standard Intel and AMD PCs, aarch64 for 64-bit ARM like a Raspberry Pi, many cloud servers and Linux on Apple Silicon. It tells you which download to pick when a site offers builds for each."
  },
  "systemctl": {
    "status": "Shows a unit's current state: whether it's loaded, enabled at boot, active (running) or failed, since when, its main PID, memory use, and the last few lines of its log. It's the first thing to check when a service misbehaves, and it doesn't need sudo. Press q to leave the pager.",
    "start": "Starts the service now. It keeps running until it stops on its own, you stop it, or the machine reboots; whether it starts at boot is a separate setting (enable). stop is the opposite. Both need sudo for system services.",
    "restart": "Stops the service and starts it again, so it picks up configuration changes or recovers from a bad state. reload is gentler: it asks the service to re-read its config without stopping, but only some services support it, and reload-or-restart picks whichever works.",
    "enable": "Makes the service start automatically at boot, by hooking it into the boot process with symlinks. It doesn't start the service right now unless you add --now. Check with systemctl is-enabled name.",
    "disable": "Stops the service from starting automatically at boot. It doesn't stop the copy that's running now unless you add --now. To stop a service from being started at all, even by other services, use mask.",
    "--now": "Used with enable or disable, also starts or stops the service immediately. enable --now is the one-liner for \"turn this on now and at every boot\", and disable --now for \"turn it off now and for good\".",
    "--failed": "Lists only units in the failed state: services that crashed or couldn't start. A quick health check after booting or updating; investigate each entry with systemctl status name and journalctl -u name."
  },
  "journalctl": {
    "-u": "Shows only messages from one unit (service), like nginx or sshd; the .service ending is optional. Repeat it to combine several units. It's the most used filter, because it turns the whole system log into one program's story.",
    "-f": "Follows the journal, printing new messages as they arrive, like tail -f. Combine it with -u to watch one service live while you restart it or send it requests. Ctrl+C stops.",
    "-e": "Jumps to the end of the journal as soon as the pager opens, so you see the newest messages instead of the oldest. Pairs well with -u: journalctl -u app -e.",
    "-b": "Shows only messages from the current boot. -b -1 shows the previous boot, which is invaluable after a crash or freeze. journalctl --list-boots lists every boot the journal remembers.",
    "-p": "Shows only messages at a priority level or more urgent: emerg, alert, crit, err, warning, notice, info or debug (or 0 to 7). journalctl -p err -b lists everything that went wrong since boot.",
    "--since": "Shows only messages after a point in time. It understands \"2026-12-10 08:00\", \"yesterday\", \"today\", \"1 hour ago\" and more. Combine with --until for a window: perfect for \"what happened around 3 a.m.?\""
  },
  "ip": {
    "addr": "Shows network interfaces and their IP addresses (IPv4 after inet, IPv6 after inet6), with the network size written like /24. ip a is the shortest way to answer \"what's my IP address on this network?\" lo with 127.0.0.1 is the loopback: the machine talking to itself.",
    "route": "Shows the routing table: which networks go through which interface, and the default route (default via ...), your gateway to the internet, usually the router. If you can reach local machines but nothing beyond, check the default route first.",
    "link": "Shows network interfaces at the hardware level: names like eth0, wlan0 or enp3s0, MAC addresses, MTU and whether each is UP or DOWN. sudo ip link set eth0 up (or down) switches an interface on or off.",
    "-4": "Limits output to IPv4 information; -6 limits it to IPv6. ip -4 a hides the long IPv6 addresses, so you only see the familiar 192.168.x.x-style ones.",
    "-br": "Brief output: one compact line per interface with its name, state and addresses. ip -br a is the quickest overview of every interface, and ip -br link does the same for the hardware side."
  },
  "ping": {
    "-c": "Sends a set number of pings, then stops and prints a summary with packet loss and minimum, average and maximum round-trip times. Without it, ping on Linux runs until Ctrl+C. Essential in scripts, where a ping that never ends would hang everything.",
    "-i": "Sets the interval between pings in seconds (1 by default). Shorter intervals test a connection more intensively, though ordinary users can't go below 0.2 seconds; longer ones are good for watching a connection over hours.",
    "-4": "Forces IPv4 (and -6 forces IPv6). When a name has both kinds of address, this tests each route separately, which helps when one works and the other doesn't.",
    "-W": "Sets how many seconds to wait for each reply before counting it as lost. Combined with -c 1 it makes a fast \"is it up?\" check for scripts: ping -c 1 -W 2 host fails after two seconds instead of hanging."
  },
  "curl": {
    "-I": "Sends a HEAD request and prints only the response headers: the status code, content type, size, caching rules, cookies and any redirect location. It's the fastest way to check whether a URL works, where it redirects or which server answers, without downloading the page.",
    "-o": "Saves the response body to the file you name, instead of printing it, and shows a progress meter. Use it when the URL's own file name is unhelpful, or to choose exactly where the file goes.",
    "-O": "Saves the file using the last part of the URL as its name, in the current folder: curl -O https://site.com/backup.zip creates backup.zip. Add -L when the link redirects, otherwise you may save a tiny redirect page instead of the file.",
    "-L": "Follows redirects (301, 302 and friends) until it reaches the final address. Without it, curl just shows you the redirect response. Many download links and http-to-https upgrades need it.",
    "-s": "Silent mode: hides the progress meter and error messages, which keeps output clean in scripts and pipes. Add -S to still show errors while staying quiet otherwise; curl -sS is a common pairing.",
    "-X": "Sets the HTTP method: GET (the default), POST, PUT, PATCH or DELETE. You rarely need it for POST, because -d already switches to POST, so it's mostly used for PUT, PATCH and DELETE when testing APIs.",
    "-H": "Adds a request header, like \"Content-Type: application/json\" or \"Authorization: Bearer TOKEN\". Repeat it for several headers, and quote each one because it contains a space. Careful with real tokens: they end up in your shell history.",
    "-d": "Sends data in the request body and switches the method to POST. Form data looks like name=value&other=value; for JSON, also add -H \"Content-Type: application/json\". Write -d @file.json to send a file's contents."
  },
  "ss": {
    "-t": "Shows TCP sockets: web servers, SSH, databases and most other connections. Without -l you see established connections; with -l, the listening ones.",
    "-u": "Shows UDP sockets, used by DNS, DHCP, many game servers, VPNs like WireGuard and video calls. UDP has no real \"connections\", so most UDP sockets show up as listeners.",
    "-l": "Shows only listening sockets: programs waiting for incoming connections. It answers \"what's running a server on this machine, and on which port?\" Typical combos are ss -ltn and ss -tulpn.",
    "-p": "Shows the process (name and PID) that owns each socket. You usually need sudo to see processes belonging to other users, including system services. It's how you find which program is already using port 3000.",
    "-n": "Shows raw port numbers and IP addresses instead of names like http or ssh. It's faster (no lookups) and less ambiguous, which is why it's in nearly every ss combination."
  },
  "ssh": {
    "-p": "Connects to a port other than the standard 22. Servers often move SSH to another port to cut down on automated login attempts. Save it in ~/.ssh/config (Port 2222) so you don't have to type it each time; scp uses a capital -P for the same thing.",
    "-i": "Uses a specific private key file for this connection instead of the defaults like ~/.ssh/id_ed25519. Handy with separate keys per server or service; the IdentityFile setting in ~/.ssh/config makes it permanent.",
    "-v": "Prints debugging details: which config files it read, which keys it tried, what the server accepted and why something failed. -vv and -vvv add even more. It's the first step whenever key login mysteriously asks for a password or fails.",
    "-L": "Forwards a local port through the SSH connection: -L 8080:localhost:3000 makes localhost:8080 on your machine reach port 3000 as seen from the server. That's how you safely use a database or admin panel that only listens on the server itself, without exposing it to the internet.",
    "-N": "Doesn't run a remote command or open a shell; it just holds the connection open. Use it with -L or -R when all you want is the tunnel, and add -f to send it to the background.",
    "-T": "Turns off the pseudo-terminal, which you don't need when you won't be typing into a shell. ssh -T git@github.com is the standard test: GitHub replies with a greeting that names your account if your key works, then closes."
  },
  "scp": {
    "-r": "Copies whole folders recursively: scp -r site/ myserver:/var/www/ uploads the folder and everything inside it. scp always copies everything, even unchanged files, so for repeated uploads rsync -a is much faster.",
    "-P": "Connects on a non-standard SSH port. It's a capital P here, because lowercase -p in scp means \"preserve timestamps and modes\", the opposite of ssh's convention. A Port line in ~/.ssh/config works for both commands.",
    "-i": "Uses a specific private key file, exactly like ssh -i. Useful for deploy keys, or servers that each have their own key.",
    "-C": "Compresses data while it travels. It helps with compressible content like text, logs and SQL dumps over slow connections, and does nothing useful for images, videos or zip files that are already compressed."
  },
  "rsync": {
    "-a": "Archive mode: recursive, and keeps permissions, timestamps, symlinks, group, owner (when run as root) and special files. It's shorthand for -rlptgoD and the base of almost every rsync command. The preserved timestamps are what let later runs skip unchanged files.",
    "-v": "Verbose: lists each file as it's transferred, plus a summary at the end; add a second v for more detail. Combined with -n, it shows exactly what a real run would do.",
    "-z": "Compresses data during the transfer. It speeds up text, code and logs over slow or remote links, but wastes CPU on files that are already compressed (images, video, archives) and is pointless for local copies.",
    "--progress": "Shows progress for each file: bytes transferred, percentage, speed and time remaining. Great for large files. --info=progress2 shows one overall progress line for the whole transfer instead.",
    "--delete": "Deletes files in the destination that don't exist in the source, so the destination becomes an exact mirror. Perfect for deploying a built site, but dangerous with a wrong path or a missing trailing slash, so always run with -n first and read what would be deleted.",
    "-n": "Dry run: goes through the whole comparison and shows (with -v) what would be copied or deleted, without changing anything. Always do this first when --delete is involved, or when you're unsure about trailing slashes.",
    "-e": "Chooses the remote shell and its options, usually ssh with extras: -e \"ssh -p 2222\" for a custom port, or -e \"ssh -i ~/.ssh/deploy\" for a specific key. Settings in ~/.ssh/config are used automatically, which often makes -e unnecessary."
  },
  "ssh-keygen": {
    "-t": "Chooses the key algorithm. ed25519 is the modern recommendation: small, fast and secure, and supported by GitHub and current servers. rsa (with -b 4096) is only for very old systems without ed25519 support. The type appears at the start of the .pub file.",
    "-C": "Sets the comment stored at the end of the public key, usually your email or the machine's name, like \"laptop-2026\". It's only a label, but it helps you tell keys apart in authorized_keys files and GitHub's key list.",
    "-f": "Sets the file name for the private key; the public key gets the same name plus .pub. Use it to keep separate keys per purpose (~/.ssh/github, ~/.ssh/linode), then point to them with IdentityFile in ~/.ssh/config. With -l, it names the key to read instead.",
    "-R": "Removes all keys for a host from ~/.ssh/known_hosts. When a server is rebuilt, its host key changes and ssh blocks the connection with a scary warning; once you've confirmed the change is expected, this clears the old key so you can accept the new one.",
    "-l": "Shows a key's fingerprint, a short SHA256 hash that identifies it, along with its size and comment. Compare it with the fingerprint GitHub or a server shows to confirm they have the right key: ssh-keygen -lf ~/.ssh/id_ed25519.pub."
  },
  "ssh-copy-id": {
    "-i": "Chooses which public key to install (the .pub file). Without it, ssh-copy-id installs whichever default keys it finds. Use it when you have several keys and want each server to get only its own.",
    "-p": "Connects to the server on a custom SSH port. Without it, ssh-copy-id uses port 22, or whatever your ~/.ssh/config says for that host."
  },
  "pacman": {
    "-Syu": "Full system upgrade: S syncs with the repositories, y downloads fresh package lists and u upgrades every installed package that has a newer version. Run it regularly, read what it prints (sometimes there are manual steps), and reboot after kernel updates.",
    "-S": "Installs one or more packages, plus their dependencies, from the repositories. It shows what will be installed and the total size, then asks you to confirm. Groups work too: pacman -S base-devel installs the whole group. If it's been a while, update first with -Syu to avoid a partial upgrade.",
    "-Rns": "Removes a package thoroughly: R removes it, n also deletes the config files pacman would otherwise keep as .pacsave backups, and s removes its dependencies that nothing else needs. It's the clean way to uninstall. Your own settings in your home folder are left alone.",
    "-Ss": "Searches the repositories' package names and descriptions with a regular expression, and marks the packages already installed. pacman -Ss '^python-' lists every Python library package. No sudo needed.",
    "-Qs": "Searches only the packages installed on this machine, by name and description. It answers \"do I already have something for this?\" or \"which Python packages did I install?\"",
    "-Qi": "Shows details about an installed package: version, description, size, install date, install reason (explicitly or as a dependency), what it depends on and what requires it. -Si shows the same for a package in the repositories.",
    "-Qo": "Tells you which installed package owns a file: pacman -Qo /usr/bin/ssh answers openssh. Great for working out where a command came from. For files you don't have installed, pacman -F searches the repositories (after sudo pacman -Fy).",
    "-Qdtq": "Lists orphans: Q queries installed packages, d limits it to those installed as dependencies, t to those no longer required by anything, and q prints names only. Pipe it into sudo pacman -Rns - to remove them all (the trailing - reads names from the pipe). Review the list first.",
    "--needed": "Skips packages that are already installed and up to date instead of reinstalling them. It makes install commands safe to repeat, which is why setup scripts and guides write pacman -S --needed git base-devel."
  },
  "yay": {
    "-Syu": "Upgrades everything: official packages through pacman, then AUR packages that have new versions, rebuilding them as needed. Plain yay with no arguments does the same. AUR builds can take a while, and yay may offer to show you what changed in their build files.",
    "-S": "Installs a package from the official repositories if it exists there, otherwise from the AUR: it downloads the PKGBUILD, builds it and installs it. Don't use sudo; yay asks for your password only when pacman needs it.",
    "-Ss": "Searches both the official repositories and the AUR, showing votes and popularity for AUR results, which help you pick the well-maintained package when there are several. Plain yay plus a search term (yay discord) gives an interactive numbered menu instead.",
    "-Ps": "Prints statistics: how many packages are installed and how many came from the AUR, the total size, the biggest packages and how many updates are waiting. A quick health overview of your system."
  },
  "paccache": {
    "-r": "Removes cached package files, keeping the three most recent versions of each package by default. It's the everyday cleanup command, and it needs sudo because the cache belongs to the system. Run it after a few big update cycles to win back gigabytes.",
    "-k": "Sets how many recent versions of each package to keep: -rk1 keeps only the newest one, and -rk0 keeps none. The default of 3 lets you roll back an update that broke something, without downloading anything.",
    "-u": "Targets only packages that are no longer installed. sudo paccache -ruk0 removes every cached file for software you've uninstalled, which is usually the safest part of the cache to delete.",
    "-d": "Dry run: lists which files would be removed and how much space it would free, without deleting anything. Run it before -r to see what you're getting into."
  },
  "makepkg": {
    "-s": "Installs any missing dependencies listed in the PKGBUILD, using pacman (it asks for your sudo password). Without it, makepkg stops and lists what's missing. It's half of the standard makepkg -si combo.",
    "-i": "Installs the package with pacman right after a successful build, so you don't need to run pacman -U on the file yourself. makepkg -si is the classic way to build and install yay, or any AUR package, by hand.",
    "-c": "Cleans up after a successful build by deleting the leftover source and build files. It keeps the folder tidy and saves disk space after big builds."
  },
  "tar": {
    "-c": "Creates a new archive from the files and folders you list. Combine it with f and a name: tar -cf out.tar folder/. Add z, J or --zstd to compress it at the same time. Paths are stored as you type them, so archive relative paths to avoid surprises when extracting.",
    "-x": "Extracts an archive into the current folder (or into the -C folder), recreating its folders and keeping the stored permissions and times. GNU tar detects compression automatically, so tar -xf works for .tar.gz, .tar.xz and .tar.zst alike. Name specific paths after the archive to extract only those.",
    "-t": "Lists the archive's contents without extracting anything. Do this before extracting archives from the internet: it shows whether everything sits inside one top-level folder or would spill all over your current folder. Add v to see permissions and sizes.",
    "-z": "Compresses (or decompresses) with gzip: .tar.gz or .tgz files. gzip is fast and available everywhere, which makes it the default choice for backups and sharing. When extracting, GNU tar detects gzip by itself, so z is optional there.",
    "-J": "Compresses with xz: .tar.xz files. xz makes noticeably smaller archives than gzip but takes much longer to compress, so it's popular for downloads and releases that are made once and fetched many times. It's a capital J; lowercase j means bzip2.",
    "-v": "Verbose: prints each file name as it's archived, extracted or listed. Useful for watching progress and checking what's inside, though it can slow down archives with thousands of small files.",
    "-f": "Names the archive file, and the very next word must be that name. That's why f goes last when letters are stacked: -czvf archive.tar.gz works, while -cfzv archive.tar.gz would treat z as the file name. A name of - means \"use the pipe\" instead of a file.",
    "-C": "Changes into a folder before doing the work. When extracting, files land in that folder (which must already exist); when creating, paths are read relative to it. tar -czf site.tgz -C /var/www site archives the folder without storing /var/www in the paths."
  },
  "zip": {
    "-r": "Recursive: adds folders and everything inside them. Without -r, zip adds only an empty folder entry, a very common surprise. zip -r project.zip project/ is the standard form.",
    "-q": "Quiet mode: no line per file. Useful in scripts or for folders with thousands of files, where printing every name slows things down and buries any real errors.",
    "-x": "Excludes files matching patterns, like \"*.log\", \"node_modules/*\" or \".git/*\". Quote the patterns so the shell doesn't expand them first, and put -x after the files you're adding.",
    "-e": "Encrypts the archive with a password, which zip asks for twice. The classic zip encryption it uses is weak by modern standards, so don't rely on it for real secrets; 7-Zip's AES encryption or gpg is much stronger."
  },
  "unzip": {
    "-d": "Extracts into a folder of your choice, creating it if needed: unzip photos.zip -d photos. It keeps your current folder clean when a zip doesn't contain its own top-level folder, which many don't.",
    "-o": "Overwrites existing files without asking. Without it, unzip stops at every existing file with a yes, no, all, none or rename prompt. -n is the opposite: never overwrite anything.",
    "-l": "Lists the files inside the zip, with sizes and dates, without extracting anything. Check zips from the internet this way first, to see where things will land and whether anything looks unexpected.",
    "-q": "Quiet: extracts without printing a line for every file, which is faster for archives with thousands of files and keeps your terminal readable."
  },
  "man": {
    "-k": "Searches the names and short descriptions of all manual pages for a keyword, like man -k compress, and lists every match with its section. It's the same as the apropos command, and handy when you know what you want to do but not which command does it.",
    "-f": "Prints the one-line description of a command from its manual page without opening it, the same as the whatis command. man -f printf shows that there's both a command (section 1) and a C function (section 3) with that name.",
    "5": "A section number before the name picks which manual page to open when a name exists in several sections. 1 is user commands, 5 file formats, 7 overviews and 8 admin commands. man passwd explains the command, while man 5 passwd explains the /etc/passwd file."
  },
  "history": {
    "!!": "History expansion for \"the whole previous command\". Its famous use is sudo !!, which re-runs the command you just typed with sudo after it failed with \"Permission denied\". Bash prints the expanded command before running it, so you can see what happened.",
    "!n": "Runs command number n from the history list, exactly as it was, and immediately. Find the number with history | grep something. !-2 counts backwards: the command before last.",
    "!$": "Expands to the last argument of the previous command. After mkdir -p projects/site, cd !$ goes straight into the new folder. Pressing Alt and the period key inserts the same thing as you type, and pressing it again cycles through earlier commands' last arguments.",
    "-c": "Clears the history list in the current shell session. The saved ~/.bash_history file keeps its old contents until the shell writes to it again, so to really wipe something, clear it and then run history -w, or edit the file.",
    "-d": "Deletes a single entry by its number, for example a line where you accidentally typed a password. Then run history -w to save the cleaned list, otherwise the entry may still be in the history file for new shells."
  },
  "alias": {
    "name='cmd'": "Defines an alias: name='command with options'. No spaces around the equals sign, and quote the command because it contains spaces; single quotes stop variables from being expanded too early. Put it in ~/.bashrc to keep it, and type \\name to run the original command instead of the alias.",
    "-p": "Prints every alias in a form you can paste back into a shell or your .bashrc (alias name='...'). Plain alias with no arguments does the same, and alias name shows just one."
  },
  "export": {
    "NAME=value": "Sets the variable and exports it in one go, so this shell and every program started from it can see it. No spaces around =, and quote values that contain spaces: export GREETING=\"hello there\". Names are case-sensitive, and environment variables are UPPERCASE by convention.",
    "-n": "Removes the export mark from a variable: it still exists in this shell, but programs started afterwards won't receive it. To delete a variable completely, use unset NAME.",
    "-p": "Lists every exported variable, as declare -x lines. Pipe it into grep to check one: export -p | grep PATH. The env command shows a similar list in a simpler NAME=value format."
  },
  "echo": {
    "-n": "Leaves out the trailing newline, so the cursor stays at the end of the text. Useful for prompts and progress messages that continue on the same line, and for writing a value to a file without a newline at the end.",
    "-e": "Interprets backslash escapes: \\n for a new line, \\t for a tab, \\e for terminal colour codes. Without -e, bash's echo prints backslashes literally. printf understands escapes by default and behaves the same in every shell."
  },
  "pipe": {
    "|": "The plain pipe: the standard output of the left command becomes the standard input of the right one. Both run at the same time, so data flows through as it's produced. Error messages aren't piped; put 2>&1 before the pipe, or use |& in bash, to send them along too.",
    "| tee": "tee copies its input into one or more files and also passes it on, to the screen or to the next command. npm run build | tee build.log shows the output live and saves it. -a appends instead of overwriting, and sudo tee is the standard way to write into a root-owned file from a pipe.",
    "| less": "Sends long output into the scrollable viewer, so nothing scrolls away and you can search with /. Many commands already do this when printing to a terminal (git log, man, journalctl). Use less -R if the output is coloured.",
    "| clip.exe": "On WSL, sends the output to the Windows clipboard, ready to paste anywhere in Windows with Ctrl+V. It's the quick way to copy your public SSH key, an error message or a command's output into a browser or chat."
  },
  "redirect": {
    ">": "Redirects standard output into a file, replacing its contents, and creates the file if it doesn't exist. Careful: the shell empties the file before the command even starts, so sort file > file destroys file. set -o noclobber makes > refuse to overwrite existing files.",
    ">>": "Appends standard output to the end of a file, creating it if needed. It's how you keep adding to logs or notes without losing what's already there: echo \"$(date) backup done\" >> backup.log.",
    "2>": "Redirects only standard error, the stream programs use for error and warning messages, while normal output still reaches the screen. make 2> errors.txt keeps a clean record of the problems. 2>> appends instead of replacing.",
    "2>&1": "Points standard error to wherever standard output is currently going, merging both streams. Order matters: cmd > all.log 2>&1 sends both into the file, but cmd 2>&1 > all.log leaves errors on the screen. In bash, &> all.log is a shorter way to write the first form.",
    "2>/dev/null": "Throws error messages away by sending them to /dev/null, a special device that discards everything written to it. find / -name x 2>/dev/null hides the flood of \"Permission denied\" lines so you only see real results. Use it only when you know the errors don't matter.",
    "<": "Feeds a file into the command's standard input, as if you had typed its contents. mysql mydb < dump.sql runs every SQL statement in the file. It's needed for programs that only read their input rather than opening files themselves."
  },
  "chain": {
    "&&": "Runs the right-hand command only if the left one succeeded (exit status 0), so the chain stops at the first failure. cd project && npm install && npm run build never builds in the wrong folder or after a failed install. It's the safest way to sequence dependent steps on one line.",
    "||": "Runs the right-hand command only if the left one failed (non-zero exit status). It's the shell's \"or else\": mkdir backup || echo \"could not create backup\", or cd /data || exit 1 to stop a script when a folder is missing.",
    ";": "Runs commands one after another no matter what: the second runs even if the first failed. Use it for independent steps, like make clean; make. It's the same as putting each command on its own line."
  },
  "background": {
    "&": "Starts the command in the background and gives you the prompt back immediately, printing a job number like [1] and the process ID. The job still prints to your terminal, so redirect its output (> out.log 2>&1). It usually stops when you close the terminal; nohup, disown, tmux or a systemd service keep it alive.",
    "jobs": "Lists this shell's background and paused jobs with their job numbers ([1], [2]) and state (Running or Stopped); -l adds process IDs. Job numbers only exist in this terminal, and you refer to them with %: fg %1 or kill %2.",
    "fg": "Brings a background or paused job back to the foreground, so it takes over the terminal and you can type into it again. With no number it picks the most recent job (marked +). Ctrl+Z pauses it again, and Ctrl+C stops it.",
    "bg": "Resumes a paused job in the background. The classic sequence: you start a long command, realise it'll take ages, press Ctrl+Z to pause it, type bg so it keeps running in the background, and carry on working."
  },
  "substitution": {
    "$(cmd)": "Runs cmd in a subshell and replaces the whole $( ) with its output, minus trailing newlines. It can be nested, like $(dirname $(which node)). Quote it (\"$(cmd)\") whenever the output could contain spaces or wildcards, so the shell keeps it as one argument.",
    "$(date +%F)": "A favourite substitution: date +%F prints today's date as YYYY-MM-DD, so files get dated names like backup-2026-12-10.tar.gz that also sort correctly. Add %H-%M for the time, or use %s for a Unix timestamp. Avoid colons in file names that Windows might need to open."
  },
  "globs": {
    "*": "Matches any string of characters in a file name, including an empty one: *.js matches every JavaScript file in the folder, and report* matches report, report.pdf and report-final.docx. It doesn't reach into subfolders or match hidden files. In bash, shopt -s globstar makes **/*.js search every subfolder too.",
    "?": "Matches exactly one character: file?.txt matches file1.txt and fileA.txt, but not file10.txt or file.txt. Useful for numbered files of a fixed width, like IMG_00??.jpg.",
    "[ ]": "Matches one character from a set or range: [abc], [0-9] or [a-z]. Start with ! or ^ to negate it: [!0-9] means any character that isn't a digit. img[0-9].png matches img0.png through img9.png.",
    "{a,b}": "Brace expansion turns one word into several: mkdir -p src/{api,ui,lib} makes three folders, and cp config{,.bak} copies config to config.bak. Unlike the other patterns it always expands, even when no files match, and ranges work too: {1..5} or {a..e}."
  },
  "wsl.exe": {
    "--shutdown": "Immediately stops every running distribution and the WSL 2 virtual machine itself, freeing all its memory. Use it to apply changes to .wslconfig or /etc/wsl.conf, or to recover when WSL gets stuck. Unsaved work in Linux programs is lost, so save first.",
    "-l, --list": "Lists your installed Linux distributions and marks the default one. Add -v to see each distro's state and WSL version, or --online to see the distributions available to install.",
    "-v, --verbose": "Used with -l, adds each distro's state (Running or Stopped) and whether it uses WSL 1 or WSL 2. wsl.exe -l -v is the standard way to check what's running. On its own, wsl --version shows the version numbers of WSL itself instead.",
    "--set-default": "Chooses which distribution starts when you type plain wsl or open the default WSL terminal profile. Use the exact name that wsl -l shows, like Arch or Ubuntu.",
    "-d": "Runs a specific distribution instead of the default: wsl.exe -d Ubuntu opens an Ubuntu shell even if Arch is your default. Put a command after -- to run just that command there: wsl -d Ubuntu -- uname -a.",
    "--update": "Updates WSL itself, including the Linux kernel it uses. Run it from PowerShell if WSL features are missing or something misbehaves, then run wsl --shutdown so the new version takes effect."
  },
  "explorer.exe": {
    ".": "The single dot means the current folder, so explorer.exe . opens the Linux folder you're in, inside File Explorer. Any other folder works too, like explorer.exe ~/Downloads. Explorer often reports an error exit code even when it worked, which is normal."
  },
  "clip.exe": {
    "| clip.exe": "Whatever you pipe in becomes the clipboard's text: cat file | clip.exe or pwd | clip.exe. It only reads piped input and doesn't take a file name. Accented letters and emoji can come out garbled because of Windows text encoding; converting first with iconv -t utf-16le usually fixes it."
  },
  "wslpath": {
    "-w": "Converts a Linux path into its Windows form: /mnt/c/Users/You becomes C:\\Users\\You, and paths inside Linux become \\\\wsl.localhost\\ network paths. Use it when handing a path to a Windows program: notepad.exe \"$(wslpath -w notes.txt)\".",
    "-u": "Converts a Windows path into its Linux form, which is the default when no option is given: C:\\Temp becomes /mnt/c/Temp. Wrap the Windows path in single quotes, because the shell treats backslashes as escape characters.",
    "-a": "Forces an absolute path in the result, even when you gave a relative one like notes.txt. Windows programs often need absolute paths, so -wa is a common combination."
  }
};
