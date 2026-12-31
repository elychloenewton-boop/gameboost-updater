![UltraRocket: boost your game](pictures/banner.jpg)

# UltraRocket

**Gives your games more of your PC while you play, and puts everything back when you stop.**

![newest version: 8.5.0](pictures/version.svg)

For Windows 10 and 11, 64-bit. Free, no ads; you sign in with Discord. It used to be called GameBoost.

### [Download UltraRocket](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest/download/UltraRocket.exe)

[Website](https://elychloenewton-boop.github.io/gameboost-updater/) · [Discord](https://discord.gg/tJJMPaShnv) · [What changed](CHANGELOG.md) · [Support](SUPPORT.md)

![The Play page with your games](pictures/play-1200.webp)

## What it does

- **Boost.** Your game gets the CPU first, and background apps step back. It can switch itself on when a game starts and off when it ends.
- **Finds what makes your game stutter.** It names the program that was busy when your game stuttered, so you know what to close.
- **Checks that it really helps.** The Boost test compares your FPS with and without Boost while you play.
- **Graphics presets.** For Counter-Strike 2, Fallout 4, Fortnite, Minecraft: Java Edition, Roblox, Rocket League and Skyrim Special Edition. You see every change before you apply it, and can go back to your own settings.
- **Looks for what holds your PC back,** such as a screen that runs slower than it could, full memory or bad Wi-Fi.
- **Tests your ping, controller, keyboard and mouse.** It only reads them: no macros, nothing pressed for you.

![Results of a game](pictures/results-1200.webp)
*Example numbers. Yours come from your own games.*

![Live numbers of your PC](pictures/live-1200.webp)
*Example numbers too.*

## Install it

1. Download [UltraRocket.exe](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest/download/UltraRocket.exe) and open it.
2. Windows can say "unknown publisher" and asks for administrator rights. Why is explained [below](#good-to-know-before-you-open-it).
3. Make it an app with one click if you like, and sign in with Discord.
4. Pick a game, or start one the way you always do.

It keeps itself up to date. [Getting started](https://elychloenewton-boop.github.io/gameboost-updater/getting-started.html) goes through it step by step.

| File | For whom |
| --- | --- |
| [UltraRocket.exe](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest/download/UltraRocket.exe) | Everyone. Works right away. 181.7 MB |
| [UltraRocket-small.exe](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest/download/UltraRocket-small.exe) | PCs that have the [.NET 8 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/8.0) (x64). 10.7 MB |

## Good to know before you open it

- **Windows asks for administrator rights.** Changing the priority of other programs and the power plan is not possible without them. Installed as an app, only a small helper has them.
- **Windows may say "unknown publisher".** The app has no paid signing certificate. Only open it if you got it from this page or from our website.
- **Every version is scanned with Microsoft Defender** before it goes online. If your antivirus still blocks it, leave it blocked and tell us.
- **It leaves games alone.** It never reads or changes a game's memory, puts nothing into it, and never touches anti-cheat programs. Presets only change settings files, and only when you say so.
- **It writes down what was there before** it changes anything, and puts it back when Boost ends, even after a crash.

## Security and privacy

- Updates are signed, and the app refuses any that are not. [How that works, and how to report a problem](SECURITY.md)
- Signing in saves your Discord name and ID, your plan, when you used UltraRocket, and the IP addresses you used it from, for 90 days. Never your password, email or messages. Your games, FPS results and settings stay on your PC, unless you choose to share them. [Everything about your data](https://elychloenewton-boop.github.io/gameboost-updater/privacy.html)
- The source code is not public.

## Questions

**Will it give me more FPS?** It depends on your PC, and some gain nothing. Boost helps most when other programs get in your game's way. If your graphics card is already working as hard as it can, a lower graphics preset helps more. The app measures it and tells you either way.

**Can I get banned for using it?** UltraRocket never puts anything inside a game. The one thing it can put on top of a game is the numbers window, which is off until you turn it on: an ordinary Windows window, which can cost a few FPS and may not show over every full-screen game. No game maker has approved it, so nobody can promise it for every game.

**Can it hold my FPS at 30 or 60?** Boost never sets an FPS limit. If a game is being held at one, UltraRocket tells you where to look.

## When something does not work

- **It does not open:** say yes when Windows asks for administrator rights, and look next to the clock: it may be running already. The small file needs the .NET 8 Desktop Runtime.
- **Boost does not start with a game:** check that the game is on the Games page and that UltraRocket is running.
- **A setting did not go back:** open Boost settings and choose "Put everything back".

More steps are on the [support page](https://elychloenewton-boop.github.io/gameboost-updater/support.html). If they do not help, open a ticket in our [Discord](https://discord.gg/tJJMPaShnv).

## Remove it

Open Windows Settings > Apps, pick UltraRocket and uninstall it. It puts your settings back first. If you never made it an app, choose "Put everything back" in Boost settings, close it and delete the file.

---

UltraRocket is not made or supported by Epic Games, Roblox, Microsoft or any other game company.
`update.json` in each release is the signed list the app checks for updates.
