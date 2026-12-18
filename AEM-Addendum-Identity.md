# AEM — Addendum: Icon and Name

*A new app icon · "AEM: Android Emulator Manager" in the title bar · one clean identity break*

*(Written against the working tree at `e64ca74`, version 0.2.3, read from the repo on disk.)*

## What you'll build

- Your new app icon installed correctly on both platforms, generated from the SVG so every size is drawn from vectors
- `AEM` where the operating system shows the app's name, and `AEM: Android Emulator Manager` in the title bar
- One deliberate identity break instead of three accidental ones

## Before you start — something to decide first

Your working tree already changes the bundle identifier:

```
v0.2.0, v0.2.1, v0.2.2   com.neycasilla.aem
working tree (0.2.3)     com.neighapps.aem      ← commit 374f8f6, not released
```

That's a bigger change than it looks, and it's unreleased, which is lucky. The identifier is the app's identity to the operating system:

| What it controls | What happens when it changes |
| --- | --- |
| MSI `UpgradeCode` GUID | Windows installs 0.2.3 **beside** 0.2.2 instead of over it. Two entries in Programs & Features |
| macOS `CFBundleIdentifier` | macOS treats it as a different application entirely |
| Log directory | `~/Library/Logs/com.neycasilla.aem` → `…neighapps…`; old logs orphaned |
| Anything keyed by identifier | Starts from scratch |

So if you ship 0.2.3 as it stands, existing installs won't update to it — they'll sit on 0.2.2 believing they're current, or end up with two copies.

**The good news is the timing.** You haven't announced. The install base is your Mac and the Windows test PC. If you are ever going to change the app's identity, this is the last cheap moment to do it, and it costs two manual reinstalls.

So rather than avoiding the break, take all of it at once:

- the identifier you've already changed
- `productName`, for the name
- the icon

One release, one break, one line in the notes. Then never again — after you announce, each of these costs every user a manual reinstall.

**If you'd rather not break anything**, revert the identifier in `374f8f6` to `com.neycasilla.aem` and skip Part C's `productName` change, taking only the window title from Part B. That gets you most of the visible rename at zero risk.

The rest of this assumes you're taking the break, and ships it as **0.3.0** alongside the device-settings work.

---

## Part A — The icon

### The icon you chose

Three stacked devices, the front one showing a terminal prompt, in green on a near-black tile. It reads immediately as *several virtual devices, driven by a developer tool* — which is the app in one picture. The stack says "manager" far better than a single device does, and the `>_` says what kind of program this is without a word of text.

It also, correctly, has **no Android robot on it.** The Bugdroid is Google's trademark and AEM is unofficial, so a mascot would imply an endorsement that doesn't exist. The green sits close to Android's brand green, which is fine — colour alone carries no such implication, and the name already says what the tool is for.

### Step A0 — Use the SVG, not the PNG

The first PNG had a problem worth knowing about: its corners were painted white rather than cut out — every pixel fully opaque — which would have shown as a white square in the Dock and the taskbar.

**The SVG has no such problem, structurally.** Its first element is the rounded tile itself:

```xml
<rect x="64" y="64" width="896" height="896" rx="200" fill="#0E1512"/>
```

There is no full-canvas background behind it, so everything outside the tile is simply absent, and absent is transparent. A rasterised check confirms corner alpha 0, centre alpha 255.

Keep the SVG as the source of truth in the repo — `src-tauri/app-icon.svg`. It's editable text, so a colour change or a nudged stroke is a one-line edit rather than a round trip through a design tool and back into a flattened PNG.

> **Note:** the file carries about 8 KB of C2PA provenance metadata in a `<metadata>` block. Renderers ignore it and it has no effect on the output; strip it if you'd rather not carry it in the repo.

### Step A1 — Generate the icon set

Tauri's icon generator takes a PNG **or an SVG** — its input is documented as a "squared PNG or SVG file with transparency", and the CLI branches internally on which it got. Your `@tauri-apps/cli` is `^2.11.4`, well past where that support landed.

Put the SVG at `src-tauri/app-icon.svg` and point the command at it. The default input is `./app-icon.png`, so the path is not optional here:

```bash
npm run tauri -- icon ./src-tauri/app-icon.svg
```

That writes every size Tauri needs into `src-tauri/icons/` — the PNGs, `icon.icns` for macOS, `icon.ico` for Windows, and the `Square*Logo.png` set for the Microsoft Store. The `bundle.icon` array in `tauri.conf.json` already points at those filenames, so **no config change is needed**.

Commit the generated files. They're build inputs, not build outputs.

> **Note:** the `--` matters. `npm run tauri icon ...` can swallow the arguments depending on your npm version; `npm run tauri -- icon ...` always passes them through.

### Step A2 — Know what the generator does not do

**It does not round the corners, and it does not mask anything.** The squircle and its transparency have to be in the source — which with the SVG they are.

**It has no per-size artwork.** Every size comes from the one source. With an SVG that means each size is rasterised from the vectors at its target resolution rather than downscaled from a 1024 bitmap, which is a genuine if modest improvement at 32 and 16px — strokes are drawn at the size they'll be seen rather than averaged away.

It doesn't change what the design can carry at that size:

| Size | What reads |
| --- | --- |
| 128 | Everything — stack, front device, prompt |
| 64 | Stack and prompt both hold |
| 32 | Device shape holds; the prompt softens to a mark |
| 16 | A dark tile with a green mark |

That 16px row is honest rather than alarming — almost any icon with internal detail ends up there, and 16px mostly appears in Windows Explorer's small-icon view and Alt+Tab. The Dock, the taskbar and the Start menu all draw larger.

If it ever bothers you, the fix is a hand-authored `icon.ico` whose 16 and 32 layers carry a simplified mark — one device, no stack — while the larger layers keep the full drawing. Tauri will use an `icon.ico` you place in `src-tauri/icons/` yourself; just don't re-run `tauri icon` afterwards or it will be overwritten.

### Step A3 — Clearing the old icon

macOS caches icons aggressively, and after rebuilding you will very likely still see the old one. That's the cache, not a failed build:

```bash
rm -rf ~/Library/Caches/com.apple.iconservices.store
killall Dock Finder
```

Windows caches too, though it usually picks up a changed `.exe` on its own. If it doesn't, log out and back in.

**Test it:** build, install, and look at the Dock or taskbar at its normal size — not at the 1024 PNG. An icon that only works at full size isn't finished.

---

## Part B — The name in the title bar

### A colon can't go in `productName`

`productName` becomes filenames: the executable, the `.app` bundle, the `.msi` and `.exe` installers. Windows filenames cannot contain `:`, so `"AEM: Android Emulator Manager"` as a product name breaks the Windows build.

The name splits in two, which is the normal pattern:

| Surface | Source | Value |
| --- | --- | --- |
| Title bar, Windows taskbar | `app.windows[0].title` | `AEM: Android Emulator Manager` |
| macOS menu bar, Finder, Dock | `productName` | `AEM` |
| Installer and binary filenames | `productName` | `AEM` |

### Step B1 — The window title

`src-tauri/tauri.conf.json`:

```json
  "app": {
    "windows": [
      {
        "title": "AEM: Android Emulator Manager",
        "width": 800,
        "height": 600
      }
    ],
```

This one is free-form and risk-free — change it whatever you decide about Part C.

> **Note on the Spanish build:** leave this untranslated. "Android Emulator Manager" is the product's name, not UI copy. Translating a product name makes it harder to search for and harder to talk about in a bug report.

### Step B2 — The product name

```json
  "productName": "AEM",
```

From here the Mac app is `AEM.app` and the installers are `AEM_0.3.0_x64-setup.exe` and friends. Read Part C before doing this.

---

## Part C — Taking the break cleanly

### Step C1 — Make all the identity changes in one commit

The identifier (already changed), `productName`, the window title, and the icon. One commit, one version, one explanation.

Keep `mainBinaryName` unset — it defaults to `productName`, which is what you want.

### Step C2 — Fix what references the old identity

The README already points at the new log path (`com.neighapps.aem`) — that's right for 0.3.0 and wrong for anyone still on 0.2.2. Add a line saying the path changed in 0.3.0, since bug reports will come from both.

Check the DMG background too. It says `xattr -cr /Applications/aem.app`, and after the rename the bundle is `AEM.app`. The command in a picture cannot be fixed after the fact, so regenerate it with the new name before building:

```bash
python3 src-tauri/tools/make_dmg_background.py
```

That's the kind of thing that silently goes stale: the installer keeps telling people to run a command against a path that no longer exists, and the app looks broken for a reason nobody can see.

### Step C3 — Say it in the release notes

```markdown
### Upgrading from 0.2.x

0.3.0 changes the app's internal identifier, so **your existing install will not
update to it automatically**. Download and install 0.3.0 by hand, then remove the
old copy:

- **macOS:** drag `aem.app` to the Trash. The new one is `AEM.app`.
- **Windows:** uninstall "aem" from Settings → Apps.

Your devices and downloaded Android images are untouched — they live outside the
app and the new version picks them up. This is a one-time break.
```

That last sentence is the one that matters. A user told their app can't update assumes their devices are going too, and the 2 GB of system images are the part they'd actually mind losing. They live in `~/.android/avd` and the SDK folder, neither keyed by the identifier, so nothing is lost.

### Step C4 — Verify the break is only a break

After releasing 0.3.0:

1. On a machine with 0.2.2 installed, launch it. You should get **no** update banner — that's the expected failure, and seeing it confirms the break is the one you planned rather than a broken `latest.json`.
2. Install 0.3.0 by hand. It should appear beside 0.2.2, not over it.
3. Confirm 0.3.0 lists the devices you created in 0.2.2. If it doesn't, something *is* keyed by the identifier and that's worth knowing before anyone else is affected.
4. Remove 0.2.2.
5. Then tag 0.3.1 with a trivial change and confirm the banner appears in 0.3.0 — proving the updater still works on the new identity.

Step 5 is the real one. Everything else just confirms the break; only a successful 0.3.0 → 0.3.1 update proves you're back on solid ground.

---

## What to test

- [ ] `npm run tauri -- icon ./src-tauri/app-icon.svg` succeeds and regenerates `src-tauri/icons/`
- [ ] The generated `32x32.png` opens with transparent corners — the quickest proof the SVG rasterised as intended
- [ ] The Dock and the taskbar show rounded corners, not a white square
- [ ] The icon looks right at its normal size in both, not just at 1024
- [ ] The title bar reads `AEM: Android Emulator Manager` on both platforms
- [ ] The macOS menu bar reads `AEM`
- [ ] Installer filenames carry `AEM`, and the Windows build succeeds — a colon anywhere in `productName` fails here
- [ ] The DMG background names `AEM.app`, matching the bundle it ships beside
- [ ] 0.2.2 shows no update banner (expected), and a hand-installed 0.3.0 still lists your existing devices
- [ ] 0.3.0 → 0.3.1 updates normally

The second-to-last is the one that would hurt to discover later.

## Known limits

- **The icon loses its detail at 16px**, as Step A2 sets out. Fixable with a hand-authored `.ico` if it ever matters; not worth doing pre-emptively.
- **The tile is very dark.** Against a dark Dock or taskbar it reads as a floating green mark rather than a tile, which is distinctive but means the shape of the icon comes from the artwork, not the tile. Worth looking at on a dark taskbar before deciding it's finished.
- **The identifier break cannot be undone for anyone who already installed.** That's why it goes out now rather than after an announcement.

*End of addendum — AEM Icon and Name*
