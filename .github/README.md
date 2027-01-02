<p align="center">
  <img src="../assets/logo.png" width="112" height="112" alt="NovaHome logo">
</p>

<h1 align="center">NovaHome</h1>

<p align="center">
  A console home screen for Steam’s Game Mode: the selected game fills the screen, with a large clock, named shortcuts, one store for every source and your friends within reach of the controller.
</p>

<p align="center">
  <a href="../README.md">Français</a> · <b>English</b> · <a href="../CHANGELOG.en.md">Release notes</a> · <a href="../LICENSE">MIT License</a>
</p>

<!-- ai-notice -->
> [!IMPORTANT]
> **Made with AI, as a draft.** The code and documentation in this repository were written with the help of artificial intelligence. This is not a finished product: it is here to suggest ideas and to show what is possible. Try it, borrow from it, build on it; it comes with no warranty and no promise of support.

<p align="center">
  <img src="../media/en/home.jpg" width="860" alt="NovaHome’s home: the time and system buttons at the top, the selected game with its picture and logo, the “Recently played” row">
</p>

<p align="center"><sub>The screenshots of the settings, of the Power sheet and of the home without its theme are taken with Steam in French; NovaHome is fully available in English.</sub></p>

---

## Contents

- [Overview](#overview)
- [Compatibility](#compatibility)
- [Installation](#installation)
- [Features](#features)
- [Controller](#controller)
- [Settings](#settings)
- [With or without other plugins](#with-or-without-other-plugins)
- [Privacy and network](#privacy-and-network)
- [Troubleshooting](#troubleshooting)
- [Building from source](#building-from-source)
- [License](#license)

## Overview

NovaHome is a [Decky Loader](https://decky.xyz/) plugin that replaces the home screen of Steam’s Game Mode. It is designed for a living-room console driven with a controller and read from the sofa, on a TV:

- the selected game supplies the backdrop and its tint (a console game shows its sharp cover over a wash of its color); its logo, its state and two useful facts sit above the covers; a game launched during a plugin’s trial is never put forward;
- recently played games and, one page down, a “Discover” row (or a Steam collection of your choice) and named shortcuts to the useful places of the console;
- a full-screen Friends page and chat page, with voice calls, Matrix as an option, and Discord, through its official site or the Steamcord plugin;
- a rest screen, a clear Power sheet and built-in updates.

NovaHome follows Steam’s language: French when Steam is in French, English for any other language.

NovaHome belongs to a family of plugins, with a theme, that gives Steam’s Game Mode the feel of a living-room console. That is why its screens are called “Console home screen” and “Game sky”. It also works on its own, without the theme or the other plugins.

## Compatibility

| | |
|---|---|
| **Steam** | Game Mode (Big Picture), current client as well as the previous one. |
| **Decky Loader** | 3.x and 4.x. |
| **Systems** | SteamOS and distributions that start Steam in Game Mode (CachyOS, Bazzite…). |
| **Screens** | 1080p, 1280 × 800 (Steam Deck) and 720p; the layout follows the screen’s height. |
| **Input** | Controller (Xbox, Steam Deck…), with keyboard and touch as a complement. |

One home at a time: first turn off or remove any other plugin that replaces Steam’s home.

## Installation

NovaHome is not distributed through Decky’s store. It is installed from the archive published with each version on the [**Releases**](https://github.com/GaetRekt/NovaHome/releases) page of the repository <https://github.com/GaetRekt/NovaHome>: the file `NovaHome-vX.Y.Z-decky.zip`, with its SHA-256 checksum.

**From the archive’s address** (simplest)

1. In Decky, open **Settings › General** and turn on **Developer mode**.
2. In **Settings › Developer**, choose **Install plugin from URL**.
3. Paste the address of the latest `NovaHome-vX.Y.Z-decky.zip`, then confirm.

**From a ZIP file**

1. Copy `NovaHome-vX.Y.Z-decky.zip` to the console.
2. In Decky: **Settings › Developer › Install plugin from ZIP file**, then pick the file.

Once installed, NovaHome’s home replaces Steam’s. To get Steam’s home back without uninstalling: Quick access menu › **Home** › the “Console home screen” switch.

Later versions install from NovaHome itself (see [Updates](#updates)).

**Uninstalling**: from Decky’s plugin list; Steam’s own home comes back at once. What stays on the console: your display choices, the list of hidden games, the “Watching” list and the day’s game of “Because you played…” (Steam’s local storage) and, in Decky’s `settings` and `data` folders, a `NovaHome` subfolder: the Matrix session if you turned it on (its encryption keys are in the storage of Steam’s browser), the caches of Discover and of the news, the end of your sessions without Steam. To leave neither an account signed in nor a key, sign out of Matrix before uninstalling; these subfolders can then be deleted.

## Features

### The home screen

- **The selected game**: its artwork as the backdrop, its logo (or its name as text), then one state at most (running, installing, not installed) and two facts at most, the most useful first: friends playing it, where it comes from, estimated length, last session, time played, size. A gauge shows the achievements unlocked.
- **Recently played**: the main row, made of Steam’s list completed from your library, each game at the date you last played it; the game in focus opens into a wide card. How many games are featured can be set (3 to 6), and the size of the covers too (Normal or Large).
- **Ready to play**: a game that has just finished installing, from Steam or from GameDeck, comes first in the row with this badge until it is first played. It can be turned off in the panel (Games › Ready to play).
- **Back from a game**: the focus returns to the game you left and one line tells the session, from five minutes on (“Played for 1 h 12 min · 2 new achievements”).
- **Games without Steam**: “Played … ago” counts from the end of the session, and the time played includes the sessions during which their launcher had stopped Steam (PS5 games of *KytyPS5-Native*), read in the console’s journal.
- **Time to beat**: “6 h played, about 12 h to beat” under the game, when *HLTB for Deck* keeps the length HowLongToBeat gives on the console; no server is contacted.
- **One page down**: at rest, the home shows only the game in focus and the games you played last; a word and an arrow say what lies below. ▼ slides the page: the Discover game in focus, with its price and what X does, its whole row, what’s new, then the shortcuts. ▲, B or LB bring you back to the game you left. The row is “Discover” (default), a Steam collection (Favorites or one of your own) or none; it can also stay under the games (“Row display: Always visible”).
- **Named shortcuts**: Library, Discover, Steam Store, and the places other installed plugins bring (catalog, consoles, play together, videos, captures…). A plugin’s or Steam’s page can be added: Quick access menu › Home › **Add an app**.
- **Top right**: Search, Friends (with the number of friends in game, which can be turned off), Downloads (a ring shows the progress), Settings, Quick access, Switch profile (only when several accounts are remembered) and Power.
- **Games outside Steam**: a shortcut says where it comes from (“Epic · Heroic”, “GOG · Heroic”, “Lutris”…). A shortcut whose program no longer exists leaves the home without being removed from Steam; a game on a drive that is only unplugged keeps its tile.
- **Console games**: a game added by a ROM manager shows its console. Without art in Steam, NovaHome looks for its cover, then a title screen; failing that, a plain card shows the console’s name and the title.
- **Installs**: a bar and a percentage at the foot of the tile of a game being installed or updated.
- **Hide from Home**: from a game’s ≡ menu; the game stays in the library. **Show everything again** in the quick access menu.
- **Options**, off by default: “Weather on the home”, “What’s new on the home” (games’ news and RSS feeds), the “On this day” tab, “Trailer in the background” and “Slow drift of the art”.

<p align="center">
  <img src="../media/en/home-discover.jpg" width="860" alt="The home’s lower page: the Discover row with a game in focus, its picture and its Steam price above, then the named shortcuts">
</p>

### Discover

One place to find a game, whatever its source, opened from the home or from the Steam button’s menu:

- the **Steam Store** (the week’s top-selling games, numbered, new releases, games to come with their date, deals, search; add-ons on a shelf of their own);
- the sources other plugins register on the console (a game catalog, console games, Epic, GOG and Amazon libraries);
- as an option, the **free games** found by *Free Loader*, with their end date.

Sections: **Tonight** (your installed games, each with a reason to come back, those that fit in one evening, a game drawn at random; X plays it, Y marks it finished), **Featured** (a showcase in a fixed order: Picked for now, On sale, Top sellers this week, Free to play, New releases, Coming soon, In the Catalogue, Consoles, then “Because you played…”; the selection only offers what can be had now, games to come keep their own row; nothing you already own, except in the week’s top sellers, kept whole), **Search**, **PC games**, **Genres** (twelve genres, “Couch multiplayer” and “Online co-op”; each opens a whole page, with the Steam Store’s games and those of the Catalogue and the consoles the page knows), **Consoles** (one shelf per console), **Owned** (one shelf per store: Steam Store, Epic, GOG, Amazon, EA) and **Options**. A section opens on its first shelf **whole**, titles included, and ▼ brings the next one to the same place; right of its title, a quiet mark (“3 / 8”) says where you are. “Featured” opens on three large, wide tiles. Every row ends with **“See all”** and the real number of games in its category: the category’s page shows them all, two rows at a time, with three buttons, Sort (price, discount, date, reviews), Where (PC, consoles, your games) and Price (free, under €10, on sale). A game without a price goes to the end of the sort, it never disappears. Under every cover, everywhere, the same grey line: the platform and the year (“PC · 2019”, “Super NES · 1993”), then apart, at its end, what decides: the price, the discount, “Free to play”, “✓ Installed”, “Owned”, the day of a game to come or how far an install is. Never a size under a cover: the scene and the game’s page say it. Nothing sits on the picture.

**With a controller**: LB and RB change section and put the focus on a game (the one left in that section, else the first); LT and RT go to the top and bottom rows, in the same column; ≡ on a game, in a row or on its page, opens **its menu**: add it to “Watching” or take it out, hide it, go to a row (the list opens on the one you are on), open the Store options, from which B gives the page back on the same cell. A hidden game leaves the rows and the search at once. Discover never opens again on Options. At the top of the page, a scene follows the focus: the game’s picture up to the edge of the screen, its logo, its reviews and genres, a sentence or two, then the purchase line — X’s button and one or two offers, with their price in your country’s Steam store, the former price and the end of the discount. For a game of the catalog or a console game without a Steam page, the facts are its source’s (date, studio, genres, critics’ score); for a game of your other stores, the Steam Store’s when the same title is there. These facts are asked in batches, once per shelf, never during a game, and kept 6 hours; only the public data of the rows is written on the console, never a search nor a game you own. A game of the catalog being installed says how far under its cover (“Installing 40%”). Adult content is left out by default.

**What is shown stays shown**: a shelf keeps its games while a source is read again, and a source that fails or stays silent never takes them away. After a network cut, the shelves, the prices and the pictures come back by themselves; “Try again” asks at once. Opened during a game before it was ever loaded, the page says so and loads when the game ends.

**One game, one page** — the one the console’s plugins share, the same as the Catalog’s: LB and RB do nothing there, B closes it and gives the tile back, Y opens the “Steam Store page”. The same game seen by several sources makes a single tile: its ids (Steam, IGDB, SteamGridDB) join it, else its title and the year of its first release, read the same way from every source (“NINJA GAIDEN Σ” is “Ninja Gaiden Sigma”). Two different editions (“Definitive”, “Remastered”…), an old game and its remake stay two games; when it is not certain, both tiles stay. A game sold on Steam goes everywhere by the name Steam gives it, and the year added to tell apart two games of one name is that of the first release, never the day it went on sale. A game on sale that you own in another store says “Owned”. A console game’s PC port (the catalog’s “PC port”) and the console’s own game make one tile, whose game details offer both, under “PC port” and “With an emulator”. The first screen of its page says what matters: the scene, four cells, four captures. The cells are first the ways to get the game, the recommended one at the head (“Install · 32 to 69 GB” from the Catalog, “View on Steam · €38.99”, “Get” in Consoles, “View in library” for a game you own), then facts that are sure: your progress, the player reviews, the controller and how the game runs here. Past four, the others are in “Other sources”. Further down: the whole description, the release date, the developer and publisher, the critics, the game modes, the age rating, the languages, the add-ons, the friends who own the game (as the Catalog’s page shows them) and, for a game of yours, your play time and achievements. A on a capture enlarges it. An old Steam number a source keeps for a game Steam now sells under another one never makes a second tile. **The same facts as GameDeck’s Catalog**, by one shared rule: the critics’ score is Metacritic’s from the Steam Store, else IGDB’s critics; the player reviews take Steam’s label (“Very positive”); the genres, the date, the developer and the publisher are the Steam Store’s, each company named once; the description is Steam’s short description, without its sentences in capitals; the modes, the controller and the languages (with subtitles) are the Steam Store’s. The texts go through one module, the same file in NovaHome and in GameDeck. A sheet says the same whatever door opened it (“Featured”, a shelf, “Search”): when it opens, every source is asked for the game’s title. The **preferred source** (Store options) comes first among the ways to get a game, on the tile, in the scene and on its page, and becomes what X does; a game you already have always offers your own copy first. A game free on Steam offers “Get” first, unless you prefer the Catalog. A Steam promotion shows under the cover and in the scene, even when the Catalog comes first; in the scene, beside another offer, it keeps its struck-through former price and its end date as long as the line holds them (the date goes first, the price never). Without one, the full price stays in the scene and on the game’s page. If a source has not answered yet when the page opens, the page asks again and fills in when it comes (screenshots, size), below the focus, nothing above it moving. A game being downloaded or updated says so first, and keeps “Play” second while it still starts.

**Console games** have their sheet: year, number of players, game modes, versions, and “Play” for a game installed by Consoles; when the PC version of the same game is known, the page takes its description, genres and screenshots, never its price; with no PC version, it takes the words and screenshots of the same game on another console (same IGDB id), in Steam’s language. A game with only a cover shows it beside the cells, then other games of the same console; a game without any picture shows its card and the other games of its series. In “Consoles”, the scene shows a capture of the game. Add-ons have one form: their name, their discount, their price.

Steam’s texts get proper typography (curly apostrophes and quotation marks; in French, an English title case brought back to sentence case); a title that carries its year is dated that year; a section’s title stays in view when you move back up to its first line.

**Store options** chooses the places shown (Steam Store, Catalog, Consoles, Stores), prices and deals, adult games, the preferred source and whether Discover is in the Steam menu; the list of hidden games shows them again one by one or all together. The page also opens from NovaHome’s settings and the Quick access menu.

**Watching** keeps the games you want an eye on, 200 at most. The list has its row at the head of “Featured” and at the end of “Owned”, with the price of the moment; it says “On sale since you added it” when a deal makes the game cheaper than on the day you added it, and “Added to the Catalogue” when it comes there. Never a notification; nothing is sent, nor written in your Steam account.

**Search** shows two whole rows per page: ▼ and ▲ turn the page at its edges, LT and RT from anywhere; a button narrows the results to PC, Consoles or Playable now. A genre typed (“racing”, “co-op”, “free”) puts its page before the results, and genres are offered under the empty field. It keeps your last five searches while Steam runs (never written anywhere). A slower source never holds the page: one line says it is still being searched, its games join when it answers, and one that did not answer is asked again by itself. The exact title comes first, then the known games of the series, wherever the word stands in their name (“mario” gives “Super Mario Bros. 3” too), each with its cover, the most widespread first for Consoles; hacks and demos stand behind, what nobody recognized and has no picture waits under “See N more files”, and the add-ons of other games are left out. The order depends on what each source answers; **Options › Technical details** gives the store’s country, how fresh the Steam Store’s data is and a “Refresh the stores” button.

**Nothing installs from Discover**: an offer opens its source’s own install question (version, storage, confirmation), the game’s page in Steam’s library (its Install button) for a game you own, or the source’s page. B there brings you back to the same cell of the page.

<p align="center">
  <img src="../media/en/discover.jpg" width="860" alt="Discover’s “Featured” section: the scene of the game in focus, then the row of games free on Steam, with their platform and year">
</p>

<p align="center">
  <img src="../media/en/discover-genres.jpg" width="860" alt="A genre opened in Discover: the grid of platformers, with the Sort, Where and Price buttons">
</p>

<p align="center">
  <img src="../media/en/discover-sheet.jpg" width="860" alt="A game’s page in Discover: its Steam price, player reviews, controller support, game modes, four captures and “About the game”">
</p>

### Rest screen “Game sky”

After a few minutes without a press on the home (3 by default; 2, 5, 10 or never), your games become a sky: one star per game, placed by the date of its last session and the time spent, the nearest joined into small constellations. Every 40 seconds a star lights up and its game’s artwork passes behind the time; nothing moves in between. The first press wakes the home without starting anything, with the focus on the game you left. Never during a game, a call, a video or in the 15 minutes an invitation to play waits. A call or a new invitation to play from DeckLink wakes the home by itself.

<p align="center">
  <img src="../media/en/rest.jpg" width="760" alt="Game sky: recent games as stars, the latest lit with its title, the time in large figures at the bottom left">
</p>

### Friends and chat

- **Friends page**, full screen: In game, Online, Away, Offline. Depending on what Steam allows at that moment: join the game, send a message, invite, Remote Play Together.
- **Chat**, full screen: recent conversations, message bubbles, four quick replies and a text field with Steam’s keyboard.
- **Voice calls**: call, answer, mute, set the volume, hang up. A small bubble can show the call over a game, without taking the controller.
- **Matrix** (option): your private Matrix conversations on the same page, end-to-end encrypted, with calls. Sign in with a QR code or a password, on the server of your choice. Matrix only loads when turned on and pauses during a game (configurable).
- **Discord**: the “Discord” button of the Friends page opens Discord’s official site in a page of the console, driven with the controller. The first time, scan the code on the screen with the Discord app on your phone; the sign-in is kept. The D-pad moves in a list, LB and RB go from one section to the next (servers, conversations, messages), LT and RT to the item beside, A opens, X searches, Y opens the keyboard to write, the right stick scrolls, B closes a Discord window, then leaves the page. A call goes on when you leave the page, during a game too: the quick access menu › Home then shows a Discord card (mute or unmute the console’s microphone, open, close), and the home a pill. Discord stays open, about 570 MB, until “Close Discord”; a setting closes it as soon as you leave the page, unless the microphone is in use (Home and friends › Discord). NovaHome reads nothing of Discord, no message, no friend, no account: a call is recognized by the microphone Steam’s browser records. **To speak in a call**, install the [Steamcord](https://github.com/Necrosiak/Steamcord) plugin: Steam’s browser refuses the microphone to websites, Steamcord does not. The “Discord” button then opens it instead of the site; the pill and the card show its call. Steamcord is another author’s work and uses Vesktop, a modified Discord client that Discord’s terms do not allow.
- **Invitations to play** (with DeckLink): an invitation waiting shows at the top of the home, in a “Rooms” pill. While it waits, the rest screen does not come; a new invitation wakes it as a call does. The focus goes to the pill when the home opens (at the end of ConsoleDeck’s Rest, for instance) or when the invitation arrives while nobody is moving around, never in the middle of a move; A opens DeckLink’s list of invitations to accept or decline it.

### Power

The Power button opens a sheet with three choices; each says what happens and how to come back:

- **Rest**: black screen and sound off, the console stays on; a controller button turns the screen back on (requires ConsoleDeck).
- **Turn off** and **Restart**, always after a confirmation. The confirmation first says what would be interrupted: the running game, an online game, a call, a download, another plugin’s transfer, a video.
- **More options** opens Steam’s power menu.

The sheet does not offer system sleep, which does not resume properly on some machines. It can be turned off in the quick access menu to get Steam’s menu back.

<p align="center">
  <img src="../media/power.jpg" width="520" alt="The Power sheet: Rest, Turn off, Restart, More options">
</p>

### Updates

NovaHome updates itself from this repository’s published releases; another Gitea or GitHub source can be chosen. Three modes: **Manual**, **Notify** (checks every six hours at most) and **Install when idle**. As NovaHome is installed by Decky Loader, the last mode only lets you know. The archive must match the SHA-256 checksum published with it, otherwise it is refused; installation goes through Decky’s installer, which asks for confirmation. Nothing happens during a game. What changed in each version is in the [release notes](../CHANGELOG.en.md).

## Controller

**On a game tile**

| Button | Action |
|---|---|
| A | Open the game’s page |
| X | Play, or resume the running game |
| ≡ | Game options: Play, Quit game, Game page, Favorites, Hide from Home, Properties; in the Discover row: add it to “Watching”, hide it, open Discover |
| Y | Stop the video playing (MediaDeck) |
| ▲ / ▼ | Round buttons / the page below: row, what’s new, shortcuts |
| RB / LB | Shortcuts at the bottom / back to the games |

The **“A = Play”** option (Quick access menu › Home) gives a console’s behaviour: A starts the game, ≡ opens its page and X its options. Steam’s bottom bar always shows the buttons that apply.

**In Discover and on the home’s row of the same name**

| Button | Action |
|---|---|
| A | View the game (or play an installed one, with “A = Play”) |
| X | What the scene’s button says: Play, Install, Get, View on Steam |
| Y | Search; “Mark finished” in “Tonight” |
| ≡ | Game options (hide it, go to a row, Store options); in “Consoles”, go to a console |
| LT / RT | Top / bottom row; previous / next page of results and of a category |

**In NovaHome’s pages** (Friends, chat, settings, Discover)

| Button | Action |
|---|---|
| LB / RB | Previous / next section |
| A | Enter, choose |
| Y | Write (chat page) |
| B | Back to where the page was opened from |

## Settings

- **Quick access menu › Home**, in five groups: **General** (the home on or off, Appearance, rest screen, Friends), **Games** (how many, covers, recently played, “Ready to play”, the row under the games and how it shows, hidden games), **Discover** (in the Steam menu or not, preferred source, free games, prices and deals, adult games, places shown and hidden games), **Details and backdrop** (time to beat, friends in game, weather, what’s new, trailer…), **Buttons and shortcuts** (“A = Play”, apps, the Power sheet); then updates.
- **“Home and friends” page** (gear button on the Friends page): Calls (microphone, output, volumes, transmission mode), Call bubble, My status, Chats and notifications, Weather, What’s new, Discover, Matrix, Discord, Appearance, Updates, Technical details. The call, status and notification settings are Steam’s own, changed the way its own pages change them.

<p align="center">
  <img src="../media/settings.jpg" width="760" alt="The Home and friends page: the sections on the left, the “What’s new on the home” section on the right under its page title: show what’s new, add an RSS or Atom feed">
</p>

### Appearance

Colors are options. By default, the **Waypoints** palette gives each place its own hue on a graphite background: amber at home, sky blue in Discover, soft green on the Friends and Chats pages, chalk in the settings. No halo, no glow: the focus is a flat fill or a crisp ring.

| Setting | Choices |
|---|---|
| Scope | Follow the console (the console’s other applications share the same setting) or settings for the home only |
| Palette | Waypoints, Lamplight, Chalk, Slate, Mint 2026, Custom; the preview follows the focus, A chooses, B goes back, Y shows the palette full screen |
| Colors of the places | Each place’s color, by name (Amber, Sky blue…): ◀ ▶ tries another and Y changes its intensity, as a preview; A keeps it, B gives back the one before, X resets it |
| Background | The palette’s own, Graphite, Brown, Bluish or Black (OLED screens) |
| Game colors | The home’s backdrop takes the hue of the game’s picture, bounded to stay readable |
| Text size | 100, 115 or 130% |
| Reduced motion | Nothing slides or grows under the focus |
| Density | Airy or Compact |

<p align="center">
  <img src="../media/appearance.jpg" width="760" alt="The Appearance section of the Home and friends page: the scope, the six palettes as cards, then each place’s color by name (French interface)">
</p>

## With or without other plugins

NovaHome works on its own, without a theme or another plugin: its colors come from the palette chosen in Appearance (Waypoints when nothing is chosen), set on its own pages, the same with or without a theme. It only takes Steam’s home route, hands it back as soon as it is turned off, removed or hits an error, and its styles only target its own elements. Tried with CSS Loader under Obsidian, Material You (light), Fonts (OpenDyslexic) and CapyMenu (Quick Access).

<p align="center">
  <img src="../media/home-plain.jpg" width="760" alt="The home without the BC250 Nova theme: the same design, the bottom legend is Steam’s own">
</p>

It makes use of what is installed, without depending on it:

| Plugin | Adds |
|---|---|
| [ConsoleDeck](https://github.com/GaetRekt/ConsoleDeck) | Rest, console settings, a shared notification queue, a shared updates page; its Appearance sets the whole console’s |
| [MediaDeck](https://github.com/GaetRekt/MediaDeck) | The video playing and “Resume” on the home; the rest screen stays away during playback |
| [GameDeck](https://github.com/GaetRekt/GameDeck) | The Catalog shortcut, its games and offers in Discover, the progress of its downloads and installs, its games’ achievements |
| [ROMDeck](https://github.com/GaetRekt/ROMDeck) | The Consoles shortcut, its offers in Discover, the console’s name and the cover of its games |
| SkullKey | The games of your other stores in Discover |
| [SplitDeck](https://github.com/GaetRekt/SplitDeck) | The “Play together” shortcut; the Power sheet warns of a session shared by several players |
| [DeckLink](https://github.com/GaetRekt/DeckLink) | Its contacts and invitations on the Friends page; an invitation to play waiting on the home (a “Rooms” pill, A opens it) |
| TabMaster | The Library shortcut opens the playable games tab |
| HLTB for Deck | Time to beat, read from its cache |
| Free Loader | Free games in Discover |
| Decky Mobile Mic | The “Phone mic” shortcut on the Friends page |
| [BC250 Nova](https://github.com/GaetRekt/BC250-Console), the theme | The same look in Steam’s own pages |

Without one of them, its part simply does not show. Without ConsoleDeck, notifications go through Decky and updates are set in NovaHome.

## Privacy and network

**What is stored**, on the console only:

- your display choices, the list of hidden games, the “Watching” list and the day’s game of “Because you played…” (Steam’s local storage);
- when your games without Steam were last left, and the minutes Steam did not count (Decky’s data folder);
- the state of a few games (ready to play, shortcut gone), in the same place;
- a cache of Discover (6 hours, public Steam Store data) and, when those options are on, a cache of the news (6 hours) and the last weather read;
- the updates’ source, mode and log (Decky’s settings folder);
- if you turn Matrix on, its session (Decky’s settings folder) and its encryption keys (storage of Steam’s browser); signing out of Matrix removes both.

Your friends’ names, avatars and messages stay in the page that shows them: nothing is written, logged or sent anywhere but to Steam. NovaHome never asks for nor keeps a Steam password.

**What goes out on the network.** Most of it comes from Steam, already in memory. NovaHome also contacts:

| When | Where | Why |
|---|---|---|
| Discover (page or row shown) | `store.steampowered.com`, `api.steampowered.com`, Steam’s image servers | Search, new releases, games to come, deals, top sellers, the games of a genre, pictures; only the region’s country is sent. When a picture does not load, a question without content to its server (and to Steam’s picture server) tells a missing picture from a network that is out |
| A console game without art | `raw.githubusercontent.com` | libretro covers and screens, homebrew title screens |
| Weather option | `api.open-meteo.com`, `geocoding-api.open-meteo.com` | Temperature, every 30 minutes at most; the town looked up by its name |
| What’s new option | `api.steampowered.com` and the feeds you add | Games’ news, every 6 hours at most |
| Trailer option | Steam’s servers | The video, as when Steam plays it |
| Matrix option | Your Matrix server | Messages and calls |
| Discord page, only once opened | `discord.com` and Discord’s services, through Steam’s browser | What Discord’s official site does |
| Updates | This repository, or the source you chose | Check for and download a version |

The plugin’s requests use HTTPS with verified certificates, to those hosts only, with capped size and time. The pictures of games offered by another plugin load from the HTTPS address that plugin gives, and avatars load from Steam. No request happens during a game, except Matrix if you choose to keep it connected and Discord if it was left open.

## Troubleshooting

| Symptom | What to do |
|---|---|
| Steam’s home shows instead of NovaHome | NovaHome hit an error and handed the home back to Steam; a notification says so. It tries again at the next start, or after turning it off and on in the quick access menu. |
| Two homes compete for the screen | Turn off the other home plugin. |
| “Rest” is missing | Rest is provided by ConsoleDeck; without it, the sheet offers Turn off and Restart. |
| No microphone in a call | Home and friends › Calls says so; a USB headset with a microphone is enough. |
| Discover only shows known games | The console is offline; the page says so, and completes itself once the network is back. |
| A new version does not start | The updates panel offers to go back to the previous version. |
| Understanding a behaviour with Steam | Home and friends › Technical details shows the Steam client detected and what NovaHome found in it. |

The plugin’s messages are in Decky’s logs (`~/homebrew/logs/NovaHome/`).

## Building from source

Requirements: Node.js 22 or later and [pnpm](https://pnpm.io/) 9.

```bash
pnpm install --frozen-lockfile
pnpm run typecheck   # strict TypeScript check
pnpm run build       # produces dist/index.js and dist/matrix.js
```

To install by hand, copy `plugin.json`, `package.json`, `main.py`, `py_modules/`, `dist/` and `LICENSE` into a `NovaHome/` folder of Decky’s plugins directory (`~/homebrew/plugins/`), then reload Decky.

Source layout:

| Path | Contents |
|---|---|
| `src/` | Interface (TypeScript, React): home, Discover, Friends, chat, settings |
| `src/matrix/` | Matrix client, built separately and loaded only when turned on |
| `src/ui/` | Shared components of the console design |
| `main.py`, `py_modules/novahome/` | Python side run by Decky: weather, news, Steam Store, updates, Matrix session |

## License

[MIT](../LICENSE). Third-party components and their licenses are in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). Names and trademarks mentioned (Steam, Decky, Matrix…) belong to their respective holders.
