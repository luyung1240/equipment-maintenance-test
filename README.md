# Campus Building Equipment Repair & Maintenance Management System

A lightweight, serverless Facility Management (FM) web application designed to streamline equipment asset tracking, fault reporting, and maintenance workflows across university campus buildings (demonstrated with the Engineering & Technology Building, Floors 1F–6F).

* **Live Deployment URL:** https://luyung1240.github.io/equipment-maintenance-test/
* **Sample Data Directory:** [`sample_data/`](./sample_data/)

---

## 1. Project Title
**Campus Building Equipment Repair & Maintenance Management System**

---

## 2. Project Overview
This project is an interactive, zero-installation web dashboard built for Architecture, Engineering, and Construction (AEC) facility operations. By connecting a static frontend hosted on GitHub Pages to a cloud-based **Google Sheets** database via a **Google Apps Script Web App API**, the system synchronizes two relational worksheets (`Equipments` inventory and `Repairs` work orders) in real time.

Students, faculty, and maintenance technicians can locate assets through a 4-level cascading selector, attach client-side compressed site photos, trigger automated Gmail alerts, authenticate staff credentials before closing work orders, monitor building-wide maintenance KPIs, and toggle seamlessly between Traditional Chinese and English interfaces.

---

## 3. Problem / Context
During the Operation & Maintenance (O&M) phase of AEC building lifecycles, campus buildings house hundreds of MEP, HVAC, audiovisual, and network assets distributed across multiple floors. Traditional campus repair workflows suffer from three major bottlenecks:
1. **Ambiguous Spatial & Asset Identification:** Reporters often submit vague descriptions such as *"AC on the 3rd floor is not cooling"* without specifying exact Asset IDs, forcing technicians to make multiple site visits just to identify equipment models.
2. **Lack of Transparency & Duplicate Tickets:** Without a public status dashboard, multiple users repeatedly report the same broken device, and maintenance staff lack automated prioritization to distinguish urgent safety/teaching disruptions from routine tasks.
3. **Missing Lifecycle & Replacement Insights:** Paper logs or flat spreadsheets fail to aggregate cumulative repair counts per asset, making it difficult for facility managers to identify chronically failing equipment due for replacement.

---

## 4. Target User
* **General Campus Users (Students, Faculty, Teaching Assistants):** Need an intuitive, mobile-friendly interface to pinpoint faulty room equipment, upload site photos, and check repair status.
* **Maintenance Technicians & Engineers:** Need instant email notifications, urgency-sorted work queues, access to equipment purchase/service history, and authenticated completion logging.
* **Building Facility Managers:** Rely on live KPI metrics and failure frequency rankings to evaluate building operational readiness and plan preventive maintenance or capital replacement.

---

## 5. Input
The application processes two categories of structured input:
1. **External Cloud Database (`Google Sheets` Dual-Sheet Source):**
   * `Equipments` Sheet: `id`, `name`, `floor`, `location`, `purchaseDate`, `lastMaintenance`, `status`, `urgency`, and `repairLog`.
   * `Repairs` Sheet: `ticketId`, `timestamp`, `reporterName`, `equipmentName`, `equipmentId`, `floor`, `location`, `reporterEmail`, `urgency`, `issue`, `completed`, `repairCause`, `repairAction`, and `photoData`.
2. **Interactive User Inputs:**
   * **New Repair Request Form:** Reporter name, email address, 4-level cascading dropdown selection (`Floor` → `Room/Space` → `Equipment Name` → `Equipment ID`), urgency level (`Urgent` / `Normal`), fault description, and optional site image file.
   * **Maintenance Staff Actions:** Staff PIN authentication code (Demo PIN: `2026`), ticket completion checkbox, root cause diagnosis, and maintenance action taken.
   * **Query & UI Controls:** Repair status tabs (`All`, `Pending`, `Completed`, `Urgent Only`), equipment floor/status filters, keyword search input, and bilingual language toggle (`EN / 中文`).

---

## 6. Processing / Core Function
1. **Dual-Sheet Relational Synchronization:** Upon loading, the frontend fetches both `Equipments` and `Repairs` arrays via `HTTP GET`, joins them by `equipmentId`, and dynamically computes each asset's live operational state (`Pending Repair` if any open ticket exists, `Repaired` if all tickets are closed, or its baseline inventory status).
2. **4-Tier Priority Sorting & Filtering:** The repair queue automatically sorts and pins **Uncompleted + Urgent** tickets at the top, followed by Uncompleted + Normal tickets, while archiving completed tickets below.
3. **4-Level Cascading Device Selector:** Dynamically filters available rooms by floor, equipment types by room, and exact Asset IDs by equipment type—auto-selecting the Asset ID when only one unit exists in that space to prevent human input errors.
4. **Client-Side Image Compression:** Uses the HTML5 `<canvas>` API to proportionally resize uploaded site photos to a maximum width of `480px` and encode them as `0.65`-quality JPEG Base64 strings, ensuring reliable storage within Google Sheets' 50,000-character cell limit.
5. **Staff Authentication & Completion Guardrails:** Intercepts completion checkbox clicks if `sessionStorage` lacks staff verification, prompting for the staff PIN (`2026`) and requiring structured diagnostic and repair action logs before updating the database.
6. **Optimistic Local Cache Fallback:** Mirrors `POST` mutations to browser `localStorage` so UI updates appear instantaneously even under network latency, reconciling automatically once confirmed by the next cloud `GET` sync.

---

## 7. Output
1. **Executive KPI Dashboard Cards:** Displays real-time totals for repair tickets (referenced against total inventory count), completed cases, pending cases (highlighting urgent count), and overall completion percentage with a visual progress bar.
2. **Interactive Data Visualizations (`Chart.js`):**
   * **Repair Progress Doughnut Chart:** Visualizes the building-wide ratio of completed versus pending tickets.
   * **Top 10 Equipment Repair Frequency Horizontal Bar Chart:** Ranks assets by cumulative repair count and automatically flags devices with **≥ 3 cumulative repairs** in orange-red as replacement candidates.
3. **Persistent Database Updates & Automated Email Alerts:**
   * Appends new repair tickets to the `Repairs` worksheet (Columns A–N) and triggers `MailApp.sendEmail()` via Google Apps Script to notify facility staff immediately.
   * Updates completion status (Column K), root cause diagnosis (Column L), and repair action (Column M) upon technician sign-off.

---

## 8. System Architecture & Diagrams

### A. Workflow Diagram
```mermaid
flowchart TD
    Start([Start: Open Campus FM Web App]) --> Lang{Switch Language?<br/>EN / 中文}
    Lang -->|Click Toggle| i18n[Apply Bilingual Dictionary & Save to localStorage]
    Lang -->|Keep Current| Load[HTTP GET Dual-Sheet Data<br/>Equipments + Repairs]
    i18n --> Load
    Load --> Render[Render Dashboard: 4 KPI Cards + Doughnut + Top 10 Bar + Tables]

    Render --> Action{Select User Action}

    %% Path A: Report Issue
    Action -->|1. Report Issue| Cascade[4-Level Cascading Selection<br/>Floor → Room → Equipment → Asset ID]
    Cascade --> FormInput[Enter Reporter Info, Urgency, & Fault Description]
    FormInput --> PhotoCheck{Site Photo Attached?}
    PhotoCheck -->|Yes| Compress[HTML5 Canvas Resize & Base64 JPEG Compression]
    PhotoCheck -->|No| PostNew[HTTP POST addRepair to Repairs Sheet]
    Compress --> PostNew
    PostNew --> Mail[Apps Script Triggers MailApp Email Notification]
    Mail --> SyncUI[Update Local Cache & Re-render KPIs/Charts]

    %% Path B: Staff Completion
    Action -->|2. Check Ticket Done| AuthCheck{Staff PIN Verified<br/>in sessionStorage?}
    AuthCheck -->|No| PinModal[Prompt Staff PIN Modal - Demo: 2026]
    PinModal -->|Invalid PIN| PinErr[Show Error & Revert Checkbox]
    PinModal -->|Valid PIN| LogModal
    AuthCheck -->|Yes| LogModal[Open Repair Log Modal: Enter Diagnosis & Action]
    LogModal --> PostUpdate[HTTP POST updateRepair to Google Sheets]
    PostUpdate --> SyncUI

    %% Path C: Search History
    Action -->|3. Search Equipment| Filter[Filter by Floor/Status/Keyword & View History/Photos]
```

### B. System Architecture / Data-Flow Diagram
```mermaid
flowchart LR
    subgraph Client ["Frontend Browser (GitHub Pages / HTML5 + Tailwind + Chart.js)"]
        UI["Dashboard & Form UI<br/>(4-Level Filter / Bilingual i18n / Photo Viewer)"]
        Canvas["HTML5 Canvas Compressor"]
        Cache["localStorage Cache &<br/>sessionStorage Auth State"]
    end

    subgraph Backend ["Serverless Backend API (Google Apps Script Web App)"]
        doGet["doGet() Read Endpoint"]
        doPost["doPost() Write & Router Endpoint"]
    end

    subgraph Cloud ["Cloud Storage & External Services (Google Workspace)"]
        SheetEq[("Google Sheets<br/>[Equipments Worksheet]")]
        SheetRep[("Google Sheets<br/>[Repairs Worksheet Col A–N]")]
        Gmail["Gmail Service<br/>(MailApp Alert Dispatch)"]
    end

    UI -- "1. HTTP GET ?_t=timestamp" --> doGet
    SheetEq -- "2a. Read Inventory Rows" --> doGet
    SheetRep -- "2b. Read Repair Tickets & Base64 Photos" --> doGet
    doGet -- "3. HTTP 200 OK {equipments[], repairs[]}" --> UI

    UI -- "4. Raw Image File" --> Canvas
    Canvas -- "5. Compressed Base64 JPEG" --> UI
    UI <--> Cache

    UI -- "6. HTTP POST {action: 'addRepair', ticketId, photoData...}" --> doPost
    UI -- "7. HTTP POST {action: 'updateRepair', completed, cause, action}" --> doPost
    doPost -- "8a. appendRow() New Ticket (Col A–N)" --> SheetRep
    doPost -- "8b. setValue() Update Status & Logs (Col K–M)" --> SheetRep
    doPost -- "9. MailApp.sendEmail() Dispatch Alert" --> Gmail
```

### C. Runtime Sequence Diagram
```mermaid
sequenceDiagram
    actor User as Student / Technician
    participant Web as Frontend Web App
    participant API as Google Apps Script
    participant DB as Google Sheets (Repairs)
    participant Mail as Gmail Service

    Note over User, Mail: Scenario 1: Submitting a Repair Ticket with Photo & Email Alert
    User->>Web: 1. Select device via 4-level filter + attach photo + submit
    Web->>Web: 2. Compress image via Canvas & save optimistic cache
    Web->>API: 3. HTTP POST {action: "addRepair", ..., photoData}
    API->>DB: 4. appendRow() to Repairs sheet (Columns A–N)
    API->>Mail: 5. MailApp.sendEmail() alert to facility staff
    Mail-->>User: 6. Facility staff receives email notification
    API-->>Web: 7. Return execution confirmation
    Web-->>User: 8. Display success toast & re-render KPIs/charts

    Note over User, Mail: Scenario 2: Staff PIN Authentication & Ticket Closure
    User->>Web: 9. Click completion checkbox on repair table
    alt Not Authenticated (sessionStorage empty)
        Web-->>User: 10a. Intercept click & open Staff PIN Modal
        User->>Web: 10b. Submit PIN (2026) -> Verification succeeds
    end
    Web-->>User: 11. Open Repair Log Modal
    User->>Web: 12. Submit Root Cause & Maintenance Action
    Web->>API: 13. HTTP POST {action: "updateRepair", completed: true, cause, action}
    API->>DB: 14. Update Column K (TRUE), Column L (Cause), Column M (Action)
    Web-->>User: 15. Sync inventory status to "Repaired" & refresh charts
```

---

## 9. Technology Stack
* **Frontend:** HTML5, Vanilla JavaScript (ES6+), Tailwind CSS (CDN), Google Fonts (`Inter` & `Noto Sans TC`)
* **Data Visualization:** Chart.js (Doughnut Chart & Horizontal Bar Chart)
* **Client-Side Media Processing:** HTML5 Canvas API
* **Serverless Backend:** Google Apps Script (`ContentService`, `SpreadsheetApp`, `MailApp`)
* **Database & Notifications:** Google Sheets & Gmail Service
* **Hosting & Version Control:** Git & GitHub Pages

---

## 10. Installation / Setup Instructions

### Step 1: Prepare Google Sheets Database
1. Create a new Google Spreadsheet with two worksheet tabs named **`Equipments`** and **`Repairs`**.
2. Populate Row 1 of **`Equipments`** (`A1:I1`) with headers:
   `id`, `name`, `floor`, `location`, `purchaseDate`, `lastMaintenance`, `status`, `urgency`, `repairLog` (reference [`sample_data/`](./sample_data/) for sample rows).
3. Populate Row 1 of **`Repairs`** (`A1:N1`) with headers:
   `工單編號`, `報修時間`, `報修人`, `設備名稱`, `設備編號`, `樓層`, `位置`, `報修人Email`, `緊急程度`, `異常描述`, `完成狀態`, `報修原因`, `處理(修繕)方式`, `照片資料`.

### Step 2: Deploy Google Apps Script API
1. Open **Extensions > Apps Script** from the spreadsheet menu.
2. Paste the contents of [`Code.gs`](./Code.gs) into the editor and update `NOTIFICATION_EMAIL` to the target technician email address.
3. Click **Deploy > New deployment**, choose **Web app**, set **Execute as: Me** and **Who has access: Anyone**, authorize permissions, and copy the generated `/exec` URL.

### Step 3: Configure & Run Frontend
1. Clone this repository and open `index.html`.
2. Replace the `UNIFIED_SHEET_API_URL` constant with your deployed Apps Script Web App URL.
3. Open `index.html` directly in any modern browser or host via GitHub Pages.

---

## 11. How to Use the Application
1. **Monitor Building Status:** Open the dashboard to view live KPI cards, completion ratios (doughnut chart), and the Top 10 failure ranking bar chart (assets with ≥ 3 repairs are highlighted in orange-red).
2. **Switch Language (`EN / 中文`):** Click the top-right language toggle button to switch UI labels, charts, and modals between English and Traditional Chinese while preserving original asset/room names.
3. **Submit a Repair Request:** Click **Report Issue (我要報修)**, select the asset using the 4-step cascading dropdown (`Floor` → `Room` → `Equipment` → `ID`), enter fault details, optionally attach a photo, and submit.
4. **Authenticate & Close Tickets (Staff):** Click **Staff Login (維修人員登入)**, enter Demo PIN **`2026`**, check the **Done** box on a ticket, and record the root cause diagnosis and maintenance action.
5. **Inspect Equipment History & Photos:** Use the bottom directory filters to locate any asset and click **View History** to inspect past repair logs and site photos.

---

## 12. AI / Agent Development Record

### AI / Agent Use
* **AI Tools Used:** Gemini (LLM coding assistant).
* **Tasks Delegated to AI:** Generating responsive Tailwind CSS dashboard layouts and modal components, drafting Google Apps Script `doGet`/`doPost` JSON handlers and `MailApp` templates, implementing HTML5 Canvas image compression, and structuring the bilingual i18n dictionary.
* **Student-Directed Tasks:** Defining the AEC facility management problem scope, designing the dual-sheet relational schema, specifying the 4-level cascading selection rules, establishing staff PIN access control and the ≥ 3-repairs replacement threshold, and conducting end-to-end testing and deployment management.

### Significant AI Errors & Corrections
1. **Column Index Off-by-One Bug in `Code.gs` Write-Back:**
   * **What AI Proposed:** When generating the `updateRepair` endpoint, the AI assumed an extra `repairNote` column existed between `completed` (Column 11) and `repairCause`, writing `repairCause` to Column 13 and `repairAction` to Column 14.
   * **How It Was Discovered & Verified:** During end-to-end testing of ticket closure, inspecting the live `Repairs` sheet revealed that Column L (Column 12) remained blank while diagnosis and action data shifted one column to the right. Cross-checking Row 1 headers confirmed that Column 12 is `報修原因` (Cause) and Column 13 is `處理(修繕)方式` (Action).
   * **How It Was Corrected:** Manually updated `getRange(rowIndex, col)` indices in `Code.gs` to Columns 12 and 13, aligned the `appendRow()` array length in `addRepair`, redeployed a new Apps Script version, and verified exact column alignment.

2. **Stale Reads Caused by Public CSV Caching:**
   * **What AI Proposed:** An early architecture version used Apps Script `POST` for writes but relied on Google Sheets' "Publish to Web (CSV)" URL for `GET` reads.
   * **How It Was Discovered & Verified:** Submitting a new repair ticket and immediately refreshing the page caused the new ticket to disappear for 1–3 minutes due to Google's public CSV edge caching.
   * **How It Was Corrected:** Replaced the CSV endpoint with a unified Apps Script `doGet()` JSON endpoint reading live cells directly, paired with a client-side `localStorage` optimistic cache for instantaneous UI feedback.

---

## 13. Known Limitations
1. **Client-Side PIN Verification:** Staff authentication currently validates a fixed PIN (`2026`) stored in `sessionStorage`, which is suitable for classroom demonstration and trusted internal networks rather than production enterprise security.
2. **Base64 Cell Size Constraint:** Storing compressed JPEG Base64 strings directly inside Google Sheets cells is constrained by the 50,000-character per-cell limit and increases `doGet` payload size as photo count grows.
3. **Opaque `no-cors` POST Responses:** Browser `fetch` calls to Google Apps Script in `no-cors` mode cannot inspect HTTP error status codes directly and rely on subsequent `GET` synchronization to confirm persistence.

---

## 14. Future Development
1. **Automated Google Drive Image Archiving:** Upgrade `Code.gs` to save uploaded images via `DriveApp` into a dedicated folder and store only public image URLs with `=IMAGE()` formulas in Google Sheets.
2. **Institutional SSO / OAuth 2.0 Integration:** Integrate university Google Workspace authentication to auto-fill reporter identities and enforce role-based technician permissions.
3. **2D Floor Plan / BIM Spatial Pinning:** Link equipment IDs to interactive SVG floor plans or BIM viewer coordinates so users can report faults by clicking directly on room layouts and visualize spatial failure heatmaps.
