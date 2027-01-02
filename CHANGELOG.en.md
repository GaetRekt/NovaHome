# Release notes

[Français](CHANGELOG.md) · **English**

Published versions and their archives are on the repository’s **Releases** page. Older versions are grouped by series.

## 0.56.3

- **SteamGridDB**: the console’s home screen also shows when SteamGridDB changes the covers of Steam’s home (square covers, or the first picture in the same format). Before, an error page could take its place. Those settings count again as soon as the console’s home screen is turned off.
- **Light themes**: with a CSS Loader theme that has a light background, the power sheet, the news, the profile switch and the confirmation questions stay readable. Their colors darken to suit the theme’s background; on a dark one, nothing changes.
- **A game’s details**: the picture is there as soon as they open, even when the console is busy. It could be missing for a moment.
- **Quick Access menu**: the focused row stays readable with a theme that changes the menu’s colors.
- **Deals**: with larger text, the end date is shortened (“until Jan 12”) instead of being cut.

## 0.56.2

- **Play together**: in French, its name is now “Jeu à plusieurs” instead of “Jeu à deux”, because SplitDeck brings together two to four players on a split screen. Before turning off or pausing, the Power sheet warns for every player.
- **The home’s shortcuts**: with nine of them, the last one stays whole. Long names go on two lines instead of pushing it off the screen.
- **SplitDeck’s shortcut**: the home knows it under its new name as under the former ones. It does not mix with your games.

## 0.56.1

- **A direction held along a row of Discover**: the row follows the selected game. Before, it stayed where it was until you let go of the D-pad, and the selected game left the screen with its frame. The same goes from one row to the next with ▼ or ▲ held.
- **Recently played**: the home’s row no longer shows one or two games when Steam’s list runs short. Your library completes it, each game at the date you last played it, without those no longer installed or whose files are gone. A game launched to try out a plugin no longer comes up there.
- **Opening a game’s page**: the game’s picture stays on screen, without the black instant that came before it.
- **Description in English**: when Steam has no French text for a game, a console in French shows the English one, marked “En anglais”, instead of an empty space.
- **Repository page**: new screenshots, in French and in English.

## 0.56.0

- **New names**: the home is now called “Console home screen” and its rest screen “Game sky”. Your hidden games, your “Watching” list and the home’s settings stay. Only the look the plugins share (palette, text size, motion) is stored in a new place: if it goes back to the original colors after the update, choose it once more in Settings › Appearance.
- **Search no longer waits for the slowest store**: the page shows the games found, one line says “Still searching the consoles”, and their games join without moving the one you are looking at. A store that did not answer is asked again by itself. Before, it was given up after a few seconds.
- **Search field**: it wears the same focus ring as the covers, easy to see from the couch.
- **“Platform · Year” under every cover**, “Tonight” included: the year no longer goes away beside a price, except with very large text, and a game has the same year on every page. A console game names its console (“PSP · 2006”) instead of “PC”. When room is short, “Update” becomes an icon and the time played gets shorter (“72h”).
- **Featured**: when the Catalog is late, the page opens on games among Steam’s top sellers, no longer on unknown new releases. A row shows only one number of games, the one its “See all” gives.
- **▼ from row to row**: the row always lands at its place. On a very busy console the scroll could end one row too far and stay there until the next press.
- **≡ on a game of the home’s Discover row** opens that game’s menu: add it to “Watching” or hide it. Once hidden it leaves the row at once and the focus goes to the next game.
- **A game’s sheet**: a fact is no longer said twice there. Its words are no longer cut when the cover comes after them.
- **Settings**: the notifications of friends and chats have real switches. In the left column, the title stays whole at the top and only the lines scroll.
- **Matrix**: old messages are no longer announced at every start, and the notification of an encrypted message shows its text. Those received while the console was off show in the unread count. Signing out also removes the encryption keys from the console. A phone sign-in code that was cancelled can no longer serve the next one.
- **Discord with Steamcord**: the microphone is only looked at when Steamcord has opened Discord, no longer every ten seconds all the time, games included.
- **Updates**: a version you left with “Back to the previous version” no longer installs itself again. A power cut during an installation can no longer leave empty files.
- **Stopping the plugin**: when it is updated, turned off or uninstalled, NovaHome puts everything away and stops at once, instead of sometimes being cut off after five seconds.
- **SplitDeck**: its “Two-player game” shortcut no longer shows among the home’s games.

## 0.55.2

- **“Played … ago” says when you left the game**, for games without Steam too: Steam only keeps the time of their launch. A long session that had just ended read “Played 1 hour ago”.
- **The whole time played when a launcher stops Steam**: PS5 games launched by KytyPS5-Native run without Steam, which then counted nothing. Once Steam is back, NovaHome reads the start and the end of the session in the console’s journal and adds the minutes Steam did not see, never those it counted. Nothing runs during the game and nothing is written in Steam. After a power cut, the session ends at the last trace the console kept.
- Both values are the same everywhere: the home, “Recently played”, a game’s sheet, “Tonight”, “Because you played…”, the games of the day and the sky. A session launched to try a plugin does not count.

## 0.55.1

- **“Because you played…”** names the same game all day. It could change from one opening of Discover to the next, because the games close to it were not all known yet. The row now waits for the lists of its genres (two at most, the same as in Genres, kept six hours, never asked for during a game), then keeps its choice until midnight, even after Steam restarts.
- **The page of a game you watch, in larger text**: “On sale since you added it” and “Added to the Catalogue” stay on the screen. They take the place of “On your Watching list”, which the bookmark already says.

## 0.55.0

- **Genres**: a new section of Discover, between PC games and Consoles. Twelve genres (Action, Adventure, Role-playing, Strategy, Racing, Sports, Platformers, Shooters, Fighting, Puzzle, Horror, Simulation) and two ways to play together (Couch multiplayer, Online co-op), all on one screen. Each cell opens its page, with the same Sort, Where and Price buttons as “See all”: up to 70 games of the Steam Store, and those of the Catalogue and the consoles the page already knows. B comes back to the same cell.
- **“Because you played…”**: the last row of Featured offers games close to the one you played most in the last thirty days. It is made of what the page already knows, and shows from four games on.
- **Watching**: ≡ on a game or on its page adds it to your list or takes it out (200 games at most). The list opens Featured and closes Owned, and the game’s page says “On your Watching list”. A game a deal has made cheaper says “On sale since you added it”; a game that came to the Catalogue since says “Added to the Catalogue”. The list stays on the console: nothing is sent, nor written in your Steam account.
- **Search**: “racing”, “racing games”, “co-op” or “free” put the matching page before the results; under the empty field, genres follow the recent searches.
- **On sale** shows Steam’s real list (up to 48 games, from −20%), instead of the few that were not already among the top sellers.
- **Messages**: “Game hidden”, “Added to Watching”… stand on the row’s own title line and no longer cover anything.
- **Theme changed while Discover is open**: the lines under the covers are no longer cut until the page is opened again. The scene says Steam’s deal beside the Catalogue as soon as the page is opened again.
- **“Yesterday”** and the days before it follow the calendar, and the title “Discover” stays in one word at 1920 × 1080.

## 0.54.0

- **“See all”**: every row of Discover ends with a “See all” tile and the real number of games in its category (“135 games”). It opens the whole category, two rows per page, LT and RT to turn the pages. Three buttons at the top: **Sort** (Relevance, Price, Discount, Release date, Reviews), **Where** (PC, Consoles, Installed or owned) and **Price** (Free, Under €10, On sale). A button that would change nothing is not shown; a game without a price goes last, it never disappears. The choices stay while Steam runs. B comes back to the same tile.
- **Search**: a button narrows the results to PC, Consoles or Playable now.
- **Featured** opens on three large, wide tiles: two games of the Catalogue, then one of the moment on Steam. A game without a wide picture keeps its whole cover, on a ground of its own color. On sale, Free to play and Coming soon keep their row from three games on.
- **The scene of a game without a wide picture** no longer leaves a small screenshot adrift in the dark: the screenshot or the cover takes the height of the scene, on a dark tint of its own that goes to the screen’s edge. A deal keeps its end date beside the Catalogue (“Steam · until Jan 4”).
- **Game options**: ≡ on a cover or a game’s page opens that game’s menu: hide it, go to a row, open the Store options. A hidden game leaves every row and the search at once, and the focus goes to the game beside it.
- **Store options**: the page has a title and sections. Places shown (Steam Store, Catalog, Consoles, Stores, one switch each), Prices and deals, Show adult games, Preferred source, Hidden games (Show again, Show all again), Access. It also opens from NovaHome’s settings and the Quick access menu.
- **Under the covers**: a game to come says its year as the others do (“PC · 2027”) and its day apart (“Feb 23”); a game released on several consoles says “Consoles · 1998” when room is short; in the search, a console name too long (“Game Boy Color”) no longer takes the year from every game of the page, and without a theme the year holds beside a price.
- **A console game’s page**: its year and “Single-player” are no longer said twice. The same focus ring everywhere: covers, offers and buttons.
- **Scrolling**: after ▼, a row stands at its exact place even when the console is busy.

## 0.53.0

- **Discover › Featured** becomes a showcase, in a fixed order and with short titles: Picked for now, On sale, Top sellers this week, Free to play, New releases, Coming soon, In the Catalogue, Consoles. Steam’s free games have their own row. The selection only offers what can be had now: games to come and deals stay whole in their own rows. The Catalogue holds in one row, and “Consoles” mixes the consoles one after another instead of drawing one at random. “on Steam” is said in grey after the number of games, never in the title.
- **Under every cover**, everywhere (rows, search, the home’s row), the same grey line: the platform and the year (“PC · 2019”, “Super NES · 1993”). At its end, apart: the price or the deal, “Free to play”, “✓ Installed”, “Owned”, the day of a game to come, how far an install is, “Catalogue” for a game the Catalogue installs first. Never a size under a cover again: the scene and the game’s page say it. A whole row keeps the same form of line, and Steam’s chart is read under every cover of the row or under none.
- **The controller never loses the player**: LB and RB change section with the focus on a game (the one left in that section, else the first; the field in Search), no longer in the left column. ≡ “Go to a row” works in every section of three rows or more and opens on the current row. A “3 / 8” mark says where you are. LT and RT go to the top and bottom rows, in the same column; in the search they turn the page keeping the column, and after Enter the first result takes the focus.
- **A game’s page**: ≡ opens the Options, and B gives back the same page on the same cell. Discover no longer opens again on Options. The games of the row under a page no longer offer “Search” or “Go to a row”, which acted on the page hidden under it.
- **A complete page**: when a row asked a source about a game and got no answer, the page opened next asks again at once and fills in when it comes (size, screenshots, studio). Screenshots that come late fade in, below the focus. A fade under Steam’s bar keeps a line from showing cut in two when the page scrolls.
- **A deal said whole** in the scene, even beside another offer: the struck-through former price and the end date as long as the line holds them; the date goes first, then the former price moves above the price, as on Steam. The final price never goes.
- **Texts**: Steam’s description keeps its sentences apart; console cells no longer repeat “In Consoles”; game modes are no longer said twice on the page; a console game’s screenshot is as tall as the cover, with sharp pixels.

## 0.52.7

- **Home and friends › Settings**: every section has the same page title, at the same size and height, without an icon (the icon stays in the left column). Calls, Weather, What’s new, Matrix, Discord… only had a small title above their card, Appearance and Updates a large one.
- **Discover**: a game and its sequel sold together and named by their numbers (“Super Mario Galaxy 1+2”) are the same game as the full name (“Super Mario Galaxy + Super Mario Galaxy 2”): one tile in the search instead of two side by side.

## 0.52.6

- **Home and friends › Settings**: the left column scrolls as the page does. The line in focus stays above the “Sections · A · B” legend, down to the last one; going back up, the first line brings the page's title back.

## 0.52.5

- **Home, lower page**: the “What’s new” tab no longer reads as a heading over the shortcuts. It is drawn as a button, with a background, an edge and an arrow that says it opens, lined up with the shortcuts and set further apart from them.
- **Home, row “Always visible”**: the row under the games no longer cuts its last tile at the screen’s edge. The tiles between the margins are whole; the next one waits, faded, in the margin.

## 0.52.4

- **Plugin shutdown**: NovaHome stops in an instant again on an update, a Decky restart or when the console shuts down. 0.52.3 waited until Decky forced it to stop, five seconds later, at the risk of not giving the console’s microphone back or not saving Discover’s latest data. Discover’s data and the microphone now come first.

## 0.52.3

- **Home**: the shortcut SplitDeck makes for its sessions no longer shows as a game in “Recently played”, even when SplitDeck loads after NovaHome or the plugins’ pages are left out of the apps row. A SplitDeck session in progress stays in the row, to be resumed.
- **Smoothness**: leaving the Discord page and the end of a call no longer block NovaHome’s other actions while they wait on the system.

## 0.52.2

- **Home**: the “Ready to play” badge is no longer cut into “Ready to pl…” on a small cover, which now says “Ready”; the open cover still says “Ready to play”.
- **Updates** (quick access menu): “Up to date” is no longer said twice after a check; the version stays below it.
- **English**: “For purchase” for a game sold on the Steam Store, American spelling (“color”, “gray”) and a clearer line under a color preview.

## 0.52.1

- **Discover**: a console game that gives no date joins the one game of the same name and edition that the other consoles date. Super Mario Galaxy now has a single tile in search: the Catalog’s, with its cover, and its game details offer the Wii, Wii U and Switch versions. A name two different games share, or a version with its own date, stays separate.
- **English**: several lines reworded in natural English: the controls help, the “Hidden from Home” notice, the home’s settings, Rest, a friend’s last seen time, What’s new, the Discord card, the stores’ waiting line during a game, the best-seller rank, the updates’ “Advanced” button.

## 0.52.0

- **Game sky** (rest screen): under the Sky, the home no longer reads anything for itself (games not installed, installs, friends, achievements, clock) and is no longer redrawn; everything is read again at once on waking. A call or an invitation still wakes the Sky.
- **The right time**: the home’s clock changes on the minute, also when the home is shown over a game in progress. A new minute redraws only the clock.
- **Matrix**: syncs, presence and read receipts no longer redraw the home; only a call’s badge follows. The Friends page gathers Matrix events as it does Steam’s.
- **Discover**: the genres and score of the games you move across are asked of Steam together; the tile you stop on no longer waits for the others.
- **Updates** (quick access menu): “Check now” keeps the focus while it checks; a second press is ignored while it runs. The certificates are no longer read again for every request.

## 0.51.0

- **Game sky** (rest screen): after a long rest, a press gives the focus and the artwork back to the game you left, even when the Sky stayed on far longer than the chosen delay.
- **Matrix notifications**: A on a notification opens its conversation, even when the chat page has not been opened since startup.
- **Discover › Featured**: when Steam answers only half, the Top sellers and Specials shelves already shown stay, and the page asks again a little later instead of keeping an incomplete page for six hours.
- **Game pages**: a page whose add-ons or genres Steam did not give is asked again a minute later instead of six hours.
- **Home’s lower page**: the line of the game in focus follows its state (“Resume” as soon as it is launched, “Not installed” as soon as it is uninstalled).
- **GameDeck Catalogue games**: past 64 games, a game that is not installed is no longer shown as installed.
- **Lighter**: the game’s hue is no longer worked out while “Game colours” is off; the dock no longer looks for plugins every 2 s each time the home comes back; Discover’s last facts are saved when the plugin stops.

## 0.50.0

- **Ready to play**: a game that has just finished installing, from Steam or from GameDeck when it is there, comes first on the home’s strip with a “Ready to play” badge until it is first played or uninstalled. The badge stays after Steam restarts. An update does not count. It can be turned off in the panel (Games › Ready to play); it is on by default.

## 0.49.1

- **“Owned” only for a game your library holds**: a demo, a tool or a store page you once saw no longer hides the game’s price or its discount.
- **Discord without Steamcord**: while Discord’s site shows, MediaDeck’s mini-player steps aside (the sound goes on) and comes back when you leave the page or a Steam window comes over it.

## 0.49.0

- **Discord with the microphone**: when the Steamcord plugin is installed, every “Discord” button of the home opens it instead of the site. You hear the others and they hear you, during a game too.
- **The call in progress shows everywhere**: a pill on the home, a reminder on the other pages and a card in the quick access menu › Home, with the microphone to mute or unmute. A microphone muted from here is given back when the call ends.
- Without Steamcord, the button still opens Discord’s official site.

## 0.48.0

- **Discord on the console**: the “Discord” button of the Friends page opens Discord’s official site in a page of the home, driven with the controller: the D-pad moves, LB and RB go from one section to the next, A opens, X searches, Y writes, the right stick scrolls, B closes, then goes back. The first time, scan the code with your phone.
- **The call goes on during a game**: Discord stays open when you leave its page. The quick access menu › Home lets you open it, mute the console’s microphone and close it. Current limit: Steam’s browser refuses the microphone to websites; you hear the others, but they do not hear you.
- **Search**: the great console games have their real cover even when the Catalog has only a wide picture; under the covers of one series you read what tells each game apart (“Link’s Awakening”, “Ocarina of Time 3D”); “resident evil 1” opens on Resident Evil.
- **One name per console**: “NES” under the covers, on the pages and on the home.
- **Game pages**: the console a game was first released on is said only when it is sure; a page without a picture shows its series, expansions included.
- **Tonight** and the home: a dark logo is drawn brighter, its colors kept. Counter-Strike 2 says 2023.
- **Friends page**: the buttons at the top show their shape and their focus again.

## 0.47.0

- **Search finds the games people know**: “mario”, “zelda” or “pokemon” open on the great games of the series, wherever the word stands in their name. A game has one cover per search, and what nobody recognized waits under “See N more files”.
- **Free on Steam means “Get”**: X and the game’s page offer Steam first, unless you prefer the Catalog. Under a cover the Catalog installs, you read Steam’s discount, else the size, never the full price alone.
- **A game being downloaded or updated says so everywhere**; “Play” stays second while it still starts.
- **Discover is in the Steam menu**, with the Library and the Catalog; a setting takes it out.
- **Home**: a picture that is too white is dimmed, X shows on a game only, each shortcut says what it is for, and the video to resume gives its title when it is selected.
- **Time to beat**: “6 h played, about 12 h to beat”.
- **A console game’s page** shows a capture of the game, and “About the game” appears only when it says something more.
- **Options** in Discover: the last line is no longer hidden by the legend at the bottom.

## 0.46.2

- **One answer per game**: the cover, the scene, X and the game’s page offer the same way to have a game, in the same order as the Catalog. A game you already have offers your own copy first, never another one to install or to buy.
- **Promotions are always seen**: Steam’s discount and price stand under the cover and in the scene, even when the Catalog comes first.
- **Search finds the game you mean first**: “zelda”, “mario” or “god of war” open on the known games of the series; hacks, demos and games without a picture come after, add-ons of other games are gone. A game released again on several consoles has one cover.
- **Consoles**: the scene shows a capture of the game.
- **Fuller game pages**: the long description in “About this game”, never the same text twice; the captures of recent Steam games; a page without a picture shows the game’s card and the other games of its series, its name whole.
- **A logo too dark gives way to the name** (Counter-Strike 2, Portal), in Discover and on the home.
- **The home of a console game** shows its large picture and its logo when they exist, as “Tonight” does.
- **Discover stays in its place** when you come from the Catalog, and “Search” without a word says what to look for.

## 0.46.1

- **The home always opens on the games**: coming back with B from Discover, the Catalog, Consoles, the library or any other shortcut, you find the last game again, never the bottom of the page. A game’s page opened from the Discover row still brings you back to its cover.
- **No more black gap under the games**: whichever button brings the page down, the row is there.
- **Discover opens in its place**: the shelf of the game you had left is whole as soon as it opens, and the next one’s title no longer goes under the buttons.
- **Searching for a series**: its PC games come first, those without a picture last.
- **Quick access › Home › Controls** describes the current home’s controls.

## 0.46.0

- **Discover, a real store**: as soon as a section opens, before any press, the first shelf stands whole, covers and titles included, and the next shelf’s title shows below. ▼ brings the next shelf to exactly the same place. The first game has the focus when the store opens: its buttons answer at once.
- **What decides, under every cover**: the price and the discount, the size when the catalog gives it, “Installed”, “Owned”, “Free to play”, the release date or the console. Nothing sits on the pictures any more.
- **The scene at the top**: the picture runs to the edge of the screen, sharp; beside it, the description, the price, the former price, the end of the offer and a real button (“Install”, “Play”, “View on Steam”).
- **The same buttons everywhere**: A opens the game’s page, X does what the button says, Y opens the search (“Mark finished” in “Tonight”), ≡ the store’s options. “A = Play”, if you chose it, now works in Discover too. In “Consoles”, ≡ takes you to a console in two presses.
- **Complete game pages from the first screen**: the ways to get the game, with their price or size, the reviews, four captures, then “About this game”. The recommended source is the same on the tile and on the page. A console game without captures shows other games of the same console.
- **Search**: two whole rows per page; ▼ and ▲ turn the page at its edges, LT and RT from anywhere.
- **A calmer home**: at rest, the game in focus and the games you played last, nothing else. ▼ slides the page to “Discover” (or your collection), whole, then “What’s new” and the shortcuts; ▲, B or LB bring you back to the game you left. To keep the row in view at all times: Quick Access menu › Home › Games › “Row display”. “None” and a collection you chose are kept.
- **The top of the home**: the temperature joins the date, “Resume the video” fits on one line with the time left.
- **The home’s row** no longer proposes a game you already own in another store, and its tiles no longer change places while you browse them.
- **Sizes** are counted everywhere the way Steam counts them.
- **Offline**: one sentence, “Try again” and “View library”.

## 0.45.2

- **Every shelf comes**: when something kept animating the screen, Discover showed only its first three shelves, and the down arrow stopped there. The next ones now always arrive, one after the other, within a few seconds at most, and the shelf below is ready when you go down.
- **After a game**: a Discover page left open completes itself as soon as the game ends. Nothing loads while you play.
- **LB and RB**: a section you open is no longer drawn twice in a row.
- **One game, one tile**: a “Game of the Year” edition is now a single tile, whether a store writes it “GOTY” or “Game of the Year Edition” (Tomb Raider, owned on Epic and sold on Steam); and in “PC games”, a top seller no longer shows again on another shelf.

## 0.45.1

- **One game, one tile**: a game known to several sources shows only once in Discover, even when each names it its own way (“Metro 2033 Redux” on Epic, in the Catalog and on Steam; “NINJA GAIDEN Σ” and “Ninja Gaiden Sigma”). An old game and its remake always stay two games; when it is not certain, both tiles stay.
- **The right year**: the year beside a name is that of the first release, never the day it went on sale (“Resident Evil 2 (1998)”, not “(2026)”). The sheet gives both: “Released: 1998”, then “On Steam: Since April 2, 2026”.
- **The same name everywhere**: a game sold on Steam goes by the name Steam gives it, whatever you searched for and whichever shelf it comes from.
- **Console versions**: the sheet of a PC game finds its console versions even when they go by another name (“Hitman 3” for “HITMAN World of Assassination”) or came out years later.
- **Already yours**: a game on sale that you own in another store says “Owned”, and its sheet says where.
- **Tidier shelves**: the week’s top-selling games are numbered without gaps and no longer show again elsewhere in “Featured”, add-ons stay on their own shelf, and each genre has one name (“RPG” rather than “Role-playing”).
- **Fixes**: a logo that arrives late replaces the title without waiting for the next focus; a game whose first picture is missing gets its cover and its place back as soon as another source gives one; recent searches survive an update of the plugin.

## 0.45.0

- **Back from a game**: the focus returns to the game you just left, and one line sums up the session from five minutes on: “Played for 1 h 12 min · 2 new achievements”. An invitation to play still comes first.
- **“6 h of ≈ 12 h”**: when the console knows how long a game is (HowLongToBeat, kept by *HLTB for Deck*), the home and Discover say how far you are. “Time to beat” is now on; it can be turned off in the panel. No server is contacted.
- **A more useful “Tonight”**: “One evening is enough” counts what is left to play, a shelf gathers the games to “Finish in one evening”, “Pick at random” draws an installed game, and X marks a game as finished (it moves to “Finished”, where X takes the mark back).
- **Steam’s lists**: “This week’s top sellers” shows each game’s rank, “Coming soon to Steam” the release date when it is known.
- **RB and LB on the home**: RB goes to the shortcuts at the bottom, LB back to the game you left.
- **Your taste**: the size of the covers can be chosen (Normal or Large), the density set in Appearance applies to the home, and the panel is arranged in five groups: General, Games, Discover, Details and backdrop, Buttons and shortcuts.
- **A clearer store**: two games of the same name are told apart (“Resident Evil 2 (1998)” and “(2019)”), the scene names a single publisher, and a dark logo of one plain colour is drawn light instead of disappearing.
- **A faster return to the home**: the appearance is no longer read again while the home is drawn, but just after.
- **Fixes**: right from Discover’s menu no longer lands in the middle of the page; the outline of the first cover is no longer cut on the left.

## 0.44.0

- **Discover no longer empties**: a shelf keeps its games, and the focus stays where it is, while a source is read again. A source that is late, fails or stays silent no longer takes anything away; it is asked again by itself a little later.
- **When the network comes back**: after a cut, the shelves, prices, reviews and pictures come back by themselves: the first new attempts come after 15 seconds, one minute, then five minutes, instead of half an hour. “Try again” and “Ask the sources again” no longer wait. A game whose picture could not load during the cut is no longer left out until the next restart.
- **States kept up to date**: a game of the catalog being installed says how far on its tile (“40%”) instead of “Owned”. A game installed or removed changes state without waiting, and a game’s sheet follows its sources.
- **Discover opened during a game**: the page says “The stores load after the game” instead of “Offline”, then fills in when the game ends.
- **A lighter home**: when you return to the home, the latest games show first and the rest follows on the next frame. Moving between games no longer reads the settings again nor rewrites the date and time.
- **Fixes**: a very short title (“N++”) no longer blocks the lookup of prices and reviews of the games you own; the “console in use” state of a call always ends with NovaHome; the store’s cache can no longer be damaged by two writes at once; the action announced for A follows the preferred source as soon as it changes.

## 0.43.0

- **One game, one tile**: when a source keeps an old Steam number of a game Steam now sells under another one (Call of Duty: Black Ops 6), Discover no longer shows two tiles that disagree. Both join by title and year, under the number on sale. Never for two games of different years, nor for two numbers Steam sells both.
- **The same sections as the Catalog**: a Steam game’s sheet also shows “Friends who own this game”, in the same words as the Catalog’s sheet (who owns it, who is playing it now).
- **Modes of games off Steam**: IGDB’s modes go through one table, shared with the Catalog (“Single-player · Co-op” for Super Mario Galaxy, on both sides). “Multiplayer” is said only when nothing more precise is known.
- **Cleaner texts**: each company is named once, whatever its country (“IO Interactive”, no longer “IO Interactive, IO Interactive A/S”). An English text written all in capitals comes back to sentence case as a whole. Place names keep their capital (“Une épopée de Rome à Paris”). A French sentence in title case is corrected to its end.
- **No raw number**: a version is shown only when it reads as one (“Version 1.0.12”), never a build number (“Version 85615”).
- **Smoother between sections**: LB and RB mount only the visible shelves and the next one; the others come when the page rests.

## 0.42.0

- **One module for the store’s texts and facts**: NovaHome and GameDeck’s Catalog share the same file, word for word. A game therefore says the same description everywhere, the same reviews (“Very positive”, Steam’s own label when it gives one), the same genres, the same date (“February 24, 2022”), the same modes, controller and languages, with subtitles (“English: interface, subtitles”).
- **Clean descriptions**: sentences in capitals are left out wherever they stand, not only at the start; a badly written text or one that announces a platform (“… now on Mac!”) is never taken, while RPG Maker MV keeps its real description; names and abbreviations in capitals stay (SNK, SEGA, AAA, FINAL FANTASY VII); quotation marks follow the language (“ ” in English, « » in French), and nothing in a title is rewritten.
- **One sheet, whatever the door**: Elden Ring opened from “Featured” says the same versions, size and PS5 version as from “Search”. When a sheet opens, every source is asked once for the game’s title (never during a game).
- **Smoother between sections**: each section is computed once per change of its data, its neighbours at rest, and the shelves off the screen are no longer recomputed by the browser.
- **Finishing touches**: a tile is no longer a card of text when a picture of the game exists (Black Ops 4, Black Ops 6: the wide picture, whole on its blur); the “Library” pill no longer overflows its tile at a row’s end; a dark logo (Resident Evil 4 of 2005) gets a discreet halo; the scene and the sheet say the same line of qualities.

## 0.41.0

- **The same facts, whichever door**: a game says the same in Discover and in GameDeck’s Catalog, by one shared rule. “Critics” gives Metacritic’s score from the Steam Store when it has one, else IGDB’s critics, never both. “Player reviews” takes Steam’s label (“Very positive”, “Mostly positive”, “Mixed”). The genres are the Steam Store’s, in Steam’s language (“Action, RPG”), no longer the players’ tags. Each company is named once, without its legal form (“Developer: FromSoftware”, “Publisher: Bandai Namco Entertainment”, or “Developer and publisher: Capcom”). The date is Steam’s, and the description is its short description.
- **Steam’s capitals handled well**: an opening slogan in capitals is no longer shown (“THE CRITICALLY ACCLAIMED FANTASY ACTION RPG.”). In French, a run of words in capitals inside a sentence comes back to sentence case by whole words, accented letters included. Abbreviations stay in capitals (RPG, FPS, VR, 4K, VII), and a name in capitals (“FINAL FANTASY VII”, “GEMS OF WAR”) is kept. When in doubt, nothing changes. The rule was checked on more than 150 real Steam descriptions, in French and in English.
- **The game’s logo**: when Steam names none, Discover takes the logo of its store page (Elden Ring, Black Ops II and Undertale have theirs again). A compact logo, like Resident Evil 4 (2005)’s, is sized by its area and is no longer tiny.
- **Smoother between sections**: each section is worked out once, then kept. The sections beside the open one are prepared while the page rests. With the theme, the work of a press on LB or RB through PC games, Consoles and Owned drops from 45 to 27 ms at most, without a long task, and slow frames are four times fewer.
- **A sharp scene**: a screenshot too small for the scene’s width gives way to the cover, sharp, as for a console game (Super Mario Galaxy is no longer blurred). On the home screen, a lone cover stands in the middle of its tile, on its tint, instead of leaving half of it empty.
- **Finishing touches**: the scene’s “Also:” lists only the sources the game details list (Metro 2033, installed, no longer offers the Catalog). A ROM’s title loses its sorting marks (“ZZZ_UNK_”). The details’ line of qualities fits on one line.

## 0.40.0

- **One origin, and only the true one**: a game installed by Steam says “Installed by Steam” (Metro 2033 said “Library shortcut”); an unknown origin says nothing rather than a made-up place. A game the Catalog took over from the library stands under “Library”, never “Catalog · … · In your library”. The line “Steam Store · Installed” that repeated the “Play” button is gone, as is the number of versions of a game already installed.
- **A port and the console’s own game are one tile**: Super Mario Galaxy (Wii) no longer shows twice side by side. The tile brings together the Catalog’s PC port and the game from Consoles; its game details offer both, grouped under “PC port” and “With an emulator”, and says “PC port of the Wii version”. Only when both share the same IGDB id, the same edition and close years: never by the title alone.
- **Steam’s typography tidied up**: curly apostrophes and quotation marks, a paragraph that starts with a capital, the game’s name with its capitals, and in French an English title case brought back to sentence case when it is safe.
- **Facts that hold**: a title that carries its year (“Resident Evil 4 (2005)”) is dated that year, never another edition’s; a size range too wide to mean anything (“2.4 to 75 GB”) is no longer shown.
- **Smoother when closing a game’s details**: B goes back to Discover without the 70 to 100 ms task seen with the theme (titles are measured together after layout instead of each forcing a layout).
- **Finishing touches on game details and Discover**: a section’s title stays in view when you move back up to its first line; a small logo grows into its space (Teeworlds’ was tiny); no more thin light arc at the scene’s corner; the focus ring no longer touches the pill or the title under a tile; a lone cover stands in the middle of the scene’s free space.
- **The home follows Discover**: on the “Discover” row, the large picture and the title above the rows become those of the focused game, with where it comes from and its state. A cover sits sharp, at full height, on a plain tint of its own edge, instead of floating in the middle of a blurred copy of itself.
- A call’s volume uses the kit’s slider, on its own line under the call’s buttons. In English: “5 hours played”, “Hide from Home”.

## 0.39.0

- **A home that reads better from the couch**: the “Discover” row has the size of a real row (196 × 92 on the console’s screen, instead of 132 × 62) and the strip of covers moves up to make room; “What’s new” keeps some space above Steam’s legend. The name of the focused button (“Search”) sits on a small dark plate, readable over any picture.
- **Console games show their cover**: behind the home, a console game shows its sharp cover on the right, over a wash of its colour, instead of a large picture blown up and blurry (the black block in the top-right corner came from that picture’s black background).
- **A game launched during a trial is never put forward**: when one of the console’s plugins is being tried (its trial mark set), the game launched keeps the place it had in “Recently played” and never takes the head of the row nor the home’s large picture.
- **Discover’s scene spans the whole width**: the game’s picture runs under a veil of the dark background, solid under the words; the text always reads and there is no longer an empty third between the words and the picture. A shelf’s titles no longer peek out under the scene.
- **A game’s page is the shared kit’s** (the same game page and offer lines as the Catalog): LB and RB do nothing there, B closes it and gives the tile back, Y opens the “Steam Store page”. The description is in the body text size. The words follow the charter: “Game details” in Discover, “Game page” for the library.
- **Console games get fuller details**: with no PC version, the page takes the description, genres, studio, publisher and screenshots of the same game on another console (same IGDB id), only in Steam’s language, never its date, rating or price.
- **A Matrix message no longer rings like a call**: it plays the short notification sound, or none when Steam plays none for messages. An invitation to play keeps “Game sky” away for 15 minutes at most, as ConsoleDeck does for Steam’s screen saver; before, all night if nobody answered.
- **One button design and one line focus**: the buttons of the Friends, Chats and Settings pages are the kit’s; a settings line takes the coloured fill when focused; volume uses the kit’s slider. The “Resume” and call pills no longer take the focus back when they return.
- **Shared kit 4.1.0**: 16 px pills, Appearance without jargon (named colours, “Background”), logo in the Waypoints colours.

## 0.38.1

- **An invitation to play is never hidden by “Game sky” any more**: while a DeckLink invitation waits, the home’s rest screen does not come, even when it arrived during ConsoleDeck’s Rest; if the sky is already there when it arrives, it goes. Before, an invitation found when the home opened let the sky come three minutes later.
- **The focus goes to the invitation**: when the home opens with an invitation waiting (at the end of the Rest, after a game), it starts on the “Rooms · An invitation to play” pill, no longer on “Search” or the first game; likewise when an invitation arrives under the sky or while nobody is moving around. Never during a move with the controller, and once per invitation.

## 0.38.0

- **“About the game” never shows code again**: Steam’s description sometimes came with its picture and video tags (Baldur’s Gate 3, DEMON’S TILT). The sheet now gives the game’s introduction, paragraph by paragraph, without tags, links or lists; a section title is no longer glued to the sentence after it (“Story In Prey…”).
- **Console games get a real sheet**: with Consoles up to date, the sheet gives the year, the number of players, the game modes and the number of versions, and each console line gives its versions. A game installed by Consoles starts with “Play”. When the PC version of the same game is known, the sheet takes its description, genres, date, studio and screenshots, never its price. A game with only a cover gets a lower scene, the cover to the left of the words, with no empty band; a screenshot serves as the picture when there is no large one.
- **Choosing the source is clear**: on a tile, A opens the sheet (“Choose the source”) as soon as the Steam Store may be a second source, instead of installing straight away. The scene says “Also: Consoles” when the console version is gathered into the PC tile. The main button is the console’s own and steps back while the focus is on another line: one fill on the screen. Coming back to it scrolls the sheet to its top; ▲ on it no longer leaves for Steam’s search.
- **One form for add-ons**: their name without the game’s (“Separate Ways”), the discount and the price on the right, soundtracks and tools last. One figure in the accent colour per screen: the scene’s.
- A game already on the console (installed by any way) no longer offers to install it a second time. The Steam id found by the title of an Epic, GOG or Amazon game is kept only when the years agree.
- **Elegance**: the scene’s words are centred in its height and the logo’s place is kept (the title it replaces no longer makes the lines jump); four lines at most under the title; “Tonight” no longer says the play time twice; a state is written the same way on the page and on the sheet (“Catalog · Available”); 3:4 covers fill their tile; a card without a picture shows the game’s name and no longer comes before covers; a tile’s title fits in two lines; a shelf’s title is no longer veiled under the scene; the ring of text blocks no longer touches the letters; the sheet’s screenshots no longer grow on focus.
- **Search** puts exact titles first, whatever their source. **Options** marks the preferred source with a check and opens on it.
- **Smoothness**: shelves are drawn two by two, one pair per frame, after LB/RB and back from a sheet; the scene picture of the neighbouring tiles is asked ahead when the console is at rest.
- **Appearance** (shared kit 4.0.1): on a hue line, ◀ ▶ and Y (intensity) only preview; A saves, B gives back the hue before — nothing changes the whole console by mistake any more. The palette cards are drawn the same way in every application. The Matrix sign-in page opened on the phone takes the console’s ink.

## 0.37.0

- **Discover says what each source knows of a game**: the scene of a catalog or console game now gives its genres, date, studio and critics’ score, read from its source once per shelf. A game of your other stores (Epic, GOG, Amazon) takes the Steam Store’s facts when the exact same title is there; its id is kept in memory only, for the session. The catalog’s French genre words are understood.
- **Words stand on the ink**: in the scene and on the sheet, the picture starts after the text column and is never under the words; the text lines up with the shelves’ and sections’ titles. A cover without a large picture stands on a plain tint taken from its own edge, no longer on a blur of itself. A logo too dark for the ink gives way to the title. The sheet’s scene is 320 px tall, so the choice of source shows without scrolling, and the sheet fades in briefly.
- **Sheet**: a game’s catalog line is the game itself, never an update that carries its Steam id (Cyberpunk 2077). Screenshots no longer overflow the page.
- **With the controller**: ▲ at the top of the page no longer leaves for Steam’s search; ▲ and ▼ between two shelves keep the column; B on a sheet gives the focus back to the tile left without passing through the sections (about 40 to 70 ms instead of 120).
- **Search**: your last five searches show when the field is empty (in memory only, never written anywhere); a pale line says which source did not answer, and “Offline” when none did; the field’s hint is no longer italic and the legend says “Type”.
- **Options › Technical details**: the store’s country, how fresh the Steam Store’s data is, and “Ask the sources again”.
- A pill every tile of a shelf would wear (“Owned” in Owned) is no longer repeated; the tile peeking at the right stops at the scene’s edge. The scene’s pictures are asked all at once: a missing address no longer delays the next one. A tile’s title already fitted is not fitted again. The home says “Show all”.

## 0.36.0

- **Colours to choose from**: the single mint gives way to palettes. By default, **Waypoints** gives each place its own hue on a barely warm graphite ink: amber at home, Rigel blue in Discover, lichen on the Friends and Chats pages, chalk in the settings. There is no halo and no glow any more. The other palettes: **Lamplight**, **Chalk**, **Slate**, **Mint 2026** (the former mint, without the glow) and **Custom** (a hue and an intensity chosen with the controller, the contrast stays guaranteed).
- **New “Appearance” section** on the Home and friends page: the same section as in the console’s other applications. Choose whether to follow the console or keep settings for the home only, the palette (a preview as soon as the focus reaches a card, A to choose, B to go back, Y full screen), the hue of each place, the ink, the game colours, the text size, reduced motion and the density. It also works when NovaHome is installed on its own.
- **“Color from the game” becomes “Game colours”** in Appearance: the home’s backdrop still takes the hue of the game’s picture, but bounded like the console’s own hues, and a grey picture leaves the place’s hue. The quick access menu leads to Appearance instead of keeping its own colour and animation settings. A choice made before (game colour off, reduced animations without ConsoleDeck) is carried over once.
- The call bubble over a game, the dialogs, the card of a game without a picture and the rest screen take the chosen palette.

## 0.35.0

- **A truly unified store**: one game is one tile and one sheet, whatever its source. The sheet lists every place to get it — Steam Store, Catalog, Consoles, Epic, GOG, Amazon, EA — with its real state (installed, in your library, price, size, versions, console), and you choose where to install or play it from: “Install with Steam”, “Install from the Catalog”, “Get it in Consoles”, “Open in Stores”, “View in the Steam Store”. Storage, version and confirmation stay with the source: nothing installs without its own question, and B there brings you back to the same line of the sheet (for 30 minutes).
- **A on a tile** does straight away what the legend says when there is one source, when the game plays, or when it comes from your preferred source; otherwise A opens the sheet (“Choose the source”). Y always opens the sheet, ≡ the options.
- **Complete sheets**: logo, price and discount, genres, original release date (and its arrival on Steam), studio, player and critic reviews, game modes, controller support, how the game runs here, age rating, languages, size, screenshots (A enlarges them), add-ons with their price, and for a game of yours your play time, last session, achievements and size. A line without information is never shown.
- **Reliable merging**: games are joined by their ids (Steam, IGDB, SteamGridDB), then by an exactly identical title; two editions (“Definitive”, “Remastered”, “GOTY”…) stay two games, so do two years too far apart, and two consoles are joined only for the same work. Epic and GOG of one game are two offers. The same game on PC and on a console shares one sheet.
- **An honest Steam offer**: it says its own state (its price, “In your library · Not installed”), never “Installed” because another way installed the game; the “On this console” line says who installed it.
- **New “Options” section**: the preferred source (Automatic, Steam Store, Catalog, Consoles, Stores), free games and adult content; the preferred source also in the Quick Access menu.
- The disk cache now keeps only the public shelves’ games: never a game searched for nor a game owned.
- Steam’s shelves are named “… on the Steam Store”; a card without picture no longer writes the title twice; the scene at rest shows the first tile drawn; a description is never cut on an abbreviation (“F.E.A.R.”, “Mr.”).

## 0.34.1

- **“Featured” in a fixed order**: the selection, then Steam’s top sellers, deals and new releases, then the Catalog and the consoles — the same order whatever order the plugins load in, six shelves at most; a shelf of fewer than four games joins the selection. Nothing you already own or have installed is offered there.
- **“Your games elsewhere” becomes “Owned”**, with one shelf per store (“Steam Store”, “Epic”, “GOG”, “Amazon”, “EA”), up to 60 games each, the last played first. These games no longer show in “Featured” nor “PC games”.
- **“Tonight”**: the shelf is named by its reason (“Left halfway”, “To finish” or “Your installed games”); A plays the game, Y opens its page in the library.
- **“Consoles”**: a “Go to” row with each console’s name leads to its shelf in one press.
- **Less movement**: when several sources speak at once, the shelves are drawn again only once.
- A game’s description is cut on whole sentences from its start (“F.E.A.R. 3: …” is no longer cut into “R.: …”).

## 0.34.0

- **Real facts from the Steam Store**: for a game sold on Steam (and for a game of the Catalog or of your other stores that is also on Steam), Discover’s scene says its price in your store’s currency, its discount and when it ends (“€6.23 ~~€7.79~~ · −20% until January 6, 2027”), its genres, its year, its publisher, its share of positive reviews, whether it runs natively on Linux or through Proton, its Steam Deck rating and its short description. A description Steam only has in English is not shown in French.
- **Your country’s store**: the shelves, the search and the prices are those of your account’s Steam store, no longer the United States’.
- **New “Deals on the Steam Store” shelf**, the games on sale right now; new releases are sorted from the best reviewed down; up to 30 top sellers.
- **Light on the network**: these facts are asked in batches of 24 games for the shelves shown, never on each press nor during a game, and kept 6 hours, also across a restart (only public store data is kept, never a search).
- **Pills**: a Steam discount shows on a tile only when the Steam Store is its first offer.

## 0.33.0

- **Discover follows the focus**: at the top of the page, a scene shows the game under the focus as soon as it rests there a quarter of a second — its large picture (or else its whole cover on a ground drawn from itself), its logo or its title, where to find it and what it costs, its genres. It stays in place while the shelves scroll under it; at rest, it shows the page’s first game.
- **Pictures**: a cover is never stretched nor cut the wrong way; a wide picture goes into the scene, not into a tile; a game without any picture shows its name on its card, never an empty frame. A shelf without pictures stays a list, but each line now drives the scene and opens the sheet with Y.
- **Controller**: ▼ from the search field always goes to the first result; B then ▶ brings back the tile left; after a sheet or a source’s page, B comes back to the same tile. Y opens the game’s sheet on every tile.
- **Less noise**: the filter menu (≡) is gone; the first shelf is called “Picked for now”; a tile carries a single pill, the most useful one (Installed, Owned, a discount, Free to play…). Empty pages say why: offline (with “Try again”), nothing new, all your games are installed, no result for the search.

## 0.32.14

- **Invitations to play**: a new invitation from DeckLink wakes the home as a call does (the rest sky steps aside for five minutes) and a “Rooms” pill announces it at the top of the home; it takes the focus when the invitation woke the screen, and A opens DeckLink’s list of invitations to accept or decline it. The pill stays while an invitation waits.
- **Discover**: a game installed by a source other than Steam (the Catalog, a shortcut) is no longer shown as “To buy”: its Steam offer says “Installed”. A game free on Steam says “Free to play”.
- **Home pills**: a title that fits in its pill is no longer shortened by a word.
- **The chosen game’s cover**: when the focus goes down to the shortcuts, it moves up with the rows and no longer slips behind “Recently played”.
- **Repository page**: captures of the home with and without the theme, of the shortcuts and of an invitation to play.
- Source code: comments clarified.

## 0.32.13

- **The chosen game’s cover**: when a game has no large picture, its cover sits between the top bar and the row’s caption, whatever the screen or text size; it no longer slips under the clock or the system buttons.
- **“Resume” pill**: its title fits on one line and stops on a whole word followed by “…”, never cutting a word between two letters.
- **Pages with a side rail**: while the focus is in the rail, a line of the open section no longer takes it (for instance an option drawn after its state is read); ▶ or A enter the section, B and ◀ go back to the rail.
- **Texts**: English texts of the rest screen, the profile and calls rewritten; in French, Steam’s Quick Access menu is called « accès rapide » everywhere.
- Source code: comments clarified.

## 0.32.12

- **Discover row on the home**: every tile is a picture. A cover stands whole over a backdrop drawn from itself, without text; the row’s caption gives the title and origin of the game in focus.
- **Titles**: the card of a game without any picture never cuts a word between two letters (“Tsubas…”): the title stops on a whole word followed by “…”, otherwise the text is made smaller, never under 16 px.
- **Shortcuts**: “Steam captures” becomes “Captures”, the name of that place in the console’s main menu.
- **Pages with a side rail** (Discover, Home and friends): a section opens when the focus rests on its line, as in Steam’s Settings; ▶ only enters the open section.
- **Switches**: one drawing, shared with the console’s other plugins; the state reads from the knob’s position and the colour.
- **Words never cut between two letters** in page titles and side rails: a word too long breaks at a syllable, with a hyphen.
- Source code: clearer comments, unused cutting functions removed.

## 0.32.11

- New repository presentation: a logo, a complete user guide in French and English (installation, features, settings, privacy, troubleshooting, building), and rewritten release notes.
- Leaner source code: clearer comments, unused functions removed. No change in behaviour.
- The published source archive now holds only the plugin and its documentation.

## 0.32.0 – 0.32.10

- **Discover**: adult content is left out by default (configurable in the quick access menu); no more empty tiles or raw names; one title on several consoles makes a single tile; “Consoles” replaces “Retro games”; a game’s sheet takes the focus as soon as it opens on Steam’s current client.
- **Pictures**: the home’s backdrop is never a stretched cover; a console game without wide art shows its whole cover on a plain card; the Discover row starts with a game that has real art.
- **Titles**: no word is cut between two letters any more; a title too long is first made smaller, then broken at a syllable with a hyphen.
- **Wording**: no plugin names on screen, only places (“Catalog”, “Consoles”…); under each switch, what the setting does.
- **Settings**: new “Technical details” section; the home’s ≡ menu leads to the console’s settings; B in the content goes back to the side rail.
- **Smoothness**: steadier scrolling on the home; the rest screen also wakes with the controller after Steam’s screensaver.
- **Matrix**: end-to-end encryption is included again in the installed archive.

## 0.30.0 – 0.31.5

- **Discover**, the shared store: built-in Steam Store, other plugins’ sources, Free Loader’s free games as an option; sections Tonight, Featured, Search, PC games, Consoles, Your games elsewhere. Reached from the home (shortcut, magnifier, row under the games).
- A game already installed is never offered; a PC port is a tile of its own; add-ons have their own shelf.
- Search across every source at once, results kept for a few minutes, run with Enter or Steam’s keyboard.
- **Rest screen “Game sky”**: your games as constellations after a few minutes without a press.
- One fallback card for games without art; works with both Steam clients.

## 0.26.0 – 0.29.0

- The console’s identity: the home’s corner, a mint accent on every page, sliders included.
- Friends and settings pages on a shared template: sections on the left, LB / RB to switch.
- The console’s “Text size” and “Reduced animations” respected everywhere.
- Notification sounds by importance; an error no longer sounds like a success.
- NovaHome’s dialogs readable without a theme.

## 0.20.0 – 0.25.7

- **Power sheet**: Rest, Turn off, Restart, each explained; the confirmation says what would be interrupted.
- **Safety net**: on an error, Steam’s home comes back at once and NovaHome tries again at the next start.
- Row of a Steam collection, “Hide from the home”, What’s new and “On this day” tabs.
- “A = Play” option; B really goes back to the page you came from.
- Matrix calls during a game: a ringing notification, then “Missed call” when nobody answers.
- Notifications through the console’s shared queue when ConsoleDeck is installed.
- Readability on a TV; GameDeck and ROMDeck games better recognised.

## 0.13.0 – 0.19.0

- The call in progress visible everywhere in Steam, and a call bubble over games.
- “Resume” row, install progress on tiles, HowLongToBeat length.
- GameDeck downloads on the home’s ring; the console’s accent colour followed.
- Phone mic and profile switching; options off by default.

## 0.10.0 – 0.12.1

- **Built-in updates**: check, notify, install when idle, SHA-256 checksum required.
- **Matrix**: end-to-end encrypted private conversations on the Friends page, calls from the chat, QR code sign-in.
- GameDeck games’ achievements; clearer facts for the game in focus.

## 0.6.0 – 0.9.1

- Full-screen **Friends page**, controller actions, DeckLink contacts.
- Full-screen **chat page**, voice calls, quick replies.
- **Settings page**: calls, status, notifications.
- Friends in game, a trophy for games completed at 100 %, the date next to the time; A opens the game’s page, X plays it.

## 0.1.0 – 0.5.4

- First home: the selected game as the backdrop, a large clock, recently played games.
- A game’s ≡ menu, resuming the running game, download ring, system buttons at the top right.
- Layout at 1080p, 1280 × 800 and 720p; app shortcuts, including “Add an app”.
- MediaDeck playback on the home; GameDeck games not installed recognised; no work during a game.
