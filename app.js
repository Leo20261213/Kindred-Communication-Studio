/* ============================================================
   KINDRED — COMMUNICATION STUDIO
   MISSION 07: PERSONALIZED LEARNING AND VISUAL SUPPORTS
   Photos, familiar voice recordings, personal phrases,
   board organization, and accessible card management.
   ============================================================ */

const starterCards = [
  { id: "want", label: "I want", emoji: "🙋", category: "Everyday" },
  { id: "help", label: "Help", emoji: "🆘", category: "Needs" },
  { id: "yes", label: "Yes", emoji: "👍", category: "Everyday" },
  { id: "no", label: "No", emoji: "👎", category: "Everyday" },
  { id: "more", label: "More", emoji: "➕", category: "Everyday" },
  { id: "finished", label: "Finished", emoji: "🏁", category: "Everyday" },
  { id: "break", label: "I need a break", emoji: "🌿", category: "Needs" },
  { id: "quiet", label: "Quiet please", emoji: "🤫", category: "Needs" },
  { id: "hungry", label: "I'm hungry", emoji: "🍎", category: "Needs" },
  { id: "thirsty", label: "I'm thirsty", emoji: "💧", category: "Needs" },
  { id: "bathroom", label: "Bathroom", emoji: "🚻", category: "Needs" },
  { id: "pain", label: "Something hurts", emoji: "🩹", category: "Needs" },
  { id: "happy", label: "Happy", emoji: "😊", category: "Feelings" },
  { id: "worried", label: "Worried", emoji: "😟", category: "Feelings" },
  { id: "overwhelmed", label: "Overwhelmed", emoji: "🌧️", category: "Feelings" },
  { id: "love", label: "I love you", emoji: "❤️", category: "People" },
  { id: "home", label: "I want to go home", emoji: "🏡", category: "Everyday" },
  { id: "play", label: "Let's play", emoji: "🎲", category: "Activities" },
  { id: "stop", label: "Please stop", emoji: "✋", category: "Needs" },
  { id: "wait", label: "Please wait", emoji: "⏳", category: "Everyday" }
];

const starterFeelings = [
  ["😊", "Happy"], ["😴", "Tired"], ["😟", "Worried"], ["😣", "Frustrated"],
  ["😌", "Calm"], ["🤯", "Overwhelmed"], ["🔊", "Too loud"], ["💡", "Too bright"],
  ["🥶", "Too cold"], ["🥵", "Too hot"], ["🤕", "Uncomfortable"], ["🌿", "Need quiet"]
];

const defaultRoutine = [
  ["🌞", "Wake up"], ["🪥", "Brush teeth"], ["👕", "Get dressed"],
  ["🥣", "Have breakfast"], ["🎒", "Get ready"]
];

const $ = id => document.getElementById(id);

function loadData(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : (JSON.parse(value) ?? fallback);
  } catch (error) {
    console.error("Could not read local data:", error);
    return fallback;
  }
}

/*
 * Mission 05:
 * Return true or false so the application can avoid announcing
 * a successful change when browser storage rejects the update.
 */
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("Could not save local data:", error);
    announce("Could not save this change. Your browser storage may be full.");
    return false;
  }
}

let cards = loadData("kindred-cards", starterCards);

let routine = loadData(
  "kindred-routine",
  defaultRoutine.map((item, index) => ({
    id: "routine-" + index,
    emoji: item[0],
    label: item[1],
    done: false
  }))
);

let preferences = loadData("kindred-preferences", {
  largeText: false,
  highContrast: false,
  reduceMotion: false,
  speechLanguage: "en-US"
});

let message = [];
let selectedFeelings = new Set();

let learningActivities = loadData(
  "kindred-learning-activities",
  []
);

if (!Array.isArray(learningActivities)) {
  learningActivities = [];
}

const mediaState = {
  db: null,
  selectedPhoto: null,
  selectedPhotoUrl: null,
  recorder: null,
  recordingStream: null,
  recordingChunks: [],
  recordedBlob: null,
  recordingUrl: null,
  isRecording: false
};

const elements = {
  messageText: $("messageText"),
  suggestionPhrases: $("suggestionPhrases"),
  relatedWords: $("relatedWords"),
  suggestionContext: $("suggestionContext"),
  speakButton: $("speakButton"),
  removeLastButton: $("removeLastButton"),
  clearMessageButton: $("clearMessageButton"),
  cardBoard: $("cardBoard"),
  cardSearch: $("cardSearch"),
  cardCategoryFilter: $("cardCategoryFilter"),
  feelingGrid: $("feelingGrid"),
  feelingMessage: $("feelingMessage"),
  speakFeeling: $("speakFeeling"),
  routineList: $("routineList"),
  learningActivityList: $("learningActivityList"),
  addLearningActivityDialog: $("addLearningActivityDialog"),
  addLearningStepDialog: $("addLearningStepDialog"),
  addCardDialog: $("addCardDialog"),
  addRoutineDialog: $("addRoutineDialog"),
  settingsDialog: $("settingsDialog"),
  liveNotice: $("liveNotice")
};

function announce(text) {
  if (!elements.liveNotice) return;

  elements.liveNotice.textContent = "";

  requestAnimationFrame(() => {
    elements.liveNotice.textContent = text;
  });
}

/* -------------------- IndexedDB media storage -------------------- */

function openMediaDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = indexedDB.open("KindredMedia", 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("media")) {
        db.createObjectStore("media", { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      mediaState.db = request.result;
      resolve(mediaState.db);
    };

    request.onerror = () => reject(request.error);
  });
}

function saveMedia(blob, type) {
  return new Promise((resolve, reject) => {
    if (!mediaState.db) {
      reject(new Error("Media storage is not ready."));
      return;
    }

    const id = type + "-" + Date.now() + "-" +
      Math.random().toString(36).slice(2, 8);

    const transaction = mediaState.db.transaction("media", "readwrite");

    transaction.objectStore("media").put({
      id,
      blob,
      type,
      createdAt: Date.now()
    });

    transaction.oncomplete = () => resolve(id);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error("Media save was cancelled."));
  });
}

function getMedia(id) {
  return new Promise((resolve, reject) => {
    if (!id || !mediaState.db) {
      resolve(null);
      return;
    }

    const transaction = mediaState.db.transaction("media", "readonly");
    const request = transaction.objectStore("media").get(id);

    request.onsuccess = () => resolve(request.result?.blob || null);
    request.onerror = () => reject(request.error);
  });
}

function deleteMedia(id) {
  return new Promise((resolve, reject) => {
    if (!id || !mediaState.db) {
      resolve();
      return;
    }

    const transaction = mediaState.db.transaction("media", "readwrite");

    transaction.objectStore("media").delete(id);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error("Media deletion was cancelled."));
  });
}

/* -------------------- Speech and familiar voice playback -------------------- */

function speak(text) {
  if (!text || !text.trim()) {
    announce("There is no message to speak.");
    return Promise.resolve();
  }

  if (!("speechSynthesis" in window)) {
    announce("Text-to-speech is not available in this browser.");
    return Promise.resolve();
  }

  window.speechSynthesis.cancel();

  return new Promise(resolve => {
    const utterance = new SpeechSynthesisUtterance(text);

    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    utterance.lang = preferences.speechLanguage || "en-US";

    let finished = false;

    const finish = () => {
      if (finished) return;

      finished = true;
      resolve();
    };

    utterance.onstart = () => announce("Speaking your message.");
    utterance.onend = finish;

    utterance.onerror = () => {
      announce("Speech could not be played.");
      finish();
    };

    window.speechSynthesis.speak(utterance);
  });
}

async function playCardVoice(card) {
  if (!card.audioId) {
    await speak(card.label);
    return;
  }

  let url = null;

  try {
    const blob = await getMedia(card.audioId);

    if (!blob) {
      announce("The saved voice recording could not be found. Using text-to-speech.");
      await speak(card.label);
      return;
    }

    url = URL.createObjectURL(blob);

    const audio = new Audio(url);

    announce("Playing the familiar voice recording.");

    await new Promise((resolve, reject) => {
      audio.onended = resolve;
      audio.onerror = () => reject(new Error("Audio playback failed."));
      audio.play().catch(reject);
    });

  } catch (error) {
    console.error("Voice playback error:", error);

    announce("Could not play the voice recording. Using text-to-speech.");
    await speak(card.label);

  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

async function speakMessage() {
  if (!message.length) {
    announce("There is no message to speak.");
    return;
  }

  for (const card of message) {
    if (card.audioId) {
      await playCardVoice(card);
    } else {
      await speak(card.label);
    }
  }

  announce("Finished speaking your message.");
}

/* -------------------- Message builder -------------------- */

function renderMessage() {
  const text = message.map(card => card.label).join(" ");

  elements.messageText.textContent =
    text || "Your message will appear here…";

  elements.speakButton.disabled = !text;
  elements.removeLastButton.disabled = message.length === 0;
  elements.clearMessageButton.disabled = message.length === 0;

  renderCommunicationSuggestions();
}

/*
 * Mission 06: deterministic, local-only communication suggestions.
 * These are optional patterns, not predictions of a person's intent.
 */
function getCommunicationSuggestions() {
  const lastCard = message[message.length - 1];
  const label = (lastCard?.label || "").toLowerCase();
  const category = (lastCard?.category || "").toLowerCase();

  let phrases;

  if (!lastCard) {
    phrases = [
      "I need help",
      "I need a break",
      "Please wait",
      "I don't know"
    ];

  } else if (label === "i want" || label.startsWith("i want ")) {
    phrases = [
      "I want help",
      "I want a break",
      "I want to go home",
      "I want to play"
    ];

  } else if (category === "needs") {
    phrases = [
      "I need help",
      "I need a break",
      "I need quiet",
      "Please wait"
    ];

  } else if (category === "feelings") {
    phrases = [
      "I feel " + label,
      "I need some time",
      "I want someone to listen",
      "I need quiet"
    ];

  } else if (category === "activities") {
    phrases = [
      "I want to play",
      "I want to do something else",
      "I need more time",
      "I want to stop"
    ];

  } else if (category === "people") {
    phrases = [
      "I want to talk",
      "Please stay with me",
      "I need help",
      "I want some space"
    ];

  } else {
    phrases = [
      "I need help",
      "I need a break",
      "Please wait",
      "I want to stop"
    ];
  }

  const relatedCards = lastCard
    ? cards.filter(card =>
      card.id !== lastCard.id &&
      (card.category || "").toLowerCase() === category
    ).slice(0, 5)
    : [];

  return {
    phrases: [...new Set(phrases)].slice(0, 4),
    relatedCards,
    context: lastCard
      ? "Related to " + lastCard.label + " · " +
      (lastCard.category || "Personal")
      : "Choose a word to see related vocabulary."
  };
}

function addSuggestedPhrase(phrase) {
  message.push({
    id: "suggested-" + Date.now(),
    label: phrase,
    emoji: "💬",
    category: "Suggested"
  });

  renderMessage();

  announce("Suggested phrase added. You can undo it or continue editing your message.");
}

function renderCommunicationSuggestions() {
  if (!elements.suggestionPhrases || !elements.relatedWords) return;

  const suggestions = getCommunicationSuggestions();

  elements.suggestionPhrases.replaceChildren();
  elements.relatedWords.replaceChildren();

  suggestions.phrases.forEach(phrase => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "suggestion-chip";
    button.textContent = phrase;

    button.setAttribute(
      "aria-label",
      "Add suggested phrase: " + phrase
    );

    button.addEventListener(
      "click",
      () => addSuggestedPhrase(phrase)
    );

    elements.suggestionPhrases.append(button);
  });

  elements.suggestionContext.textContent = suggestions.context;

  suggestions.relatedCards.forEach(card => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "suggestion-chip related-chip";
    button.textContent = (card.emoji || "💬") + " " + card.label;

    button.setAttribute(
      "aria-label",
      "Add related word: " + card.label
    );

    button.addEventListener(
      "click",
      () => addToMessage(card)
    );

    elements.relatedWords.append(button);
  });

  if (!suggestions.relatedCards.length) {
    const empty = document.createElement("span");

    empty.className = "suggestion-empty";
    empty.textContent = "Related words will appear here when available.";

    elements.relatedWords.append(empty);
  }
}

function addToMessage(card) {
  message.push(card);

  renderMessage();

  announce(card.label + " added to message.");
}

function undoMessage() {
  if (!message.length) return;

  const removed = message.pop();

  renderMessage();

  announce(removed.label + " removed from message.");
}

function clearMessage() {
  if (!message.length) return;

  message = [];

  renderMessage();

  announce("Message cleared.");
}

/* -------------------- Board rendering and organization -------------------- */

function makeCardImage(card) {
  const image = document.createElement("img");

  image.className = "card-photo";
  image.alt = "";
  image.width = 64;
  image.height = 64;

  getMedia(card.photoId).then(blob => {
    if (!blob) {
      image.remove();
      return;
    }

    const url = URL.createObjectURL(blob);

    image.src = url;

    image.addEventListener("load", () => {
      URL.revokeObjectURL(url);
    }, { once: true });

  }).catch(error => {
    console.error("Could not load card photo:", error);
    image.remove();
  });

  return image;
}

function renderCards() {
  const searchTerm = elements.cardSearch.value.trim().toLowerCase();
  const selectedCategory = elements.cardCategoryFilter.value || "all";

  const categories = [
    ...new Set(cards.map(card => card.category || "Personal"))
  ].sort((a, b) => a.localeCompare(b));

  const previousCategory = selectedCategory;

  elements.cardCategoryFilter.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All words";

  elements.cardCategoryFilter.append(allOption);

  categories.forEach(categoryName => {
    const option = document.createElement("option");

    option.value = categoryName;
    option.textContent = categoryName;

    elements.cardCategoryFilter.append(option);
  });

  elements.cardCategoryFilter.value =
    categories.includes(previousCategory) ? previousCategory : "all";

  elements.cardBoard.replaceChildren();

  const filtered = cards
    .map((card, index) => ({ card, index }))
    .filter(({ card }) =>
      (card.label || "").toLowerCase().includes(searchTerm) ||
      (card.category || "").toLowerCase().includes(searchTerm)
    )
    .filter(({ card }) =>
      selectedCategory === "all" ||
      (card.category || "Personal") === selectedCategory
    );

  filtered.forEach(({ card, index }) => {
    const cardElement = document.createElement("div");

    cardElement.className = "word-card";

    const mainButton = document.createElement("button");

    mainButton.className = "word-card-main";
    mainButton.type = "button";

    mainButton.setAttribute(
      "aria-label",
      "Add " + card.label + " to message"
    );

    if (card.photoId) {
      mainButton.append(makeCardImage(card));

    } else {
      const emoji = document.createElement("span");

      emoji.className = "emoji";
      emoji.textContent = card.emoji || "💬";

      mainButton.append(emoji);
    }

    const label = document.createElement("strong");
    label.textContent = card.label;

    const category = document.createElement("small");
    category.textContent = card.category || "Personal";

    mainButton.append(label, category);

    if (card.audioId) {
      const voice = document.createElement("span");

      voice.className = "voice-indicator";
      voice.textContent = "♫ Familiar voice";

      mainButton.append(voice);
    }

    mainButton.addEventListener(
      "click",
      () => addToMessage(card)
    );

    const controls = document.createElement("div");
    controls.className = "card-controls";

    const up = document.createElement("button");

    up.type = "button";
    up.className = "card-control";
    up.textContent = "↑";

    up.setAttribute(
      "aria-label",
      "Move " + card.label + " earlier"
    );

    up.disabled = index === 0;

    up.addEventListener(
      "click",
      () => moveCard(index, -1)
    );

    const down = document.createElement("button");

    down.type = "button";
    down.className = "card-control";
    down.textContent = "↓";

    down.setAttribute(
      "aria-label",
      "Move " + card.label + " later"
    );

    down.disabled = index === cards.length - 1;

    down.addEventListener(
      "click",
      () => moveCard(index, 1)
    );

    const remove = document.createElement("button");

    remove.type = "button";
    remove.className = "card-control card-delete";
    remove.textContent = "Remove";

    remove.setAttribute(
      "aria-label",
      "Remove communication card: " + card.label
    );

    remove.addEventListener(
      "click",
      () => deleteCommunicationCard(card.id)
    );

    controls.append(up, down, remove);

    cardElement.append(mainButton, controls);

    elements.cardBoard.append(cardElement);
  });

  if (!filtered.length) {
    const empty = document.createElement("p");

    empty.textContent =
      "No matching cards. Try another word or add a card.";

    elements.cardBoard.append(empty);
  }
}

/* -------------------- Mission 05: Card management -------------------- */

function moveCard(index, direction) {
  const target = index + direction;

  if (target < 0 || target >= cards.length) return;

  const previousCards = [...cards];

  [cards[index], cards[target]] =
    [cards[target], cards[index]];

  if (!saveData("kindred-cards", cards)) {
    cards = previousCards;
    renderCards();
    return;
  }

  renderCards();

  const movedCard = cards[target];

  const movedButton =
    [...elements.cardBoard.querySelectorAll(".word-card-main")]
      .find(button =>
        button.getAttribute("aria-label") ===
        "Add " + movedCard.label + " to message"
      );

  movedButton?.focus();

  announce(
    "Communication board order updated. " +
    movedCard.label +
    " moved."
  );
}

async function deleteCommunicationCard(cardId) {
  const card = cards.find(item => item.id === cardId);

  if (!card) return;

  const confirmed = window.confirm(
    'Remove the communication card "' +
    card.label +
    '"? This also removes its saved photo and familiar voice recording.'
  );

  if (!confirmed) {
    announce("Card kept. No changes were made.");
    return;
  }

  const updatedCards = cards.filter(item => item.id !== cardId);

  if (!saveData("kindred-cards", updatedCards)) {
    announce(
      "The card was not removed because the change could not be saved."
    );

    return;
  }

  cards = updatedCards;

  message = message.filter(item => item.id !== cardId);

  renderMessage();
  renderCards();

  let mediaCleanupSucceeded = true;

  for (const mediaId of [card.photoId, card.audioId].filter(Boolean)) {
    try {
      await deleteMedia(mediaId);
    } catch (error) {
      mediaCleanupSucceeded = false;
      console.error("Could not remove card media:", error);
    }
  }

  const nextCardButton =
    elements.cardBoard.querySelector(".word-card-main");

  if (nextCardButton) {
    nextCardButton.focus();
  } else {
    $("addCardButton")?.focus();
  }

  if (mediaCleanupSucceeded) {
    announce(
      '"' + card.label +
      '" removed. Its saved photo and voice recording were also removed.'
    );
  } else {
    announce(
      '"' + card.label +
      '" was removed, but some saved media could not be deleted. ' +
      "Please retry after reopening the app or clear this site's data " +
      "in browser settings."
    );
  }
}

/* -------------------- Personalized communication cards -------------------- */

async function addCustomCard() {
  const label = $("newCardLabel").value.trim();

  if (!label) {
    announce("Please enter a word or phrase.");
    return;
  }

  const saveButton = $("saveCardButton");

  saveButton.disabled = true;

  try {
    let photoId = null;
    let audioId = null;

    if (mediaState.selectedPhoto) {
      photoId = await saveMedia(mediaState.selectedPhoto, "photo");
    }

    if (mediaState.recordedBlob) {
      audioId = await saveMedia(mediaState.recordedBlob, "audio");
    }

    const newCard = {
      id: "card-" + Date.now(),
      label,
      emoji: $("newCardEmoji").value,
      category: $("newCardCategory").value,
      photoId,
      audioId
    };

    cards.push(newCard);

    if (!saveData("kindred-cards", cards)) {
      cards.pop();

      if (photoId) {
        await deleteMedia(photoId).catch(error =>
          console.error("Could not clean up unsaved photo:", error)
        );
      }

      if (audioId) {
        await deleteMedia(audioId).catch(error =>
          console.error("Could not clean up unsaved recording:", error)
        );
      }

      return;
    }

    renderCards();

    elements.addCardDialog.close();

    resetCardForm();

    announce("Personalized communication card added.");

  } catch (error) {
    console.error(error);

    announce(
      "The card could not be saved. Please check browser storage and try again."
    );

  } finally {
    saveButton.disabled = false;
  }
}

/* -------------------- Photo selection and preview -------------------- */

function clearPhotoPreview() {
  if (mediaState.selectedPhotoUrl) {
    URL.revokeObjectURL(mediaState.selectedPhotoUrl);
  }

  mediaState.selectedPhoto = null;
  mediaState.selectedPhotoUrl = null;

  $("photoPreview").removeAttribute("src");
  $("photoPreview").hidden = true;
  $("photoPlaceholder").hidden = false;
}

function handlePhotoSelection(event) {
  clearPhotoPreview();

  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    announce("Please choose an image file.");
    event.target.value = "";
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    announce("Please choose an image smaller than 8 megabytes.");
    event.target.value = "";
    return;
  }

  mediaState.selectedPhoto = file;
  mediaState.selectedPhotoUrl = URL.createObjectURL(file);

  $("photoPreview").src = mediaState.selectedPhotoUrl;
  $("photoPreview").hidden = false;
  $("photoPlaceholder").hidden = true;

  announce("Photo selected for your communication card.");
}

/* -------------------- Familiar voice recording -------------------- */

function stopRecordingTracks() {
  if (mediaState.recordingStream) {
    mediaState.recordingStream.getTracks().forEach(track => track.stop());
    mediaState.recordingStream = null;
  }
}

async function startVoiceRecording() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    announce(
      "Voice recording is not supported in this browser. " +
      "Try a recent version of Chrome or Edge over HTTPS or localhost."
    );

    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    mediaState.recordingStream = stream;
    mediaState.recordingChunks = [];

    const preferredType = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4"
    ].find(type => MediaRecorder.isTypeSupported(type));

    mediaState.recorder = preferredType
      ? new MediaRecorder(stream, { mimeType: preferredType })
      : new MediaRecorder(stream);

    mediaState.recorder.ondataavailable = event => {
      if (event.data && event.data.size > 0) {
        mediaState.recordingChunks.push(event.data);
      }
    };

    mediaState.recorder.onstop = () => {
      mediaState.recordedBlob = new Blob(mediaState.recordingChunks, {
        type: mediaState.recorder.mimeType || "audio/webm"
      });

      if (mediaState.recordingUrl) {
        URL.revokeObjectURL(mediaState.recordingUrl);
      }

      mediaState.recordingUrl =
        URL.createObjectURL(mediaState.recordedBlob);

      $("previewRecordingButton").disabled = false;
      $("clearRecordingButton").disabled = false;

      $("recordingStatus").textContent =
        "Voice recording ready to save.";

      $("recordingStatus").classList.remove("recording");

      stopRecordingTracks();

      announce("Voice recording finished.");
    };

    mediaState.recorder.start();

    mediaState.isRecording = true;

    $("startRecordingButton").disabled = true;
    $("stopRecordingButton").disabled = false;
    $("previewRecordingButton").disabled = true;

    $("recordingStatus").textContent =
      "Recording… Select Stop when finished.";

    $("recordingStatus").classList.add("recording");

    announce("Recording started. Speak your word or phrase.");

  } catch (error) {
    console.error(error);

    stopRecordingTracks();

    announce("Microphone access was not granted or is unavailable.");
  }
}

function stopVoiceRecording() {
  if (mediaState.recorder && mediaState.isRecording) {
    mediaState.isRecording = false;

    mediaState.recorder.stop();

    $("startRecordingButton").disabled = false;
    $("stopRecordingButton").disabled = true;
  }
}

function previewVoiceRecording() {
  if (!mediaState.recordingUrl) return;

  const audio = new Audio(mediaState.recordingUrl);

  audio.play().catch(error => {
    console.error(error);
    announce("Could not preview the recording.");
  });
}

function clearVoiceRecording() {
  if (mediaState.isRecording) {
    mediaState.isRecording = false;

    if (
      mediaState.recorder &&
      mediaState.recorder.state !== "inactive"
    ) {
      mediaState.recorder.onstop = null;
      mediaState.recorder.stop();
    }

    stopRecordingTracks();

    $("startRecordingButton").disabled = false;
    $("stopRecordingButton").disabled = true;
  }

  if (mediaState.recordingUrl) {
    URL.revokeObjectURL(mediaState.recordingUrl);
  }

  mediaState.recordingUrl = null;
  mediaState.recordedBlob = null;
  mediaState.recordingChunks = [];

  $("previewRecordingButton").disabled = true;
  $("clearRecordingButton").disabled = true;

  $("recordingStatus").textContent = "No voice recording added.";
  $("recordingStatus").classList.remove("recording");

  announce("Voice recording removed.");
}

function resetCardForm() {
  $("addCardForm").reset();

  clearPhotoPreview();
  clearVoiceRecording();
}

/* -------------------- Feelings and sensory check-in -------------------- */

function renderFeelings() {
  elements.feelingGrid.replaceChildren();

  starterFeelings.forEach(([emoji, label]) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "feeling-card";

    button.setAttribute(
      "aria-pressed",
      String(selectedFeelings.has(label))
    );

    const icon = document.createElement("span");

    icon.className = "emoji";
    icon.textContent = emoji;

    const text = document.createElement("span");
    text.textContent = label;

    button.append(icon, text);

    button.addEventListener(
      "click",
      () => toggleFeeling(label)
    );

    elements.feelingGrid.append(button);
  });
}

function toggleFeeling(label) {
  if (selectedFeelings.has(label)) {
    selectedFeelings.delete(label);
  } else {
    selectedFeelings.add(label);
  }

  renderFeelings();
  updateFeelingMessage();
}

function updateFeelingMessage() {
  const selected = [...selectedFeelings];

  const text = selected.length
    ? selected.join(", ")
    : "Choose any cards that fit right now.";

  elements.feelingMessage.textContent = text;
  elements.speakFeeling.disabled = selected.length === 0;

  announce(
    selected.length
      ? "Selected: " + text
      : "No feelings selected."
  );
}

/* -------------------- Visual routine builder -------------------- */

function renderRoutine() {
  elements.routineList.replaceChildren();

  routine.forEach(step => {
    const row = document.createElement("div");

    row.className =
      "routine-step" + (step.done ? " done" : "");

    const emoji = document.createElement("span");

    emoji.className = "step-emoji";
    emoji.textContent = step.emoji;

    const name = document.createElement("span");

    name.className = "routine-name";
    name.textContent = step.label;

    const check = document.createElement("button");

    check.className = "step-check";
    check.type = "button";
    check.textContent = step.done ? "✓ Done" : "Mark done";

    check.setAttribute(
      "aria-pressed",
      String(step.done)
    );

    check.addEventListener(
      "click",
      () => toggleRoutineStep(step.id)
    );

    const remove = document.createElement("button");

    remove.className = "delete-step";
    remove.type = "button";
    remove.textContent = "✕";

    remove.setAttribute(
      "aria-label",
      "Remove " + step.label
    );

    remove.addEventListener(
      "click",
      () => deleteRoutineStep(step.id)
    );

    const index = routine.findIndex(item => item.id === step.id);

    const moveUp = document.createElement("button");

    moveUp.type = "button";
    moveUp.className = "routine-move";
    moveUp.textContent = "↑";

    moveUp.setAttribute(
      "aria-label",
      "Move " + step.label + " earlier"
    );

    moveUp.disabled = index === 0;

    moveUp.addEventListener(
      "click",
      () => moveRoutineStep(step.id, -1)
    );

    const moveDown = document.createElement("button");

    moveDown.type = "button";
    moveDown.className = "routine-move";
    moveDown.textContent = "↓";

    moveDown.setAttribute(
      "aria-label",
      "Move " + step.label + " later"
    );

    moveDown.disabled = index === routine.length - 1;

    moveDown.addEventListener(
      "click",
      () => moveRoutineStep(step.id, 1)
    );

    row.append(emoji, name, moveUp, moveDown, check, remove);

    elements.routineList.append(row);
  });
}

function moveRoutineStep(id, direction) {
  const index = routine.findIndex(step => step.id === id);
  const target = index + direction;

  if (index < 0 || target < 0 || target >= routine.length) return;

  const previous = [...routine];

  [routine[index], routine[target]] =
    [routine[target], routine[index]];

  if (!saveData("kindred-routine", routine)) {
    routine = previous;
    renderRoutine();
    return;
  }

  renderRoutine();

  announce("Routine order updated.");
}

function toggleRoutineStep(id) {
  const step = routine.find(item => item.id === id);

  if (!step) return;

  step.done = !step.done;

  if (!saveData("kindred-routine", routine)) {
    step.done = !step.done;
    renderRoutine();
    return;
  }

  renderRoutine();

  announce(
    step.label +
    (step.done ? " marked complete." : " marked incomplete.")
  );
}

function deleteRoutineStep(id) {
  const step = routine.find(item => item.id === id);

  if (!step) return;

  const previousRoutine = routine;

  routine = routine.filter(item => item.id !== id);

  if (!saveData("kindred-routine", routine)) {
    routine = previousRoutine;
    renderRoutine();
    return;
  }

  renderRoutine();

  announce(step.label + " removed from your routine.");
}

function addRoutineStep() {
  const label = $("newRoutineLabel").value.trim();

  if (!label) {
    announce("Please enter a routine step.");
    return;
  }

  routine.push({
    id: "routine-" + Date.now(),
    label,
    emoji: $("newRoutineEmoji").value,
    done: false
  });

  if (!saveData("kindred-routine", routine)) {
    routine.pop();
    return;
  }

  renderRoutine();

  elements.addRoutineDialog.close();

  $("addRoutineForm").reset();

  announce("New routine step added.");
}

/* -------------------- Mission 07: personalized learning -------------------- */

function saveLearningActivities() {
  return saveData("kindred-learning-activities", learningActivities);
}

function renderLearningActivities() {
  elements.learningActivityList.replaceChildren();

  if (!learningActivities.length) {
    const empty = document.createElement("div");

    empty.className = "learning-empty";

    const heading = document.createElement("h2");
    heading.textContent = "Your activities will appear here";

    const detail = document.createElement("p");

    detail.textContent =
      "Create a visual activity using a title, symbol, and optional steps. " +
      "You can personalize it as you go.";

    empty.append(heading, detail);

    elements.learningActivityList.append(empty);

    return;
  }

  learningActivities.forEach(activity => {
    const card = document.createElement("article");

    card.className = "learning-activity-card";

    const header = document.createElement("div");

    header.className = "learning-activity-header";

    const symbol = document.createElement("span");

    symbol.className = "learning-activity-symbol";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = activity.emoji || "📚";

    const titleWrap = document.createElement("div");

    titleWrap.className = "learning-activity-title";

    const title = document.createElement("h2");

    title.textContent = activity.title;

    const summary = document.createElement("p");

    summary.textContent =
      activity.description ||
      (activity.steps.length + " optional steps");

    titleWrap.append(title, summary);

    const removeActivity = document.createElement("button");

    removeActivity.type = "button";
    removeActivity.className = "delete-step";
    removeActivity.textContent = "✕";

    removeActivity.setAttribute(
      "aria-label",
      "Remove activity " + activity.title
    );

    removeActivity.addEventListener(
      "click",
      () => deleteLearningActivity(activity.id)
    );

    header.append(symbol, titleWrap, removeActivity);

    const stepHeading = document.createElement("h3");

    stepHeading.className = "learning-steps-heading";
    stepHeading.textContent = "Explore these steps in any order";

    const steps = document.createElement("ol");

    steps.className = "learning-steps";

    activity.steps.forEach(step => {
      const item = document.createElement("li");

      item.className =
        "learning-step" + (step.done ? " done" : "");

      const stepSymbol = document.createElement("span");

      stepSymbol.className = "learning-step-symbol";
      stepSymbol.setAttribute("aria-hidden", "true");
      stepSymbol.textContent = step.emoji || "⭐";

      const stepLabel = document.createElement("span");

      stepLabel.className = "learning-step-label";
      stepLabel.textContent = step.label;

      const toggle = document.createElement("button");

      toggle.type = "button";
      toggle.className = "step-check";

      toggle.textContent =
        step.done ? "Done · undo" : "Optional · mark done";

      toggle.setAttribute(
        "aria-pressed",
        String(Boolean(step.done))
      );

      toggle.addEventListener(
        "click",
        () => toggleLearningStep(activity.id, step.id)
      );

      const remove = document.createElement("button");

      remove.type = "button";
      remove.className = "delete-step";
      remove.textContent = "✕";

      remove.setAttribute(
        "aria-label",
        "Remove step " + step.label
      );

      remove.addEventListener(
        "click",
        () => deleteLearningStep(activity.id, step.id)
      );

      item.append(stepSymbol, stepLabel, toggle, remove);

      steps.append(item);
    });

    const actions = document.createElement("div");

    actions.className = "learning-activity-actions";

    const addStep = document.createElement("button");

    addStep.type = "button";
    addStep.className = "soft-button";
    addStep.textContent = "＋ Add a step";

    addStep.addEventListener("click", () => {
      $("learningStepActivityId").value = activity.id;

      $("addLearningStepForm").reset();

      $("learningStepActivityId").value = activity.id;

      elements.addLearningStepDialog.showModal();
    });

    actions.append(addStep);

    card.append(header);

    if (activity.description) {
      const description = document.createElement("p");

      description.className = "learning-activity-description";
      description.textContent = activity.description;

      card.append(description);
    }

    if (activity.steps.length) {
      card.append(stepHeading, steps);

    } else {
      const noSteps = document.createElement("p");

      noSteps.className = "learning-no-steps";

      noSteps.textContent =
        "No steps added yet. You can add one whenever you like.";

      card.append(noSteps);
    }

    card.append(actions);

    elements.learningActivityList.append(card);
  });
}

function createLearningActivity() {
  const title = $("newLearningTitle").value.trim();

  if (!title) return;

  const lines = $("newLearningSteps").value
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);

  const activity = {
    id: "learning-" + Date.now(),
    title,
    emoji: $("newLearningEmoji").value,
    description: $("newLearningDescription").value.trim(),

    steps: lines.map((label, index) => ({
      id: "learning-step-" + Date.now() + "-" + index,
      label,
      emoji: "⭐",
      done: false
    }))
  };

  learningActivities.push(activity);

  if (!saveLearningActivities()) {
    learningActivities.pop();
    return;
  }

  renderLearningActivities();

  elements.addLearningActivityDialog.close();

  $("addLearningActivityForm").reset();

  announce("Learning activity created.");
}

function toggleLearningStep(activityId, stepId) {
  const activity = learningActivities.find(
    item => item.id === activityId
  );

  const step = activity?.steps.find(
    item => item.id === stepId
  );

  if (!step) return;

  step.done = !step.done;

  if (!saveLearningActivities()) {
    step.done = !step.done;
    renderLearningActivities();
    return;
  }

  renderLearningActivities();

  announce(
    step.done ? "Step marked done." : "Step marked not done."
  );
}

function deleteLearningStep(activityId, stepId) {
  const activity = learningActivities.find(
    item => item.id === activityId
  );

  if (!activity) return;

  const previous = [...activity.steps];

  activity.steps = activity.steps.filter(
    step => step.id !== stepId
  );

  if (!saveLearningActivities()) {
    activity.steps = previous;
    renderLearningActivities();
    return;
  }

  renderLearningActivities();

  announce("Learning step removed.");
}

function deleteLearningActivity(activityId) {
  const activity = learningActivities.find(
    item => item.id === activityId
  );

  if (!activity) return;

  const previous = learningActivities;

  learningActivities = learningActivities.filter(
    item => item.id !== activityId
  );

  if (!saveLearningActivities()) {
    learningActivities = previous;
    renderLearningActivities();
    return;
  }

  renderLearningActivities();

  announce("Learning activity removed.");
}

function addLearningStep() {
  const activityId = $("learningStepActivityId").value;

  const activity = learningActivities.find(
    item => item.id === activityId
  );

  const label = $("newLearningStepLabel").value.trim();

  if (!activity || !label) return;

  activity.steps.push({
    id: "learning-step-" + Date.now(),
    label,
    emoji: $("newLearningStepEmoji").value,
    done: false
  });

  if (!saveLearningActivities()) {
    activity.steps.pop();
    return;
  }

  renderLearningActivities();

  elements.addLearningStepDialog.close();

  $("addLearningStepForm").reset();

  announce("Learning step added.");
}

/* -------------------- Navigation -------------------- */

function showView(name) {
  document.querySelectorAll(".view").forEach(view => {
    view.classList.add("hidden");
  });

  const selectedView = $(name + "View");

  if (!selectedView) return;

  selectedView.classList.remove("hidden");

  document.querySelectorAll(".nav-item").forEach(button => {
    const active = button.dataset.view === name;

    button.classList.toggle("active", active);

    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  announce(name + " section opened.");
}

/* -------------------- Display and speech preferences -------------------- */

function applyPreferences() {
  document.body.classList.toggle(
    "large-text",
    preferences.largeText
  );

  document.body.classList.toggle(
    "high-contrast",
    Boolean(preferences.highContrast)
  );

  document.body.classList.toggle(
    "reduce-motion",
    preferences.reduceMotion
  );

  $("largeTextToggle").checked =
    Boolean(preferences.largeText);

  $("highContrastToggle").checked =
    Boolean(preferences.highContrast);

  $("reduceMotionToggle").checked =
    Boolean(preferences.reduceMotion);

  $("speechLanguage").value =
    preferences.speechLanguage || "en-US";
}

function updatePreferences() {
  preferences.largeText =
    $("largeTextToggle").checked;

  preferences.highContrast =
    $("highContrastToggle").checked;

  preferences.reduceMotion =
    $("reduceMotionToggle").checked;

  preferences.speechLanguage =
    $("speechLanguage").value;

  if (!saveData("kindred-preferences", preferences)) {
    return;
  }

  applyPreferences();

  announce("Preferences updated.");
}

/* -------------------- Dialog cleanup -------------------- */

elements.addCardDialog.addEventListener("close", () => {
  if (mediaState.isRecording) {
    stopVoiceRecording();
  }
});

elements.addCardDialog.addEventListener("cancel", () => {
  if (mediaState.isRecording) {
    stopVoiceRecording();
  }
});

/* -------------------- Event listeners -------------------- */

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener(
    "click",
    () => showView(button.dataset.view)
  );
});

elements.speakButton.addEventListener(
  "click",
  speakMessage
);

elements.removeLastButton.addEventListener(
  "click",
  undoMessage
);

elements.clearMessageButton.addEventListener(
  "click",
  clearMessage
);

elements.cardSearch.addEventListener(
  "input",
  renderCards
);

elements.cardCategoryFilter.addEventListener(
  "change",
  renderCards
);

$("addCardButton").addEventListener("click", () => {
  resetCardForm();

  elements.addCardDialog.showModal();
});

$("addCardForm").addEventListener("submit", event => {
  if (event.submitter?.value === "cancel") return;

  event.preventDefault();

  addCustomCard();
});

$("newCardPhoto").addEventListener(
  "change",
  handlePhotoSelection
);

$("startRecordingButton").addEventListener(
  "click",
  startVoiceRecording
);

$("stopRecordingButton").addEventListener(
  "click",
  stopVoiceRecording
);

$("previewRecordingButton").addEventListener(
  "click",
  previewVoiceRecording
);

$("clearRecordingButton").addEventListener(
  "click",
  clearVoiceRecording
);

elements.speakFeeling.addEventListener("click", () => {
  speak([...selectedFeelings].join(". "));
});

$("addLearningActivityButton").addEventListener("click", () => {
  elements.addLearningActivityDialog.showModal();
});

$("addLearningActivityForm").addEventListener("submit", event => {
  if (event.submitter?.value === "cancel") return;

  event.preventDefault();

  createLearningActivity();
});

$("addLearningStepForm").addEventListener("submit", event => {
  if (event.submitter?.value === "cancel") return;

  event.preventDefault();

  addLearningStep();
});

$("addRoutineButton").addEventListener("click", () => {
  elements.addRoutineDialog.showModal();
});

$("addRoutineForm").addEventListener("submit", event => {
  if (event.submitter?.value === "cancel") return;

  event.preventDefault();

  addRoutineStep();
});

$("settingsButton").addEventListener("click", () => {
  applyPreferences();

  elements.settingsDialog.showModal();
});

$("largeTextToggle").addEventListener(
  "change",
  updatePreferences
);

$("reduceMotionToggle").addEventListener(
  "change",
  updatePreferences
);

$("speechLanguage").addEventListener(
  "change",
  updatePreferences
);

/* -------------------- Start application -------------------- */

async function initializeApp() {
  applyPreferences();

  renderCards();
  renderMessage();
  renderFeelings();
  renderRoutine();
  renderLearningActivities();

  try {
    await openMediaDatabase();

    renderCards();

    announce(
      "Kindred Mission 7 is ready. " +
      "Personal photos and voice recordings are available."
    );

  } catch (error) {
    console.error(
      "Media storage initialization failed:",
      error
    );

    announce(
      "Kindred is ready, but personal photo and voice storage " +
      "could not be opened in this browser."
    );
  }

  console.log(
    "Kindred Communication Studio — Mission 07 initialized."
  );
}

$("highContrastToggle").addEventListener(
  "change",
  updatePreferences
);

initializeApp();