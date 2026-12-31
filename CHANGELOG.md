# Changelog

Newest first. Older versions than these are in the [releases](https://github.com/elychloenewton-boop/gameboost-updater/releases).

## 8.5.0 (2026-12-31)

# 8.5.0

**New**
- **A warning when a game got worse.** If a game runs clearly worse after a change, UltraRocket tells you (Pro).
- **A weekly report you can save, and a backup file** of your profiles and game setups (Pro). Getting a backup back is free.
- **After a game you see the verdict**: better, worse or no clear difference, what keeps holding the game back, and one next step.

**Better**
- **Starts faster and uses less memory.** The download is bigger for it: about 170 MB instead of 73 MB, also for updates.
- **Easier to find things.** Tips are now in History, and the Game Doctor is inside Check my PC.
- **Easier to read**, also in small windows, and better with screen readers. "FPS boost" is now "Speed settings".
- **After Boost stops**, the app says whether everything is back.
- **Ultra Lite** uses much less memory when it is set to always.

**Fixed**
- A measurement that was badly interrupted no longer counts.
- A very short match is no longer called slower than usual.
- One damaged game record no longer hides your whole library.
- A settings file that another program is holding is no longer written over, and a slow connection no longer makes sign-in fail.

## 8.4.0 (2026-12-30)

# 8.4.0

**New**
- **Try a stutter fix in one game first.** When something running in the background looks like the cause of stutter, UltraRocket offers to slow it down for that game only. It keeps the change only if your next sessions show it helped, and you can undo it.
- **Home shows what held your last game back**, what to do next and what Boost has changed.

**Fixed**
- **Benchmarks** no longer name a winner when something else changed too (graphics settings, driver or screen), and say what to record again.
- **Auto Tune** compares like with like, and keeps your settings when the results are mixed.

## 8.3.1 (2026-12-30)

# 8.3.1

**Fixes**
- **Game Doctor** no longer says “No slow driver” when one was slow again and again but Windows did not name it, and does not guess a name when it cannot tell which driver it was.
- Safer saving of settings and undo files: nothing left under a temporary file’s name can send the save somewhere else.

## 8.3.0 (2026-12-30)

# 8.3.0

**New**
- **Game Doctor times your drivers.** For stutter, “less smooth” and input delay it watches Windows for 20 seconds and names a driver that keeps the processor to itself for too long. It only listens: nothing is installed or changed.

**Fixes**
- Turning Boost off now leaves your network card’s settings exactly as they were. Before, Windows left one new value behind.
- “Do not disturb is off again” is only said when Windows confirms it.

## 8.2.1 (2026-12-29)

# 8.2.1

**Fixes**
- A damaged or hand-edited settings file with empty entries no longer reaches the app. The usual value is used instead.
- The undo file is read the same way, so an empty entry cannot stop a restore halfway.
- The lowest 1% and 0.1% FPS are worked out more exactly.
- A benchmark where the average got better and the slowest moments got worse, or the other way round, now says “Mixed results”.

## 8.2.0 (2026-12-29)

# 8.2.0

**Safer**
- The window now runs without administrator rights. A small helper makes the changes that need them.
- Installed as an app, it opens without a Windows prompt.

**Good to know**
- Programs that run as administrator themselves are no longer slowed down by Boost.
- If you go back to 8.1.0, switch “Start with Windows” off and on again, or Windows asks each time you sign in.

## 8.1.0 (2026-12-29)

# 8.1.0

**Safer**
- Frozen apps run again by themselves if UltraRocket is force-closed or stops responding.
- A new version now waits in a protected folder before it starts.
- The files that remember your settings can do less harm if something else edits them.

**Fixed**
- Opening a newer download now installs it, even when UltraRocket is closed.

## 8.0.0 (2026-12-29)

**More of your games get FPS numbers**
- Direct3D 9 games, and games that use Vulkan or OpenGL, can now be counted through Windows' own graphics events. Nothing is put into the game.

**Heat on more graphics cards**
- AMD and Intel cards show their temperature where their driver tells Windows. UltraRocket does not claim whether they slowed down because of it.

**Your history, your choice**
- Delete one single match.
- Keep all matches, or only the last year, 90 days or 30 days. It asks before anything is deleted.
- Show only the days you choose.

**Boost, game by game**
- Each game has its own "Boost by itself" switch. Until you change it, it follows the switch for all games.
- After the PC wakes from sleep, the first seconds of a match are left out of the FPS numbers.

**Potato graphics**
- It can no longer be turned on for Fortnite, where it did nothing. If it is on, you can still take it off.

**Safer undo**
- Turning Boost off only puts back a priority or CPU cores that UltraRocket changed itself. What you changed by hand in the meantime stays.
- A network adapter that was taken out, or a power plan copy that could not be deleted, no longer gets Boost stuck.
- If a part of Boost fails, or something could not be put back, the app now says so and keeps it to try again.
- If your settings file is broken, the last good one is used.
- Your saved sign-in is now locked with Windows' own data protection.

**Honest numbers**
- A difference is only called better or worse when it is bigger than how much your matches differ anyway.
- FPS measuring leaves out the moments where Windows dropped readings, instead of showing them as stutters.
- A benchmark now says when the graphics driver changed between the two runs.
- The connection test knows a weak Wi-Fi signal, a download during the test and too few replies, and shows jitter and the Wi-Fi band.
- A crash report names the part of Windows or the graphics driver the game crashed in, where Windows recorded it.

**While you play**
- Discord and other voice chat are left alone by "Catch CPU hogs". Screen readers and other accessibility tools are never slowed.
- No animations while a game runs, and the app does less while minimised.
- Boost and UltraRocket updates stay out of each other's way during a game.

**Make it yours**
- Two new looks, Midnight and Graphite, "OLED black", and your own accent colour with a check that text stays readable.
- You can delete or save as a table just one game's history.

Everything that was free stays free, and nothing was removed.

## 6.2.0 (2026-12-28)

**Simpler**
- **Optimise** replaces Tools and sits right under Home. Its page has three clear groups: fix and speed up, clean up and undo, and network, screen and devices.
- **Home gives one answer first:** ready to play, scanning, how many improvements there are, or that Boost is active.
- Home shows your last game, memory, graphics card and storage to start with, and has fewer links. Your own tile layout stays as it was.
- The search (Ctrl+K) and Optimise find more everyday words, such as lag, stuttering, startup and background apps.

Everything that was free stays free, and nothing was removed.

## 6.1.0 (2026-12-28)

**New**
- **Your biggest problems are on Home.** Up to three things you really notice while playing, such as slow memory, 2.4 GHz Wi-Fi or a screen running below its speed. Each has a fix, or the steps to do it yourself.
- **Did it help?** When a problem is gone, UltraRocket compares your matches from before and after. It only says it helped when the difference is clear.

**Fixed**
- **Slow memory was missed.** Windows often reports the basic speed as the rated one, so a fast kit running slowly looked fine. UltraRocket now reads the speed from the kit's part number too.

**Simpler**
- Under **Tools**, the things that do not change how a game runs are folded away under **More**. Nothing was removed, and search still finds them.

Everything that was free stays free.

## 6.0.0 (2026-12-28)

**New for Pro**
- **FPS boost** (Games, then FPS boost). One press sets everything UltraRocket has for frames. Undo everything puts it back.
- **Potato graphics** (NVIDIA cards). Blurry, flat textures for the game you pick: Light, Potato or Ultra potato, with a preview of each.
  A game maker can forbid changing textures this way, so read the warning first. What it does to your FPS depends on your PC and game.

**New for everyone**
- Drop a game's .exe on the window to add it.
- **Real-looking gear.** New 3D models for PlayStation and Xbox Elite controllers, and one new keyboard and mouse for everyone. They still light up as you press.
- F1 opens Help. Ctrl+1 to Ctrl+5 jump to the five places.
- **Five places, on the left.** Home, Games, Performance, Tools and Settings. Everything that was in the app is still there.
- **A back button** at the top. Alt+Left and the back button on your mouse do the same.
- **Search finds settings too.** Press Ctrl+K and type "start with Windows", "clips" or "lag". UltraRocket opens the page and lights the setting up.
- **Tools you used lately** are listed first under Tools.
- **Home tells you where you stand:** whether Boost is ready, and which profile is used.

**Better**
- Simpler words for page names, in the app, on the website and in the help.
- New players start with the simple view. If you already use UltraRocket, your view stays as it is.
- The website says "Incomplete information" when it does not know how a part is doing, and shows when its numbers were last updated.
- Fixed: opening and closing the window used a little more memory each time.

Everything that was free stays free.

**3D models** (CC BY 4.0, changed to fit): [keyboard and mouse](https://vinish.dev/free-3d-models/keyboards-and-mice) by vinish.dev, [PS5 Controller](https://sketchfab.com/3d-models/ps5-controller-b7bb9c5102a04cb0b1966c6d02bad7d6) by Taohid Animation, [DualShock 4](https://sketchfab.com/3d-models/dualshock-4-playstation-controller-e3c2f0dc16524fc19cdde45bad1de1a9) by shaielwolf, [Xbox Elite Controller](https://sketchfab.com/3d-models/xbox-elite-controller-32aad0ff25f7446b8afe649ea3cc9e43) by Rusfort.

## 5.6.0 (2026-12-31)

**New**
- **Five places, on the left.** Home, Games, Performance, Tools and Settings. Everything that was in the app is still there.
- **A back button** at the top. Alt+Left and the back button on your mouse do the same.
- **Search finds settings too.** Press Ctrl+K and type "start with Windows", "clips" or "lag". UltraRocket opens the page and lights the setting up.
- **Tools you used lately** are listed first under Tools.
- **Home tells you where you stand:** whether Boost is ready, and which profile is used.

**Better**
- Simpler words for page names, in the app, on the website and in the help.
- New players start with the simple view. If you already use UltraRocket, your view stays as it is.
- The website says "Incomplete information" when it does not know how a part is doing, and shows when its numbers were last updated.
- Fixed: opening and closing the window used a little more memory each time.

Everything that was free stays free.

## 5.5.0 (2026-12-28)

**New**
- **UltraRocket live.** The website, the app and our Discord show how many use UltraRocket right now, total downloads, members, the newest version and whether everything is running. Only totals, never a person.
- **Your clips, in one list** (Pro). Play, rename, mark as favourite, save a copy or delete. You also pick the folder, the keys and the most room clips may take, and recording rests in Ultra Lite.
- **A community card for your dashboard.** The same numbers and a button to our Discord. It is not there on its own: add it where you add the other cards.

**Better**
- The download count on the website covers every version ever released.

**Good to know**
- While you are signed in and UltraRocket runs, it tells our service every 90 seconds that it is open, so it can be counted. It sends your Discord account number and sign-in key, nothing about your PC or your games. The [privacy page](https://elychloenewton-boop.github.io/gameboost-updater/privacy.html) says what is saved.

Everything that was free stays free.

## 5.4.2 (2026-12-28)

**Fixed**
- **Signing in with Discord.** On some PCs Windows cut the link to Discord off, and Discord answered with `Invalid "code_challenge"`. The whole link arrives now.

**Good to know**
- Stuck on the sign-in screen in an older version? Press **Sign in**, then **Copy the link**, and paste it into your browser.

Everything that was free stays free.

## 5.4.1 (2026-12-28)

**Fixed**
- **"Fewer FPS" that was not true.** The page "How your games ran" could say a game got slower only because one long session was a heavier one. It now gives a verdict only when the difference is bigger than how much your matches differ anyway. A real loss is still shown.
- **Roblox gets no before and after any more.** It is many different games, and each runs at its own speed.
- The best Boost profile for a game is no longer picked from one odd session.

**New**
- **Boost stops sharing Windows updates.** Windows can send updates it downloaded on to other PCs. Not while Boost is on. Your own updates still arrive, and your setting comes back when Boost stops. It has a switch in Boost settings.

**Good to know**
- Many PCs have update sharing off already. Boost then changes nothing. It saves upload, not FPS.

Everything that was free stays free.

## 5.4.0 (2026-12-28)

**New**
- **Your numbers can lie on top of your game.** Open All tools, then "Numbers on your screen", and turn on "Keep it on top of my game". Drag it where you like. It is an ordinary window of ours: nothing goes into the game.

**Better**
- **A sign-in now lasts 3 days.** After that you sign in with Discord again. Your settings, games and results stay.

**Good to know**
- The numbers cannot show over some games in full screen. Set the game to windowed fullscreen (borderless) then. It can cost a few FPS, and no game maker has approved it, so it is off until you turn it on.
- The owner now gets a private note each time you sign in, with your IP address. The address goes after 90 days. The [privacy page](https://elychloenewton-boop.github.io/gameboost-updater/privacy.html) says what is saved.

Everything that was free stays free.

## 5.3.0 (2026-12-28)

**New**
- **Signing in adds you to our Discord server.** Discord shows this before you agree. Already signed in? Nothing changes until you sign in again. You can leave the server whenever you like, but signing in again adds you again.

**Better**
- **My setup now says Beta** in the app too. The 3D gear is new, so it can still get things wrong. Tell us on Discord if it shows the wrong one.

**Good to know**
- We still never see your password, email, other servers or messages. The [privacy page](https://elychloenewton-boop.github.io/gameboost-updater/privacy.html) says what is saved.

Everything that was free stays free.

## 5.2.0 (2026-12-28)

**New, and free**
- **My setup (beta):** your keyboard, mouse and controller together in 3D. Drag to look around. Open it from All tools or the Controller page.
- **Keys and buttons light up** when you press them, so you see right away whether each one works.
- **Your own look:** pick the size of your keyboard, the shape of your mouse and the colours once. UltraRocket keeps them.

**Better**
- **New controller models (beta):** Xbox 360, One, Series and Elite, and PS4, PS5 and PS5 Edge. UltraRocket picks the one that fits by itself when you plug it in.

**Good to know**
- **The 3D gear is in beta**, so it can still get things wrong. We draw the models ourselves, so small details can differ from yours. Does it show the wrong one? Tell us on Discord which one you have.
- UltraRocket only sees keys and mouse buttons you press in its own window. It reads your controller while a page that shows it is open, and stops when a game runs. Nothing you press is saved or sent.

Everything that was free stays free.

## 5.1.1 (2026-12-28)

**Better**
- **The sign-in screen is shorter.** Why you sign in with Discord, and what is saved, is now on the [terms](https://elychloenewton-boop.github.io/gameboost-updater/terms.html) and [privacy](https://elychloenewton-boop.github.io/gameboost-updater/privacy.html) pages. Both are one click away on that screen. What is saved did not change.

Everything that was free stays free.

## 5.1.0 (2026-12-28)

**You sign in once more:** after this update everyone signs in with Discord again. Your plan, settings and results stay.

**New, and free**
- **Boost learns from your matches:** it compares the Boost profiles you played with and shows which one ran best in each game. It only says so after enough matches. Turn it on to let Boost use that one.
- **What holds your game back:** the graphics card, the processor, memory or a limit of FPS. It says how sure it is.
- **How even your game feels:** not only FPS, also how evenly the pictures come. Zoom in on the line of a match and see what was busy when it stuttered.
- **Is it getting worse?** UltraRocket tells you when a game runs clearly worse than it used to.
- **Ready to play?** A quick look before you start: battery, memory, storage, downloads and busy apps. Off until you turn it on.
- **Go back in time:** keep a copy of your settings and put it back later.
- **Simple, Advanced or Ultra Lite:** choose how much you see.
- **Your Play page:** drag the tiles into your own order and keep up to six layouts.
- **Stars** put your favourite tools on top, and you can delete your match history.

**New, with Pro**
- **Clips:** something great happened? Press Ctrl + Alt + C and the last 15, 30 or 60 seconds are saved as a video in your Videos folder. It is off until you turn it on, on the Pro page.

**Better**
- **All tools** is sorted by what you want to do, with plain words and a picture for each tool.
- **Ultra Lite** does even less, and UltraRocket reads nothing for its window while that is minimised.
- **Updates** go on where a broken download stopped, and the version you had before is kept.
- **Game Doctor and Rocket Coach** use what was really measured in your matches.
- **A Boost profile from a friend** says which game it is for and who made it.
- **Closing the window** can end UltraRocket, if you want that.

**Good to know about clips**
- It only records while your game is in front, and stops a moment after you switch away. Nothing is kept until you press the keys, and nothing is sent anywhere.
- Anything that shows on that screen is in the video. The sound is all your PC plays, also friends in Discord. Never your microphone.
- It does not go into the game: Windows hands over the picture of your screen.
- Recording always takes a little of your PC. Turn it off if you miss the FPS.
- It needs a graphics card that can pack video by itself.

Pro is not for sale yet. Everything that was free stays free.

## 5.0.1 (2026-12-27)

**Changed**
- **You sign in with Discord to use UltraRocket.** Using it as a guest, new in 5.0.0, is gone. Were you a guest? Your settings and results are still there once you sign in.

**Good to know**
- **Put my PC back** is on the sign-in screen. It undoes what UltraRocket changed, and you do not have to sign in for it.
- Updates still come while you are signed out.
- Signing in saves your Discord name and ID, your plan, when you use the app, and your IP address for 90 days. [What is saved](https://elychloenewton-boop.github.io/gameboost-updater/privacy.html)

Everything that was free stays free.

## 5.0.0 (2026-12-27)

**New, and free**
- **Use it without an account:** choose "guest" at the start. You can still sign in later.
- **Ultra Lite:** UltraRocket does as little as it can. Always, while you play, while minimised or on battery.
- **Game Doctor:** say what is wrong with your game. It looks for the cause and says how sure it is.
- **Rocket Coach:** tips from your own matches. Ignore one, or let it wait a week.
- **One match up close:** a card with your numbers, a line through the whole match, and a picture to share.
- **Benchmark:** record before and after a change, and see if it really made a difference.
- **Protected apps:** pick apps that Boost must leave alone, like Discord or your music.
- **Undo changes:** everything UltraRocket changed on one page, with one button to put it back.
- **Quick search:** press Ctrl+K to find any page or game.

**Better**
- **Fix all shows its list first.** You choose, and it says what is good, what is less good and how to undo it.
- **A Boost profile from a friend** is shown before it is used, and you pick the switches you want.
- **Games:** right-click menu, sort by newest, bring back a game you took off, use the Boost settings of another game.
- **Notifications** can be quiet for an hour or until tomorrow.
- **Updates:** choose how often it looks. Test versions and going back to the version before are now only for testers: ask with **/beta** in our Discord.
- Pages are only made when you open them, and less memory stays behind after you close the window.

**Fixed**
- **Stretched in Fortnite:** the game kept its own resolution. UltraRocket now sets it while Fortnite is closed, and puts yours back.

**Your privacy**
- **When you use the app signed in, your IP address is now saved too,** for 90 days, and only the owner sees it. That way, people who abuse UltraRocket can be blocked from signing in. As a guest nothing is saved. [What is saved](https://elychloenewton-boop.github.io/gameboost-updater/privacy.html)

Boost, putting things back, updates and all other free tools stay free.

## 4.1.0 (2026-12-27)

**Fixed**
- **Boost stays on in your matches:** UltraRocket used to switch Boost off and on during matches to compare the two, which could cause stutters. Now it only does that if you turn it on yourself.

**New, part of Pro (not for sale yet)**
- **Auto Tune:** tries other graphics settings each time you close your game, measures them and keeps what ran best. One click puts yours back.
- **Game setups:** a screen size and a Boost profile for each game.
- **Weekly report:** which games ran better or worse, and what got in the way.
- **Sync:** your Boost profiles and game setups on another PC.

Everything that was free stays free.

## 4.0.5 (2026-12-27)

**Fixed**
- **Updates show up by themselves:** UltraRocket now looks for a new version every 10 minutes instead of every 4 hours, and "Update ready" appears at the top. It still never looks while you play.

## 4.0.4 (2026-12-27)

**New**
- **A better tour:** it lights up the real button or tab and points at it, in nine short steps. Watch it again any time with "Start the tour" on the Help page.
- **Help** now answers how to play stretched and where to find things.

## 4.0.3 (2026-12-27)

**New**
- **Screen:** stretched resolution has its own page now. You see your normal screen next to the stretched one before you pick a size.
- **All tools:** everything UltraRocket can do on one page, in plain words, with a search. No more digging through the menu under your picture.
- **Controller in 3D:** drag it to turn it around, and pick the colour of its lights.
- **PC check** tells you whether your NVIDIA card can use DLSS, and what to use if it cannot.

## 4.0.2 (2026-12-27)

**New**
- **Stretched resolution:** pick a narrower size on the Boost settings page, such as 1440 x 1080. Your screen switches to it when a game starts and goes back when the game closes. "Try it" shows it for 10 seconds first. Off until you choose one.

## 4.0.1 (2026-12-27)

**New**
- **Fix all:** one button on the PC check page does every safe fix on the list: Game Mode, background recording, windowed games, the fast graphics chip and your screen's full refresh rate.
- **No Sticky Keys question in your game:** pressing Shift five times no longer takes you out of a match. Part of Fix all and of the automatic setup, and Undo setup puts it back.

**Improved**
- **Controller page:** new pictures, one for Xbox and one for PlayStation controllers. It shows the one you plug in.

## 4.0.0 (2026-12-27)

**New**
- **Boost profiles:** Balanced, Competitive, Streaming, Silent, Maximum and Laptop, or your own with a name. Each game can have its own.
- **Your games:** search, favorites, collections, covers, and a page for each game with your playtime and results.
- **Deeper results:** what made a session stutter, how sure that is, and what you can do. Compare any two sessions.
- **Live performance:** graphs of your choice while you work or play, and a small window with your numbers for a second screen.
- **Your PC and disks:** your hardware at a glance, old files you can remove, and copies of your game settings.
- **Keyboard and mouse test**, and a history of your ping tests with what is using your connection.
- **Light and black looks**, four sizes, less motion, and a window you can resize.
- **Help and Privacy pages:** answers, a report you can copy, everything that leaves your PC, and buttons to save or delete your data.

**Improved**
- **Tune:** more presets, single settings with their own values, presets as files, and two more games: Skyrim and Fallout 4.
- **Play page:** tiles you can move, add and take away.
- **Notifications:** a list behind the bell, with a switch for each kind.
- **Updates:** see the download, say "Not now", try test versions if you want, or go back to the version before.
- **Put everything back** is one button now, and settings you changed yourself in the meantime stay.

**Fixed**
- **Tune and Boost settings** could say that no game was chosen when the app opened on that page.

## 3.13.0 (2026-12-26)

**New**
- **Colors for the app:** ice blue, violet, mint, gold and pink next to rocket red, under App settings. Everyone can try them. Keeping one comes with Pro.
- **The price of Pro:** the Account page shows it, also in your own currency with the rate of the day. Pro is not for sale yet.

## 3.12.0 (2026-12-26)

**New**
- **Full controller test:** see how round your sticks turn, how often and how evenly the controller reports, and whether a button presses twice by itself. Works for PlayStation controllers too.
- **Setup guide** for your own controller, with the dead zones the test measured.
- **Switch apps while you play:** the app you open, like Spotify, runs at full speed again until you leave it.

**Improved**
- **Games with an anti-cheat** are never touched while they run. Windows gives them their priority when they start.
- **The controller is left alone** as soon as a game or its anti-cheat starts.

## 3.11.0 (2026-12-26)

**New**
- **A new opening:** the rocket races past and the name lights up behind it, then it bursts through into the app. A click skips it.
- **Updates take off:** the rocket launches when an update starts, and climbs up to the new version number when it opens.

**Improved**
- **The menu is back on top**, with every page one click away. Settings are in the menu under your picture.
- **For every game:** the game you played last stands in front, and Ping shows servers for all games first.

## 3.10.0 (2026-12-26)

**New**
- **One list for everything:** every page is on the left now, one click away. No more tabs under tabs.
- **The controller** on the Controller page is redrawn, with an Xbox and a PlayStation shape. What you press glows.

**Improved**
- **Your menu** is shorter: your account, what's new, the tour and our Discord.

## 3.9.0 (2026-12-26)

**New**
- **Your menu:** click your Discord picture at the top for your account, plans, settings, what's new and our Discord, from any page.
- **Controller page:** see every button and stick live, test for stick drift and slow reports, and get the dead zone to set in your game. Find it under Health.
- **USB ports stay awake** while Boost is on, so a controller is less likely to drop out.
- **A short tour:** shows you around once. "Show me around" in the menu starts it again.
- **Plans:** the Account page says what Free includes and what Pro will add. Nothing is for sale yet.

**Fixed**
- **CPU threads:** the PC check could count too few of them when UltraRocket was opened from an app that Boost was slowing down.

## 3.8.1 (2026-12-26)

**Fixed**
- **Updates after an update:** a PC that had just updated could not get the next version, and was told to check its internet.

## 3.8.0 (2026-12-26)

**New**
- **What's new reads like a change list:** headings, points and the name of each change in bold.

**Improved**
- **Fuller notes:** the notes inside the app are shown, with the date from GitHub.

## 3.7.0 (2026-12-26)

**New**
- **Join our Discord:** a button on the sign-in screen and the Account page.

## 3.6.0 (2026-12-25)

**New**
- **An Account page under Settings:** who you are signed in as, and your plan.
- The sign-in screen shows what the app looks like.

## 3.5.0 (2026-12-25)

**New**
- **Sign in with Discord:** you sign in once in your browser to use UltraRocket. Your Discord name and ID, and when you last used the app, are saved in the developer's private list.
- The Discord status now has the rocket icon and stays up while you play.
- **The PC check now looks at your Wi-Fi:** a weak signal or the crowded 2.4 GHz band is pointed out.

## 3.4.0 (2026-12-25)

**New**
- **Memory cleans itself:** when it runs low and no game is running, unused memory is taken back from background apps. There is a switch under Health > Memory.
- **Show on Discord:** friends can see that you are using UltraRocket and what you play. It is off until you turn it on under Settings > App.

## 3.3.2 (2026-12-25)

**Better**
- **No more switching things over while a game loads:** when Boost starts by itself, it now waits a minute and a half after the game opens.
- Boost no longer clears memory or the internet address cache while a game is running.

## 3.3.1 (2026-12-25)

**New**
- **A livelier opening:** the rocket takes off with sparks, a ring across the floor and a shaking camera, snow falls if you have it on, and the window slides into place.
- **Updates open by themselves:** once a new version is downloaded and you are not playing, it goes in and opens on "What's new".
- **Stutters that fix themselves:** a program that keeps making a game stutter is slowed down by Boost from then on. Voice chat, music, recorders and anything Windows or anti-cheat needs are left alone. There is a switch under Results.

**Better**
- Screens with nothing to list yet now say so and tell you what to do.
- The PC check no longer says "Nothing to fix" above things that have a button.

## 3.3.0 (2026-12-25)

**Better**
- **A new rocket:** smooth and round with a blue window, in the opening, the logo and the icons. It now matches the website.

## 3.2.0 (2026-12-25)

**New**
- **A result card under Results > Games:** after "Get me more FPS" and a match, it shows your FPS before and after, measured in your own game. "Copy as picture" puts it on the clipboard.

## 3.1.0 (2026-12-24)

**New**
- **Get me more FPS:** one button on the PC check that sets your games to their fastest settings, lifts a frame limit that sits below your screen's speed, and switches on what helps in Windows. Undo setup puts it all back.
- **What's new:** this page. It opens once after an update, lists every version and has a button to GitHub.
- The PC check also looks for background recording, games on the slow graphics chip, and recorders or overlays that are running.

## 3.0.2 (2026-12-24)

**Fixed**
- **Updates really come by themselves now.** With something like Roblox Studio open, or Boost left on, the app never looked for one. Now it looks every few hours, and never while you play.
- Updates also work when Windows Security has blocked or removed an older version.

**New**
- Open UltraRocket from the tray when an update is ready, and it opens as the new version.
- "Check now" under Settings > App, with a line that says what came of it.

**Better**
- A real 3D rocket as the icon, the logo and in the opening (new since 3.0.1).

**Does your GameBoost or UltraRocket not update?** Download `UltraRocket.exe` once and open it. Your settings and history come along.

## 3.0.1 (2026-12-24)

**Better**
- **A real rocket.** The icon, the logo and the opening show a proper 3D rocket now, and it takes off with fire.
- The icon in the tray is sharper. Its fins and engine turn red while Boost is on.

## 3.0.0 (2026-12-24)

**GameBoost is called UltraRocket now.** Same app, new name, new rocket. Your settings, your history and your shortcuts move over by themselves.

**New**
- **Finds what makes your game stutter.** After you play, it names the programs that were busy when your game stuttered. "Slow it down" holds one back next time. It is under Results > Games.
- **Checks that Boost really helps.** While you play, it compares your FPS with and without Boost now and then. What does not help a game is switched off for it. You can turn this off under Results > Boost test.

**Better**
- **Five pages instead of nine:** Play, Tune, Health, Results and Settings.
- A new opening to go with the name.
