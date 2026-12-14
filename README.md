# Christmas Quiz Night: live party quiz

Questions show on your screen. Players scan a QR code, type a name and answer on their phones. Scores are kept for you, and the rankings show after every round with a podium at the end. It was tested with 50 players at once.

- **Host screen:** `https://YOUR-APP-ADDRESS/host?key=YOUR-HOST-KEY`
- **Players:** scan the QR code on the host screen (no app, no account)

---

## Put it online (free, about 15 minutes, done once)

You need a free **GitHub** account (stores the files) and a free **Render** account (runs the game).

### 1. Upload the files to GitHub
1. Sign in at github.com, click **+** (top right) → **New repository**.
2. Name it `christmas-quiz`, choose **Public**, click **Create repository**.
3. On the next page click **uploading an existing file**.
4. Drag in everything from this folder: `package.json`, `server.js`, `questions.js`, `README.md` and the whole `public` folder.
5. Click **Commit changes**.

### 2. Run it on Render
1. Sign up at render.com (you can sign in with GitHub).
2. Click **New** → **Web Service** → open the **Public Git Repository** tab.
3. Paste your repository address (for example `https://github.com/yourname/christmas-quiz`) and click **Connect**.
4. Use these settings:
   - **Language:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Under **Environment Variables** add `HOST_KEY` with a secret word only you know (for example `jinglebells2026`).
6. Click **Create Web Service**. When it says **Live**, your address appears at the top, like `https://christmas-quiz-ab12.onrender.com`.

Your host screen is that address + `/host?key=` + your secret word.

---

## On the day

1. **5–10 minutes before**, open your host link on the computer you will share. The free server sleeps when nobody has used it for 15 minutes and takes about a minute to wake up.
2. Click **Setup** and drop in the **employee photos** for the memory round. Each file name becomes the person's name (for example `Maria Santos.jpg`), and you can fix names there. Photos stay in your browser and are never uploaded.
3. Share your screen on the call. Everyone scans the QR code and their names pop up in the lobby. Click × to remove a duplicate or a joke name.
4. Click **Start the game**. Use the red button at the bottom (or press **Space**) to move on. Each question ends when time runs out or everyone has answered, and you can end it early.
5. After each round the top 10 show. After the last round you get the podium.

**Rehearse first:** In Setup, click **Add 5 test players**. These pretend players answer by themselves, so you can run the whole game alone. Afterwards click **Remove test players** and **Reset all scores to 0**.

If a player's phone drops or they close the page, they just open the link again. They come back with the same name and score.

---

## Scoring

- Easy up to **1,000**, Moderate up to **2,000**, Hard up to **4,000** points per question. That keeps your 1 / 2 / 4 balance.
- A correct answer earns between half and all of those points. Faster answers earn more, like Kahoot.
- Hard round: capitals, spaces, hyphens, punctuation and a leading "the" are ignored, but spelling must be right. You can list more accepted spellings in `questions.js`.

## Changing questions

Edit `questions.js` on GitHub (open it and click the pencil icon), then **Commit changes**. Then go to Render and click **Manual Deploy → Deploy latest commit**. A deploy restarts the game, so don't deploy during the party.

Note: a public GitHub repository can be seen by anyone who finds it, answers included. To hide it, make the repository private and connect GitHub to Render in Render's account settings.

---

## Backup: run it from your own computer

If Render isn't an option, you can run the game from the laptop you host on:
1. Install **Node.js** (LTS) from nodejs.org.
2. Open a terminal in this folder and run `npm install`, then `npm start`.
3. To let people join from outside your Wi-Fi, install Cloudflare's `cloudflared` and run `cloudflared tunnel --url http://localhost:3000`. It prints an `https://….trycloudflare.com` address. Open that address + `/host?key=christmas` as the host screen.

Keep the laptop awake and the terminal open for the whole game.
