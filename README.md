# UltraRocket

**Gives your games more of your PC while you play, and puts everything back when you stop.**

For Windows 10 and 11. Free, no ads; you sign in with Discord. It used to be called GameBoost.

### [Download UltraRocket](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest/download/UltraRocket.exe)

[See the website](https://elychloenewton-boop.github.io/gameboost-updater/)

![The Play page with your games](pictures/play.jpg)

## What it does

- **Boost.** Your game gets the CPU first, and background apps step back. It can switch itself on when a game starts and off when it ends.
- **Finds what makes your game stutter.** It names the program that was busy when your game stuttered, so you know what to close.
- **Checks that it really helps.** It compares your FPS with and without Boost while you play, and switches off what does not help that game.
- **Graphics presets.** For Counter-Strike 2, Fortnite, Minecraft, Roblox and Rocket League. You see every change before you apply it, and can go back to your own settings.
- **Looks for what holds your PC back,** such as a screen that runs slower than it could, full memory or bad Wi-Fi.

![What made a game stutter](pictures/stutters.jpg)
*Example numbers. Yours come from your own games.*

![A game's settings, before and after](pictures/tune.jpg)

![What Boost changes, and which apps step back](pictures/settings.jpg)

## Will it give me more FPS?

It depends on your PC. Boost helps most when other programs get in your game's way. If your graphics card is already working as hard as it can, Boost changes little, and a lower graphics preset helps more. The app measures it and tells you either way.

## Which file?

| File | For whom |
| --- | --- |
| [UltraRocket.exe](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest/download/UltraRocket.exe) | Everyone. Works right away. |
| [UltraRocket-small.exe](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest/download/UltraRocket-small.exe) | A much smaller download, if you have the [.NET 8 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/8.0) (x64). |

There is nothing to set up. Open the file, and make it an app with one click if you like. It keeps itself up to date.

## Good to know before you open it

- **Windows asks for administrator rights.** Changing the priority of other programs and the power plan is not possible without them.
- **Windows may say "unknown publisher".** The app has no paid signing certificate. Only open it if you got it from this page.
- **Every version is scanned with Microsoft Defender** before it goes online. If your antivirus still blocks it, leave it blocked and wait for the next version.
- **It leaves games alone.** It never reads or changes a game's memory, puts nothing into it, and never touches anti-cheat programs. Presets only change settings files, and only when you say so.
- **It writes down what was there before** it changes anything, and puts it back when Boost ends, even after a crash.
- **What it saves about you.** Signing in saves your Discord name and ID, your plan, and when you first and last used UltraRocket. Only the developer can see that, and will remove you if you ask in our [Discord](https://discord.gg/tJJMPaShnv). Never your password, email or messages.
- **What stays on your PC.** Your games, FPS results and settings. The app also goes online for updates, the price of Pro, and the ping test when you start one.
- **The source code is not public.** Updates are signed, and the app refuses any that are not.

## Remove it

Open Windows Settings > Apps, pick UltraRocket and uninstall it. If you never made it an app, close it in the tray and delete the file.

---

UltraRocket is not made or supported by Epic Games, Roblox or Microsoft.
`update.json` in each release is the signed list the app checks for updates.
