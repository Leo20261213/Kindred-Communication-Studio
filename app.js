/* ============================================================
   KINDRED — COMMUNICATION STUDIO
   MISSION 05: ACCESSIBILITY AND USER EXPERIENCE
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
  speakButton: $("speakButton"),
  removeLastButton: $("removeLastButton"),
  clearMessageButton: $("clearMessageButton"),
  cardBoard: $("cardBoard"),
  cardSearch: $("cardSearch"),
  feelingGrid: $("feelingGrid"),
  feelingMessage: $("feelingMessage"),
  speakFeeling: $("speakFeeling"),
  routineList: $("routineList"),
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

  // Play each item fully before moving to the next one.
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

  elements.cardBoard.replaceChildren();

  const filtered = cards
    .map((card, index) => ({ card, index }))
    .filter(({ card }) =>
      (card.label || "").toLowerCase().includes(searchTerm) ||
      (card.category || "").toLowerCase().includes(searchTerm)
    );

  filtered.forEach(({ card, index }) => {
    // The wrapper is a div so buttons are not nested inside buttons.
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

    mainButton.addEventListener("click", () => addToMessage(card));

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

    up.addEventListener("click", () => moveCard(index, -1));

    const down = document.createElement("button");

    down.type = "button";
    down.className = "card-control";
    down.textContent = "↓";

    down.setAttribute(
      "aria-label",
      "Move " + card.label + " later"
    );

    down.disabled = index === cards.length - 1;

    down.addEventListener("click", () => moveCard(index, 1));

    // Mission 05: accessible communication card removal.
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

  [cards[index], cards[target]] = [cards[target], cards[index]];

  if (!saveData("kindred-cards", cards)) {
    cards = previousCards;
    renderCards();
    return;
  }

  renderCards();

  const movedCard = cards[target];

  const movedButton = [...elements.cardBoard.querySelectorAll(".word-card-main")]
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

  // Save the updated card list first.
  // If saving fails, the original card and its media remain.
  if (!saveData("kindred-cards", updatedCards)) {
    announce(
      "The card was not removed because the change could not be saved."
    );

    return;
  }

  cards = updatedCards;

  // Remove the card from the current message as well,
  // preventing a stale personalized voice or photo reference.
  message = message.filter(item => item.id !== cardId);

  renderMessage();
  renderCards();

  // Delete the associated personal media from IndexedDB.
  let mediaCleanupSucceeded = true;

  for (const mediaId of [card.photoId, card.audioId].filter(Boolean)) {
    try {
      await deleteMedia(mediaId);
    } catch (error) {
      mediaCleanupSucceeded = false;

      console.error("Could not remove card media:", error);
    }
  }

  // Return keyboard focus to a usable control after rendering.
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

  // Keep large photos manageable for local storage.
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
  // Stop an active recording and discard its pending chunks.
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

    row.append(emoji, name, check, remove);

    elements.routineList.append(row);
  });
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

  try {
    await openMediaDatabase();

    renderCards();

    announce(
      "Kindred Mission 5 is ready. " +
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
    "Kindred Communication Studio — Mission 05 initialized."
  );
}

$("highContrastToggle").addEventListener(
  "change",
  updatePreferences
);

initializeApp();