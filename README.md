# Purposeful Progress

Purposeful Progress is a complete, single-user, browser-only web application that connects personal values, Paula Caproni’s Heart–Head–Hands framework, WOOP planning, SMART goals, daily planning, classroom learning, evidence-based revision, history, reminders and explainable analytics.

The application uses no backend, database, authentication or cloud storage. Records remain in the user’s browser unless the user exports a JSON backup.

## Main features

- Scenario-based values quiz with weighted scoring, ranked results, top-five confirmation, custom values, editable descriptions, reordering, retakes and preserved attempts.
- Heart–Head–Hands action plans with separate completeness scores and constructive, non-judgmental guidance.
- WOOP records with Wish, Outcome, internal Obstacle and multiple implementation-intention Plans.
- Multiple SMART goals per WOOP with separate SMART fields, value-alignment explanations, milestones, check-ins and transparent quality guidance.
- Explainable goal-risk estimates based on recorded progress, deadline pressure, missed check-ins, confidence and blockers.
- Daily plans with tomorrow’s main goal, Heart–Head–Hands links, obstacle planning, completion and reflection.
- Classroom learning records with sanitised Quill rich-text editors and conversion of unclear points or follow-up actions into revision or goal work.
- Revision session logs with evidence-based strategy guidance, active-method confirmation, passive-strategy reminders and editable spaced-review dates.
- Separate filtered histories for values attempts, action plans, WOOPs, goals, daily plans, classroom records and revision records.
- Global history, archive, restore, soft delete, Trash, permanent deletion confirmation and significant-action logging.
- Dashboard cards, responsive Chart.js visualisations, text chart summaries, activity heatmap, rule-based insights and explainable overall progress.
- JSON export, import preview, schema validation, merge, replace, duplicate-ID resolution, backup before replacement, sample data and reset.
- Light, dark and system themes; responsive desktop/mobile navigation; keyboard focus; reduced-motion support; accessible labels and status text.

## Framework integration

The application treats the frameworks as one connected process:

```text
Values Quiz
    ↓
HEART: What matters and why?
    ↓
HEAD: Which short-term focus deserves attention?
    ↓
WOOP: Wish, Outcome, internal Obstacle, if-then Plan
    ↓
SMART Goal: precise and measurable result
    ↓
HANDS: actions, milestones, routines and next steps
    ↓
Daily Planning, Classroom Learning, Revision and Check-ins
    ↓
Reflection, Analytics and Adjustment
```

### Heart

Heart captures values, meaning, motivation, desired outcomes, emotional importance, beneficiaries and the reason a goal is worth pursuing.

### Head

Head captures priority, evidence, controllable factors, resources, constraints, assumptions, success measures, target dates, WOOP and SMART-goal links.

### Hands

Hands captures observable first actions, 24-hour steps, repeated actions, contexts, milestones, support, evidence, setback responses and review dates.

## Directory

```text
/index.html
/css/
  styles.css
  responsive.css
/js/
  app.js
  state.js
  storage.js
  router.js
  values.js
  action-plan.js
  woop.js
  goals.js
  daily-plan.js
  classroom.js
  revision.js
  history.js
  reminders.js
  analytics.js
  charts.js
  editor.js
  validation.js
  import-export.js
  sample-data.js
  utils.js
/data/
  values-quiz.json
  default-settings.json
  evidence-based-strategies.json
README.md
TESTING.md
```

## Launch

The project uses ES modules and JSON fetches, so open it through a local development server rather than double-clicking `index.html`.

From the project directory:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

No build step or package installation is required.

## Libraries

Version-pinned CDN resources are loaded in `index.html`:

- Chart.js 4.4.7
- Quill 2.0.2
- DOMPurify 3.2.4
- Day.js 1.11.13
- Lucide Icons 0.468.0

Core application logic uses HTML5, CSS3 and vanilla JavaScript ES modules.

## Storage architecture

All persistent access is centralised in `js/storage.js`. Feature modules do not directly write to `localStorage`.

Persistent root key:

```text
purposefulProgress.data.v1
```

Recovery key for corrupt data:

```text
purposefulProgress.recovery.v1
```

Persistent data includes:

- Profile and onboarding state
- Settings
- Confirmed values and quiz attempts
- Heart–Head–Hands action plans
- WOOP records
- SMART goals
- Daily plans
- Classroom records
- Revision records and review schedule
- Activity log
- Trash

`sessionStorage` is used for active navigation, editor drafts, quiz progress, reminder snoozes and cross-feature form prefills.

## Root data schema

```json
{
  "schemaVersion": 1,
  "profile": {
    "name": "",
    "timezone": "",
    "createdAt": "ISO-8601 timestamp"
  },
  "settings": {
    "theme": "system",
    "reminderEnabled": true,
    "reminderTime": "20:00",
    "notificationsEnabled": false,
    "weekStartsOn": 1,
    "reviewIntervals": [1, 3, 7, 14, 30],
    "analyticsWeights": {}
  },
  "onboarding": {},
  "values": {
    "selected": [],
    "quizAttempts": []
  },
  "actionPlans": [],
  "woops": [],
  "goals": [],
  "dailyPlans": [],
  "classroomEntries": [],
  "revisionEntries": [],
  "revisionSchedule": [],
  "activityLog": [],
  "trash": []
}
```

Normal records include an ID, creation/update timestamps, archive/delete timestamps and status. IDs use `crypto.randomUUID()` with a fallback.

Storage safeguards include:

- Safe JSON parsing
- Root schema validation
- Default values
- Schema version checking
- Duplicate-ID replacement during normalisation/import
- Relationship checks in goal and learning forms
- Corrupt-data recovery copy
- Storage quota error messages
- Soft deletion and explicit permanent deletion
- Script-like import rejection
- 5 MB import limit

## Rich-text safety

Classroom and revision long-form fields use Quill. Before save and render, HTML is sanitised with DOMPurify. Script, iframe, object, embed and event-handler content is forbidden. Imported JSON is treated as data and never executed.

Temporary rich-text drafts are stored in `sessionStorage`, with draft recovery, autosave status and word counts.

## Reminder limitations

The app checks for tomorrow’s main goal after the configured evening time while the application is open. It supports:

- Set Tomorrow’s Goal
- Remind Me Later (one-hour session snooze)
- Dismiss for Today
- Optional Browser Notification API permission

A browser-only application cannot guarantee reminders while the browser and application are completely closed. Notification permission is not repeatedly requested after denial.

## Overall progress formula

Default configurable weights:

```text
25% SMART-goal completion
20% planning and check-in consistency
15% revision follow-through
15% classroom follow-up
10% confidence or accuracy improvement
10% value alignment
5% Heart–Head–Hands completeness
```

When a component lacks enough recorded data, it is shown as missing and the remaining available weights are normalised. The score measures recorded activity and follow-through, not intelligence, ability, morality or personal worth.

## Goal-risk formula

For active goals with enough information:

```text
35% insufficient progress
25% deadline pressure
15% missed check-ins
15% low confidence
10% unresolved blockers
```

Classifications:

- On track
- Needs attention
- At risk

Every classification displays its contributing reasons. No risk label appears when an active goal lacks a deadline.

## Analytics and insights

The dashboard uses actual stored records for:

- Goal completion over time
- Planned versus completed daily goals
- WOOP status distribution
- Revision time by subject
- Revision strategy usage
- Accuracy by revision strategy
- Classroom understanding trend
- Goals by value
- Activity heatmap

Rule-based insights use careful association language. Strategy comparisons require at least three recorded sessions for a strategy, and no causal claim is made.

## Import and export

### Export

Settings and Data can export:

- All data
- Values
- One selected record collection

Exports are formatted JSON files.

### Import

Imports are read and validated before modification. A preview shows record counts. The user can:

- Merge with current data
- Replace current data
- Resolve duplicate IDs automatically

Before replacement, the app downloads a backup of current data and asks for explicit confirmation.

The importer rejects invalid JSON, unsupported schema versions, incorrect root collection types, script-like content and files larger than 5 MB.

## Sample data

Optional sample data includes:

- One values assessment and five confirmed values
- Two Heart–Head–Hands plans
- Two active WOOPs
- Four SMART goals and check-ins
- Seven daily plans
- Five classroom records
- Eight revision sessions
- Revision schedules with upcoming, completed and overdue dates
- Enough activity for dashboard charts

Sample data is never loaded automatically. When real data exists, the app prompts before replacement and downloads a backup.

## Privacy

There is no server-side account, analytics service, database or cloud sync. Data stays in the browser unless exported. Clearing browser site data may permanently remove records, so JSON backups are recommended.

## Testing

A detailed manual checklist is provided in `TESTING.md`.

Basic automated/static checks:

```bash
# Check JavaScript module syntax
for file in js/*.js; do node --check "$file"; done

# Start local server
python -m http.server 8000
```

## Known limitations

- Browser notifications depend on browser permission and open-browser behaviour.
- `localStorage` capacity varies by browser and device.
- There is no cross-device synchronisation or multi-user support.
- Analytics are descriptive and rule-based, not machine-learning predictions.
- Previous-period progress remains unavailable until enough older records exist.
- CDN libraries require an internet connection unless the user downloads and serves local copies.

## Future improvements

- Optional encrypted local file backups
- IndexedDB for larger datasets
- Printable weekly review reports
- Calendar-file export for milestones and revision dates
- User-defined values-quiz questions
- More accessible non-canvas chart alternatives
- Optional offline service worker with locally hosted libraries
- Additional schema migrations when future versions introduce new fields
