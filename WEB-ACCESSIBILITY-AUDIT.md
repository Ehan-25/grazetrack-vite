# Web Accessibility Audit

An audit of web content, run on 2026-12-07. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field | Value |
|---|---|
| Date | 2026-12-07 |
| Scope | 16 items |
| Skills run | alt-text-headings, aria-specialist, contrast-master, forms-specialist, keyboard-navigator, link-checker, live-region-controller, modal-specialist, tables-data-specialist, testing-coach |
| Tooling | node v26.14.0, a11y-mcp-server 7.1.0 |
| Scan configuration | defaults, no config file found |
| Checks counted | 94 |

Audited:

- `index.html`
- `package.json`
- `src/**/*.{tsx,ts,css}`
- `src/**/*.{tsx,ts}`
- `src/components/Sidebar.tsx`
- `src/components/StatusBar.tsx`
- `src/components/TabBar.tsx`
- `src/components/modals/**/*.{tsx,ts}`
- `src/components/modals/HistoryModal.tsx`
- `src/index.css`
- `src/pages/Analytics.tsx`
- `src/pages/Home.tsx`
- `src/pages/MilkProduction.tsx`
- `src/pages/Reports.tsx`
- `src/style.css`
- `vite.config.ts`

## Executive summary

Fail. Critical or serious findings must be fixed before this ships.

The headline numbers for this run.

| Measure | Value |
|---|---|
| Score | 67 out of 100 |
| Grade | D |
| Findings | 65 |
| Blocking (critical plus serious) | 11 |
| Verdict | Fail |

## Severity breakdown

Counts by severity, highest impact first.

| Severity | Count | What it means |
|---|---:|---|
| critical | 0 | Blocks a person from completing the task |
| serious | 11 | Major barrier with a difficult workaround |
| moderate | 51 | Real friction, workaround exists |
| minor | 3 | Noticeable but rarely blocking |

## Findings

65 findings, ordered by severity then by rule.

### Serious (11)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `ARIA-MODAL-001` | 4.1.2 A | src/components/modals/Modal.tsx:27-37,102-104 | When a nested modal opens, the underlying dialog remains exposed with aria-modal=true, so assistive technology may encounter two simultaneous modal dialogs. | When nesting dialogs, expose only the topmost dialog as modal and make lower dialogs inert; restore their prior state on close, or use native dialog stack management. |
| `CONTRAST-001` | 1.4.3 AA | src/style.css:7779 | The light-theme muted-text token is too faint for normal text across captions and metadata. | Darken --text-muted so it reaches at least 4.5:1 against the light surfaces where it is used. |
| `CONTRAST-004` | 1.4.3 AA | src/style.css:894 | The Edit action’s text is too low contrast against its pale-blue button background. | Change the foreground or background so the button text reaches at least 4.5:1. |
| `CONTRAST-005` | 1.4.3 AA | src/style.css:883 | White text on the primary grazing-action gradient fails contrast at its light-green end. | Darken the gradient’s lightest color or use a foreground that maintains at least 4.5:1 across the entire gradient. |
| `DARK-001` | 1.4.3 AA | src/style.css:7663,7682,7695-7696 | Report-period buttons and option cards retain light backgrounds while dark-theme text variables become pale, making their labels difficult to read. | Add dark-theme styles for report-period buttons and .report-option surfaces, pairing dark surfaces with light text or retaining light surfaces with dark text. |
| `DARK-002` | 1.4.3 AA | src/style.css:98,117,120-121,129 | Several onboarding labels, messages, and text actions keep light-theme colors on the dark onboarding surface. | Define dark-theme foregrounds for onboarding kicker, text buttons, remove action, and messages that reach at least 4.5:1 against the dark page. |
| `DARK-003` | 1.4.3 AA | src/style.css:1410,4717,4793-4803 | Login and form errors, plus alert warnings, retain dark foregrounds on dark-theme surfaces. | Add dark-theme message colors that reach at least 4.5:1 against each message’s actual surface; preserve readable text in both themes. |
| `DRAWER-FOCUS-001` | 2.4.3 A | src/pages/Home.tsx:459-464; src/components/Sidebar.tsx:80-85; src/style.css:6764-6802 | The mobile farm drawer opens without moving or containing focus, and has no Escape dismissal or focus return. | Manage the open sidebar as a modal drawer: move focus inside, trap Tab and Shift+Tab, make the background unavailable, close on Escape and backdrop activation, and return focus to the menu toggle. |
| `KEYBOARD-001` | 2.1.1 A | src/components/MapView.tsx:230,309,462-465,542-574 | Creating paddocks and editing their boundaries require pointer interaction with the map, with no keyboard alternative. | Provide a keyboard-operable way to define and edit paddock boundaries, such as coordinate entry or an equivalent form-based workflow; ensure all map-dependent operations can be completed without pointer input. |
| `MAP-INTERACTION-001` | 2.1.1 A | src/components/MapView.tsx:309; src/pages/Home.tsx:570-577 | Paddock polygons and map drawing or editing are pointer-driven; the named map region does not provide keyboard-operable controls for these workflows. | Expose paddocks as semantic keyboard-operable controls and provide keyboard-accessible alternatives for drawing, boundary editing, and map location selection. |
| `UPLOAD-KEYBOARD-001` | 2.1.1 A | src/components/modals/ExportModal.tsx:62-64 | The import file input is display:none inside a label, leaving neither the input nor its label keyboard-focusable. | Provide a keyboard-operable button that triggers the file input, or use a visually hidden but focusable native input with a visible label and focus indicator. |

### Moderate (51)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `ARIA-GROUP-001` | 1.3.1 A | src/pages/Login.tsx:77 | aria-label on the generic OAuth options div does not name a group, so the relationship among its provider actions is not conveyed. | Use a fieldset with a legend reading “One-click sign-in options”, or an appropriately named group when a fieldset is unsuitable. |
| `ARIA-LANDMARK-NAME-001` | 1.3.1 A | src/pages/Login.tsx:72-75 | The authentication region is labelled “Sign in” or “Create account” while its h1 says “Welcome back” or “Sign up”, giving landmark and heading navigation different names. | Remove the unnecessary section label, or name the section from its H1 with aria-labelledby. |
| `ARIA-LANDMARK-NAME-002` | 1.3.1 A | src/pages/Reports.tsx:289-290 | The milk chart region is named “Milk production by month chart” while its visible heading says “Milk litres by month”. | Give the heading an id and use aria-labelledby on the section so landmark and heading navigation use the same name. |
| `ARIA-LANDMARK-NAME-003` | 1.3.1 A | src/pages/Home.tsx:661-682 | Selected-paddock regions are labelled “Selected paddock …” or “Selected paddock details”, while their contained h2 names only the paddock. | If these regions need landmark navigation, give each contained paddock heading a unique id and use aria-labelledby on its section. |
| `ARIA-LANDMARK-OVERUSE-001` | 1.3.1 A | src/components/TabBar.tsx:131 | The temporary More popover creates a named section landmark for transient actions, adding landmark noise rather than a major page destination. | Use a div for the popover and remove the region label; keep aria-controls pointing to its id. |
| `ARIA-NAME-001` | 4.1.2 A | src/pages/Home.tsx:579; src/components/modals/HistoryModal.tsx:77 | The auto-split close and history-delete buttons expose only a cross glyph, which does not communicate either action to assistive technology. | Add descriptive accessible names, such as aria-label="Cancel paddock layout" and a date-specific delete name. |
| `CONTRAST-002` | 1.4.3 AA | src/style.css:1408 | The light-theme sign-in placeholder is too faint to read comfortably. | Use a placeholder color with at least 4.5:1 contrast against the input background in light mode. |
| `CONTRAST-003` | 1.4.3 AA | src/style.css:820 | The “Never grazed” status pill falls below normal-text contrast. | Darken the pill foreground or otherwise adjust its foreground/background pair to at least 4.5:1. |
| `DARK-004` | 1.4.3 AA | src/style.css:6863 | On small screens, analytics field links use a dark-green foreground that is difficult to see on dark-theme cards. | Add a dark-theme color for .analytics-field-link that reaches at least 4.5:1 against the table/card surface. |
| `DATA-001` | 1.3.1 A | src/pages/Analytics.tsx:69-73,143; src/pages/MilkProduction.tsx:132-136; src/components/StatusBar.tsx:13-18 | Metric and group label-value collections use generic elements without semantic relationships. | Represent label-value summaries with <dl>, <dt>, and <dd>; use semantic list markup for collections where items are not label-value pairs. |
| `DIALOG-FOCUS-001` | 2.4.3 A | src/components/modals/Modal.tsx:38-42 | Complex form dialogs initially focus the shared Close button instead of the heading or meaningful form content. | Choose initial focus by dialog purpose; for long forms, make the heading programmatically focusable and focus it on open, while preserving the appropriate target for simpler dialogs. |
| `DIALOG-NESTED-001` | 4.1.2 A | src/components/modals/Modal.tsx:29-34 | Opening a nested dialog leaves the parent dialog outside the inert background, although the nested dialog is marked modal. | When a nested dialog opens, make the parent dialog unavailable while the child is active and expose only the topmost dialog as modal; restore the parent when the child closes. |
| `FOCUS-DELETE-001` | 2.4.3 A | src/pages/Home.tsx:402-411; src/pages/MilkProduction.tsx:115-119,251; src/components/modals/HistoryModal.tsx:22-25,77-80; src/components/modals/GroupsManagerModal.tsx:15-18,62-64; src/pages/Onboarding.tsx:129 | Deleting a paddock, record, event, or group removes the focused control without moving focus to a useful remaining item. | After removal, focus the next item’s corresponding action, the previous item if none follows, or the relevant list heading/container when the list is empty. |
| `FOCUS-OVERLAY-001` | 2.4.3 A | src/pages/Home.tsx:459-463; src/components/Sidebar.tsx:70-76; src/style.css:6778-6802 | Opening the mobile sidebar leaves focus on the obscured toggle while background controls remain tabbable. | On opening, move focus into the drawer; while it is open, keep focus within it and make obscured page content inert. Close on Escape and restore focus to the toggle. |
| `FOCUS-POPUP-001` | 2.4.3 A | src/pages/Home.tsx:532-543 | Opening mobile quick actions leaves focus on a trigger placed after the revealed actions in DOM order, so Tab bypasses them. | Move focus to the first revealed action when opening, close the disclosure on Escape and restore focus to its trigger; keep the actions in a logical DOM and visual order. |
| `FOCUS-RETURN-001` | 2.4.3 A | src/components/TabBar.tsx:144-146; src/components/modals/Modal.tsx:28,84-86,131 | Dialogs launched from More can lose their return-focus target when the menu is hidden before the dialog opens. | Preserve a visible return target for dialogs launched from More, such as the More trigger, and restore focus to it after the dialog closes. |
| `FOCUS-ROUTE-001` | 2.4.3 A | src/App.tsx:127-137; src/pages/Login.tsx:48-50; src/pages/Account.tsx:62-64 | Top-level route and authentication-view changes can unmount the focused control without moving focus to the new page. | Manage focus on pathname and authentication-view changes by moving it to the destination page heading or main content, using a programmatically focusable target. |
| `FORM-ERROR-AUTH-001` | 3.3.1 A | src/pages/Login.tsx:47,116-121; src/pages/PasswordReset.tsx:36,73-78; src/pages/Account.tsx:45,191-193 | Password-mismatch alerts are not associated with the confirmation fields or exposed as field errors, making the affected control harder to identify. | Give each mismatch message an ID, reference it from the confirmation input with aria-describedby, set aria-invalid while the mismatch remains, and focus that input after failed validation. |
| `FORM-ERROR-FIELD-001` | 3.3.1 A | src/components/modals/NameFieldModal.tsx:20-31,60-68,118; src/components/modals/EditFieldModal.tsx:27-39,73-82,139 | Field-modal validation errors are global alerts rather than errors associated with the invalid control, and the required field-name inputs lack native required state. | Add required to each field-name input; associate specific validation messages with the relevant input using aria-describedby and aria-invalid, and focus that input after a failed save. |
| `FORM-ERROR-MILK-001` | 3.3.1 A | src/pages/MilkProduction.tsx:53-84,158-187 | Custom milk-record errors, including the duplicate group/date error, are announced globally but are not associated with the relevant fields or exposed as invalid states. | Associate each custom error with the affected date, group, litres, or animal-count control using aria-describedby and aria-invalid; focus the first invalid control after submission. |
| `FORM-ERROR-ONBOARDING-001` | 3.3.1 A | src/pages/Onboarding.tsx:60-77,103-104,123-126,137 | Custom onboarding validation is announced only in a page-level alert; whitespace-only names bypass native required validation and are not marked invalid or linked to the error. | For custom validation failures, set aria-invalid on the affected field, associate its specific message with aria-describedby, and focus the first invalid field; trim-only failures must receive the same treatment. |
| `FORM-ERROR-WEATHER-001` | 3.3.1 A | src/components/WeatherCard.tsx:168-180,225-230 | Latitude and longitude validation errors are not linked to their inputs, and the inputs lack required state despite both being required by saveLocation. | Add required to both inputs, render each error beside its field with a unique ID, set aria-invalid and aria-describedby while invalid, and focus the first invalid field after submission. |
| `FORM-GROUP-001` | 1.3.1 A | src/pages/Onboarding.tsx:120-129 | Repeated animal-group controls are visually grouped but lack fieldset and legend semantics, so assistive technology does not identify which group each set of controls belongs to. | Wrap each animal-group card in a fieldset and add a legend such as “Animal group 1”; keep the existing labels associated with their controls. |
| `FORM-PASSWORD-HELP-001` | 3.3.2 A | src/pages/Login.tsx:111-117; src/pages/PasswordReset.tsx:67-74; src/pages/Account.tsx:186-191 | The eight-character password constraint is missing or available only as placeholder or unassociated text, so users may not know the requirement before submitting. | Add visible password-requirement text and associate it with each new-password input using aria-describedby; do not rely on placeholder text. |
| `FORM-REQUIRED-001` | 3.3.2 A | src/pages/Login.tsx:102-117; src/pages/Onboarding.tsx:103-126; src/pages/MilkProduction.tsx:158-181; src/pages/PasswordReset.tsx:63-74 | Required fields have native required state but no visible indication or explanation, leaving sighted users unaware of which fields must be completed. | Show a visible required indicator in each form, explain its meaning, and retain native required attributes; use aria-hidden="true" on decorative asterisks. |
| `HEAD-001` | 1.3.1 A | src/pages/PasswordReset.tsx:55 | The password-reset page has no H1; its visible page title is a div, so heading navigation does not expose the page purpose. | Render the reset-state title as an H1 and update its text for the completion state. |
| `HEAD-002` | 1.3.1 A | src/components/WeatherCard.tsx:207 | The visible “Farm weather” section title is a div, so screen-reader users cannot find this Dashboard section through heading navigation. | Use an H2 for “Farm weather” beneath the Dashboard H1, preserving the existing card-title styling. |
| `HEAD-003` | 1.3.1 A | src/pages/Onboarding.tsx:119,134 | The “Animal groups” and “Farm location” section labels use strong text instead of headings, omitting their visual structure from the heading outline. | Use appropriately ranked headings for these onboarding sections, or use fieldsets with legends where the labels group related form controls. |
| `KEYBOARD-002` | 2.1.1 A | src/pages/Analytics.tsx:120; src/pages/MilkProduction.tsx:232; src/pages/Reports.tsx:283,291; src/style.css:174,7704 | Horizontally scrollable tables and report charts are not focusable, so keyboard users cannot scroll their contents directly. | Make each overflowing container keyboard-focusable with tabindex="0" and give significant scroll regions an accessible name; alternatively provide an equivalent non-scrolling data view. |
| `LANDMARK-001` | 2.4.1 A | src/pages/Home.tsx:458,510; src/components/TabBar.tsx:88,106 | The workspace skip link targets a main landmark whose first content is the repeated tab-bar header and navigation, so it does not bypass that navigation. | Place workspace navigation outside the main landmark and target the main content after it, or target a focusable active-view heading after the navigation. |
| `LINK-ACTION-001` | 2.1.1 A | src/components/modals/ExportModal.tsx:63-64 | The Import JSON backup action uses a label around a display:none file input, leaving it unavailable to keyboard users. | Use a keyboard-focusable button to open the file chooser, or keep the native file input accessible and focusable. |
| `LIVE-CRUD-001` | 4.1.3 AA | src/pages/MilkProduction.tsx:97,115-119 | Milk record saves and deletes update the page without a completion announcement; group and paddock deletes also remove content without confirming the result. | After each successful save, edit, or delete, update an always-mounted polite status with the action and record name; ensure focus remains meaningful when a deleted item is removed. |
| `LIVE-FORM-001` | 4.1.3 AA | src/components/modals/NameFieldModal.tsx:118 | Validation errors and save or request notices are often conditionally mounted with their live roles, so assistive technology may miss the update. | Keep empty status and alert regions mounted before actions; update their text when feedback changes. Apply this to repeated form and account feedback patterns. |
| `LIVE-LOADING-001` | 4.1.3 AA | src/pages/Patterns.tsx:76 | The Suspense loading status is created only when its fallback appears, while report and restore progress is conveyed through button text alone; pending work may go unannounced. | Use a polite status region that remains mounted before loading starts and update it for meaningful delays; expose busy state on affected content and keep announcements concise. |
| `LIVE-LOCATION-001` | 4.1.3 AA | src/pages/Onboarding.tsx:24-58,134 | Geolocation progress and outcome text changes without a live region, so users may not hear whether location permission or capture succeeded. | Render location status in a persistent role="status" or aria-live="polite" region and update it with existing progress and result messages. |
| `LIVE-MILK-SUCCESS-001` | 4.1.3 AA | src/pages/MilkProduction.tsx:86-105,187 | Saving a milk record resets the form without a success message, so assistive-technology users receive no status confirmation. | Keep a polite status region mounted and update it after saving with a concise confirmation, such as “Milk record saved.” |
| `LIVE-RECOMMENDATION-001` | 4.1.3 AA | src/pages/RotationPlanner.tsx:41 | The rotation recommendation can change after data refresh without an announcement, leaving screen-reader users unaware of the updated guidance. | Keep a polite status region mounted and announce only meaningful recommendation changes, including when no paddock is ready; avoid announcing the whole plan. |
| `LIVE-SEARCH-001` | 4.1.3 AA | src/components/FieldList.tsx:28-46 | Typing filters paddocks and can replace the list with “No paddocks match” without announcing the changed result to screen-reader users. | Add a persistent polite live region that announces a concise result count or no-match message as the query changes; debounce frequent updates. |
| `LIVE-SEARCH-001` | 4.1.3 AA | src/components/FieldList.tsx:60 | Filtering paddocks changes the results and empty state without announcing how many matches remain, so screen-reader users may not know the result set changed. | Keep a concise polite status region mounted beside the search field and update it with the result count, including when there are no matches; do not make the entire list live. |
| `MAP-ALT-001` | 1.1.1 A | src/components/MapView.tsx:574 | The named map region exposes no text equivalent for paddock boundary geometry or spatial layout, leaving that visual map information unavailable to screen-reader users. | Provide an accessible textual or tabular equivalent for the map’s spatial information, including paddock locations and boundaries, and keep it available alongside map controls. |
| `NON-TEXT-001` | 1.4.11 AA | src/style.css:159-171,7707 | Several chart bars and progress fills have insufficient contrast against their tracks or chart surfaces. | Darken the data fills or change their tracks/surfaces so meaningful graphical boundaries reach at least 3:1. |
| `SEM-GROUP-001` | 1.3.1 A | src/pages/Onboarding.tsx:119-122 | Animal groups are introduced with non-heading text and each group’s related controls lack a semantic group label. | Use a heading for “Animal groups” and a fieldset with a legend identifying each repeated group. |
| `SEM-HEADING-002` | 1.3.1 A | src/components/WeatherCard.tsx:204-207 | The weather region has a generic div as its visible title, so heading navigation omits it and its region name differs from the displayed title. | Make “Farm weather” an H2 with an id and name the section with aria-labelledby pointing to that heading. |
| `SKIP-001` | 2.4.1 A | src/pages/Home.tsx:458-516 | The workspace skip link targets a main landmark that still contains the repeated workspace navigation. | Target a programmatically focusable content heading or content region after the TabBar, so the link bypasses both the sidebar and repeated workspace navigation. |
| `TABLE-001` | 1.3.1 A | src/components/modals/HistoryModal.tsx:46; src/pages/Analytics.tsx:121; src/pages/MilkProduction.tsx:233 | The grazing history, field performance, and milk records tables have no caption or other accessible name. | Give each table a concise caption as its first child, or provide an equivalent accessible name that identifies the dataset. |
| `TABLE-002` | 1.3.1 A | src/components/modals/HistoryModal.tsx:49-55; src/pages/Analytics.tsx:122; src/pages/MilkProduction.tsx:234 | Column headers lack explicit scope, and the history table's action-column header is empty. | Set scope="col" on each column header and give the history table's final header a descriptive label such as “Actions.” |
| `TABLE-003` | 2.1.1 A | src/pages/Analytics.tsx:120; src/pages/MilkProduction.tsx:232; src/style.css:174,7596-7598 | The horizontally scrolling analytics and milk tables have no keyboard-focusable, named scroll region. | Make each .table-scroll wrapper a named region with tabindex="0" and an accessible label, while retaining overflow-x: auto. |
| `TABLE-004` | 2.1.1 A | src/components/modals/HistoryModal.tsx:46; src/style.css:1532-1553,4567-4647 | The seven-column history table has no dedicated keyboard-accessible horizontal-scroll region in the width-constrained modal. | Wrap the table in a horizontally scrollable region with tabindex="0" and an accessible name, and verify scrolling at narrow viewports. |
| `TABLE-005` | 4.1.2 A | src/components/modals/HistoryModal.tsx:76-78 | The grazing-event delete button exposes only an X glyph rather than a meaningful action name. | Give the button an accessible name that identifies the action and event, such as “Delete grazing event starting [date].” |
| `TABLE-006` | 2.4.6 AA | src/pages/MilkProduction.tsx:248-250 | Repeated milk-record row actions do not identify which record they edit or delete. | Include the record date and, where useful, camp or group in each Edit and Delete button's accessible name. |
| `TITLE-001` | 2.4.2 A | index.html:9 | Routes without a title update announce only “GrazingTrack,” making login, onboarding, password-reset, callback, privacy, and terms pages indistinguishable by title. | Set a descriptive document.title for each route and relevant state, such as “Sign in \| GrazeTrack” or “Reset your password \| GrazeTrack”; retain the static title only as a fallback. |

### Minor (3)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule | WCAG | Location | Problem | Fix |
|---|---|---|---|---|
| `ARIA-GROUP-002` | 1.3.1 A | src/components/WeatherCard.tsx:253 | aria-label on the generic forecast div is not exposed as a group name, so the three-day forecast is not programmatically grouped. | Represent the forecast as a ul with li items, and name it with a visible heading or an appropriate accessible name. |
| `DIALOG-NATIVE-001` | n/a | src/components/modals/Modal.tsx:91-105 | The shared modal uses custom div overlays instead of native dialog elements opened with showModal(). | Use native dialog elements with showModal(), retaining accessible names, scenario-appropriate focus management, nested-dialog handling, close buttons, and dismissal behavior; document any technical constraint that prevents this. |
| `LINK-RESOURCE-001` | n/a | src/pages/SystemSettings.tsx:133-134 | The settings backup controls omit the JSON file-type cue, although export creates JSON and restore accepts JSON. | Label these actions “Export JSON backup” and “Restore JSON backup”; provide the generated file size when available. |

## Remediation priorities

Fix these components first. Each one carries the same defect in several places, so one fix clears every instance.

| Component | Instances | Worst severity | Rules |
|---|---:|---|---|
| Shared Modal | 3 | moderate | `DIALOG-FOCUS-001`, `DIALOG-NATIVE-001`, `DIALOG-NESTED-001` |

Then the 11 remaining blocking findings, in this order:

1. `ARIA-MODAL-001` at src/components/modals/Modal.tsx:27-37,102-104. When nesting dialogs, expose only the topmost dialog as modal and make lower dialogs inert; restore their prior state on close, or use native dialog stack management.
2. `CONTRAST-001` at src/style.css:7779. Darken --text-muted so it reaches at least 4.5:1 against the light surfaces where it is used.
3. `CONTRAST-004` at src/style.css:894. Change the foreground or background so the button text reaches at least 4.5:1.
4. `CONTRAST-005` at src/style.css:883. Darken the gradient’s lightest color or use a foreground that maintains at least 4.5:1 across the entire gradient.
5. `DARK-001` at src/style.css:7663,7682,7695-7696. Add dark-theme styles for report-period buttons and .report-option surfaces, pairing dark surfaces with light text or retaining light surfaces with dark text.
6. `DARK-002` at src/style.css:98,117,120-121,129. Define dark-theme foregrounds for onboarding kicker, text buttons, remove action, and messages that reach at least 4.5:1 against the dark page.
7. `DARK-003` at src/style.css:1410,4717,4793-4803. Add dark-theme message colors that reach at least 4.5:1 against each message’s actual surface; preserve readable text in both themes.
8. `DRAWER-FOCUS-001` at src/pages/Home.tsx:459-464; src/components/Sidebar.tsx:80-85; src/style.css:6764-6802. Manage the open sidebar as a modal drawer: move focus inside, trap Tab and Shift+Tab, make the background unavailable, close on Escape and backdrop activation, and return focus to the menu toggle.
9. `KEYBOARD-001` at src/components/MapView.tsx:230,309,462-465,542-574. Provide a keyboard-operable way to define and edit paddock boundaries, such as coordinate entry or an equivalent form-based workflow; ensure all map-dependent operations can be completed without pointer input.
10. `MAP-INTERACTION-001` at src/components/MapView.tsx:309; src/pages/Home.tsx:570-577. Expose paddocks as semantic keyboard-operable controls and provide keyboard-accessible alternatives for drawing, boundary editing, and map location selection.
11. `UPLOAD-KEYBOARD-001` at src/components/modals/ExportModal.tsx:62-64. Provide a keyboard-operable button that triggers the file input, or use a visually hidden but focusable native input with a visible label and focus indicator.

The remaining 54 moderate and minor findings can follow in normal work.

## What passed

29 checks ran and found nothing.

- A global :focus-visible outline and component-specific focus border styles are present in inspected CSS.
- A prefers-reduced-motion rule reduces animation, transition, and scrolling motion.
- Account and System Settings avatar images have alt="" and are contained in aria-hidden wrappers.
- All three identified data tables use native HTML table markup; no unnecessary ARIA grid roles were found.
- Analytics chart labels include monthly event values, and report chart bars expose month labels and values as text.
- Dashboard recommendation changes use a mounted polite status region.
- History and milk-record views provide explicit empty-state messages.
- Link text and repeated link names: no ambiguous names or repeated names leading to different destinations found.
- Map status and delayed loading feedback use mounted status regions; frequent drawing progress is excluded.
- Native controls use keyboard-operable elements; no positive tabindex values or click-only div/span handlers were found.
- Navigation and actions: navigation uses links; other reviewed actions use buttons, except the file-import label noted above.
- New-window behavior: no links opening a new tab or window found.
- No table pagination controls were found.
- No user-sortable table columns or sorting controls were found, so aria-sort behavior was not applicable.
- Other exports identify their formats, including PDF, JSON, GeoJSON, and CSV.
- Reviewed native disclosures, navigation current-page states, pressed toggles, radio choices, and named modal dialogs.
- Shared modal headings are h2 elements associated through aria-labelledby, and dialogs include visible close buttons.
- Shared modal implementation traps Tab, closes on Escape, makes background siblings inert, and restores focus to its opener.
- Static aria-controls, aria-labelledby, and aria-describedby references inspected resolve to matching IDs; the modal title ID is generated with useId.
- Sync status changes update an existing role=status element.
- The More disclosure exposes expanded/controls state and closes on Escape or backdrop activation with focus returned to its trigger.
- The closed mobile sidebar is hidden from assistive technology and keyboard navigation with aria-hidden and inert.
- The inspected field and compliance status indicators include adjacent textual labels rather than relying on color alone.
- The shared inline Icon SVG is aria-hidden and non-focusable; CSS background patterns are decorative.
- The shared modal traps Tab and Shift+Tab, closes only the topmost dialog on Escape, dismisses on backdrop activation, and restores focus for visible non-inert openers.
- Theme settings support light, dark, and system preference; system color-scheme changes are observed.
- Vitest is available through the existing npm test script.
- Workspace view and Patterns section changes move focus to the destination heading.
- index.html declares lang="en".

## Needs a human

Items a skill could not decide, or could not check automatically.

- **alt-text-headings**: Code review only; no live browser scan or screenshots were available for visual verification.
- **aria-specialist**: Code-only review; runtime accessibility-tree behavior of Leaflet-generated controls was not verified.
- **contrast-master**: The URL was unavailable, so viewport and zoom reflow were assessed from source only; no browser rendering or screenshots were used.
- **contrast-master**: Map polygon contrast depends on imagery and fill opacity and could not be measured from code-only context.
- **contrast-master**: No explicit prefers-contrast, forced-colors, or prefers-reduced-transparency rules were found; their absence alone is not a WCAG 2.2 AA failure.
- **forms-specialist**: Static code review only; runtime keyboard, browser validation, focus, and screen-reader behavior were not tested.
- **keyboard-navigator**: Code review only; keyboard behavior was not runtime-tested in a browser.
- **link-checker**: Code-only review; no runtime URL was available.
- **live-region-controller**: Code-only review; URL and screenshots were unavailable, so no browser or screen-reader runtime verification was performed.
- **modal-specialist**: Code review only; URL was unavailable, so focus behavior was not runtime-verified.
- **tables-data-specialist**: This was a source-only code review; no runtime, viewport, or assistive-technology testing was performed.
- **tables-data-specialist**: Reports.tsx contains chart visualizations and PDF export generation but no HTML data table; exported PDF tagged structure was not assessed.
- **testing-coach**: No runtime scan was performed because no URL was provided. Playwright is not installed and no dev server was running.
- **testing-coach**: Current tests cover library logic, not rendered UI or accessibility behavior. After approval, add React Testing Library for UI flows and Playwright plus axe-core for browser journeys; use realistic localStorage fixtures and mock Supabase rather than production credentials.
- **testing-coach**: Manual checks: keyboard-only paddock search, selection, draw, split, and boundary edit; verify Leaflet controls, visible focus, and non-drag alternatives. Test nested-dialog focus entry/trap/Escape/return, mobile drawer focus and dismissal, field errors and status announcements, and 44px touch targets. Check light/dark themes, 4.5:1 text and 3:1 control contrast, 200% zoom, and narrow reflow.
- **testing-coach**: First screen-reader pass: NVDA with Chrome on Windows. Inspect headings and landmarks, then complete a paddock search/selection, boundary operation, nested-dialog flow, and offline-save/reconnect journey. Listen for validation, selection, and sync announcements; repeat key paths with VoiceOver/Safari if available.
- **testing-coach**: No CI workflow is present. For pull requests, run npm ci, npm test, npm run lint, and npm run build. After browser tooling is approved, run Playwright journeys and axe-core WCAG 2.2 AA scans on routes and interactive states; retain manual checks for keyboard drawing, focus, live regions, and offline behavior.
- **testing-coach**: No hands-on runtime, viewport, or screen-reader verification was performed; this is a tailored test plan, not a compliance claim.

## Next steps

1. Fix the 11 blocking findings above, starting with any repeated component.
2. Re-run this audit and check the delta section for regressions.
3. Wire the scan into continuous integration so the next regression is caught before review.

Automated checks find a minority of accessibility barriers. A passing score is a floor, not a guarantee.

## Findings data

The merged findings, embedded so the next run can compute a delta without parsing this document.

```json a11y-findings
{
  "skills": [
    "alt-text-headings",
    "aria-specialist",
    "contrast-master",
    "forms-specialist",
    "keyboard-navigator",
    "link-checker",
    "live-region-controller",
    "modal-specialist",
    "tables-data-specialist",
    "testing-coach"
  ],
  "scope": [
    "index.html",
    "package.json",
    "src/**/*.{tsx,ts,css}",
    "src/**/*.{tsx,ts}",
    "src/components/Sidebar.tsx",
    "src/components/StatusBar.tsx",
    "src/components/TabBar.tsx",
    "src/components/modals/**/*.{tsx,ts}",
    "src/components/modals/HistoryModal.tsx",
    "src/index.css",
    "src/pages/Analytics.tsx",
    "src/pages/Home.tsx",
    "src/pages/MilkProduction.tsx",
    "src/pages/Reports.tsx",
    "src/style.css",
    "vite.config.ts"
  ],
  "findings": [
    {
      "rule": "ARIA-MODAL-001",
      "wcag": "4.1.2 A",
      "severity": "serious",
      "location": "src/components/modals/Modal.tsx:27-37,102-104",
      "summary": "When a nested modal opens, the underlying dialog remains exposed with aria-modal=true, so assistive technology may encounter two simultaneous modal dialogs.",
      "fix": "When nesting dialogs, expose only the topmost dialog as modal and make lower dialogs inert; restore their prior state on close, or use native dialog stack management.",
      "evidence": "Sibling dialogs are not inerted when dialogStack is nonempty, but each receives aria-modal=\"true\".",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "CONTRAST-001",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:7779",
      "summary": "The light-theme muted-text token is too faint for normal text across captions and metadata.",
      "fix": "Darken --text-muted so it reaches at least 4.5:1 against the light surfaces where it is used.",
      "evidence": "#78877d on #f5f7f3 measures 3.5:1; 4.5:1 is required.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-004",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:894",
      "summary": "The Edit action’s text is too low contrast against its pale-blue button background.",
      "fix": "Change the foreground or background so the button text reaches at least 4.5:1.",
      "evidence": "#0284c7 on #f0f9ff measures 3.84:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-005",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:883",
      "summary": "White text on the primary grazing-action gradient fails contrast at its light-green end.",
      "fix": "Darken the gradient’s lightest color or use a foreground that maintains at least 4.5:1 across the entire gradient.",
      "evidence": "White on the gradient’s #10b981 endpoint measures 2.54:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "DARK-001",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:7663,7682,7695-7696",
      "summary": "Report-period buttons and option cards retain light backgrounds while dark-theme text variables become pale, making their labels difficult to read.",
      "fix": "Add dark-theme styles for report-period buttons and .report-option surfaces, pairing dark surfaces with light text or retaining light surfaces with dark text.",
      "evidence": "On white report-option background, dark-theme #e8eee8 measures 1.18:1 and #b7c3b9 measures 1.82:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "DARK-002",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:98,117,120-121,129",
      "summary": "Several onboarding labels, messages, and text actions keep light-theme colors on the dark onboarding surface.",
      "fix": "Define dark-theme foregrounds for onboarding kicker, text buttons, remove action, and messages that reach at least 4.5:1 against the dark page.",
      "evidence": "#426d50 on #121915 measures 3.01:1 and #367451 on #121915 measures 3.21:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "DARK-003",
      "wcag": "1.4.3 AA",
      "severity": "serious",
      "location": "src/style.css:1410,4717,4793-4803",
      "summary": "Login and form errors, plus alert warnings, retain dark foregrounds on dark-theme surfaces.",
      "fix": "Add dark-theme message colors that reach at least 4.5:1 against each message’s actual surface; preserve readable text in both themes.",
      "evidence": "#b13e35 on #1b241e measures 2.74:1; #991b1b on #3b2523 measures 1.71:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "DRAWER-FOCUS-001",
      "wcag": "2.4.3 A",
      "severity": "serious",
      "location": "src/pages/Home.tsx:459-464; src/components/Sidebar.tsx:80-85; src/style.css:6764-6802",
      "summary": "The mobile farm drawer opens without moving or containing focus, and has no Escape dismissal or focus return.",
      "fix": "Manage the open sidebar as a modal drawer: move focus inside, trap Tab and Shift+Tab, make the background unavailable, close on Escape and backdrop activation, and return focus to the menu toggle.",
      "evidence": "The sidebar becomes a fixed overlay with a backdrop; opening only changes mobileMenuOpen, while the sidebar has no dialog semantics or open-state focus handling.",
      "component": "Mobile farm drawer",
      "foundBy": [
        "modal-specialist"
      ]
    },
    {
      "rule": "KEYBOARD-001",
      "wcag": "2.1.1 A",
      "severity": "serious",
      "location": "src/components/MapView.tsx:230,309,462-465,542-574",
      "summary": "Creating paddocks and editing their boundaries require pointer interaction with the map, with no keyboard alternative.",
      "fix": "Provide a keyboard-operable way to define and edit paddock boundaries, such as coordinate entry or an equivalent form-based workflow; ensure all map-dependent operations can be completed without pointer input.",
      "evidence": "Drawing uses map click events; the map region itself has no keyboard-operable boundary controls.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "MAP-INTERACTION-001",
      "wcag": "2.1.1 A",
      "severity": "serious",
      "confidence": "medium",
      "location": "src/components/MapView.tsx:309; src/pages/Home.tsx:570-577",
      "summary": "Paddock polygons and map drawing or editing are pointer-driven; the named map region does not provide keyboard-operable controls for these workflows.",
      "fix": "Expose paddocks as semantic keyboard-operable controls and provide keyboard-accessible alternatives for drawing, boundary editing, and map location selection.",
      "evidence": "Polygon selection uses Leaflet l.on('click'); drawing and location selection use map pointer events.",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "UPLOAD-KEYBOARD-001",
      "wcag": "2.1.1 A",
      "severity": "serious",
      "location": "src/components/modals/ExportModal.tsx:62-64",
      "summary": "The import file input is display:none inside a label, leaving neither the input nor its label keyboard-focusable.",
      "fix": "Provide a keyboard-operable button that triggers the file input, or use a visually hidden but focusable native input with a visible label and focus indicator.",
      "evidence": "The only import control is an input type=\"file\" styled with display:none.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "ARIA-GROUP-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Login.tsx:77",
      "summary": "aria-label on the generic OAuth options div does not name a group, so the relationship among its provider actions is not conveyed.",
      "fix": "Use a fieldset with a legend reading “One-click sign-in options”, or an appropriately named group when a fieldset is unsuitable.",
      "evidence": "<div className=\"oauth-options\" aria-label=\"One-click sign-in options\">",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "ARIA-LANDMARK-NAME-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Login.tsx:72-75",
      "summary": "The authentication region is labelled “Sign in” or “Create account” while its h1 says “Welcome back” or “Sign up”, giving landmark and heading navigation different names.",
      "fix": "Remove the unnecessary section label, or name the section from its H1 with aria-labelledby.",
      "evidence": "<section aria-label={mode === 'signin' ? 'Sign in' : 'Create account'}>…<h1>Welcome back</h1>",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "ARIA-LANDMARK-NAME-002",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Reports.tsx:289-290",
      "summary": "The milk chart region is named “Milk production by month chart” while its visible heading says “Milk litres by month”.",
      "fix": "Give the heading an id and use aria-labelledby on the section so landmark and heading navigation use the same name.",
      "evidence": "<section aria-label=\"Milk production by month chart\"><h4>Milk litres by month</h4>",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "ARIA-LANDMARK-NAME-003",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:661-682",
      "summary": "Selected-paddock regions are labelled “Selected paddock …” or “Selected paddock details”, while their contained h2 names only the paddock.",
      "fix": "If these regions need landmark navigation, give each contained paddock heading a unique id and use aria-labelledby on its section.",
      "evidence": "Selected-paddock sections contain an h2 with only the paddock name.",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "ARIA-LANDMARK-OVERUSE-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/components/TabBar.tsx:131",
      "summary": "The temporary More popover creates a named section landmark for transient actions, adding landmark noise rather than a major page destination.",
      "fix": "Use a div for the popover and remove the region label; keep aria-controls pointing to its id.",
      "evidence": "<section id=\"mobile-more-menu\" aria-label=\"More pages and farm tools\">",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "ARIA-NAME-001",
      "wcag": "4.1.2 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:579; src/components/modals/HistoryModal.tsx:77",
      "summary": "The auto-split close and history-delete buttons expose only a cross glyph, which does not communicate either action to assistive technology.",
      "fix": "Add descriptive accessible names, such as aria-label=\"Cancel paddock layout\" and a date-specific delete name.",
      "evidence": "<button title=\"Cancel\">✕</button>; history action contains only ✕.",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "CONTRAST-002",
      "wcag": "1.4.3 AA",
      "severity": "moderate",
      "location": "src/style.css:1408",
      "summary": "The light-theme sign-in placeholder is too faint to read comfortably.",
      "fix": "Use a placeholder color with at least 4.5:1 contrast against the input background in light mode.",
      "evidence": "#9aa79d on #f9fbf9 measures 2.41:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "CONTRAST-003",
      "wcag": "1.4.3 AA",
      "severity": "moderate",
      "location": "src/style.css:820",
      "summary": "The “Never grazed” status pill falls below normal-text contrast.",
      "fix": "Darken the pill foreground or otherwise adjust its foreground/background pair to at least 4.5:1.",
      "evidence": "#64748b on #f1f5f9 measures 4.34:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "DARK-004",
      "wcag": "1.4.3 AA",
      "severity": "moderate",
      "location": "src/style.css:6863",
      "summary": "On small screens, analytics field links use a dark-green foreground that is difficult to see on dark-theme cards.",
      "fix": "Add a dark-theme color for .analytics-field-link that reaches at least 4.5:1 against the table/card surface.",
      "evidence": "#286747 on #1b241e measures 2.37:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "DATA-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Analytics.tsx:69-73,143; src/pages/MilkProduction.tsx:132-136; src/components/StatusBar.tsx:13-18",
      "summary": "Metric and group label-value collections use generic elements without semantic relationships.",
      "fix": "Represent label-value summaries with <dl>, <dt>, and <dd>; use semantic list markup for collections where items are not label-value pairs.",
      "evidence": "Analytics and milk KPIs, animal-group summary, and status-bar statistics are rendered with generic div/span elements.",
      "foundBy": [
        "tables-data-specialist"
      ]
    },
    {
      "rule": "DIALOG-FOCUS-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/components/modals/Modal.tsx:38-42",
      "summary": "Complex form dialogs initially focus the shared Close button instead of the heading or meaningful form content.",
      "fix": "Choose initial focus by dialog purpose; for long forms, make the heading programmatically focusable and focus it on open, while preserving the appropriate target for simpler dialogs.",
      "evidence": "initialFocus is focusableElements()[0]; the first focusable element is the header Close button.",
      "component": "Shared Modal",
      "foundBy": [
        "modal-specialist"
      ]
    },
    {
      "rule": "DIALOG-NESTED-001",
      "wcag": "4.1.2 A",
      "severity": "moderate",
      "location": "src/components/modals/Modal.tsx:29-34",
      "summary": "Opening a nested dialog leaves the parent dialog outside the inert background, although the nested dialog is marked modal.",
      "fix": "When a nested dialog opens, make the parent dialog unavailable while the child is active and expose only the topmost dialog as modal; restore the parent when the child closes.",
      "evidence": "Background inertness is applied only when dialogStack.length === 0, and sibling .overlay elements are skipped.",
      "component": "Shared Modal",
      "foundBy": [
        "modal-specialist"
      ]
    },
    {
      "rule": "FOCUS-DELETE-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:402-411; src/pages/MilkProduction.tsx:115-119,251; src/components/modals/HistoryModal.tsx:22-25,77-80; src/components/modals/GroupsManagerModal.tsx:15-18,62-64; src/pages/Onboarding.tsx:129",
      "summary": "Deleting a paddock, record, event, or group removes the focused control without moving focus to a useful remaining item.",
      "fix": "After removal, focus the next item’s corresponding action, the previous item if none follows, or the relevant list heading/container when the list is empty.",
      "evidence": "Deletion handlers remove the selected item or row without setting a focus destination.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FOCUS-OVERLAY-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:459-463; src/components/Sidebar.tsx:70-76; src/style.css:6778-6802",
      "summary": "Opening the mobile sidebar leaves focus on the obscured toggle while background controls remain tabbable.",
      "fix": "On opening, move focus into the drawer; while it is open, keep focus within it and make obscured page content inert. Close on Escape and restore focus to the toggle.",
      "evidence": "The sidebar overlays the page, but opening only changes its class and inert state; the main content remains interactive.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FOCUS-POPUP-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:532-543",
      "summary": "Opening mobile quick actions leaves focus on a trigger placed after the revealed actions in DOM order, so Tab bypasses them.",
      "fix": "Move focus to the first revealed action when opening, close the disclosure on Escape and restore focus to its trigger; keep the actions in a logical DOM and visual order.",
      "evidence": "The conditional quick-action buttons render before the focused Add button.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FOCUS-RETURN-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/components/TabBar.tsx:144-146; src/components/modals/Modal.tsx:28,84-86,131",
      "summary": "Dialogs launched from More can lose their return-focus target when the menu is hidden before the dialog opens.",
      "fix": "Preserve a visible return target for dialogs launched from More, such as the More trigger, and restore focus to it after the dialog closes.",
      "evidence": "These actions call closeMore() before opening a dialog; closeMore hides the section, while Modal captures the active element and later focuses it.",
      "component": "More menu and dialogs",
      "foundBy": [
        "modal-specialist"
      ]
    },
    {
      "rule": "FOCUS-ROUTE-001",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "src/App.tsx:127-137; src/pages/Login.tsx:48-50; src/pages/Account.tsx:62-64",
      "summary": "Top-level route and authentication-view changes can unmount the focused control without moving focus to the new page.",
      "fix": "Manage focus on pathname and authentication-view changes by moving it to the destination page heading or main content, using a programmatically focusable target.",
      "evidence": "Routes render different page components without shared route-change focus handling.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "FORM-ERROR-AUTH-001",
      "wcag": "3.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Login.tsx:47,116-121; src/pages/PasswordReset.tsx:36,73-78; src/pages/Account.tsx:45,191-193",
      "summary": "Password-mismatch alerts are not associated with the confirmation fields or exposed as field errors, making the affected control harder to identify.",
      "fix": "Give each mismatch message an ID, reference it from the confirmation input with aria-describedby, set aria-invalid while the mismatch remains, and focus that input after failed validation.",
      "evidence": "Each handler sets a page-level error; confirmation inputs have no aria-invalid or aria-describedby.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-ERROR-FIELD-001",
      "wcag": "3.3.1 A",
      "severity": "moderate",
      "location": "src/components/modals/NameFieldModal.tsx:20-31,60-68,118; src/components/modals/EditFieldModal.tsx:27-39,73-82,139",
      "summary": "Field-modal validation errors are global alerts rather than errors associated with the invalid control, and the required field-name inputs lack native required state.",
      "fix": "Add required to each field-name input; associate specific validation messages with the relevant input using aria-describedby and aria-invalid, and focus that input after a failed save.",
      "evidence": "Both save handlers reject blank names and invalid numeric values, but their controls have no required or error-association attributes.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-ERROR-MILK-001",
      "wcag": "3.3.1 A",
      "severity": "moderate",
      "location": "src/pages/MilkProduction.tsx:53-84,158-187",
      "summary": "Custom milk-record errors, including the duplicate group/date error, are announced globally but are not associated with the relevant fields or exposed as invalid states.",
      "fix": "Associate each custom error with the affected date, group, litres, or animal-count control using aria-describedby and aria-invalid; focus the first invalid control after submission.",
      "evidence": "Validation sets one error string rendered in a role=\"alert\"; no field receives aria-invalid or aria-describedby.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-ERROR-ONBOARDING-001",
      "wcag": "3.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Onboarding.tsx:60-77,103-104,123-126,137",
      "summary": "Custom onboarding validation is announced only in a page-level alert; whitespace-only names bypass native required validation and are not marked invalid or linked to the error.",
      "fix": "For custom validation failures, set aria-invalid on the affected field, associate its specific message with aria-describedby, and focus the first invalid field; trim-only failures must receive the same treatment.",
      "evidence": "finishSetup rejects trimmed-empty values, while the error is rendered only as a role=\"alert\" paragraph.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-ERROR-WEATHER-001",
      "wcag": "3.3.1 A",
      "severity": "moderate",
      "location": "src/components/WeatherCard.tsx:168-180,225-230",
      "summary": "Latitude and longitude validation errors are not linked to their inputs, and the inputs lack required state despite both being required by saveLocation.",
      "fix": "Add required to both inputs, render each error beside its field with a unique ID, set aria-invalid and aria-describedby while invalid, and focus the first invalid field after submission.",
      "evidence": "saveLocation rejects missing or out-of-range values, but the form renders one unassociated role=\"alert\".",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-GROUP-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Onboarding.tsx:120-129",
      "summary": "Repeated animal-group controls are visually grouped but lack fieldset and legend semantics, so assistive technology does not identify which group each set of controls belongs to.",
      "fix": "Wrap each animal-group card in a fieldset and add a legend such as “Animal group 1”; keep the existing labels associated with their controls.",
      "evidence": "Each group is a div containing repeated Group name, Animal type, Number, and Herd name controls.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-PASSWORD-HELP-001",
      "wcag": "3.3.2 A",
      "severity": "moderate",
      "location": "src/pages/Login.tsx:111-117; src/pages/PasswordReset.tsx:67-74; src/pages/Account.tsx:186-191",
      "summary": "The eight-character password constraint is missing or available only as placeholder or unassociated text, so users may not know the requirement before submitting.",
      "fix": "Add visible password-requirement text and associate it with each new-password input using aria-describedby; do not rely on placeholder text.",
      "evidence": "minLength={8}; Login signup uses placeholder=\"At least 8 characters\".",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "FORM-REQUIRED-001",
      "wcag": "3.3.2 A",
      "severity": "moderate",
      "location": "src/pages/Login.tsx:102-117; src/pages/Onboarding.tsx:103-126; src/pages/MilkProduction.tsx:158-181; src/pages/PasswordReset.tsx:63-74",
      "summary": "Required fields have native required state but no visible indication or explanation, leaving sighted users unaware of which fields must be completed.",
      "fix": "Show a visible required indicator in each form, explain its meaning, and retain native required attributes; use aria-hidden=\"true\" on decorative asterisks.",
      "evidence": "Required controls have required attributes, but labels and surrounding form text do not identify them as required.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "HEAD-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/PasswordReset.tsx:55",
      "summary": "The password-reset page has no H1; its visible page title is a div, so heading navigation does not expose the page purpose.",
      "fix": "Render the reset-state title as an H1 and update its text for the completion state.",
      "evidence": "<div className=\"card-title\">{completingReset ? 'Choose a new password' : 'Reset your password'}</div>",
      "confidence": "high",
      "foundBy": [
        "alt-text-headings",
        "aria-specialist"
      ],
      "alsoReportedAs": [
        "SEM-HEADING-001"
      ]
    },
    {
      "rule": "HEAD-002",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/components/WeatherCard.tsx:207",
      "summary": "The visible “Farm weather” section title is a div, so screen-reader users cannot find this Dashboard section through heading navigation.",
      "fix": "Use an H2 for “Farm weather” beneath the Dashboard H1, preserving the existing card-title styling.",
      "evidence": "<div className=\"card-title\">Farm weather</div>",
      "confidence": "high",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "HEAD-003",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Onboarding.tsx:119,134",
      "summary": "The “Animal groups” and “Farm location” section labels use strong text instead of headings, omitting their visual structure from the heading outline.",
      "fix": "Use appropriately ranked headings for these onboarding sections, or use fieldsets with legends where the labels group related form controls.",
      "evidence": "<strong>Animal groups</strong>; <strong>Farm location</strong>",
      "confidence": "medium",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "KEYBOARD-002",
      "wcag": "2.1.1 A",
      "severity": "moderate",
      "location": "src/pages/Analytics.tsx:120; src/pages/MilkProduction.tsx:232; src/pages/Reports.tsx:283,291; src/style.css:174,7704",
      "summary": "Horizontally scrollable tables and report charts are not focusable, so keyboard users cannot scroll their contents directly.",
      "fix": "Make each overflowing container keyboard-focusable with tabindex=\"0\" and give significant scroll regions an accessible name; alternatively provide an equivalent non-scrolling data view.",
      "evidence": "The table wrappers and .report-bars use overflow-x: auto without tabindex.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "LANDMARK-001",
      "wcag": "2.4.1 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:458,510; src/components/TabBar.tsx:88,106",
      "summary": "The workspace skip link targets a main landmark whose first content is the repeated tab-bar header and navigation, so it does not bypass that navigation.",
      "fix": "Place workspace navigation outside the main landmark and target the main content after it, or target a focusable active-view heading after the navigation.",
      "evidence": "Skip link targets #workspace-main; <main id=\"workspace-main\"> renders <TabBar> first.",
      "confidence": "high",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "LINK-ACTION-001",
      "wcag": "2.1.1 A",
      "severity": "moderate",
      "confidence": "high",
      "location": "src/components/modals/ExportModal.tsx:63-64",
      "summary": "The Import JSON backup action uses a label around a display:none file input, leaving it unavailable to keyboard users.",
      "fix": "Use a keyboard-focusable button to open the file chooser, or keep the native file input accessible and focusable.",
      "evidence": "<label className=\"exp-row\">Import JSON backup<input type=\"file\" ... style={{ display: 'none' }} /></label>",
      "foundBy": [
        "link-checker"
      ]
    },
    {
      "rule": "LIVE-CRUD-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/pages/MilkProduction.tsx:97,115-119",
      "component": "Record and group save/delete actions",
      "summary": "Milk record saves and deletes update the page without a completion announcement; group and paddock deletes also remove content without confirming the result.",
      "fix": "After each successful save, edit, or delete, update an always-mounted polite status with the action and record name; ensure focus remains meaningful when a deleted item is removed.",
      "evidence": "saveRecord() resets the form after saving; deleteRecord() filters records without setting a status message.",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-FORM-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/components/modals/NameFieldModal.tsx:118",
      "component": "Form and account feedback",
      "summary": "Validation errors and save or request notices are often conditionally mounted with their live roles, so assistive technology may miss the update.",
      "fix": "Keep empty status and alert regions mounted before actions; update their text when feedback changes. Apply this to repeated form and account feedback patterns.",
      "evidence": "{error && <p className=\"form-validation-error\" role=\"alert\">{error}</p>}",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-LOADING-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "confidence": "medium",
      "location": "src/pages/Patterns.tsx:76",
      "component": "Async loading feedback",
      "summary": "The Suspense loading status is created only when its fallback appears, while report and restore progress is conveyed through button text alone; pending work may go unannounced.",
      "fix": "Use a polite status region that remains mounted before loading starts and update it for meaningful delays; expose busy state on affected content and keep announcements concise.",
      "evidence": "<Suspense fallback={<div role=\"status\">Loading {section}…</div>}>",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-LOCATION-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/pages/Onboarding.tsx:24-58,134",
      "summary": "Geolocation progress and outcome text changes without a live region, so users may not hear whether location permission or capture succeeded.",
      "fix": "Render location status in a persistent role=\"status\" or aria-live=\"polite\" region and update it with existing progress and result messages.",
      "evidence": "locationMessage changes during geolocation, but its paragraph has no live-region semantics.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "LIVE-MILK-SUCCESS-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/pages/MilkProduction.tsx:86-105,187",
      "summary": "Saving a milk record resets the form without a success message, so assistive-technology users receive no status confirmation.",
      "fix": "Keep a polite status region mounted and update it after saving with a concise confirmation, such as “Milk record saved.”",
      "evidence": "saveRecord saves the record and calls resetForm; no success state is rendered.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "LIVE-RECOMMENDATION-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/pages/RotationPlanner.tsx:41",
      "summary": "The rotation recommendation can change after data refresh without an announcement, leaving screen-reader users unaware of the updated guidance.",
      "fix": "Keep a polite status region mounted and announce only meaningful recommendation changes, including when no paddock is ready; avoid announcing the whole plan.",
      "evidence": "useGtRefresh() updates the recommendation, but the rotation-hero has no live region.",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "LIVE-SEARCH-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/components/FieldList.tsx:28-46",
      "summary": "Typing filters paddocks and can replace the list with “No paddocks match” without announcing the changed result to screen-reader users.",
      "fix": "Add a persistent polite live region that announces a concise result count or no-match message as the query changes; debounce frequent updates.",
      "evidence": "The input updates visibleFields, but the result list and empty-state paragraph have no live status.",
      "foundBy": [
        "forms-specialist"
      ]
    },
    {
      "rule": "LIVE-SEARCH-001",
      "wcag": "4.1.3 AA",
      "severity": "moderate",
      "location": "src/components/FieldList.tsx:60",
      "summary": "Filtering paddocks changes the results and empty state without announcing how many matches remain, so screen-reader users may not know the result set changed.",
      "fix": "Keep a concise polite status region mounted beside the search field and update it with the result count, including when there are no matches; do not make the entire list live.",
      "evidence": "visibleFields.map(...) : <p className=\"field-search-empty\">No paddocks match…</p>",
      "foundBy": [
        "live-region-controller"
      ]
    },
    {
      "rule": "MAP-ALT-001",
      "wcag": "1.1.1 A",
      "severity": "moderate",
      "location": "src/components/MapView.tsx:574",
      "summary": "The named map region exposes no text equivalent for paddock boundary geometry or spatial layout, leaving that visual map information unavailable to screen-reader users.",
      "fix": "Provide an accessible textual or tabular equivalent for the map’s spatial information, including paddock locations and boundaries, and keep it available alongside map controls.",
      "evidence": "<div ref={containerRef} id=\"map\" role=\"region\" aria-label=\"Farm paddock map\" />",
      "confidence": "medium",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "NON-TEXT-001",
      "wcag": "1.4.11 AA",
      "severity": "moderate",
      "location": "src/style.css:159-171,7707",
      "summary": "Several chart bars and progress fills have insufficient contrast against their tracks or chart surfaces.",
      "fix": "Darken the data fills or change their tracks/surfaces so meaningful graphical boundaries reach at least 3:1.",
      "evidence": "#52b788 on #edf3ef measures 2.2:1; #42a776 on #e9eeeb measures 2.55:1; #72c393 on #fcfdfc measures 2.07:1.",
      "foundBy": [
        "contrast-master"
      ]
    },
    {
      "rule": "SEM-GROUP-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/pages/Onboarding.tsx:119-122",
      "summary": "Animal groups are introduced with non-heading text and each group’s related controls lack a semantic group label.",
      "fix": "Use a heading for “Animal groups” and a fieldset with a legend identifying each repeated group.",
      "evidence": "<strong>Animal groups</strong>…<div className=\"setup-group\">",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "SEM-HEADING-002",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/components/WeatherCard.tsx:204-207",
      "summary": "The weather region has a generic div as its visible title, so heading navigation omits it and its region name differs from the displayed title.",
      "fix": "Make “Farm weather” an H2 with an id and name the section with aria-labelledby pointing to that heading.",
      "evidence": "<section aria-label=\"Local weather forecast\">…<div className=\"card-title\">Farm weather</div>",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "SKIP-001",
      "wcag": "2.4.1 A",
      "severity": "moderate",
      "location": "src/pages/Home.tsx:458-516",
      "summary": "The workspace skip link targets a main landmark that still contains the repeated workspace navigation.",
      "fix": "Target a programmatically focusable content heading or content region after the TabBar, so the link bypasses both the sidebar and repeated workspace navigation.",
      "evidence": "The #workspace-main target contains TabBar before the active view panel.",
      "foundBy": [
        "keyboard-navigator"
      ]
    },
    {
      "rule": "TABLE-001",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/components/modals/HistoryModal.tsx:46; src/pages/Analytics.tsx:121; src/pages/MilkProduction.tsx:233",
      "summary": "The grazing history, field performance, and milk records tables have no caption or other accessible name.",
      "fix": "Give each table a concise caption as its first child, or provide an equivalent accessible name that identifies the dataset.",
      "evidence": "Each table opens directly with <thead>; none has <caption>, aria-label, or aria-labelledby.",
      "foundBy": [
        "tables-data-specialist"
      ]
    },
    {
      "rule": "TABLE-002",
      "wcag": "1.3.1 A",
      "severity": "moderate",
      "location": "src/components/modals/HistoryModal.tsx:49-55; src/pages/Analytics.tsx:122; src/pages/MilkProduction.tsx:234",
      "summary": "Column headers lack explicit scope, and the history table's action-column header is empty.",
      "fix": "Set scope=\"col\" on each column header and give the history table's final header a descriptive label such as “Actions.”",
      "evidence": "All rendered <th> elements omit scope; the last history-table <th> has no text.",
      "foundBy": [
        "tables-data-specialist"
      ]
    },
    {
      "rule": "TABLE-003",
      "wcag": "2.1.1 A",
      "severity": "moderate",
      "location": "src/pages/Analytics.tsx:120; src/pages/MilkProduction.tsx:232; src/style.css:174,7596-7598",
      "summary": "The horizontally scrolling analytics and milk tables have no keyboard-focusable, named scroll region.",
      "fix": "Make each .table-scroll wrapper a named region with tabindex=\"0\" and an accessible label, while retaining overflow-x: auto.",
      "evidence": "Both wrappers use only className=\"table-scroll\"; CSS enables overflow-x but neither wrapper is focusable or named.",
      "foundBy": [
        "tables-data-specialist"
      ]
    },
    {
      "rule": "TABLE-004",
      "wcag": "2.1.1 A",
      "severity": "moderate",
      "confidence": "medium",
      "location": "src/components/modals/HistoryModal.tsx:46; src/style.css:1532-1553,4567-4647",
      "summary": "The seven-column history table has no dedicated keyboard-accessible horizontal-scroll region in the width-constrained modal.",
      "fix": "Wrap the table in a horizontally scrollable region with tabindex=\"0\" and an accessible name, and verify scrolling at narrow viewports.",
      "evidence": "The table is rendered without a scroll wrapper; the modal clips overflow and its body only declares vertical scrolling.",
      "foundBy": [
        "tables-data-specialist"
      ]
    },
    {
      "rule": "TABLE-005",
      "wcag": "4.1.2 A",
      "severity": "moderate",
      "location": "src/components/modals/HistoryModal.tsx:76-78",
      "summary": "The grazing-event delete button exposes only an X glyph rather than a meaningful action name.",
      "fix": "Give the button an accessible name that identifies the action and event, such as “Delete grazing event starting [date].”",
      "evidence": "The button contains only “✕” and has no aria-label.",
      "foundBy": [
        "tables-data-specialist"
      ]
    },
    {
      "rule": "TABLE-006",
      "wcag": "2.4.6 AA",
      "severity": "moderate",
      "location": "src/pages/MilkProduction.tsx:248-250",
      "summary": "Repeated milk-record row actions do not identify which record they edit or delete.",
      "fix": "Include the record date and, where useful, camp or group in each Edit and Delete button's accessible name.",
      "evidence": "Every row repeats buttons named only “Edit” and “Delete.”",
      "foundBy": [
        "tables-data-specialist"
      ]
    },
    {
      "rule": "TITLE-001",
      "wcag": "2.4.2 A",
      "severity": "moderate",
      "location": "index.html:9",
      "summary": "Routes without a title update announce only “GrazingTrack,” making login, onboarding, password-reset, callback, privacy, and terms pages indistinguishable by title.",
      "fix": "Set a descriptive document.title for each route and relevant state, such as “Sign in | GrazeTrack” or “Reset your password | GrazeTrack”; retain the static title only as a fallback.",
      "evidence": "<title>GrazingTrack</title>",
      "confidence": "high",
      "foundBy": [
        "alt-text-headings"
      ]
    },
    {
      "rule": "ARIA-GROUP-002",
      "wcag": "1.3.1 A",
      "severity": "minor",
      "confidence": "medium",
      "location": "src/components/WeatherCard.tsx:253",
      "summary": "aria-label on the generic forecast div is not exposed as a group name, so the three-day forecast is not programmatically grouped.",
      "fix": "Represent the forecast as a ul with li items, and name it with a visible heading or an appropriate accessible name.",
      "evidence": "<div className=\"weather-forecast\" aria-label=\"Three-day forecast\">",
      "foundBy": [
        "aria-specialist"
      ]
    },
    {
      "rule": "DIALOG-NATIVE-001",
      "wcag": "n/a",
      "severity": "minor",
      "location": "src/components/modals/Modal.tsx:91-105",
      "summary": "The shared modal uses custom div overlays instead of native dialog elements opened with showModal().",
      "fix": "Use native dialog elements with showModal(), retaining accessible names, scenario-appropriate focus management, nested-dialog handling, close buttons, and dismissal behavior; document any technical constraint that prevents this.",
      "evidence": "<div className=\"modal\" role=\"dialog\" aria-modal=\"true\">",
      "component": "Shared Modal",
      "foundBy": [
        "modal-specialist"
      ]
    },
    {
      "rule": "LINK-RESOURCE-001",
      "wcag": "n/a",
      "severity": "minor",
      "confidence": "high",
      "location": "src/pages/SystemSettings.tsx:133-134",
      "summary": "The settings backup controls omit the JSON file-type cue, although export creates JSON and restore accepts JSON.",
      "fix": "Label these actions “Export JSON backup” and “Restore JSON backup”; provide the generated file size when available.",
      "evidence": "Export backup; Restore backup",
      "foundBy": [
        "link-checker"
      ]
    }
  ],
  "passed": [
    "A global :focus-visible outline and component-specific focus border styles are present in inspected CSS.",
    "A prefers-reduced-motion rule reduces animation, transition, and scrolling motion.",
    "Account and System Settings avatar images have alt=\"\" and are contained in aria-hidden wrappers.",
    "All three identified data tables use native HTML table markup; no unnecessary ARIA grid roles were found.",
    "Analytics chart labels include monthly event values, and report chart bars expose month labels and values as text.",
    "Dashboard recommendation changes use a mounted polite status region.",
    "History and milk-record views provide explicit empty-state messages.",
    "Link text and repeated link names: no ambiguous names or repeated names leading to different destinations found.",
    "Map status and delayed loading feedback use mounted status regions; frequent drawing progress is excluded.",
    "Native controls use keyboard-operable elements; no positive tabindex values or click-only div/span handlers were found.",
    "Navigation and actions: navigation uses links; other reviewed actions use buttons, except the file-import label noted above.",
    "New-window behavior: no links opening a new tab or window found.",
    "No table pagination controls were found.",
    "No user-sortable table columns or sorting controls were found, so aria-sort behavior was not applicable.",
    "Other exports identify their formats, including PDF, JSON, GeoJSON, and CSV.",
    "Reviewed native disclosures, navigation current-page states, pressed toggles, radio choices, and named modal dialogs.",
    "Shared modal headings are h2 elements associated through aria-labelledby, and dialogs include visible close buttons.",
    "Shared modal implementation traps Tab, closes on Escape, makes background siblings inert, and restores focus to its opener.",
    "Static aria-controls, aria-labelledby, and aria-describedby references inspected resolve to matching IDs; the modal title ID is generated with useId.",
    "Sync status changes update an existing role=status element.",
    "The More disclosure exposes expanded/controls state and closes on Escape or backdrop activation with focus returned to its trigger.",
    "The closed mobile sidebar is hidden from assistive technology and keyboard navigation with aria-hidden and inert.",
    "The inspected field and compliance status indicators include adjacent textual labels rather than relying on color alone.",
    "The shared inline Icon SVG is aria-hidden and non-focusable; CSS background patterns are decorative.",
    "The shared modal traps Tab and Shift+Tab, closes only the topmost dialog on Escape, dismisses on backdrop activation, and restores focus for visible non-inert openers.",
    "Theme settings support light, dark, and system preference; system color-scheme changes are observed.",
    "Vitest is available through the existing npm test script.",
    "Workspace view and Patterns section changes move focus to the destination heading.",
    "index.html declares lang=\"en\"."
  ],
  "notes": [
    {
      "skill": "alt-text-headings",
      "note": "Code review only; no live browser scan or screenshots were available for visual verification."
    },
    {
      "skill": "aria-specialist",
      "note": "Code-only review; runtime accessibility-tree behavior of Leaflet-generated controls was not verified."
    },
    {
      "skill": "contrast-master",
      "note": "The URL was unavailable, so viewport and zoom reflow were assessed from source only; no browser rendering or screenshots were used."
    },
    {
      "skill": "contrast-master",
      "note": "Map polygon contrast depends on imagery and fill opacity and could not be measured from code-only context."
    },
    {
      "skill": "contrast-master",
      "note": "No explicit prefers-contrast, forced-colors, or prefers-reduced-transparency rules were found; their absence alone is not a WCAG 2.2 AA failure."
    },
    {
      "skill": "forms-specialist",
      "note": "Static code review only; runtime keyboard, browser validation, focus, and screen-reader behavior were not tested."
    },
    {
      "skill": "keyboard-navigator",
      "note": "Code review only; keyboard behavior was not runtime-tested in a browser."
    },
    {
      "skill": "link-checker",
      "note": "Code-only review; no runtime URL was available."
    },
    {
      "skill": "live-region-controller",
      "note": "Code-only review; URL and screenshots were unavailable, so no browser or screen-reader runtime verification was performed."
    },
    {
      "skill": "modal-specialist",
      "note": "Code review only; URL was unavailable, so focus behavior was not runtime-verified."
    },
    {
      "skill": "tables-data-specialist",
      "note": "This was a source-only code review; no runtime, viewport, or assistive-technology testing was performed."
    },
    {
      "skill": "tables-data-specialist",
      "note": "Reports.tsx contains chart visualizations and PDF export generation but no HTML data table; exported PDF tagged structure was not assessed."
    },
    {
      "skill": "testing-coach",
      "note": "No runtime scan was performed because no URL was provided. Playwright is not installed and no dev server was running."
    },
    {
      "skill": "testing-coach",
      "note": "Current tests cover library logic, not rendered UI or accessibility behavior. After approval, add React Testing Library for UI flows and Playwright plus axe-core for browser journeys; use realistic localStorage fixtures and mock Supabase rather than production credentials."
    },
    {
      "skill": "testing-coach",
      "note": "Manual checks: keyboard-only paddock search, selection, draw, split, and boundary edit; verify Leaflet controls, visible focus, and non-drag alternatives. Test nested-dialog focus entry/trap/Escape/return, mobile drawer focus and dismissal, field errors and status announcements, and 44px touch targets. Check light/dark themes, 4.5:1 text and 3:1 control contrast, 200% zoom, and narrow reflow."
    },
    {
      "skill": "testing-coach",
      "note": "First screen-reader pass: NVDA with Chrome on Windows. Inspect headings and landmarks, then complete a paddock search/selection, boundary operation, nested-dialog flow, and offline-save/reconnect journey. Listen for validation, selection, and sync announcements; repeat key paths with VoiceOver/Safari if available."
    },
    {
      "skill": "testing-coach",
      "note": "No CI workflow is present. For pull requests, run npm ci, npm test, npm run lint, and npm run build. After browser tooling is approved, run Playwright journeys and axe-core WCAG 2.2 AA scans on routes and interactive states; retain manual checks for keyboard drawing, focus, live regions, and offline behavior."
    },
    {
      "skill": "testing-coach",
      "note": "No hands-on runtime, viewport, or screen-reader verification was performed; this is a tailored test plan, not a compliance claim."
    }
  ],
  "counts": {
    "critical": 0,
    "serious": 11,
    "moderate": 51,
    "minor": 3
  },
  "components": [
    {
      "component": "Shared Modal",
      "count": 3,
      "worst": "moderate",
      "rules": [
        "DIALOG-FOCUS-001",
        "DIALOG-NATIVE-001",
        "DIALOG-NESTED-001"
      ]
    }
  ],
  "score": 67,
  "grade": "D",
  "penalty": 155.8,
  "checks": 94,
  "generated": "2026-12-07",
  "template": "web"
}
```
