By building an open-source *Symptom Correlation Engine*, you provide a "Data Detective" that helps patients identify metabolic triggers which are often missed in standard 15-minute doctor consultations.
# PRD: Project "PMOSync" – PMOS Correlation Engine
*Vision:* To empower individuals with PMOS to identify hidden links between their lifestyle (metabolic levers) and their symptoms (endocrine responses) using privacy-first, local-data analysis.
## 1. Problem Statement
PMOS is a "systemic" disorder. Patients often struggle to understand why their symptoms (fatigue, acne, brain fog, hirsutism) flare up. Existing trackers focus heavily on the period (bleeding), but ignore the *metabolic* relationship between lifestyle (stress, sugar, sleep) and hormonal response.
## 2. Target Audience
 * *Primary:* Individuals diagnosed with or suspecting PMOS who want to move beyond "period tracking" into "hormonal management."
 * *Secondary:* Medical professionals who need objective, patient-reported data to adjust treatment plans.
## 3. Core Features (MVP)
### A. The "Levers & Responses" Logging System
Instead of a generic diary, the app separates inputs (Levers) from outputs (Responses).
 * *Levers (Inputs):* Sugar intake, Caffeine, Stress levels (1-10), Sleep quality, Exercise type (High Intensity vs. Low Impact), Medication/Supplements.
 * *Responses (Symptoms):* Energy levels, Skin clarity, Brain fog, Cravings, Mood, Hirsutism flare-up.
 * *Requirement:* "Quick-log" interface—users should be able to log everything in under 60 seconds.
### B. The Correlation Engine (The "AI")
A logic layer that runs statistical analysis on the logged data over a 30-day rolling window.
 * *Primary Metric:* The engine calculates the *Correlation Coefficient (r)* between a specific Lever and a Response.
 * *Equation:*
   
 * *Output:* Plain-English insights like: "We noticed a 70% correlation between high-intensity cardio and increased brain fog the following morning."
### C. The "Hormonal Passport" (Export)
 * *Feature:* Generates a one-page PDF summary of the last 30–90 days.
 * *Goal:* For the user to take to their endocrinologist. It should highlight trends, not just raw data points.
## 4. Technical Architecture (Open Source & Privacy-First)
| Component | Recommendation | Why? |
|---|---|---|
| *Framework* | Next.js (PWA) or Flutter | High accessibility across devices with a single codebase. |
| *Storage* | IndexedDB / PouchDB | *Local-only storage.* Medical data never leaves the device. |
| *Charts* | Recharts / D3.js | Clear, interactive visualization of metabolic trends. |
| *Analysis* | Simple Math.js | No need for heavy LLMs; stay lightweight and transparent. |
## 5. User Journey
 1. *Onboarding:* User selects their "Top 3 Struggles" (e.g., Weight, Fatigue, Acne).
 2. *Daily Log:* User gets a notification (e.g., 8 PM) to log their "Levers" and "Responses" for the day.
 3. *Discovery:* After 14 days, the "Insights" tab unlocks, showing the first set of correlations.
 4. *Advocacy:* User exports the PDF for their next doctor's appointment.
## 6. Success Metrics
 * *Retention:* Users logging data for at least 3 out of 4 weeks.
 * *Insight Accuracy:* Users rating an insight as "Helpful" or "Accurate" within the app.
 * *Community Contribution:* Number of pull requests or custom "symptom modules" created by the open-source community.
## 7. Future Scope (V2)
 * *CSV Import:* Allow users to upload data from Apple Health, Oura, or Garmin.
 * *Cycle Overlay:* Layer the metabolic data over the four phases of the menstrual cycle to see how insulin sensitivity changes.
 * *Anonymous Research:* An "Opt-In" feature to contribute de-identified data to a global PMOS research database.
### Engineering "Quick-Win" Tip
To keep this truly open-source and easy to maintain, avoid a backend entirely for the MVP. Use a *Local-First* approach. It solves your biggest hurdle—*Data Privacy & Security*—by ensuring you (as the developer) never even touch the user's sensitive health information.