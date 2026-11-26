# COHDARP SafeSpace walkthrough findings

## Confirmed issue and repair

- **Admin reset left stale filters and selection active.** Reproduction: search for a prototype report, reset the sample dataset from Settings, then return to Overview. The deleted search term remained active, showing “No matching cases” despite the restored sample reports. Reset also did not clear selected-case editor state.
- **Repair:** the confirmed reset action now clears search, category/status filters, pagination, selected case, draft note, and the saved-status banner after restoring the sample data.
- **Verification:** after resetting the demo dataset, the search field was empty, the dashboard showed “Showing 6 records,” and the empty state was absent.

## Sections and flows exercised

- Public sections: Home, About, How It Works, Safety Resources, Contact, Report, Track, Privacy, and Terms.
- Safety Resources: category filtering, no-results search, reset, and checklist interaction.
- Contact and report flows: required-field validation, valid prototype submission, review, evidence placeholder, email validation, copy/reference actions, and tracking.
- Track: lookup validation, sample report lookup, and follow-up submission.
- Admin: Overview, All Reports, New Submissions, Under Review, Additional Info Required, Resolved Cases, Evidence Registry/metadata preview, Audit Logs, Settings, case status/reviewer updates, internal notes, and reset confirmation.
- Reset was completed; the fictional walkthrough submission and follow-up were removed.

## Notes

- No application page exceptions were observed during the recorded browser checks. A test locator initially used the wrong navigation landmark and was corrected; this was a test-harness issue, not an application defect.
- Several Next.js HMR WebSocket connection errors appeared during a browser session reporting `ERR_NETWORK_IO_SUSPENDED`; these are development hot-reload transport errors, not application page exceptions. Production build and TypeScript checks passed.
- All report and admin workflows exercised here use prototype/session data; no real backend or Neon database was contacted.
