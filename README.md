# Kindred — Communication Studio

A responsive communication and visual-support application built with HTML, CSS, and JavaScript. Kindred keeps its core communication, personalization, accessibility, and learning features local to the browser, with an optional AI Assistance feature that connects to a separately hosted secure backend.

## Included in this prototype
- Picture/word communication board with phrase building, undo, clear, and browser text-to-speech.
- Add custom communication cards with a label, symbol, and category.
- Multi-select sensory and feelings check-in with optional speech output.
- Visual routine list with completion toggles and custom steps.
- Search, keyboard focus styles, screen-reader announcements, larger text, and reduced-motion setting.
- Saves custom cards and routine steps in browser `localStorage`.

## Run it in VS Code
1. Extract the ZIP.
2. Open the `Kindred_Communication_Studio` folder in VS Code.
3. Install the **Live Server** extension (Ritwick Dey) if it is not already installed.
4. Right-click `index.html` and choose **Open with Live Server**.
5. The app opens in your browser. No build step or API key is needed.

You can also open `index.html` directly, but Live Server is recommended.

## Important design and safety notes
This is a learning prototype, not a clinical AAC product or a replacement for an individual's established communication system. AAC should support a person's autonomy; never require speech, eye contact, task completion, or a particular answer to earn access to communication. Keep "no", "stop", "help", "break", and "I don't know" available and easy to reach. Adapt vocabulary, symbols, language, and layout with the person who will use the app and, when appropriate, their speech-language pathologist or AAC specialist.

The app stores custom cards and routines in this browser's local storage. It does not currently sync, encrypt, back up, or provide caregiver accounts. Do not put sensitive personal information on a shared device. Browser speech voices vary by device and language.

## Next development milestones
1. Add user-selectable photo uploads and recorded familiar voices (with clear consent and local privacy controls).
2. Add multilingual vocabulary and editable categories / board layouts.
3. Add optional caregiver editing with separate permissions and export/backup.
4. Conduct usability testing with autistic people and AAC users, paying them for their expertise.
5. Add secure, accessible sync only after a privacy and threat-model review.

# Kindred — Communication Studio | Mission 04

Mission 04 adds personalized communication features to the original Kindred prototype.

## Features
- Create personal communication cards with a phrase, category, and emoji.
- Attach a personal image to a card.
- Record and preview a familiar voice for a card.
- Play a card's familiar recording when it is selected in the message.
- Use browser text-to-speech for cards without a recording.
- Reorder cards using the up/down controls.
- Select a speech language for browser text-to-speech.
- Retains the original feelings check-in and visual routine modules.
- Stores card metadata and preferences in localStorage.
- Stores image and audio Blobs in IndexedDB.

## Open in VS Code
1. Extract this folder.
2. Open the folder in VS Code.
3. Open `index.html` with Live Server.
4. Use a recent Chrome or Edge browser for the best MediaRecorder support.

Microphone recording requires a secure context. `http://localhost` via Live Server is treated as a secure context by modern browsers. Grant microphone permission when prompted.

## Privacy and consent
All photos and recordings are stored locally in the browser profile using IndexedDB. They are not uploaded to a server. Only record a person's voice with their informed permission and follow any applicable caregiver/guardian consent requirements. Avoid sensitive photos or recordings on shared devices.

Deleting a card does not currently delete its media from IndexedDB; orphaned media can remain until browser site data is cleared. This prototype does not provide encryption, backup, sync, accounts, or remote sharing.

## Language note
The speech-language setting selects a browser speech voice/locale when available. It does not translate card text. The user or communication partner should enter the card phrase in the intended language. Actual installed voices vary by browser and operating system.

# Kindred - Mission 05: Accessibility and User Experience

**Mission theme:** Accessibility, inclusive interaction, and safer
communication-card management\
**Architecture:** Local-first\
**Technology:** HTML, CSS, JavaScript, localStorage, IndexedDB, and
browser speech APIs

------------------------------------------------------------------------

## 1. Mission Overview

Mission 05 builds on Mission 04's personalized communication features by
improving accessibility and the user experience.

The guiding principle is:

> Kindred adapts to the person using it---not the other way around.

Kindred is intended to support autistic people of all ages, families,
and educators. Communication preferences and access needs vary from
person to person, so the application should provide flexible,
predictable, and respectful ways to communicate.

This mission prioritizes accessible interaction while preserving the
existing local-first architecture.

## 2. Mission Goals

-   Improve the usability of communication cards and their controls.
-   Allow personalized communication cards to be removed safely.
-   Remove associated personal photos and familiar voice recordings when
    a card is deleted.
-   Improve keyboard focus visibility and control sizing.
-   Preserve existing larger-text and reduced-motion preferences.
-   Improve handling of local-storage failures.
-   Continue supporting responsive layouts and assistive technologies.
-   Establish a foundation for further accessibility testing and
    settings.

## 3. Existing Application Features Preserved

Mission 05 retains the features developed in earlier missions:

### Communication Board

-   Starter communication vocabulary.
-   Personalized communication cards.
-   Message building, undo, clear, and text-to-speech.
-   Search and card reordering.

### Personalization

-   Personal photos attached to communication cards.
-   Familiar voice recordings.
-   Browser speech synthesis.
-   Selectable speech language.

### Feelings and Sensory Check-In

-   Selectable feelings and sensory experiences.
-   Spoken summaries of selected feelings.

### Visual Routine Builder

-   Add routine steps.
-   Mark steps complete or incomplete.
-   Remove routine steps.

### Local Preferences

-   Larger text.
-   Reduced motion.
-   Speech language selection.

## 4. Mission 05 Implementation

### 4.1 Communication Card Removal

Personalized communication cards now include a **Remove** control.

When a person selects Remove:

1.  Kindred displays a confirmation prompt.
2.  If the person cancels, no changes are made.
3.  If the person confirms, Kindred saves the updated card list.
4.  The selected card is removed from the current message.
5.  The associated photo and voice recording are deleted from IndexedDB
    when present.
6.  Keyboard focus moves to another available communication card, or to
    the Add Card control if no cards remain.
7.  Kindred announces the outcome through the screen-reader status
    region.

The confirmation prompt helps prevent accidental deletion. The browser's
native confirmation dialog is used in this implementation.

### 4.2 Safer Local Storage

The `saveData()` function now returns a Boolean result:

-   `true` when the data is saved successfully.
-   `false` when saving fails.

Operations that depend on successful storage can use this result to
avoid announcing a change that was not saved.

The updated handling applies to: - Communication-card creation. -
Communication-card reordering. - Routine-step creation. - Routine-step
completion changes. - Routine-step removal. - Preference updates.

### 4.3 Keyboard Accessibility

Mission 05 improves keyboard usability through:

-   Visible focus indicators.
-   Focus styling for communication-card controls.
-   Larger minimum target dimensions for card controls.
-   Focus restoration after communication-card removal.
-   Focus restoration after card reordering.

The application should still undergo keyboard-only and screen-reader
testing. These changes alone do not establish WCAG conformance.

### 4.4 High-Contrast Display Setting

Mission 05 includes a user-facing high-contrast setting.

- Users can enable or disable high-contrast display.
- The setting updates the application's visual styling.
- The preference is saved locally in the browser.
- High-contrast styling improves visual distinction between interface elements.

This feature is an accessibility improvement, not a claim of WCAG 2.2 AA conformance.

### 4.5 Text Resizing and Motion

The existing larger-text preference and reduced-motion preference remain
supported.

Additional CSS improves text wrapping and control sizing when larger
text is enabled. The stylesheet also includes a `prefers-reduced-motion`
system preference and a forced-colors mode.

## 5. Technical Architecture

Mission 05 preserves the local-first application design.

  -----------------------------------------------------------------------
  Component                           Responsibility
  ----------------------------------- -----------------------------------
  `index.html`                        Application structure, navigation,
                                      forms, and dialogs

  `styles.css`                        Visual design, responsive layout,
                                      and accessibility styling

  `app.js`                            Application behavior, communication
                                      cards, preferences, and media
                                      operations

  `localStorage`                      Communication-card metadata,
                                      routine data, and preferences

  IndexedDB (`KindredMedia`)          Personal photo and audio Blob
                                      storage

  Browser speech synthesis            Text-to-speech

  Browser MediaRecorder               Familiar voice recording
  -----------------------------------------------------------------------

No cloud synchronization, user accounts, remote media storage, or
backend service is introduced by Mission 05.

## 6. Privacy and Data Handling

Kindred's current architecture stores communication-card metadata and
preferences in the browser's local storage. Personal photos and voice
recordings are stored in IndexedDB.

These data remain in the browser profile and are not uploaded by the
current application.

Important limitations:

-   Local browser storage is not encrypted by this application.
-   Data may be lost if browser site data is cleared.
-   There is no cloud backup or synchronization.
-   There are no user accounts or remote sharing features.
-   Users should avoid placing sensitive personal photos or recordings
    in the public source-code repository.

When a card is deleted, the application attempts to delete its
associated media. If media deletion fails, the application announces
that cleanup was incomplete.

## 7. Accessibility and Ethical Design Principles

Kindred should support communication autonomy and individual choice.

The application should:

-   Never require spoken communication to use the communication board.
-   Never require eye contact or task completion before a person can
    communicate.
-   Keep essential messages such as **No**, **Stop**, **Help**, and **I
    need a break** accessible.
-   Allow people to communicate at their own pace.
-   Avoid treating routine completion as a condition for access to
    communication.
-   Support different communication styles and sensory preferences.
-   Involve autistic people and AAC users as equal partners in design
    and testing.

Kindred is a communication-support project, not a clinical diagnosis
tool or a replacement for established AAC supports or professional
services.

## 8. Testing Plan

The following checks should be completed before considering Mission 05
verified.

### Communication Card Management

-   [ ] Add a personalized card without a photo or recording.
-   [ ] Add a personalized card with a photo.
-   [ ] Add a personalized card with a voice recording.
-   [ ] Remove a card and confirm the deletion.
-   [ ] Cancel a removal and confirm the card remains.
-   [ ] Confirm unrelated cards remain unchanged.
-   [ ] Confirm associated photo and recording are removed.
-   [ ] Confirm a removed card no longer remains in the current message.
-   [ ] Confirm focus moves to a usable control after removal.

### Storage and Persistence

-   [ ] Reload the application and confirm saved cards remain.
-   [ ] Confirm routine data remains after reload.
-   [ ] Confirm preferences remain after reload.
-   [ ] Test behavior when browser storage is unavailable or full.
-   [ ] Confirm failed saves do not produce success announcements.

### Accessibility

-   [ ] Navigate the application using only a keyboard.
-   [ ] Check visible focus indicators.
-   [ ] Test with a screen reader.
-   [ ] Test browser zoom and enlarged text.
-   [ ] Test reduced-motion behavior.
-   [ ] Test Windows forced-colors mode where available.
-   [ ] Check text and control contrast.
-   [ ] Test on mobile and tablet screen sizes.

**Testing status:** These are planned verification steps. Do not mark a
test as passed until it has actually been performed.

## 9. Known Limitations and Next Steps

Mission 05 is an incremental accessibility improvement, not a completed
accessibility audit.

Remaining work includes:

1.  Add a user-facing high-contrast setting to the settings dialog.
2.  Replace the basic larger-text toggle with more flexible text-size
    choices.
3.  Review screen-reader labels and announcements across all application
    views.
4.  Improve keyboard navigation and focus handling throughout the
    application.
5.  Evaluate color contrast against WCAG 2.2 AA criteria.
6.  Conduct keyboard, screen-reader, zoom, and mobile testing.
7.  Invite autistic people and AAC users to participate in usability
    testing.

The current high-contrast CSS class is not yet connected to a settings
control.

## 10. Files Updated

-   `app.js`
    -   Added communication-card removal.
    -   Added associated IndexedDB media cleanup.
    -   Improved save-result handling.
    -   Improved focus restoration after card actions.
    -   Updated Mission 05 initialization announcement.
-   `styles.css`
    -   Added accessible card-control sizing.
    -   Improved keyboard focus styling.
    -   Added high-contrast styling foundation.
    -   Improved text wrapping and enlarged-control sizing.
    -   Added forced-colors support.
-   `index.html`
    -   Existing Mission 04 structure remains in use.
    -   No HTML changes are required for the current native confirmation
        prompt.
    -   A future settings update will require changes to the settings
        dialog.

## 11. Git Commit

After testing the updated application, save and push the Mission 05
work:

``` powershell
git add .
git commit -m "Mission 05: improve accessibility and card management"
git push
```

------------------------------------------------------------------------

**Kindred --- Communication Studio**\
*Communication. Independence. Accessibility.*

**Mission 05:** Accessibility and User Experience

## Mission 06 — Communication Intelligence

**Mission theme:** Optional communication suggestions and personalized vocabulary
**Architecture:** Local-first
**Technology:** HTML, CSS, JavaScript, and browser localStorage

### Mission Overview

Mission 06 introduces optional communication suggestions to help people build messages using their existing communication vocabulary.

The purpose is to support communication without assuming what a person wants to say.

### Features

- Provides optional phrase suggestions based on the most recently selected communication card.
- Displays related vocabulary from the same category.
- Allows the person to select a suggestion and add it to their message.
- Preserves existing message-building, undo, clear, and speech functionality.
- Keeps the communication process under the person's control.

### Privacy and Architecture

Mission 06 uses local JavaScript logic. It does not require a remote AI service, API key, cloud account, or cloud synchronization.

Suggestions are optional and should never be treated as predictions of a person's intentions.

---

## Mission 07 — Personalized Learning and Visual Supports

**Mission theme:** Personalized learning activities and visual learning steps
**Architecture:** Local-first
**Technology:** HTML, CSS, JavaScript, and browser localStorage

### 1. Mission Overview

Mission 07 expands Kindred beyond communication support by introducing a personalized learning area.

The goal is to allow people to create visual learning activities that reflect their interests, preferences, and individual learning styles.

The guiding principle is:

> Learn in your own way. Move at your own pace.

Learning activities are customizable, and individual steps are optional.

### 2. Mission Goals

- Introduce a dedicated learning section.
- Allow people to create personalized learning activities.
- Support activity titles, descriptions, and visual symbols.
- Allow multiple learning steps within an activity.
- Support adding and removing learning steps.
- Allow steps to be marked complete or returned to an incomplete state.
- Preserve activities and step progress after refreshing the browser.
- Maintain the existing local-first architecture.

### 3. Mission 07 Features

#### 3.1 Personalized Learning Activities

People can create learning activities using:

- Activity name.
- Picture or symbol.
- Optional activity description.
- Optional initial learning steps.

Each activity is displayed as an individual visual learning card.

#### 3.2 Learning Steps

Each activity can contain multiple learning steps.

People can:

- Add new learning steps.
- Assign a visual symbol to a step.
- Mark a step as done.
- Undo a completed step.
- Remove an individual step.

Steps can be explored in any order. Completion is not required to access communication or other application features.

#### 3.3 Activity Management

People can create and remove learning activities.

Removing an activity also removes its associated steps from the application's saved learning-activity data.

#### 3.4 Persistence

Mission 07 saves learning activities in browser localStorage using the storage key:

`kindred-learning-activities`

Saved information includes activity titles, symbols, descriptions, learning steps, and their completion states.

Activities remain available after a browser refresh when local browser storage is preserved.

### 4. Technical Architecture

| Component | Responsibility |
|---|---|
| `index.html` | Learning navigation, activity interface, and creation dialogs |
| `styles.css` | Learning activity cards, step layouts, responsive styling, and accessibility presentation |
| `app.js` | Activity creation, rendering, step management, and persistence |
| `localStorage` | Saves personalized learning activities and step states |

Mission 07 does not introduce cloud synchronization, user accounts, remote AI services, or a backend server.

### 5. Testing and Verification

The following Mission 07 functionality was tested locally:

- [x] Learning section loads successfully.
- [x] Create a personalized learning activity.
- [x] Enter an activity title and description.
- [x] Select an activity symbol.
- [x] Create initial learning steps.
- [x] Add additional learning steps.
- [x] Mark learning steps complete.
- [x] Undo learning-step completion.
- [x] Remove individual learning steps.
- [x] Remove learning activities.
- [x] Confirm saved activities remain after refreshing the browser.

**Testing status:** Mission 07 successfully passed the user's local functional testing.

### 6. Accessibility and Ethical Design

Kindred should support individual choice, independence, and different learning preferences.

The learning experience should:

- Allow people to learn at their own pace.
- Avoid treating task completion as a requirement.
- Support personalized activities and visual symbols.
- Respect a person's decision to skip or stop an activity.
- Avoid assuming that every person learns in the same way.
- Keep communication access independent of learning progress.

Autistic people and AAC users should be involved as equal partners in the design and evaluation of these features.

### 7. Privacy and Limitations

Learning activities are stored locally in the browser.

The application does not currently provide encrypted storage, cloud backup, account-based access, or synchronization between devices.

Clearing browser site data may remove saved learning activities.

Users should avoid including sensitive personal information in activity descriptions or public source-code files.

Mission 07 is a learning-support feature within a prototype and is not a clinical or educational assessment tool.

---



---

## Mission 08 — Optional AI Assistance

**Mission theme:** Optional language support and vocabulary exploration  
**Architecture:** Local-first core application with a separate AI backend  
**Technology:** HTML, CSS, JavaScript, Node.js, Express, and the OpenAI Responses API

### 1. Mission Overview

Mission 08 introduces optional AI-powered language assistance to Kindred. The feature is designed to help people explore wording and vocabulary while keeping the person in control of every communication decision.

AI assistance is an optional support tool. It does not replace the communication board, browser speech features, personalized vocabulary, visual routines, or other core functions.

### 2. Available AI Assistance Tasks

The Mission 08 interface provides three task types:

- **Simplify language:** Request a clearer, easier-to-understand version of text.
- **Explain an expression:** Explore the possible meaning of an expression, including the possibility that wording is figurative or context-dependent.
- **Suggest vocabulary:** Request short vocabulary or phrase ideas for a situation. The person can review a suggestion before choosing whether to add a phrase to the communication board.

AI responses may be inaccurate, incomplete, or unsuitable for a particular context. The person should be able to reject, edit, or ignore any suggestion.

### 3. Consent and User Control

Before submitting text for AI assistance, the user must actively select the consent control in the AI Assistance interface.

- The user chooses when to make an AI request.
- The user chooses which text to submit.
- AI output is displayed for review.
- AI output is not automatically added to the communication board or spoken aloud.
- The user may clear the input and result.
- Core communication features do not depend on AI availability.

Do not submit private or identifying information in AI requests.

### 4. Technical Architecture

The frontend and backend are separate services:

| Component | Responsibility |
|---|---|
| `index.html` | AI Assistance navigation and interface |
| `styles.css` | AI Assistance layout, controls, result display, and responsive styling |
| `mission08.js` | Consent handling, request validation, backend communication, result display, and optional vocabulary addition |
| `backend/server.js` | Express API, request validation, CORS policy, rate limiting, and OpenAI API calls |
| `backend/package.json` | Backend dependencies and run scripts |
| `backend/.env` | Local environment variables, including the server-side API key; this file must not be committed |
| `backend/.env.example` | Example environment-variable names and configuration |
| OpenAI Responses API | Generates the requested text assistance |

The frontend is configured to call the local backend at:

```text
http://localhost:8787
```

The backend exposes:

- `GET /health` — reports whether the backend is running and whether the OpenAI client is configured.
- `POST /api/assist` — accepts a supported task and text, then returns an AI-generated text result.

The frontend can be served locally at `http://localhost:8000/`. The frontend and backend must both be running for live AI requests to work.

### 5. Run Mission 08 Locally

#### Start the frontend

From the Kindred project folder, run:

```powershell
python -m http.server 8000
```

Open:

```text
http://localhost:8000/
```

#### Configure and start the backend

Open a second terminal and move into the backend folder:

```powershell
cd backend
npm install
```

Create a local `.env` file based on `.env.example`, then configure the required server-side values. Set `OPENAI_API_KEY` to an API key belonging to your OpenAI API project. Set `OPENAI_MODEL` to a model that is currently available to that API project and supported by the Responses API. Do not copy an example model name without checking availability for your project.

Start the backend:

```powershell
npm run dev
```

Check the backend health endpoint:

```text
http://localhost:8787/health
```

Keep the backend terminal running while testing AI Assistance.

### 6. Security and Privacy Notes

- The OpenAI API key belongs only in the backend environment. Never place it in `index.html`, `app.js`, `mission08.js`, another browser-delivered file, or the public GitHub repository.
- Keep `backend/.env` out of Git. The backend `.gitignore` should exclude it.
- The AI feature is text-only in this implementation. Do not send personal photos, voice recordings, or IndexedDB media to the AI service.
- The backend request uses `store: false`. This setting does not mean that all forms of service-side retention are impossible; applicable abuse-monitoring and data-control policies may still apply.
- Avoid logging submitted text, personal information, API keys, or generated responses.
- The local in-memory rate limiter is suitable only as a prototype safeguard. It is not a complete production abuse-prevention system, especially across multiple server instances.
- CORS is not authentication. A public backend needs additional abuse protection, usage limits, monitoring, and spending controls.
- Review applicable privacy and child-data obligations before making the service available to children or the public.
- Do not claim that the application is fully secure, compliant, or production-ready based only on a successful local test.

### 7. Testing and Verification

The AI Assistance interface has been opened and verified locally by the project owner.

Complete the following checks before marking the full Mission 08 integration verified:

- [ ] Confirm the backend starts without errors.
- [ ] Confirm `/health` reports the expected configuration status.
- [ ] Submit a language-simplification request with consent enabled.
- [ ] Submit an expression-explanation request with consent enabled.
- [ ] Submit a vocabulary-suggestion request with consent enabled.
- [ ] Confirm requests are blocked when consent is not selected.
- [ ] Confirm empty input and text over the configured limit are rejected.
- [ ] Confirm AI output is displayed as text and is not automatically spoken.
- [ ] Confirm the user can clear the input and result.
- [ ] Confirm a vocabulary suggestion is added only after the user selects the add action.
- [ ] Confirm the original communication board, routines, personalization, and accessibility settings still work.
- [ ] Confirm AI features are unavailable gracefully when the backend is stopped or the network is unavailable.
- [ ] Confirm no API key, submitted text, or private media is exposed in frontend files or Git history.

**Testing status:** The local AI Assistance interface has been verified. The checklist above distinguishes interface verification from full backend/API verification; mark each item only after performing it.

### 8. Deployment Notes

The GitHub Pages frontend and the AI backend must be deployed separately.

- GitHub Pages can host the static frontend files.
- GitHub Pages cannot run the Node.js Express backend.
- Deploy the backend to a suitable server-hosting provider that supports environment variables and HTTPS.
- Configure the backend's `ALLOWED_ORIGINS` to allow the exact published GitHub Pages origin.
- Update the frontend API base URL in `mission08.js` to the deployed HTTPS backend URL before publishing the frontend.
- Configure the API key and model on the backend host, not in GitHub Pages source files.
- Add production-grade rate limits, abuse controls, usage/spend limits, and operational monitoring before public release.
- Re-test all three AI tasks against the deployed backend after publication.

Do not publish a frontend that points to `localhost` if the intention is for other people to use the hosted site. `localhost` refers to each visitor's own device, not the deployed backend.

### 9. Files Added or Updated

Expected Mission 08 project files:

```text
Kindred_Communication_Studio/
├── index.html
├── styles.css
├── app.js
├── mission08.js
├── README.md
└── backend/
    ├── package.json
    ├── server.js
    ├── .env.example
    ├── .gitignore
    └── .env              # local only; never commit
```

Preserve the existing `app.js` and earlier mission functionality. Mission 08 adds `mission08.js` rather than replacing the existing application script.

### 10. Git Commit

After reviewing the files and completing the appropriate local tests, commit the Mission 08 work:

```powershell
git status
git add README.md index.html styles.css mission08.js backend/package.json backend/server.js backend/.env.example backend/.gitignore
git status
git commit -m "Mission 08: add optional AI assistance"
git push origin main
```

Before committing, confirm that `backend/.env` is ignored and is not staged. Do not use `git add .` until you have checked that no secrets, personal media, or unrelated files are included.


## Development Progress

- Mission 04 — Personalized Communication: Completed.
- Mission 05 — Accessibility and User Experience: Completed.
- Mission 06 — Communication Intelligence: Implemented.
- Mission 07 — Personalized Learning and Visual Supports: Locally tested successfully.
- Mission 08 — Optional AI Assistance: Frontend and local backend integration implemented; local interface verified. Complete the API-function and deployment checks before marking the full mission production-ready.

**Next development direction:** Validate the Mission 08 backend and AI tasks, deploy the backend securely, publish the updated frontend, and continue accessibility and privacy testing with autistic people and AAC users as equal design partners.

---

**Kindred — Communication Studio**
*Communication. Independence. Accessibility.*
