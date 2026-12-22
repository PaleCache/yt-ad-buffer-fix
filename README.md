
<p align="center">
  <img src="./extension/icon-128.png" alt="R00TED Logo" width="128">
</p>

# YT Ad Buffer Fix

YT Ad Buffer Fix is a browser extension that opens YouTube videos in a standalone embedded player.

Features include:
- Standalone YouTube player
- Playlist support
- Interactive playback queue
- Queue searching and navigation
- Shuffle playlists and mixes
- Save playlists
- Playback recovery and retry handling
- Configurable player server
- Debug logging

## Keep it decentralized

**Don't rely on a single server. Run your own instance!**

YT Ad Buffer Fix is designed to let anyone host their own copy of the player. While an official instance is provided for convenience, you're encouraged to host your own whenever possible.

Running your own instance helps keep the project decentralized, accessible, and in the hands of its community.

You don't need an expensive server or complicated backend. The player is a static website that can be hosted for free with GitHub Pages or run locally using Node.js or Python.

By hosting your own instance, you:
- Reduce reliance on the official server.
- Help distribute hosting across the community.
- Keep control over your own player instance.
- Can customize and modify the player however you like.
- Help make the project more resilient and community-driven.

**See [Self-hosting the player](#self-hosting-the-player) below to get started.**

**Official player:** https://palecache.github.io/yt-ad-buffer-fix/

**Repository:** https://github.com/PaleCache/yt-ad-buffer-fix

---

## Installation

### Firefox

Install the extension through the Firefox Add-ons store:

https://addons.mozilla.org/

Search for **YT Ad Buffer Fix**.

### Google Chrome, Brave etc..

Chrome users can install the extension manually using Developer Mode.

1. Download the project from GitHub:

   https://github.com/PaleCache/yt-ad-buffer-fix

2. Click **Code → Download ZIP**.
3. Extract the downloaded ZIP somewhere permanent on your computer.
4. Open Chrome and navigate to:

   `chrome://extensions/`

5. Enable **Developer mode** in the top-right corner.
6. Click **Load unpacked**.
7. Select the extracted extension folder containing `manifest.json`.

That's it! The extension should now appear in your installed extensions.

**Updating the extension:**

1. Download the latest version from GitHub.
2. Replace your existing extension files with the updated files.
3. Navigate to `chrome://extensions/`.
4. Click the Reload button on YT Ad Buffer Fix.

The same installation method works with other Chromium-based browsers, including Brave and Microsoft Edge.

---

## Self-hosting the player

You don't have to use the official hosted player. In fact, hosting your own is encouraged!

YT Ad Buffer Fix allows you to configure your own player server. You can use GitHub Pages, Node.js, or Python.

The player is a static website. You don't need a VPS, database, or complicated backend.

### Option 1: GitHub Pages (Free)

GitHub Pages is the easiest way to host your own player.

**Step 1 – Fork the repository**

Visit:

https://github.com/PaleCache/yt-ad-buffer-fix

Click **Fork** to create your own copy.

**Step 2 – Enable GitHub Pages**

1. Open your forked repository.
2. Navigate to **Settings → Pages**.
3. Under Build and deployment, select **Deploy from a branch**.
4. Select the `main` branch.
5. Select `/ (root)` as the folder.
6. Click Save.

GitHub will automatically publish your website.

**Step 3 – Get your player URL**

Your player URL will look like this:

`https://YOUR-USERNAME.github.io/yt-ad-buffer-fix/`

Replace `YOUR-USERNAME` with your GitHub username.

Make sure your deployed website contains all the required player files:

- `index.html`
- `extras.js`
- `icon.svg`
- `privacy.html`

**Step 4 – Configure the extension**

1. Open YT Ad Buffer Fix.
2. Find the **Server URL** setting.
3. Replace the default URL with your GitHub Pages URL.
4. Click outside the input to save.
5. Click **Connect** to verify the connection.

Your extension will now use your own hosted player.

Any modifications you make to your fork can be deployed through GitHub Pages.

---

### Option 2: Host locally using Node.js

If you prefer Node.js, you can host the player using a lightweight static HTTP server.

**Requirements:**
- Node.js
- npm

**Step 1 – Clone the repository**

Open a terminal and run:

```bash
git clone https://github.com/PaleCache/yt-ad-buffer-fix.git
cd yt-ad-buffer-fix
```

**Step 2 – Start the server**

Run:

```bash
npx http-server . -p 8000
```

If prompted to install `http-server`, confirm the installation.

**Step 3 – Open your player**

Your player should now be available at:

`http://localhost:8000/`

**Step 4 – Configure the extension**

1. Open YT Ad Buffer Fix.
2. Find the **Server URL** setting.
3. Change it to:

   `http://localhost:8000/`

4. Click outside the input to save.
5. Click **Connect** to verify the connection.

**Stopping the server:** Press `Ctrl + C` in your terminal.

**Updating:** Pull the latest changes from GitHub and restart the server.

---

### Option 3: Host locally using Python

You can also use Python if you don't want to install additional Node.js packages.

**Requirements:**
- Python 3

**Step 1 – Download the player files**

Download the repository:

https://github.com/PaleCache/yt-ad-buffer-fix

Extract it and open a terminal in the directory containing `index.html`.

**Step 2 – Start the server**

Run:

```bash
python3 -m http.server 8000
```

**Step 3 – Open your player**

Your player should now be available at:

`http://localhost:8000/`

**Step 4 – Configure the extension**

Open the extension settings and change Server URL to:

`http://localhost:8000/`

Click outside the input to save, then click **Connect**.

**Stopping the server:** Press `Ctrl + C` in your terminal.

---

## Local hosting troubleshooting

### Autoplay and sound issues in Chrome and Brave

Chrome and Brave may block sound playback on locally hosted instances depending on their site permissions.

If videos autoplay muted or don't play correctly:

1. Open `chrome://settings/content/sound` in Chrome or Brave.
2. Find the section allowing websites to play sound.
3. Add your local player address:
   - `http://localhost:8000`
   - or `http://127.0.0.1:8000`
4. Reload your player.

This can allow your locally hosted instance to autoplay with sound, just like the official HTTPS version.

### Videos not playing locally

Some videos may fail to play when using a locally hosted HTTP instance, even if they work correctly on the official HTTPS player.

If you encounter playback problems:

1. Try using `http://localhost:8000/` instead of `http://127.0.0.1:8000/`.
2. Make sure you're accessing the player through the local HTTP server, not opening `index.html` directly.
3. Check the browser console for YouTube player errors.
4. If a video still doesn't work locally, try using an HTTPS-hosted instance.

Local hosting may not provide exactly the same playback compatibility as an HTTPS-hosted instance.

---

## Extension settings

YT Ad Buffer Fix includes several configurable options.

| Setting | Description |
|---|---|
| Enabled | Enable or disable video interception. |
| Open in new tab | Open videos in a new tab instead of replacing YouTube. |
| Show toast | Show the notification on YouTube. |
| Shuffle playlists | Randomize playlist and mix playback. |
| Server URL | Choose which player server to use. |
| Debug | Enable diagnostic logging. |

### Server URL

The Server URL setting allows you to choose which player instance the extension uses.

The default URL points to the official PaleCache-hosted player:

`https://palecache.github.io/yt-ad-buffer-fix/`

You can replace this with any compatible hosted or locally running copy.

Use the **Connect** button to check connectivity, **Test** to open a test video, or **Reset** to restore the default server.

Your server URL is saved in your browser.

---

## Privacy

YT Ad Buffer Fix stores settings and related data locally in your browser.

The developer does not receive your saved playlists, settings, or debug logs.

The player uses YouTube services to play videos and retrieve related information.

For more information, see the included `privacy.html`.

---

## Donations

If you enjoy YT Ad Buffer Fix and would like to support its development, donations are appreciated!

**Monero (XMR)**

```text
455KNy55xW9cK4sGknaHwEHD7s3RYcS1nb3bdACZVNpJDey47BegHWpjUghbPu64xxMi2fZwqG95wfextdwDcXbbALSDFVw
```

Thank you for supporting independent development! 🩵

---

## Contributing

Feel free to fork the project, modify the player, host your own version, or contribute improvements.

If you find a bug or have a suggestion, open an issue:

https://github.com/PaleCache/yt-ad-buffer-fix/issues

---

## Credits

**YT Ad Buffer Fix**

Made with 🩵 by PaleCache.

Thanks to everyone who uses, tests, contributes to, and improves the project.
