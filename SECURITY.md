# Security

## Report a problem

Please do not post a security problem here: everyone can read it. Open a ticket in our [Discord](https://discord.gg/tJJMPaShnv) and write "security" in the first line. Only you and our team can read a ticket.

Tell us the version, what you did and what happened. Please give us time to fix it before you share it.

## Which versions get fixes

Only the newest one. UltraRocket updates itself, so most people have it already.

## How updates are checked

Each release has a file `update.json` with the SHA-256 fingerprint of every download. That list is signed with a key that never leaves our own PC. The app holds the matching public key and refuses an update when the signature or a fingerprint is wrong.

## Check your download

Open PowerShell in the folder of the file:

```powershell
Get-FileHash .\UltraRocket.exe
```

The result has to be the same as the fingerprint GitHub shows beside the file in the [newest release](https://github.com/elychloenewton-boop/gameboost-updater/releases/latest).

## What it never does

- Switch off your antivirus, Windows security or anti-cheat
- Read or change a game's memory, or load anything into a game
- Install drivers, or press keys for you
- See your Discord password
