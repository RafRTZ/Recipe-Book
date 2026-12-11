# Decisions

Answers to questions the build brief left open. Newest section last. If something here disagrees with
`BUILD_BRIEF.md`, this file wins, because it records what the owner said after the brief was written.

## Kickoff, 2026-11-23 (owner: "OK, use defaults")

### What the kickoff did

- The brief was copied to `docs/BUILD_BRIEF.md` byte for byte.
- The folder was not a git repo, so `git init` was run (branch `main`) and `origin` was added over https,
  the same way the Kalita Wave repo has it.
- The commit identity for this repo only is `Ryan Fritz` with GitHub's no-reply address for the account.
  The Mac's global git email was not touched.
- The export refused to run until `data/` existed. The brief does not say so. The empty folder was made
  by hand once and the export then wrote 48 recipes and 284 parity cases, the same bytes on a second run.
- The rules of brief 6.2 and 6.3 were tried against the real files before anything was built: all 284
  parity cases matched line for line, and all nine worked examples matched.

### Questions with an agreed default

1. **Placeholder at the root.** Brief 6.5 wants a placeholder there, and rule 1 says root files change only
   through `promote.sh`. The placeholder `index.html` is written by hand once. Its first push does not need
   the word "promote". From the first promote on, the root changes only through the script.
2. **The brief is public.** `docs/BUILD_BRIEF.md` is committed. It carries the Mac user name inside file
   paths, both first names, and workspace folder names. Accepted, as it was for Kalita Wave.
3. **What noindex cannot cover.** Only HTML pages can carry the robots tag. `data/recipes.json` (every
   recipe in full), the brief, and the other plain files are served without it, and GitHub Pages has no
   setting that adds it. Accepted.
4. **Data pushes are not tested first.** Brief section 7 pushes `data/` to both copies with no test run.
   Suggested to the owner: the workspace step should run `node --test` in this repo and not push if it
   fails. That is a change for a Recipes session in the workspace, not for this repo.
5. **Commit trailer.** Commits made by Claude end with a "Co-Authored-By" line that holds a no-reply
   address. Kept, as it was for Kalita Wave.
6. **"Clear checked".** The list is worked out from the recipes on it, so a checked line cannot be
   deleted. "Clear checked" unticks every box.
7. **A tick when the amount changes.** A tick belongs to the line as it is printed. If the amount on that
   line changes later (a recipe added, a serving count changed), the tick is cleared, because "already
   have it" may no longer be true.
8. **Copy and Share.** They send the unticked merged lines, then the unticked "Check by hand" lines as
   written. No bullets and no recipe names.
9. **New recipes while the app is open.** The app shows a one-tap line, "New recipes. Refresh", and never
   swaps the recipes under the reader. A new app version is offered the same way. Either one is simply in
   use the next time the app is opened.
10. **Singular and plural.** At a scaled count the app swaps the unit word to match the amount: "cup" and
    "cups", "can" and "cans", and so on. Only unit words are swapped. Item words stay as written, so
    "1/2 avocados" still reads as the brief's example does. This departs from the letter of brief 6.2,
    which shows `unit_text` as written.
11. **A range whose two ends round to the same number** is shown as one number: "1/2", not "1/2 to 1/2".
12. **Tests for the worked examples.** They run on a frozen copy of the nine lines, kept in
    `tests/fixtures/`, so an edit to one of those cards cannot fail a test while the app is unchanged. The
    parity tests always run on the current `data/` files.
13. **The test copy's name.** On `/next/` the page suggests "Recipes Next" for the Home Screen.

### Found in the data, for a Recipes session in the workspace

14. Six lines have a stray space before a comma in `item_scaled`, for example "seedless cucumber ,
    peeled and thinly sliced". The cards: Honey Soy Tuna with Asian Cucumber Salad, Shrimp Saganaki,
    Sourdough Cinnamon Rolls, and Sourdough Discard Waffles (three lines). It shows in the cook view at
    any scaled count. The app does not patch it, so the fix belongs in the export.

### Owner inputs still to come

- **iOS versions of the two phones.** Cook mode's wake lock needs iOS 18.4 or later in a Home Screen app.
  The Kalita Wave notes record one phone on iOS 27.2.1 on 2026-11-20 and do not say which phone.

### Readings of the brief

- In the shopping list the printed unit is the normalised one ("cup", never "cups"), as the parity file
  has it.
- A recipe's title appears once on a merged line even when two of its own lines merged into it.
- A range shops at its high end.
- When the units on a merged line are not in `to_base`, the first one seen is printed.
- The cook-view steps of brief 6.2 are constants in the app. `rules.step` in the data file belongs to the
  shopping list and has no entry for `oz`, `g`, or the whole units. A change to cook-view rounding is an
  app change, not a data change.
- "0.5 below 10" for grams and millilitres is judged on the exact scaled amount, before rounding.

## Pushing with a key for this one repo, 2026-11-23

- **The owner asked for it at the start:** a deploy key for this repo only, set up the way the Kalita
  Wave notes describe. Nothing was installed.
- **What was set up on this Mac.** A new key pair: the private half is the file
  `~/.ssh/recipe_book_deploy`, with no passphrase so a push needs nobody at the keyboard; the public half
  is beside it with `.pub`. Its fingerprint is `SHA256:zKf8Rn631hHLjmsK13NRZCEC+P53aE7OCQewqV0+gEM`. The
  Kalita Wave key could not be reused: GitHub lets a deploy key belong to one repo only. GitHub's own
  server keys, fetched from `https://api.github.com/meta`, are in `~/.ssh/recipe_book_known_hosts`; they
  are the same three keys the Kalita Wave file holds. In this repo's local git settings (not committed)
  there is a second remote named `deploy` that pushes over SSH with that key. The `origin` remote that
  GitHub Desktop uses is plain https and is unchanged.
- **The owner's part.** Adding the public half to the repo on GitHub: Settings, Deploy keys, Add deploy
  key, with "Allow write access" ticked. Until that is done the key opens nothing. The public half is
  not pasted into the chat (brief rule 5); `pbcopy < ~/.ssh/recipe_book_deploy.pub` puts it on the
  clipboard.
- **How to push with it.** `git push deploy main`, then `git fetch origin` so git's picture of GitHub is
  up to date (brief section 7 relies on that picture), then check the site.
- **How to take it away.** Delete the key on that same GitHub page. To clean up the Mac as well: delete
  the two key files and the known hosts file, and run `git remote remove deploy` and
  `git config --unset core.sshCommand` in the repo.
- **When a push needs a word.** As brief rule 2 has it: a push that changes the live app needs
  "promote". Pushes of the test copy, tests, docs, and data go out when ready, and the owner is told
  what went out.

## Milestone 1 build, 2026-11-23 (version 1.0.0-m1.1)

### Decisions made while building (the brief did not specify these)

- **Who keeps the saved recipe file.** The page does, in a store of its own named `rb-<channel>-data`,
  not the service worker. The brief's "stale while revalidate" is done there: open at once from the
  saved copy, download behind the screen, compare versions. This way a file with a newer schema is
  looked at and refused before it can replace the copy that works.
- **The service worker** serves only the files in its own list and passes everything else to the
  network. The live copy's worker therefore never answers for `next/` or `data/`, though both sit
  inside its folder. An install is all or nothing. A new version waits until the reader taps Refresh on
  the "App updated." line, or until the app is next opened from cold.
- **Two version numbers that must match.** `APP_VERSION` in `channel.js` and `VERSION` in `sw.js`. A
  test fails if they differ, or if a file under `next/` is missing from the worker's list.
- **When the app looks for news.** At every open, and again when the reader comes back to it after a
  minute or more away.
- **With no recipe file at all** the app shows one of three plain messages (no connection yet, file
  newer than the app, file unreadable) and a "Try again" button.
- **Book.** Under "All" the recipes sit under category headings in the file's order. Search results stay
  grouped the same way. A search needs every word typed, ignores capitals and accents, and looks at
  headings inside the ingredient list too. The search, the chip, and the scroll position are remembered
  while the app stays open.
- **Recipe.** "Serves 12 (estimated)" when the card's count is an estimate. An "As written (N)" button
  sits beside "Family dinner (3)". The picker starts at the card's count each time a recipe is opened.
  The Add button reads "Add to list (6 servings)", then "On your list for 6 servings." with "Open
  list", or "Change list to 8 servings" when the picker has moved.
- **Cook mode.** It hides the two tabs, the description, the facts, and the Add button, and sets the
  ingredients and steps at 23 px. A tapped step turns grey and stays grey until the recipe is left.
  When the phone gives no wake lock, the line reads: "This phone will not keep the screen on for this
  app. In Settings, Display & Brightness, set Auto-Lock to Never while you cook."
- **Shopping list lines print exactly as the workspace prints them**, so a line reads "1 1/2 cup chicken
  stock". The unit-word swap of kickoff item 10 is for the cook view only. Changing it on the list would
  break parity, so it would be a workspace change.
- **Shopping list screen.** Each of its two parts counts its own lines ("23 lines", then "20 of 23
  left"). Share shows only when the phone offers a share sheet. "Clear list" asks on the page itself,
  with "Yes, clear the list" and "Keep it". A recipe's title on the list opens the recipe.
- **What is stored.** One entry, `rb:<channel>:v1:list`: the recipes on the list (id, servings, title)
  and the ticks. The title is kept so that a recipe that leaves the book can be named when it is
  dropped.
- **Exact arithmetic** uses whole numbers of any size (BigInt), so a sum over many cards cannot overflow.
- **A new unit word on a card** ("pint", say) fails a test until it is added to the app's short list of
  unit words. The app itself would simply show the word as written.
- **Look.** A green accent on warm paper, and a dark set of colours that follows the phone. The icon is
  a cream bowl with three wisps of steam on the green.
- **Local server.** Port 8081, so it can run beside the Kalita Wave server. It has test modes
  (`/__test?recipes=newer`, `changed`, `fewer`, `down`, `normal`) that swap the recipe file in memory,
  for trying the schema guard and a dead connection. Nothing on disk changes.
- **Extra files.** `.claude/launch.json`, `scripts/make-icons.mjs`, `.nojekyll`, `.gitignore`, and
  `tests/fixtures/cook-examples.json`.

### Checked on the Mac

- 141 tests pass. In a throwaway copy, 27 mistakes were made on purpose, one at a time, and each was
  caught by at least one test.
- In a desktop browser at 402 by 790 and 375 by 647, in light and in dark: the Book, search, chips, a
  recipe, the picker, cook mode, the list, ticks, Copy, Clear checked, and Clear list. All 48 recipes
  open, none scrolls sideways, and the list with every card on it shows 360 lines and 59 by hand, the
  same counts as the parity file.
- With the local server switched off, the app opened straight into a recipe from what the browser had
  kept.
- "New recipes." and its Refresh, a recipe dropped from the list and named, the schema guard with and
  without a saved copy, and "App updated." with its Refresh were each produced and seen.
- The promote script was run in a throwaway copy, not in this repo. The promoted files matched the test
  copy byte for byte, and in a browser the two copies kept separate files, separate lists, and separate
  service workers.

### Not verified

Anything on an iPhone. The list is in `docs/TESTING.md`.

### Open questions for the owner

1. The iOS versions of the two phones.
2. The servings picker moves one serving per tap, so the Pullman bread from 28 to 14 is 14 taps. A hold
   that repeats, or a number that can be typed, could be added if wanted.
3. For a Recipes session in the workspace: kickoff items 4 and 14. Also, three Source links are plain
   `http` (Easy Artisan Bread, Quinoa Salad with Kale, Pine Nuts, and Parmesan, Zesty Lime Shrimp and
   Avocado Salad). They open outside the app either way.

## The key was added, and the first push, 2026-11-23

- **Adding the key.** The owner's first try pasted the key's fingerprint into GitHub's Key box and asked
  "is this correct? what was I supposed to do with that copy from step 1?". The instructions had not
  made clear that the copy command was to be run, not copied. Claude then ran it, which put the public
  half on the clipboard, and the owner pasted that and answered "Added". GitHub then accepted the key
  from this Mac.
- **The first push.** `main` was created on GitHub with six commits, the newest `b98dce9`. Before it:
  the working tree was clean and all 141 tests passed. After it, checked on GitHub: six commits, every
  author and committer address is the account's no-reply address, and each commit is linked to the
  account. `git fetch origin` was run, and `main` follows `origin/main`.
- **What the push put on GitHub.** The brief, the first export, the rules and notes, the placeholder at
  the root, and the app under `next/` at version 1.0.0-m1.1. No promote was involved.
- **Pages was still off** when this was written, so the site answered "not found". Turning it on is the
  owner's step: Settings, Pages, "Deploy from a branch", `main`, `/ (root)`, Save.

## Pages turned on, and the site checked, 2026-11-23

- **Turning it on.** The owner's first report was "there was no save, but i think pages is on". GitHub
  reported no Pages site for the repo at that point: on the Pages settings page, Save only works after a
  branch has been picked. The owner picked `main` with `/ (root)`, saved, and answered "Saved, Pages is
  on". GitHub then reported Pages as on. The site still answered "not found" at the first check and
  began answering within the next minute.
- **Why Kalita Wave never needed this step.** The owner asked. Pages is switched on once per repo. The
  Kalita Wave repo was created on 2026-05-27 with the original calculator uploaded the same day, and its
  site was already live when the rebuild began in November. Who switched it on back then is not
  recorded. A new repo always starts with Pages off.
- **Checked on the site.** All 49 tracked files are served and are identical to commit `28777a2`: 25
  under `next/`, the two data files, the root placeholder, and 21 others. The root page is the
  placeholder and carries the robots tag. No app file exists at the root: `app/main.js`, `sw.js`, and
  `manifest.webmanifest` there answer "not found".
- **Opened in a desktop browser at 402 by 790**, from https://rafrtz.github.io/Recipe-Book/next/. The
  line at the bottom of the Book reads "Recipes 1.0.0-m1.1, test copy. 48 recipes, updated 2026-11-23."
  The service worker is registered for the `next/` folder only and holds its 25 files, the recipe file
  is saved from `data/recipes.json`, Pumpkin Soup at 3 servings shows "1 1/4 cups cooked pumpkin" and
  "7/8 tsp salt", and the browser reports no errors.
- **Everything in the repo is served**, not only the app: the docs, the tests, the scripts, `CLAUDE.md`,
  and `.claude/launch.json` can all be fetched from the site by anyone with the address. None of it is
  private, and none of it can carry the robots tag (kickoff item 3).
- **Not verified.** Anything on an iPhone. `docs/TESTING.md` is the list.

## Pictures on recipes, 2026-12-11

The owner asked for a drawing of the Barrel Bark cocktail on its card, and then for pictures of the
stages of a recipe such as bread. The brief says "No photos or PDFs, ever" (section 2) and rule 5 says
the same. The owner changed that on this date. What follows wins over the brief.

### What the owner decided

- **A card may have one picture at the top**, when the owner wants one. Barrel Bark is the first.
- **A card may have any number of step pictures.** Each is opened from a text link in the step, such as
  "Photo: shaped loaf". Thumbnails in the steps were offered and not chosen.
- **The owner's own food photos are allowed**, and drawings. Asked "Should your own food photos be
  allowed?", the owner chose "Allow food photos". A first answer the same day had been drawings only;
  the stage pictures are what changed it.
- **Both kinds are built together**, as one app update.
- Pictures are kept on the phone for use with no signal. The top picture hides in cook mode. The Book
  list shows no pictures.
- Pictures are added the way recipes are: the owner gives them to a Recipes session in the workspace.
  The app has no upload, because nobody edits recipes in the app (brief section 2).

### What is still never allowed

- People, faces, cookbook pages, recipe cards, documents, screens, and anything that shows the house or
  an address. Brief section 8 stands: photos of the original cards and cookbook pages stay private in
  the workspace.
- PDFs, and photo files as they come from a camera. `.gitignore` and the rule 5 test still refuse
  `.jpg`, `.jpeg`, `.heic`, and `.pdf` anywhere in this repo.
- The site is public, so every picture on it is public, the same as the recipes.

### How a picture is kept safe

- The Recipes session looks at every picture before adding it and stops to ask when it sees anything
  from the list above.
- The export never copies a picture. It saves a new, smaller file with nothing hidden inside, so the
  place a phone records in a photo is gone. `tests/data.test.js` fails if a picture file carries an EXIF
  or XMP block.
- The only picture files in the repo are the app icons and the export's `data/art/<name>-<8 hex>.webp`.
  `tests/project.test.js` (rule 5) fails on any other, and `tests/data.test.js` fails on a file in
  `data/art/` that no recipe uses.

### The data format (an addition to brief section 5; schema stays 1)

- A picture is `{ "src": "art/<name>-<8 hex>.webp", "width": 800, "height": 1200, "alt": "..." }`, with
  exactly those four keys. `src` is relative to `data/`. `alt` is the description: VoiceOver reads it,
  and the app shows it under the picture when it is open full screen.
- `image`: the top picture. The key is left out when the card has none.
- `pictures`: the step pictures, a list. The key is left out when the card has none.
- A step picture is opened by a link in `steps_html`, `notes_html`, or a section's `html`:
  `<a href="#/picture/2">Photo: shaped loaf</a>`. The number is the picture's place in `pictures`,
  counting from 1. Every picture in the list has at least one link.
- The files: WebP, the longest side 1200 px at most, quality 80, 300 KB at most (the export lowers the
  quality a step at a time when a busy photo comes out bigger), no metadata, not animated.
- The 8 hex characters come from the file's content. A changed picture gets a new name, so a phone
  fetches it, and the export deletes the files no card uses any more.
- `data/` is still written only by the export (rule 3), `data/art/` included.

### Why it was done this way

- **Schema 1 is kept.** The fields are optional, and the app in use (1.0.0-m1.1) ignores fields it does
  not know. A schema of 2 would make that app refuse the recipe file until it was updated.
- **WebP and not JPEG**, so the rule against photo files can stay as strict as it was. A `.jpg` in the
  repo is still always a mistake.
- **The link is a number, not a file name**, so the HTML fields never hold a file path and the check
  for private paths in `tests/data.test.js` stays as it is.
- **Three pushes.** First this repo's rule and checks, because the old rule 5 test failed on any picture
  file. Then the workspace export with the Barrel Bark picture, which the app in use ignores. Then the
  app that shows pictures. Every push passes its own tests.
- **There is still no live app.** The root holds the placeholder, and both phones use `/next/`. None of
  this needs the word "promote".

### What was built (version 1.0.0-m1.2)

- **The three pushes.** `0b62a65` is the rule and the checks. `82523b0` is the workspace's: the export
  learned pictures, and Barrel Bark got its top picture, `data/art/barrel-bark-top-097b6f88.webp`, 800
  by 1200, 158 KB, from a 3.2 MB drawing. The third is the app.
- **The top picture** sits under the title as a button. Tapping it opens it full screen.
- **A step picture link** shows as its own line under the step, the size of a button. Tapping it opens
  the picture over the recipe. The page address does not change, so the recipe keeps its place, its
  ticked steps, and cook mode.
- **The open picture** has a Close button and the picture's description under it. The Escape key closes
  it too. There is no swiping from one picture to the next.
- **Kept on the phone.** `next/app/platform/art.js` saves every picture the book uses in a cache named
  `rb-<channel>-art` and drops the ones the book no longer uses. The service worker answers for
  `data/art/` from that cache first. The recipe file is still left to the page.
- **The engine decides what counts as a picture** (`next/app/engine/data.js`): a WebP under `art/` with
  a size and a description. Anything else is treated as absent, so a damaged entry shows nothing.

### Decisions made that the owner did not specify

1. The top picture is 34 percent of the screen tall. A picture at least 5 to 4 wide fills the width of
   the page instead. Either way its size is known before it loads, so the page does not jump.
2. Tapping the top picture opens it full screen. The owner asked for that of step pictures; the same
   viewer serves both.
3. The description is shown under an open picture, not only read by VoiceOver.
4. When "New recipes." is waiting, the pictures of the waiting file are saved before Refresh is tapped.
5. A picture that cannot load leaves no gap and no broken-picture mark. Opened full screen with no
   copy on the phone, it says the picture is not on the phone yet.
6. Every picture is saved ahead of time, not only the ones that have been looked at. With many
   pictures that is a few megabytes, once.
7. The local test server got two more in-memory modes, `pictures` and `nopicture`
   (`scripts/serve.mjs`). Nothing on disk changes.

### Checked on the Mac

- 166 tests pass. In a throwaway copy, 19 mistakes were made on purpose in the data (a stray file, a
  picture with hidden data, a wrong size, a link to nothing, a `.jpg`, and others) and 24 in the app
  code, one at a time. Each was caught by at least one test.
- In a desktop browser at 375 by 812, 375 by 647, and 402 by 790, with the real Barrel Bark picture:
  it shows under the title, whole, with no sideways scroll, in light and in dark. It opens full screen
  and closes with Close and with Escape, and the page is where it was.
- Cook mode hides the top picture and leaving cook mode brings it back.
- "New recipes." appeared for the new file, and its picture was already saved when Refresh was tapped.
- With a stand-in step picture (`pictures` mode): the link opens the picture from the steps and from
  the notes. In cook mode the tap does not tick the step, a step ticked before stays ticked, cook mode
  is still on after Close, and the Close button is 56 px.
- With a picture that is not there (`nopicture` mode): no gap, no broken-picture mark, and the rest of
  the recipe works. The saved copy of the real picture was dropped, as it should be for a picture the
  book no longer uses, and came back with the real file.
- With the local server switched off, a reload opened Barrel Bark with its picture, from what the
  browser had kept.
- A recipe without a picture, the Book, and the About line ("Recipes 1.0.0-m1.2, test copy. 51
  recipes, updated 2026-12-11.") look as before. The Book shows no pictures.

### Not verified

- Anything on an iPhone: `docs/TESTING.md`, Part 2.
- A step picture from a real card. No card has one yet, so the export's step picture links have only
  been checked by the tests here, against made-up data.
- Whether an open picture can be pinched to zoom.
- The card syntax and the photo steps are the workspace's and are written in its Recipes `CLAUDE.md`.
- **The service worker on the real site.** After the third push (`84ee1c0`) all 30 files under `next/`
  and `data/` on the site matched the commit, the picture was served as `image/webp`, and the root was
  still the placeholder. Opened from the site in the desktop app's built-in browser, Barrel Bark showed
  its picture and the page saved it. But that browser would not register a service worker for the site
  at all ("An unknown error occurred when fetching the script"), and it failed the same way on the
  Kalita Wave site, which this work did not touch. So pictures with no signal on the real site rest on
  the check against the local server, where the same service worker file registered and worked, and on
  the tests. Check P6 on the phones settles it.

