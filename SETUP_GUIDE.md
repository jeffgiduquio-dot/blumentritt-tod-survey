# Setup & Deployment Guide — Blumentritt TOD Delphi-AHP Web Survey

Follow these four steps to connect the web survey to your private Google Sheet and publish it on GitHub Pages.

---

## Step 1: Deploy `Code.gs` inside Your Private Google Sheet

1. Open your private Google Spreadsheet **`Blumentritt_TOD_Delphi_AHP_Live_Dashboard`** in Google Drive (`jeffgiduquio@gmail.com`).
   - **Privacy Check:** Keep the Google Sheet **private (Restricted — Only you)** so no expert emails or raw logs are ever publicly visible.
2. In the top menu, click **Extensions → Apps Script**.
3. Delete any starter code in `Code.gs`, paste the entire contents of `blumentritt-tod-survey/Code.gs`, and click **Save** (`Ctrl+S`).
4. Click **Deploy → New deployment**:
   - **Select type:** `Web app`
   - **Description:** `Blumentritt TOD Delphi-AHP Bridge v1`
   - **Execute as:** `Me (jeffgiduquio@gmail.com)`
   - **Who has access:** `Anyone`
     *(Why "Anyone" is safe: panelists can only append new rows via `POST` or read anonymous aggregate Round 1 statistics via `?action=r1_stats` — nobody can browse your Google Sheet, emails, or other panelists' individual submissions.)*
5. Click **Deploy**, authorize the script when prompted, and copy the **Web app URL** ending in `/exec`.

---

## Step 2: Paste the `/exec` URL into `config.js`

1. Open `blumentritt-tod-survey/config.js`.
2. Replace `DEFAULT_APPS_SCRIPT_URL`:
   ```js
   const DEFAULT_APPS_SCRIPT_URL =
     "https://script.google.com/macros/s/YOUR_ACTUAL_DEPLOYMENT_ID/exec";
   ```
3. *(Optional Testing Shortcut)* Before editing `config.js`, you can test any deployment live by appending `?endpoint=YOUR_EXEC_URL` to `index.html`, `round1.html`, or `round2.html` in the browser address bar.

---

## Step 3: Publish `blumentritt-tod-survey/` on GitHub Pages

1. Sign in to GitHub (`github.com`) and create a public repository named **`blumentritt-tod-survey`**.
2. Upload all files inside `Fifth Year/ADSGN9AS/blumentritt-tod-survey/` (`index.html`, `round1.html`, `round2.html`, `ahp-engine.js`, `config.js`, `styles.css`, `README.md`, `SETUP_GUIDE.md`) to the `main` branch root.
   *(Do not upload any private spreadsheets or personal credential files.)*
3. In the repository on GitHub, go to **Settings → Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `(root)` → click **Save**.
4. Wait ~1–2 minutes for GitHub Pages to publish your live URL:
   `https://<YOUR_GITHUB_USERNAME>.github.io/blumentritt-tod-survey/`

---

## Step 4: Regenerate QR Codes & Update Formal Expert Letters

Once your live GitHub Pages URL is active, run the QR generator and letter builder from `Fifth Year/ADSGN9AS/Design9a_TOD_Assets/Permits_and_Letters/`:

```powershell
python generate_qr.py --url https://<YOUR_GITHUB_USERNAME>.github.io/blumentritt-tod-survey/
python build_permits_and_letters.py
```

This automatically updates:
- `qr_codes/qr_survey_hub.png`, `qr_round1.png`, `qr_round2.png`, and `qr_config.json`
- `Blumentritt_TOD_Survey_QR_Scan_Card.png` & `.pdf`
- `Blumentritt_Expert_Survey_Formal_Letters.docx` and `survey_letters/02_...` & `04_...` with your exact live QR code and URL!
