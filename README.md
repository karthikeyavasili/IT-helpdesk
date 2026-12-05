# PS-01: TriageDesk — AI IT Helpdesk Ticket Triage

A lightweight, front-end-only, multi-page web application built with **HTML5, CSS3, and vanilla JavaScript** that automates IT helpdesk ticket classification, priority scoring, team routing, and first-response drafting. Zero backend, zero database, zero API keys, and no build step required—open `index.html` directly in any modern browser.

---

## Project Structure

```text
├── index.html          # Home page: product overview, live classification preview, tabbed routing & SLA directory
├── raise-ticket.html   # Ticket submission form with top sample loader, validation & clean triage result panel
├── tickets.html        # All Tickets queue with priority tabs, Table/Grouped-by-Team toggle, search, sort & modal
├── dashboard.html      # Analytics dashboard (Chart.js + offline Canvas), team workload, SLA table & FAQ
├── css/
│   └── styles.css      # Modular CSS3 (Tokens, Chrome, Tabs, Forms, Queue, Team Cards, Charts & Responsive)
├── js/
│   ├── data.js         # 12 sample tickets, team mappings, reply templates & localStorage helpers
│   ├── triage.js       # Keyword-based category classifier, priority rules, sorting & team grouping
│   └── app.js          # Organized view controllers for Home, Raise Ticket, Tickets Queue & Dashboard
├── screenshots/        # Ready-to-use folder for your 3–4 captured demo screenshots
└── README.md           # Project overview, rules, FR-1..FR-12 checklist & packaging guide
```

---

## How to Run

### Option 1: Double-Click (Zero Setup)
1. Download or unzip the project folder.
2. Double-click **`index.html`** to open it directly in Chrome, Edge, Firefox, or Safari.
3. Navigate freely between **Home**, **Raise a Ticket**, **All Tickets**, and **Dashboard & FAQ**.

### Option 2: Local Static Server (Optional)
```bash
npx serve .
```

---

## Triage Classification & Priority Rules (`js/triage.js`)

### 1. Category Keyword Rules (`classifyCategory`)
Descriptions are normalized and matched with word-boundary checks against ordered domain rules:

| Category | Assigned Support Team | Example Keywords |
| :--- | :--- | :--- |
| **Security** | InfoSec / Incident Response | `phishing`, `suspicious email`, `malware`, `ransomware`, `unauthorized`, `unknown usb` |
| **Login/Account** | Identity & Access Management | `password reset`, `locked out`, `mfa`, `2fa`, `okta`, `sso`, `active directory` |
| **Network/Internet/VPN** | Network & VPN Operations | `vpn`, `wi-fi`, `wifi`, `ethernet`, `dns`, `packet loss`, `disconnecting`, `gateway` |
| **Email/Collaboration** | Messaging & Collaboration Team | `outlook`, `gmail`, `shared mailbox`, `calendar`, `teams`, `slack`, `zoom` |
| **Hardware/Laptop** | Workplace Hardware Team | `laptop`, `macbook`, `thinkpad`, `monitor`, `dock`, `battery`, `swollen`, `printer` |
| **Software Access/Installation** | Application & Licensing Team | `install`, `license`, `figma`, `vs code`, `docker`, `adobe`, `admin rights` |
| **Other** | General IT Service Desk | Fallback when no specialized domain keywords match |

*Note:* `Security` carries an elevated precedence weight so phishing emails or suspicious credential prompts route to **InfoSec / Incident Response** rather than general Email or Login queues.

### 2. Priority Rules & One-Line Reason (`classifyPriority`)
- **`P1 Critical`**: Multi-user/team outages (`entire team`, `whole office`, `production down`, `outage`, `payroll`, `urgent`, `deadline today`) or any `Security` incident.
- **`P2 High`**: Individual blockers or active failures (`locked out`, `cannot work`, `blocked`, `keeps crashing`, `failing`, `since morning`, `timeout`).
- **`P3 Medium`**: Standard requests and intermittent issues (`install`, `license`, `password reset`, `request`, `intermittent`, `calendar`).
- **`P4 Low`**: Informational or flexible requests (`how to`, `question`, `whenever`, `next week`, `minor`, `spare`).

Every triaged ticket displays a concise **one-line reason** quoting the matched urgency/impact signal.

---

## Requirements Checklist (FR-1 to FR-12)

- [x] **FR-1 (Home page):** `index.html` introduces TriageDesk, explains automated keyword triage, includes an interactive scenario preview, and links all pages consistently.
- [x] **FR-2 (Raise a Ticket):** `raise-ticket.html` captures Employee Name, Work Email, and Ticket Description, and outputs Category, Priority badge, One-line priority reason, Support Team, and Suggested First Response.
- [x] **FR-3 (Form Validation):** Blocks empty fields, invalid email formats, and descriptions shorter than 10 characters with accessible inline error messages and alert banner.
- [x] **FR-4 (7 Exact Categories):** Classifies into `Login/Account`, `Hardware/Laptop`, `Software Access/Installation`, `Network/Internet/VPN`, `Email/Collaboration`, `Security`, or `Other`.
- [x] **FR-5 (Priority + One-Line Reason):** Assigns `P1 Critical`, `P2 High`, `P3 Medium`, or `P4 Low` alongside a concise one-line justification.
- [x] **FR-6 (Support Team Mapping):** Maps every category to its dedicated IT team (`Identity & Access Management`, `Workplace Hardware Team`, etc.).
- [x] **FR-7 (Suggested First Response):** Generates a polite, category-specific reply personalized with the employee's first name and ticket ID.
- [x] **FR-8 (Tickets Table):** `tickets.html` renders 12 realistic sample tickets with color-coded priority badges, category, submitter info, and support team.
- [x] **FR-9 (Responsive Design):** Mobile-first layout with responsive grids, collapsible mobile drawer menu, and readable tables across mobile and desktop screens.
- [x] **FR-10 (Search & Filter):** Live search by ID, employee, or keyword combined with Category and Priority dropdown filters.
- [x] **FR-11 (`localStorage` Persistence):** Persists submitted tickets in `localStorage` and merges them with sample tickets, plus a **Reset Demo Data** button.
- [x] **FR-12 (Dashboard, Help/FAQ & Dark Mode):** `dashboard.html` includes summary KPIs, Chart.js visualizations (with an automatic Canvas 2D fallback when offline), SLA targets, an interactive Help/FAQ section, and a persistent Dark Mode toggle across every page.

---

## Screenshots Checklist (`screenshots/`)

Create a `screenshots/` folder and capture these 4 views for your submission:

1. `screenshots/01-home.png` — Home page (`index.html`) showing hero, live preview card, and routing directory.
2. `screenshots/02-raise-ticket.png` — Raise a Ticket page (`raise-ticket.html`) showing validation or filled form.
3. `screenshots/03-triage-result.png` — Triage Result panel showing Category, Priority badge, One-line reason, Support Team, and Suggested First Response.
4. `screenshots/04-tickets-table.png` — All Tickets page (`tickets.html`) showing search/filter controls, color-coded priority badges, and newly persisted ticket.

---

## Packaging into a `.zip` for Submission

From the project root directory (excluding `node_modules`, `dist`, or `.git` if present):

```bash
zip -r ps01-ai-it-helpdesk-triage.zip index.html raise-ticket.html tickets.html dashboard.html css/ js/ screenshots/ README.md
```

The resulting archive is well under 1 MB (limit: 50 MB).
