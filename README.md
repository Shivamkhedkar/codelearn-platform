# CodeLearn – Interactive Web Development Learning Platform

CodeLearn is a modern, interactive, and gamified e-learning portal designed to help students master **HTML5, CSS3, and JavaScript**. The platform features structured lessons, quiz progression tracks, a global student leaderboard, administrative control consoles, and interactive coding labs with an integrated **AI Reviewer**.

---

## 🚀 Key Features

### 1. Interactive Coding Lab & AI Reviewer
* **Live Sandbox Playground**: A split-screen playground editor where students write HTML, CSS, and JS code and view output instantly in a live rendering iframe.
* **AI Evaluation Engine**: Submitting coding assignments triggers a local validation scan that grades compliance, identifies syntax errors, lists developer strengths, and provides advice.

### 2. Gamified Progression & XP Ranks
* **Milestone Achievements**: Accumulate XP by reading lessons, passing level quizzes, and completing lab tasks.
* **Tough Coding Ranks**: Ranks automatically scale based on XP thresholds:
  * `0 - 500 XP`: 💻 Code Initiate
  * `501 - 1,500 XP`: ⚔️ Syntax Vanguard
  * `1,501 - 3,000 XP`: ⚡ DOM Conqueror
  * `3,001 - 6,000 XP`: 🧠 Logic Overlord
  * `6,001 - 9,000 XP`: 🌀 Async Demigod
  * `9,000+ XP`: 👑 Full-Stack Legend

### 3. XP Cosmetic Rewards (Milestones)
Students can manually toggle these unlocked themes directly from their dashboard:
* **Matrix Digital Rain (200 XP)**: Swaps the background particles with falling purple binary matrix rain.
* **Neon Cyberpunk Playground (500 XP)**: Styles the sandbox editor panels with a glowing hot pink neon border and cyan reflections.

### 4. Audio/Visual Completion Rewards
* **8-bit Arcade Sound Synthesizer**: Uses browser native `AudioContext` (Web Audio API) to play retro level-up arpeggios when completing lessons or passing quizzes.
* **Viewport Confetti Bursts**: Shoots lightweight, 60 FPS CSS-animated particle confetti showers across the screen upon XP-rewarding events.

### 5. Global Student Leaderboard
* **Mock Competitors Seeding**: Automatically populates the global leaderboard with simulated student profiles (e.g. `alex_syntax`, `elena_dev`) if the registry is empty, ensuring a lively dashboard.
* **Self Highlighting**: Soft purple backdrop highlights the current student's record.

### 6. Administrative Management Portal
Log in as admin (`admin` / `adminpassword123`) to access full system controls:
* **User Management**: Edit student XP scores, streaks, and view profiles.
* **Curriculum CRUD**: Add, edit, or delete lessons, cheatsheets, and coding labs.
* **Announcements Broadcaster**: Publish alerts and updates directly onto student dashboards.
* **System Backups**: Export the local database to a JSON file or restore from a backup.

---

## 🛠️ Technology Stack
* **Frontend**: Vanilla HTML5, CSS3, ES6 JavaScript.
* **Layout & Themeing**: CSS variables, responsive grid flex layouts, dark-mode styling presets.
* **Storage**: LocalStorage API for offline account persistence.
* **APIs**: Web Audio API (Synthesizer), Canvas API (Background code rain).

---

## 🏁 How to Run Locally
1. Clone this repository or download the files.
2. Open `index.html` in any web browser.
3. For the best experience (including sandbox iframe previews), run using a local web server (e.g., VS Code **Live Server** extension or Node `http-server`).

---

## 📝 User Validation Rules
* **Username**: Must be alphanumeric containing both letters and numbers, without spaces (e.g. `JohnDoe_99`), matching `/^[a-zA-Z0-9_\/.-]+$/`.
* **Password**: Must be at least 6 characters long and contain a mix of both letters and numbers.
* **Mobile Number**: Must be exactly 10 digits.
* **Email Address**: Requires standard format structures (e.g. `name@gmail.com`).
