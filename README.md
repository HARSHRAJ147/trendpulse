<div align="center">

# TrendPulse

### **Spotting Every Peak, Solving Every Dip.**

A real-world, 100% client-side **Business Intelligence Platform** that transforms your raw company spreadsheets into **Monthly Profit & Loss dashboards**, **Price ↑↓ trackers**, **Power BI-style visual explorers**, **AI diagnostics**, and **narrated 12-Month HD Video Explainers** — with zero backend and zero demo data.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Privacy](https://img.shields.io/badge/Privacy-100%25%20Client--Side-10B981?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)
![Live Site](https://img.shields.io/badge/Live%20Website-GitHub%20Pages-00C853?style=flat-square&logo=githubpages&logoColor=white)

**[🌐 Open Live Website → https://harshraj147.github.io/trendpulse/](https://harshraj147.github.io/trendpulse/)**

</div>

---

## ✨ Why TrendPulse?

Most business owners spend hours buried in spreadsheets trying to answer three simple questions:
1. **Where is profit rising?**
2. **Where is loss happening (and which month hurt the most)?**
3. **What needs fixing right now?**

**TrendPulse** answers all three instantly — directly in your browser using **IndexedDB** persistence, so your private company records never leave your device.

---

## 🚀 Key Features

| Module | What It Does |
| --- | --- |
| **📁 Persistent Data Folders** | Upload `.CSV`, `.TSV`, `.XLSX`, or `.XLS` files, paste directly from Excel/Google Sheets, or enter 12-month numbers. Each folder saves locally in **IndexedDB** with full **JSON Backup & Restore**. |
| **📊 Embedded Power BI Studio** | Switch live between **Bar**, **Line**, **Area**, **Combo**, **Donut**, and **Scatter** charts. Choose X/Y fields, `SUM / AVG / MAX / MIN / COUNT`, Top N, sorting, slicers, and pin custom visuals to your own board. |
| **💰 Monthly Profit & Loss (P&L)** | Auto-detects `Profit`, `Revenue − Cost`, or baseline variance. Separates **All P&L**, **Profit Only**, **Losses Only**, and **Monthly Rev vs Cost** with Heavy Loss alerts, heatmaps, and CSV export. |
| **📈 Price ↑↓ & Monthly Issues** | Tracks monthly average/unit price movement and flags exact monthly problems right beside a **Sticky Side-by-Side Live Analysis** panel with a clickable 12-month strip. |
| **🤖 TrendPulse AI Advisor** | Scans your real rows to explain *what is happening* and *what is needed*, plus a bilingual **Hindi / English Q&A Copilot** grounded strictly in your uploaded data. |
| **🎬 AI YouTube Video Studio** | Turns any uploaded file into a **12-Month Month-by-Month** or **Full Story** 16:9 narrated video (`Web Speech API` Hindi/English + SFX chimes + live equalizer + **HD `.webm` download**), plus a **YouTube Link AI Explainer**. |
| **⚡ Pulse Radar & Data Studio** | Z-score anomaly detection, live sensitivity tuner, linear forecasting, Pearson correlation radar, schema remapping, quality audit, executive brief (EN/HI), and What-If recovery simulator. |

---

## 📋 Recommended CSV / Excel Format

TrendPulse auto-detects column names, and you can also remap them anytime inside **Data Studio**. Example headers:

```csv
Date,Category,Region,Revenue,Total_Cost,Orders,Returns,Profit
YYYY-MM-DD,Product_or_Dept,Location,0,0,0,0,0
```

---

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3.4
- **Charts & Animation:** Recharts, Framer Motion, Lucide React
- **Data Parsing:** PapaParse (CSV/TSV), SheetJS `xlsx` (Excel)
- **Storage:** Browser IndexedDB + JSON Backup/Restore
- **Voice & Video:** Web Speech API, Web Audio API, HTML5 Canvas + `MediaRecorder` (`.webm`)

---

## 📦 Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/HARSHRAJ147/trendpulse.git
cd trendpulse

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev

# 4. Build for production
npm run build
```

---

## 🗂️ Project Structure

```text
trendpulse/
├── .github/workflows/ci.yml      # Automated GitHub Actions build check
├── index.html                    # App entry + Open Graph / SEO meta tags
├── vercel.json                   # Ready-to-deploy SPA routing config
├── vite.config.js                # Code-splitting & production build config
└── src/
    ├── App.jsx                   # Workspace state & IndexedDB orchestration
    ├── main.jsx                  # Root mount wrapped in ErrorBoundary
    ├── index.css                 # Theme tokens, glassmorphism & animations
    ├── lib/
    │   ├── storage.js            # IndexedDB persistence + JSON backup/restore
    │   ├── analyticsEngine.js    # Anomaly detection, regression & correlation
    │   ├── pnlEngine.js          # Monthly Profit & Loss classifier
    │   ├── monthlyFolderEngine.js# Price ↑↓ & monthly issue detector
    │   ├── aiAdvisorEngine.js    # Diagnostic scan & bilingual Q&A copilot
    │   ├── videoScriptBuilder.js # 12-month storyboard & .webm recorder
    │   ├── aiVoiceEngine.js      # Speech synthesis, SFX chimes & YouTube parser
    │   └── format.js             # Number, currency & date helpers
    └── components/
        ├── LandingPage.jsx       # Upload dropzone, AI Video card & Folder Vault
        ├── StudioDashboard.jsx   # Main BI workspace & navigation
        ├── DataFoldersTab.jsx    # Folders + Embedded BI + Side Analysis
        ├── MonthlyPnLTab.jsx     # Separate Profit / Loss / Monthly P&L
        ├── PowerBIStudioTab.jsx  # Interactive multi-chart visual builder
        ├── AIAdvisorTab.jsx      # AI diagnostic command center & chat
        ├── VideoExplainerTab.jsx # 16:9 narrated player & YouTube Link AI
        ├── TrendChart.jsx        # Pulse Radar switchable anomaly chart
        ├── AnomalyInspector.jsx  # Root-cause attribution panel
        ├── DriversTab.jsx        # Segment scorecards & correlation radar
        ├── ExecutiveBriefTab.jsx # EN/HI summary & What-If simulator
        ├── DataStudioTab.jsx     # Schema mapper, quality audit & table
        ├── FileDropModal.jsx     # Upload, Excel paste & 12-month entry modal
        ├── ErrorBoundary.jsx     # Graceful runtime error recovery screen
        └── Logo.jsx              # TrendPulse custom brand mark
```

---

## 🌐 Deployment

### Vercel (Recommended — 1 Click)
Import the GitHub repo on [Vercel](https://vercel.com/) — `vercel.json` is already configured.

### GitHub Pages
Because `vite.config.js` sets `base: './'`, the built `dist/` folder works cleanly on static hosts without broken asset paths.

---

## 📸 Screenshots

> *Add your own screenshots inside a `docs/` folder and link them here after publishing.*

---

## 📄 License

Released under the [MIT License](LICENSE).
