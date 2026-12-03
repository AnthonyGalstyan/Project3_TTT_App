// Select the HTML elements used by the typing test.
const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originText = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");
const wpmDisplay = document.querySelector("#wpm");
const errorDisplay = document.querySelector("#errors");
const statusDisplay = document.querySelector("#status");
const scoreList = document.querySelector("#score-list");


// Array of possible typing test paragraphs.
const paragraphs = [
    "The best way to improve your typing speed is to practice every day. Focus on accuracy first and speed will naturally follow.",

    "Technology has changed the way people communicate, learn, and work. The internet makes information available to people around the world.",

    "Learning how to program requires patience and practice. Every mistake is an opportunity to improve your understanding of the problem.",

    "Video games allow players to explore new worlds, solve challenging problems, and experience stories in an interactive environment.",

    "Binturongs are fascinating animals that live in the forests of Asia. They use their long tails to help them climb through the trees."
];


// Variables used to track the current typing session.
let currentParagraph = 0;
let timerInterval = null;
let startTime = 0;
let elapsedTime = 0;
let timerRunning = false;
let testFinished = false;

let errorCount = 0;
let previousText = "";
let selectionBeforeInput = null;


// Retrieve saved scores and display the initial paragraph.
let highScores = loadHighScores();

originText.textContent = paragraphs[currentParagraph];

displayHighScores();


// Add a leading zero to numbers 9 or below.
function leadingZero(time) {
    if (time < 10) {
        time = "0" + time;
    }

    return time;
}


// Convert milliseconds into minutes, seconds, and hundredths.
function formatTime(milliseconds) {
    let minutes = Math.floor(milliseconds / 60000);
    let seconds = Math.floor((milliseconds % 60000) / 1000);
    let hundredths = Math.floor((milliseconds % 1000) / 10);

    return leadingZero(minutes) + ":" +
           leadingZero(seconds) + ":" +
           leadingZero(hundredths);
}


// Update the timer using the actual elapsed time.
function runTimer() {
    elapsedTime = performance.now() - startTime;

    theTimer.textContent = formatTime(elapsedTime);

    updateWPM();
}


// Start only one timer per session.
function start() {
    if (!timerRunning && !testFinished && testArea.value.length > 0) {
        timerRunning = true;
        startTime = performance.now();

        timerInterval = setInterval(runTimer, 10);
    }
}


// Match the text entered with the original paragraph.
function spellCheck() {
    let userText = testArea.value;
    let originalText = originText.textContent;

    let originalSubstring =
        originalText.substring(0, userText.length);

    /*
        PRESENTATION TOPIC 10: SANITIZATION

        trimEnd() removes whitespace from the end of a string.

        It is used for the completion check so accidental trailing
        spaces do not prevent completion.

        Leading and internal spaces and letter case must still match.

        Live validation uses the unmodified input.
    */
    let sanitizedText = userText.trimEnd();


    // Green border when the test is completed.
    if (sanitizedText === originalText) {
        testArea.value = sanitizedText;

        finishTest();

        testWrapper.style.borderColor = "#429890";
        statusDisplay.textContent = "Test completed successfully!";
    }

    // Grey border when the textarea is empty.
    else if (userText.length === 0) {
        testWrapper.style.borderColor = "grey";
        statusDisplay.textContent = "Start typing to begin the test.";
    }

    // Blue border when the current text is correct.
    else if (userText === originalSubstring) {
        testWrapper.style.borderColor = "#65CCF3";
        statusDisplay.textContent = "Keep going!";
    }

    // Orange border when the current text contains a mistake.
    else {
        testWrapper.style.borderColor = "#E95D0F";
        statusDisplay.textContent = "Mistake detected. Check your typing!";
    }
}


// Calculate and display words per minute.
function updateWPM() {
    let totalSeconds = elapsedTime / 1000;
    let totalCharacters = testArea.value.length;

    if (totalSeconds > 0) {
        let wpm = (totalCharacters / 5) / (totalSeconds / 60);

        wpmDisplay.textContent = Math.round(wpm);
    } else {
        wpmDisplay.textContent = 0;
    }
}


// Remember the selection before an edit, paste, or replacement.
function rememberSelection() {
    selectionBeforeInput = {
        start: testArea.selectionStart,
        end: testArea.selectionEnd
    };
}


// Count only newly entered incorrect characters.
function trackErrors(event) {
    let currentText = testArea.value;
    let originalText = originText.textContent;
    let oldText = previousText;
    let oldSelection = selectionBeforeInput;

    previousText = currentText;
    selectionBeforeInput = null;


    // Correct input or a completed paragraph adds no errors.
    if (
        currentText === originalText.substring(0, currentText.length) ||
        currentText.trimEnd() === originalText
    ) {
        return;
    }


    // Deletion and undo/redo do not count as newly typed mistakes.
    if (
        event.inputType &&
        (event.inputType.startsWith("delete") ||
         event.inputType.startsWith("history"))
    ) {
        return;
    }


    // Find how many characters were inserted by this input event.
    let insertedLength;

    if (typeof event.data === "string") {
        insertedLength = event.data.length;
    } else if (oldSelection !== null) {
        let replacedLength = oldSelection.end - oldSelection.start;

        insertedLength =
            currentText.length - oldText.length + replacedLength;
    } else {
        insertedLength = currentText.length - oldText.length;
    }


    // Do not count errors if no characters were inserted.
    if (insertedLength <= 0) {
        return;
    }


    // Find the location of the newly inserted text.
    let endIndex = testArea.selectionStart;
    let startIndex = Math.max(0, endIndex - insertedLength);


    // Compare newly inserted characters with the original text.
    for (let i = startIndex; i < endIndex; i++) {
        if (currentText[i] !== originalText[i]) {
            errorCount++;
        }
    }

    errorDisplay.textContent = errorCount;
}


// Stop the timer and save the result once.
function finishTest() {
    if (testFinished) {
        return;
    }

    elapsedTime = Math.max(10, performance.now() - startTime);

    clearInterval(timerInterval);

    timerInterval = null;
    timerRunning = false;
    testFinished = true;

    theTimer.textContent = formatTime(elapsedTime);

    updateWPM();

    // Prevent further typing until the test is reset.
    testArea.readOnly = true;

    saveHighScore();
}


// Retrieve high scores saved in the browser.
function loadHighScores() {
    try {
        let savedScores =
            JSON.parse(localStorage.getItem("typingHighScores"));

        if (Array.isArray(savedScores)) {
            return savedScores.filter(function(score) {
                return typeof score === "number" &&
                       Number.isFinite(score) &&
                       score >= 0;
            }).sort(function(a, b) {
                return a - b;
            }).slice(0, 3);
        }

    } catch (error) {
        // Continue without saved scores if storage is unavailable.
    }

    return [];
}


// Save only the three fastest completion times.
function saveHighScore() {
    highScores.push(elapsedTime);

    // Sort numerically from fastest to slowest.
    highScores.sort(function(a, b) {
        return a - b;
    });

    // Keep only the three fastest scores.
    highScores = highScores.slice(0, 3);

    // Convert the array into a string before saving it.
    try {
        localStorage.setItem(
            "typingHighScores",
            JSON.stringify(highScores)
        );
    } catch (error) {
        // Scores remain available for this session if saving fails.
    }

    displayHighScores();
}


// Display saved high scores as list items.
function displayHighScores() {
    scoreList.textContent = "";

    if (highScores.length === 0) {
        let listItem = document.createElement("li");

        listItem.textContent = "No scores yet.";

        scoreList.appendChild(listItem);

    } else {
        for (let i = 0; i < highScores.length; i++) {
            let listItem = document.createElement("li");

            listItem.textContent = formatTime(highScores[i]);

            scoreList.appendChild(listItem);
        }
    }
}


// Select a different random paragraph.
function selectRandomParagraph() {
    let randomIndex =
        Math.floor(Math.random() * paragraphs.length);

    // Prevent the same paragraph from appearing twice in a row.
    while (randomIndex === currentParagraph) {
        randomIndex =
            Math.floor(Math.random() * paragraphs.length);
    }

    currentParagraph = randomIndex;

    originText.textContent = paragraphs[currentParagraph];
}


// Reset the session while preserving saved scores.
function reset() {

    // Stop and reset the timer.
    clearInterval(timerInterval);

    timerInterval = null;
    startTime = 0;
    elapsedTime = 0;
    timerRunning = false;
    testFinished = false;

    // Reset error tracking.
    errorCount = 0;
    previousText = "";
    selectionBeforeInput = null;

    // Reset the displayed statistics.
    theTimer.textContent = "00:00:00";
    wpmDisplay.textContent = "0";
    errorDisplay.textContent = "0";

    // Clear and unlock the textarea.
    testArea.value = "";
    testArea.readOnly = false;

    // Restore the original visual state.
    testWrapper.style.borderColor = "grey";
    statusDisplay.textContent = "Start typing to begin the test.";

    // Display a new paragraph and focus the textarea.
    selectRandomParagraph();
    testArea.focus();
}


/*
    PRESENTATION TOPIC 8: EVENT LISTENER STRATEGY

    The input event runs after the textarea value changes through
    user input.

    keydown occurs when a key is pressed.
    keyup occurs when a key is released.

    input responds to typing, deleting, and pasting. It does not
    fire for keys like Shift when they do not change the
    textarea's value.

    beforeinput only remembers the selection for error tracking.
    input remains the main event that starts the timer and
    validates the text.
*/
function handleInput(event) {
    if (testFinished) {
        return;
    }

    start();
    trackErrors(event);
    spellCheck();
}


// Event listeners for the textarea and reset button.
testArea.addEventListener("beforeinput", rememberSelection);
testArea.addEventListener("input", handleInput);

resetButton.addEventListener("click", reset);