# Manual Test Checklist

Use a modern Chromium, Firefox or Safari browser through `python -m http.server 8000`.

## First launch and onboarding

- Clear site storage and reload.
- Confirm onboarding appears before the main application.
- Enter optional name, timezone and evening reminder time.
- Continue to Values and confirm the onboarding banner points to the values quiz.
- Skip onboarding on a fresh reset and confirm the dashboard opens.
- Open Settings and resume onboarding.
- Complete values and create one action plan; confirm onboarding completes.

## Values

- Complete all 30 questions.
- Confirm weighted rankings and top-five suggestions appear.
- Save selected values and refresh; confirm persistence.
- Edit descriptions, reorder, remove and add a custom value.
- Retake the quiz and confirm the previous attempt remains visible.
- View a historical attempt and confirm all ranked scores appear.
- Confirm the reflective/non-diagnostic limitation is visible.

## Heart–Head–Hands

- Create a plan linked to one or more selected values.
- Save with only Heart fields and verify separate low Head/Hands scores.
- Add success criteria, WOOP, SMART goal, first action, if-then plan and milestone.
- Verify Heart, Head and Hands scores update independently.
- Duplicate, archive, restore and soft-delete the record.
- Convert a plan into a Daily Plan prefill.

## WOOP

- Create Wish, Outcome, internal Obstacle and multiple if-then plans.
- Link an action plan and values.
- Test Draft, Active, Paused, Completed and Abandoned statuses.
- Search, filter and sort.
- Duplicate, archive, restore and Trash the record.
- Create multiple SMART goals linked to one WOOP.

## SMART goals

- Attempt to save without a WOOP and confirm validation.
- Attempt to save without a value link and confirm validation.
- Set deadline before start date and confirm validation.
- Set progress outside 0–100 and confirm validation.
- Verify Measurable is spelled correctly.
- Enter vague text and confirm SMART quality guidance appears.
- Add a measurable result, deadline, value, WOOP and first action; confirm quality improves.
- Add milestones, blockers, confidence and missed check-ins.
- Add check-ins and verify progress updates.
- Confirm risk classification displays reasons.
- Remove deadline and verify no risk classification appears.

## Daily Plan and reminder

- Create tomorrow’s plan and verify the dashboard summary.
- Set an evening reminder earlier than the current time, remove tomorrow’s plan and reload.
- Test Set Tomorrow’s Goal, Remind Me Later and Dismiss for Today.
- Confirm session snooze and local dismissal behaviour.
- Record completion, actual duration and reflection.
- Verify duplicate, archive and Trash.
- Deny notification permission and confirm it is not repeatedly requested.

## Classroom

- Create a class with summary, concepts, questions and reflection in Quill.
- Use headings, bold, italic, underline, lists, link, block quote, undo and clear formatting.
- Refresh or close before save, reopen and confirm draft recovery.
- Save and confirm sanitised rendering.
- Search by subject, topic, note text and tags.
- Convert an entry into a revision prefill.
- Link a goal and convert follow-up action into a milestone.
- Duplicate, archive, restore and Trash.

## Revision

- Open the strategy library and inspect active/passive guidance.
- Create a session using active recall and confirm the method checkbox is required.
- Select only rereading; confirm passive-only warning and explicit save confirmation.
- Enter correct answers greater than attempted and confirm validation.
- Verify accuracy calculation.
- Verify confidence before/after and duration storage.
- Save a new session and select suggested 1, 3, 7, 14 and 30 day reviews.
- Add a custom review date.
- Test due, upcoming, completed, missed and overdue groups.
- Complete a review and optionally create a later review.
- Reschedule a review.

## History

- Open each section-specific History button.
- Filter by date range, record type, status, value, subject and tag.
- Test newest/oldest sorting.
- View full record.
- Edit and duplicate from History.
- Archive and restore.
- Move to Trash and restore.
- Permanently delete from Trash and verify confirmation.
- Confirm significant activity appears in Activity Log.
- Confirm deleted records do not appear in normal feature views.

## Dashboard and analytics

- Load sample data from Settings.
- Verify all summary cards use stored records.
- Verify every chart renders and has a text summary.
- Change a goal or revision record and return to dashboard; confirm charts update.
- Verify no misleading non-zero chart baseline for percentage/rating charts.
- Confirm overall score shows components, weights, available and missing data.
- Change analytics weights and verify the score changes.
- Confirm rule-based insights do not appear without enough data.
- Confirm strategy insight requires at least three sessions.
- Confirm wording states association, not causation.
- Check the activity heatmap.

## Import, export and resilience

- Export all data and open the JSON.
- Export one record collection.
- Import valid data using merge.
- Import valid data using replace and verify backup downloads first.
- Import invalid JSON and confirm no data changes.
- Import unsupported schema and confirm rejection.
- Import a file containing script-like content and confirm rejection.
- Import a file above 5 MB and confirm rejection.
- Merge records with duplicate IDs and verify IDs are replaced.
- Corrupt the stored root JSON in browser devtools and reload; confirm recovery behaviour.
- Fill storage near quota and confirm user-friendly quota error.
- Reset all data and confirm first-launch state returns.

## Persistence and session state

- Refresh after creating each record type and confirm persistence.
- Confirm active navigation route is restored.
- Confirm unfinished quiz answers remain in the session.
- Confirm unsaved Quill drafts remain in the session.
- Close the entire browser session and verify temporary session state is cleared.

## Responsive and accessibility

- Test desktop, tablet and mobile widths.
- Confirm mobile sidebar opens/closes and does not cover content permanently.
- Navigate all controls with keyboard only.
- Confirm visible focus states.
- Activate the Skip to main content link.
- Confirm form labels and validation messages are connected and understandable.
- Confirm status is conveyed with text, not colour alone.
- Test light, dark and system themes.
- Enable reduced motion in the operating system and verify transitions are minimised.
- Check contrast and touch target sizes.
