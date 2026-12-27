/* ============================================================
   KINDRED — COMMUNICATION STUDIO
   MISSION 08: AI-ASSISTED ACCESSIBILITY

   Features:
   1. Simplify complex language
   2. Explain literal and figurative expressions
   3. Suggest personalized vocabulary

   The OpenAI API key must NEVER be placed in this file.
   ============================================================ */

/* -------------------- Backend configuration -------------------- */

// Local development backend.
// Replace with your deployed backend URL later.

const KINDRED_AI_API = "http://localhost:8787";


/* -------------------- HTML elements -------------------- */

const aiElements = {
    consent: document.getElementById("aiConsent"),
    task: document.getElementById("aiTask"),
    input: document.getElementById("aiInput"),
    inputLabel: document.getElementById("aiInputLabel"),
    inputHelp: document.getElementById("aiInputHelp"),
    submit: document.getElementById("aiSubmitButton"),
    clear: document.getElementById("aiClearButton"),
    status: document.getElementById("aiStatus"),
    result: document.getElementById("aiResult"),
    copy: document.getElementById("aiCopyButton"),
    addVocabulary: document.getElementById(
        "aiAddVocabularyButton"
    )
};


/* -------------------- Application state -------------------- */

let aiLatestResult = "";
let aiLatestTask = "";

let aiIsLoading = false;


/* -------------------- Task descriptions -------------------- */

const aiTaskDescriptions = {

    simplify: {
        label: "Text to simplify",

        placeholder:
            "Paste a sentence, paragraph, or instruction you would like explained more clearly.",

        help:
            "The AI will try to rewrite the text using clearer, more direct language."
    },

    "explain-expression": {
        label: "Expression to explain",

        placeholder:
            "For example: It's raining cats and dogs.",

        help:
            "Expressions can have different meanings depending on context. The AI will explain possible interpretations."
    },

    "suggest-vocabulary": {
        label: "Situation or topic",

        placeholder:
            "For example: I want to talk about going to the park.",

        help:
            "Describe a situation or topic. The AI will suggest short words and phrases you can review."
    }

};


/* -------------------- Status messages -------------------- */

function aiSetStatus(message) {

    aiElements.status.textContent = message;

}


/* -------------------- Loading controls -------------------- */

function aiSetLoading(isLoading) {

    aiIsLoading = isLoading;

    aiElements.submit.disabled = isLoading;

    aiElements.task.disabled = isLoading;

    aiElements.input.disabled = isLoading;

    aiElements.submit.textContent = isLoading
        ? "Working..."
        : "✦ Get assistance";

    aiElements.result.classList.toggle(
        "is-loading",
        isLoading
    );

}


/* -------------------- Reset AI results -------------------- */

function aiResetResult() {

    aiLatestResult = "";

    aiLatestTask = "";

    aiElements.result.textContent =
        "Your response will appear here after you submit text.";

    aiElements.copy.disabled = true;

    aiElements.addVocabulary.disabled = true;

}


/* -------------------- Update task description -------------------- */

function aiUpdateTaskDescription() {

    const task = aiElements.task.value;

    const description = aiTaskDescriptions[task];

    if (!description) return;

    aiElements.inputLabel.textContent =
        description.label;

    aiElements.input.placeholder =
        description.placeholder;

    aiElements.inputHelp.textContent =
        description.help;

    aiElements.addVocabulary.disabled =
        task !== "suggest-vocabulary" ||
        !aiLatestResult;

}


/* -------------------- Request AI assistance -------------------- */

async function aiRequestAssistance() {

    if (aiIsLoading) return;

    const task = aiElements.task.value;

    const text = aiElements.input.value.trim();


    // Require explicit consent.

    if (!aiElements.consent.checked) {

        aiSetStatus(
            "Please review and accept the AI privacy notice before submitting text."
        );

        aiElements.consent.focus();

        return;
    }


    // Validate input.

    if (!text) {

        aiSetStatus(
            "Please enter some text first."
        );

        aiElements.input.focus();

        return;
    }


    if (text.length > 1500) {

        aiSetStatus(
            "Please shorten your text to 1,500 characters or fewer."
        );

        return;
    }


    aiResetResult();

    aiSetLoading(true);

    aiSetStatus(
        "Sending your request securely. Please wait."
    );


    try {

        const response = await fetch(
            `${KINDRED_AI_API}/api/assist`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    task,
                    text
                })
            }
        );


        const data = await response.json().catch(
            () => ({})
        );


        if (!response.ok) {

            throw new Error(
                data.error ||
                "The assistance request could not be completed."
            );

        }


        if (
            typeof data.result !== "string" ||
            !data.result.trim()
        ) {

            throw new Error(
                "The AI service returned an empty response."
            );

        }


        // Store the current response in memory only.

        aiLatestResult = data.result.trim();

        aiLatestTask = task;


        // Display AI response safely.

        aiElements.result.textContent =
            aiLatestResult;


        // Enable result controls.

        aiElements.copy.disabled = false;

        aiElements.addVocabulary.disabled =
            task !== "suggest-vocabulary";


        aiSetStatus(
            "Response ready. Review it and decide whether it is useful."
        );


    } catch (error) {

        console.error(
            "Kindred AI request failed:",
            error
        );


        aiElements.result.textContent =
            "We could not complete this request. Your communication board, " +
            "feelings check-in, routines, and learning activities are still available.";


        aiSetStatus(
            error.message ||
            "Unable to contact the AI service. Please try again later."
        );


    } finally {

        aiSetLoading(false);

    }

}


/* -------------------- Copy AI response -------------------- */

async function aiCopyResult() {

    if (!aiLatestResult) return;

    try {

        await navigator.clipboard.writeText(
            aiLatestResult
        );

        aiSetStatus(
            "Response copied to your clipboard."
        );

    } catch (error) {

        aiSetStatus(
            "Clipboard access is unavailable. You can select and copy the response manually."
        );

    }

}


/* -------------------- Add vocabulary to communication board -------------------- */

function aiAddVocabularyToBoard() {

    if (
        aiLatestTask !== "suggest-vocabulary" ||
        !aiLatestResult
    ) {

        return;

    }


    // Extract the first non-empty suggestion.

    const suggestion = aiLatestResult
        .split("\n")
        .map(line => line.trim())
        .map(line =>
            line.replace(
                /^(?:[-*•]|\d+[.)])\s*/,
                ""
            )
        )
        .find(line => line.length > 0);


    if (!suggestion) {

        aiSetStatus(
            "No vocabulary suggestion was available to add."
        );

        return;

    }


    const cleanSuggestion = suggestion.slice(0, 80);


    try {

        const existingCards = JSON.parse(
            localStorage.getItem("kindred-cards") || "[]"
        );


        if (!Array.isArray(existingCards)) {

            throw new Error(
                "Communication board data is invalid."
            );

        }


        const alreadyExists = existingCards.some(card =>
            String(card.label || "").toLowerCase() ===
            cleanSuggestion.toLowerCase()
        );


        if (alreadyExists) {

            aiSetStatus(
                "That suggestion is already on your communication board."
            );

            return;

        }


        existingCards.push({

            id: "ai-vocabulary-" + Date.now(),

            label: cleanSuggestion,

            emoji: "💬",

            category: "My phrases"

        });


        localStorage.setItem(
            "kindred-cards",
            JSON.stringify(existingCards)
        );


        aiSetStatus(
            "The selected suggestion was added to your communication board."
        );


        // Reload to let the existing app.js render the new card.

        window.location.reload();


    } catch (error) {

        console.error(
            "Could not add vocabulary:",
            error
        );

        aiSetStatus(
            "The suggestion could not be saved. Your existing board was not changed."
        );

    }

}


/* -------------------- Clear AI form -------------------- */

function aiClearForm() {

    if (aiIsLoading) return;

    aiElements.input.value = "";

    aiElements.consent.checked = false;

    aiResetResult();

    aiSetStatus(
        "Your AI form has been cleared. Your other Kindred data is unchanged."
    );

    aiElements.input.focus();

}


/* -------------------- Event listeners -------------------- */

aiElements.task.addEventListener(
    "change",
    () => {

        aiResetResult();

        aiUpdateTaskDescription();

    }
);


aiElements.submit.addEventListener(
    "click",
    aiRequestAssistance
);


aiElements.clear.addEventListener(
    "click",
    aiClearForm
);


aiElements.copy.addEventListener(
    "click",
    aiCopyResult
);


aiElements.addVocabulary.addEventListener(
    "click",
    aiAddVocabularyToBoard
);


/* -------------------- Initialize Mission 08 -------------------- */

aiUpdateTaskDescription();

console.log(
    "Kindred Communication Studio — Mission 08 interface initialized."
);