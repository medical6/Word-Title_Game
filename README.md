# Letter Quilt

A calm, single-player word tile game for phones and computers. You play against the computer, and every level you win sews a new block into your quilt.

There are no other players, no messages, no ads, no accounts and no timers. Progress is saved only in the browser you play in.

## What’s in it

- 24 levels in four difficulties, each with its own computer opponent. The first level of every difficulty is open from the start.
- Three stars a level, 24 quilt blocks, 21 trophies and unlockable tile colours.
- Hints, tile swaps, and a live check of each word and its score before you play it.
- A backup code in Settings to move progress to another phone.
- Once opened from a website, it can be added to the home screen and played offline.

## Putting it online for free

1. Open this repository’s **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, then branch **main** and folder **/ (root)**, and save.
3. After a minute or two the game is at the address shown at the top of that page.

On an Android phone, open that address in Chrome, then choose **Add to Home screen** from the menu.

## Working on it

It is plain HTML, CSS and JavaScript with no build step.

| File | What it does |
| --- | --- |
| `engine.js` | Rules, scoring, word list, computer opponent, levels |
| `app.js` | Screens, moving tiles, trophies, saving |
| `art.js` | Quilt blocks, animal faces, trophies |
| `words.txt` | The word list, built by `tools/build-words.py` |
| `sw.js` | Offline play |

Run it with `python3 -m http.server` and open http://localhost:8000. Test the rules and level difficulty with `node tests/engine.js`, and the screens with `node tests/ui.js a` (also `b` and `c`), which needs Playwright.

The word list and fonts belong to others and are free to use. See `LICENSES.txt`.
