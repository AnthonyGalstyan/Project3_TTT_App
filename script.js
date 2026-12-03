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


// Retrieve saved high scores from localStorage.
let highScores = loadHighScores();


// Display the initial paragraph and saved scores.
originText.textContent = paragraphs[currentParagraph];
displayHighScores();


// Add leading zero to numbers 9 or below.
function leadingZero(time) {
    if (time < 10) {
        time = "0" + time;
    }

    return time;
}


// Converts milliseconds into minutes, seconds, and hundredths.
function formatTime(milliseconds) {
    let minutes = Math.floor(milliseconds / 60000);
    let seconds = Math.floor((milliseconds % 60000) / 1000);
    let hundredths = Math.floor((milliseconds % 1000) / 10);

    return leadingZero(minutes) + ":" +
           leadingZero(seconds) + ":" +
           leadingZero(hundredths);
}


// Run a standard minute/second/hundredths timer.
function runTimer() {

    // Calculate the actual amount of time that has passed.
    elapsedTime = performance.now() - startTime;

    theTimer.textContent = formatTime(elapsedTime);

    updateWPM();
}


// Start the timer.
function start() {

    // Prevent multiple intervals from running at the same time.
    if (!timerRunning && !testFinished && testArea.value.length > 0) {
        timerRunning = true;
        startTime = performance.now();

        timerInterval = setInterval(runTimer, 10);
    }
}


// Match the text entered with the provided text on the page.
function spellCheck() {
    let userText = testArea.value;
    let originalText = originText.textContent;

    let originalSubstring =
        originalText.substring(0, userText.length);


    /*
        PRESENTATION TOPIC 10: SANITIZATION

        trimEnd() removes whitespace from the end of a string.

        It is used here when checking if the typing test is complete,
        so accidental spaces at the end do not prevent completion.

        It does not remove spaces between words or change capitalization.

        The original input is still used for the live substring
        comparison while the user is typing.
    */
    let sanitizedText = userText.trimEnd();


    // Green border when the test is successfully completed.
    if (sanitizedText === originalText) {
        testArea.value = sanitizedText;

        finishTest();

        testWrapper.style.borderColor = "#429890";
        statusDisplay.textContent = "Test completed successfully!";
    }

    // Grey border when the text area is empty.
    else if (userText.length === 0) {
        testWrapper.style.borderColor = "grey";
        statusDisplay.textContent = "Start typing to begin the test.";
    }

    // Blue border when the current input is correct.
    else if (userText === originalSubstring) {
        testWrapper.style.borderColor = "#65CCF3";
        statusDisplay.textContent = "Keep going!";
    }

    // Red border when the current input contains a mistake.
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

        // Standard WPM formula.
        let wpm = (totalCharacters / 5) / (totalSeconds / 60);

        wpmDisplay.textContent = Math.round(wpm);

    } else {
        wpmDisplay.textContent = 0;
    }
}


// Count newly entered incorrect characters.
function trackErrors() {
    let currentText = testArea.value;
    let originalText = originText.textContent;

    // Ignore extra trailing whitespace on a completed test.
    if (currentText.trimEnd() === originalText) {
        previousText = currentText;
        return;
    }

    // Find where the new input differs from the previous input.
    let startIndex = 0;

    while (
        startIndex < previousText.length &&
        startIndex < currentText.length &&
        previousText[startIndex] === currentText[startIndex]
    ) {
        startIndex++;
    }

    // Find any unchanged characters at the end of the input.
    let previousEnd = previousText.length;
    let currentEnd = currentText.length;

    while (
        previousEnd > startIndex &&
        currentEnd > startIndex &&
        previousText[previousEnd - 1] === currentText[currentEnd - 1]
    ) {
        previousEnd--;
        currentEnd--;
    }

    // Check only newly entered or replaced characters.
    for (let i = startIndex; i < currentEnd; i++) {
        if (currentText[i] !== originalText[i]) {
            errorCount++;
        }
    }

    previousText = currentText;

    errorDisplay.textContent = errorCount;
}


// Stop the timer when the test is completed.
function finishTest() {

    // Prevent the same test from being saved more than once.
    if (testFinished) {
        return;
    }

    // Update the final time before stopping the interval.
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
        let savedScores = localStorage.getItem("typingHighScores");

        if (savedScores !== null) {
            return JSON.parse(savedScores);
        }

    } catch (error) {
        // Continue without saved scores if storage is unavailable.
    }

    return [];
}


// Save the current completion time.
function saveHighScore() {

    // Add the completed time to the high-score array.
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

    // Clear the previous list before updating it.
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


// Reset everything for a new typing session.
function reset() {

    // Stop the current timer.
    clearInterval(timerInterval);

    // Reset the timer and session variables.
    timerInterval = null;
    startTime = 0;
    elapsedTime = 0;
    timerRunning = false;
    testFinished = false;

    // Reset the error tracking variables.
    errorCount = 0;
    previousText = "";

    // Reset the displayed information.
    theTimer.textContent = "00:00:00";
    wpmDisplay.textContent = "0";
    errorDisplay.textContent = "0";

    // Clear and unlock the text area.
    testArea.value = "";
    testArea.readOnly = false;

    // Restore the original visual state.
    testWrapper.style.borderColor = "grey";
    statusDisplay.textContent = "Start typing to begin the test.";

    // Display a new paragraph.
    selectRandomParagraph();

    // Allow the user to begin typing immediately.
    testArea.focus();
}


/*
    PRESENTATION TOPIC 8: EVENT LISTENER STRATEGY

    The input event is used instead of keydown or keyup because
    it runs whenever the value of the textarea changes.

    keydown occurs when a key is pressed.
    keyup occurs when a key is released.

    The input event allows the program to check the updated text
    immediately after typing, deleting, or pasting characters.

    It also prevents unrelated keys, such as Shift, from starting
    the timer when they do not change the textarea's value.
*/
function handleInput() {
    if (testFinished) {
        return;
    }

    start();
    trackErrors();
    spellCheck();
}


// Event listeners for text input and the reset button.
testArea.addEventListener("input", handleInput);

resetButton.addEventListener("click", reset);