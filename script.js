/* ==========================================
   THE UNBEATABLE ONE
   MAIN GAME ENGINE
========================================== */

const stickman = document.getElementById("stickman");
const gameRoom = document.getElementById("gameRoom");
const inventory = document.getElementById("inventory");
const throwArea = document.getElementById("throwArea");

const dialogueBox = document.getElementById("dialogueBox");
const scoreDisplay = document.getElementById("score");

const candyItem = document.getElementById("candyItem");

const achievementPanel = document.getElementById("achievementPanel");
const achievementBtn = document.getElementById("achievementBtn");
const closeAchievements = document.getElementById("closeAchievements");

const exitPanel = document.getElementById("exitPanel");
const exitBtn = document.getElementById("exitBtn");
const stayBtn = document.getElementById("stayBtn");
const leaveBtn = document.getElementById("leaveBtn");
const exitMessage = document.getElementById("exitMessage");

const achievementNotification =
    document.getElementById("achievementNotification");

const notificationText =
    document.getElementById("notificationText");


/* ==========================================
   GAME DATA
========================================== */

let score = 0;
let totalThrows = 0;
let missedThrows = 0;
let successfulHits = 0;

let stickmanX = 50;
let isDodging = false;
let isFainted = false;
let isEating = false;
let isCandyUnlocked = false;

let exitStage = 0;
let lastDialogue = "";

let lastIdleTime = Date.now();
let lastDialogueTime = 0;

let achievementUnlocked = [];

let candySequence = [];
const secretSequence = [
    "camera",
    "axe",
    "notebook",
    "drum",
    "yoyo"
];


/* ==========================================
   DIALOGUES
========================================== */

const normalDialogues = [
    "Too slow.",
    "You really thought that would work?",
    "I saw that coming.",
    "Try again. I'm bored.",
    "Your aim needs medical attention."
];

const mohsinDialogues = [
    "By the way, Mohsin sent you here. Blame him.",
    "I'm just following instructions.",
    "You know who to blame.",
    "Go ask Mohsin how to kill me.",
    "I'm not the problem here."
];

const idleDialogues = [
    "I'm getting bored.",
    "Are you still trying?",
    "Take your time.",
    "This is taking forever."
];

const candyHints = [
    "I wonder if there's a way to distract me...",
    "Is that a can... nvm"
];


/* ==========================================
   ACHIEVEMENT DATA
========================================== */

const shameAchievements = [
    {
        id: "nice_try",
        name: "Nice Try!",
        description: "Miss 10 attacks.",
        condition: () => missedThrows >= 10
    },
    {
        id: "professional_miss",
        name: "Professional Miss",
        description: "Miss 25 attacks.",
        condition: () => missedThrows >= 25
    },
    {
        id: "bro_cant_aim",
        name: "Bro Can't Aim",
        description: "Miss 50 attacks.",
        condition: () => missedThrows >= 50
    },
    {
        id: "anger_issues",
        name: "Anger Issues",
        description: "Throw 20 objects.",
        condition: () => totalThrows >= 20
    },
    {
        id: "waste_resources",
        name: "Waste of Resources",
        description: "Throw 10 objects.",
        condition: () => totalThrows >= 10
    },
    {
        id: "still_trying",
        name: "Still Trying?",
        description: "Spend 5 minutes in the game.",
        condition: () => Date.now() - gameStartTime >= 300000
    },
    {
        id: "cant_touch",
        name: "Can't Touch This",
        description: "Experience 50 successful dodges.",
        condition: () => dodgeCount >= 50
    },
    {
        id: "mission_failed",
        name: "Mission Failed Successfully",
        description: "Try to leave the game.",
        condition: () => exitStage >= 1
    },
    {
        id: "hundred_attacks",
        name: "You Need Help",
        description: "Attempt 100 attacks.",
        condition: () => totalThrows >= 100
    }
];

const fameAchievements = [
    {
        id: "unbeatable_defeated",
        name: "THE UNBEATABLE ONE... DEFEATED!",
        description: "You finally defeated the stickman.",
        condition: () => isFainted
    }
];

let dodgeCount = 0;

const gameStartTime = Date.now();


/* ==========================================
   DIALOGUE SYSTEM
========================================== */

function showDialogue(message) {

    dialogueBox.textContent = message;
    dialogueBox.style.display = "block";

    lastDialogue = message;
    lastDialogueTime = Date.now();

    setTimeout(() => {

        if (dialogueBox.textContent === message) {
            dialogueBox.style.display = "none";
        }

    }, 2800);
}


function randomDialogue() {

    if (Date.now() - lastDialogueTime < 4500) {
        return;
    }

    let pool;

    if (Math.random() < 0.25) {
        pool = mohsinDialogues;
    } else {
        pool = normalDialogues;
    }

    let message;

    do {
        message = pool[
            Math.floor(Math.random() * pool.length)
        ];
    } while (message === lastDialogue);

    showDialogue(message);
}


/* ==========================================
   STICKMAN MOVEMENT
========================================== */

function moveStickman() {

    if (isFainted || isEating || isDodging) {
        return;
    }

    isDodging = true;

    const direction = Math.random() < 0.5 ? -1 : 1;

    const movement = 12 + Math.random() * 18;

    stickmanX += direction * movement;

    stickmanX = Math.max(12, Math.min(88, stickmanX));

    stickman.style.transition = "left 0.35s ease, bottom 0.35s ease";

    stickman.style.left = stickmanX + "%";

    stickman.style.transform =
        direction > 0
        ? "translateX(-50%) rotate(8deg)"
        : "translateX(-50%) rotate(-8deg)";

    dodgeCount++;

    setTimeout(() => {

        stickman.style.transform = "translateX(-50%)";

        isDodging = false;

    }, 450);
}


/* ==========================================
   RANDOM IDLE ANIMATIONS
========================================== */

function idleAnimation() {

    if (isFainted || isEating || isDodging) {
        return;
    }

    const actions = [
        "yaw",
        "scratch",
        "look",
        "stretch"
    ];

    const action =
        actions[Math.floor(Math.random() * actions.length)];

    if (action === "yaw") {

        stickman.style.transform =
            "translateX(-50%) rotate(-8deg)";

    }

    if (action === "scratch") {

        stickman.style.transform =
            "translateX(-50%) rotate(8deg)";

    }

    if (action === "look") {

        stickman.style.transform =
            "translateX(-50%) scaleX(-1)";

    }

    if (action === "stretch") {

        stickman.style.transform =
            "translateX(-50%) scaleY(1.08)";

    }

    setTimeout(() => {

        stickman.style.transform = "translateX(-50%)";

    }, 1400);

    if (Math.random() < 0.3) {

        const message =
            idleDialogues[
                Math.floor(Math.random() * idleDialogues.length)
            ];

        showDialogue(message);
    }

}


/* ==========================================
   STICKMAN AUTOMATIC BEHAVIOUR
========================================== */

setInterval(() => {

    if (isFainted || isEating) return;

    if (Math.random() < 0.65) {
        moveStickman();
    }

}, 1800);


setInterval(() => {

    if (isFainted || isEating) return;

    if (Date.now() - lastIdleTime > 6000) {

        idleAnimation();

        lastIdleTime = Date.now();
    }

}, 3000);


setInterval(() => {

    if (isFainted || isEating) return;

    if (Math.random() < 0.4) {

        const hint =
            candyHints[
                Math.floor(Math.random() * candyHints.length)
            ];

        if (Date.now() - lastDialogueTime > 15000) {
            showDialogue(hint);
        }

    }

}, 30000);


/* ==========================================
   OBJECT DRAG AND THROW
========================================== */

let dragging = false;
let draggedObject = null;
let dragElement = null;

let startX = 0;
let startY = 0;


inventory.addEventListener("pointerdown", function(event) {

    const item = event.target.closest(".inventory-item");

    if (!item || item.hidden) return;

    dragging = true;
    draggedObject = item.dataset.object;

    const rect = item.getBoundingClientRect();

    startX = rect.left + rect.width / 2;
    startY = rect.top + rect.height / 2;

    dragElement = document.createElement("div");

    dragElement.textContent =
        item.querySelector("span").textContent;

    dragElement.style.position = "fixed";
    dragElement.style.left = event.clientX + "px";
    dragElement.style.top = event.clientY + "px";

    dragElement.style.fontSize = "35px";
    dragElement.style.pointerEvents = "none";
    dragElement.style.zIndex = "1000";

    dragElement.style.transform = "translate(-50%, -50%)";

    document.body.appendChild(dragElement);

    inventory.setPointerCapture(event.pointerId);

    event.preventDefault();

});


document.addEventListener("pointermove", function(event) {

    if (!dragging || !dragElement) return;

    dragElement.style.left = event.clientX + "px";
    dragElement.style.top = event.clientY + "px";

});


document.addEventListener("pointerup", function(event) {

    if (!dragging) return;

    const targetX = event.clientX;
    const targetY = event.clientY;

    if (dragElement) {
        dragElement.remove();
    }

    const object = draggedObject;

    dragging = false;
    draggedObject = null;
    dragElement = null;

    if (!object) return;

    const roomRect = gameRoom.getBoundingClientRect();

    const insideRoom =
        targetX >= roomRect.left &&
        targetX <= roomRect.right &&
        targetY >= roomRect.top &&
        targetY <= roomRect.bottom;

    if (!insideRoom) return;

    throwObject(object, targetX, targetY);

});


/* ==========================================
   THROW OBJECT
========================================== */

function throwObject(object, targetX, targetY) {

    if (isFainted || isEating) return;

    totalThrows++;

    const projectile = document.createElement("div");

    const objectIcons = {
        slipper: "🩴",
        egg: "🥚",
        tomato: "🍅",
        ball: "⚽",
        chair: "🪑",
        camera: "📷",
        axe: "🪓",
        notebook: "📓",
        drum: "🥁",
        yoyo: "🪀",
        candy: "🍬"
    };

    projectile.textContent = objectIcons[object];

    projectile.style.position = "absolute";
    projectile.style.fontSize = "32px";
    projectile.style.zIndex = "20";
    projectile.style.pointerEvents = "none";

    const roomRect = gameRoom.getBoundingClientRect();

    const startLeft = roomRect.width / 2;
    const startTop = roomRect.height - 20;

    const finalLeft = targetX - roomRect.left;
    const finalTop = targetY - roomRect.top;

    projectile.style.left = startLeft + "px";
    projectile.style.top = startTop + "px";

    gameRoom.appendChild(projectile);

    projectile.animate([
        {
            left: startLeft + "px",
            top: startTop + "px",
            transform: "rotate(0deg) scale(1)"
        },
        {
            left: finalLeft + "px",
            top: finalTop + "px",
            transform: "rotate(360deg) scale(0.9)"
        }
    ], {
        duration: 500,
        easing: "ease-out",
        fill: "forwards"
    });

    setTimeout(() => {

        projectile.remove();

        processHit(object, finalLeft, finalTop);

    }, 500);

}


/* ==========================================
   HIT DETECTION
========================================== */

function processHit(object, x, y) {

    if (isFainted || isEating) return;

    const stickRect = stickman.getBoundingClientRect();
    const roomRect = gameRoom.getBoundingClientRect();

    const centerX =
        stickRect.left + stickRect.width / 2 - roomRect.left;

    const centerY =
        stickRect.top + stickRect.height / 2 - roomRect.top;

    const distance = Math.sqrt(
        Math.pow(x - centerX, 2) +
        Math.pow(y - centerY, 2)
    );

    const isNear = distance < 110;

    // Candy is the ultimate weapon.
    if (object === "candy" && isNear) {

        defeatStickman();

        candyItem.hidden = true;
        isCandyUnlocked = false;

        return;
    }

    // Stickman dodges most attacks.
    const hitChance = isNear ? 0.38 : 0;

    if (Math.random() < hitChance) {

        successfulHits++;

        score += 10;
        scoreDisplay.textContent = score;

        stickman.style.transform =
            "translateX(-50%) rotate(15deg)";

        setTimeout(() => {
            stickman.style.transform = "translateX(-50%)";
        }, 350);

        showDialogue(
            "Okay... that actually hurt."
        );

    } else {

        missedThrows++;

        moveStickman();

        if (Math.random() < 0.5) {
            randomDialogue();
        }
    }

    // Check special sequence only on actual hits.
    if (Math.random() < hitChance) {
        checkCandySequence(object);
    }

    checkAchievements();

}


/* ==========================================
   SECRET CANDY SEQUENCE
========================================== */

function checkCandySequence(object) {

    if (isCandyUnlocked) return;

    const expected =
        secretSequence[candySequence.length];

    if (object === expected) {

        candySequence.push(object);

        if (candySequence.length === secretSequence.length) {

            summonCandy();

        }

    } else {

        // Wrong object resets the sequence.
        candySequence = [];

    }

}


function summonCandy() {

    isCandyUnlocked = true;

    candyItem.hidden = false;

    showDialogue("YOU SUMMONED THE CANDY!");

}


/* ==========================================
   CANDY DEFEAT
========================================== */

function defeatStickman() {

    if (isFainted) return;

    isEating = true;

    showDialogue("Wait... is that candy?");

    setTimeout(() => {

        showDialogue("For me?");

    }, 1000);

    setTimeout(() => {

        showDialogue("LET ME FINISH MY CANDY!");

        stickman.style.transform =
            "translateX(-50%) scale(1.08)";

    }, 2500);

    setTimeout(() => {

        isEating = false;
        isFainted = true;

        stickman.style.transition = "transform 0.8s ease";

        stickman.style.transform =
            "translateX(-50%) rotate(90deg) translateY(45px)";

        showDialogue("YOU USED CANDY AGAINST ME?!");

        unlockAchievement("unbeatable_defeated");

        checkAchievements();

    }, 4500);

}


/* ==========================================
   ACHIEVEMENT SYSTEM
========================================== */

function unlockAchievement(id) {

    if (achievementUnlocked.includes(id)) return;

    const allAchievements = [
        ...shameAchievements,
        ...fameAchievements
    ];

    const achievement =
        allAchievements.find(item => item.id === id);

    if (!achievement) return;

    achievementUnlocked.push(id);

    notificationText.textContent = achievement.name;

    achievementNotification.hidden = false;

    setTimeout(() => {

        achievementNotification.hidden = true;

    }, 3500);

    updateAchievementPanel();

}


function checkAchievements() {

    shameAchievements.forEach(achievement => {

        if (
            achievement.condition() &&
            !achievementUnlocked.includes(achievement.id)
        ) {

            unlockAchievement(achievement.id);

        }

    });

}


function updateAchievementPanel() {

    const shameContainer =
        document.getElementById("shameAchievements");

    const fameContainer =
        document.getElementById("fameAchievements");

    shameContainer.innerHTML = "";
    fameContainer.innerHTML = "";

    shameAchievements.forEach(achievement => {

        const unlocked =
            achievementUnlocked.includes(achievement.id);

        const div = document.createElement("div");

        div.textContent = unlocked
            ? "🏆 " + achievement.name
            : "🔒 ???";

        shameContainer.appendChild(div);

    });

    fameAchievements.forEach(achievement => {

        const unlocked =
            achievementUnlocked.includes(achievement.id);

        const div = document.createElement("div");

        div.textContent = unlocked
            ? "👑 " + achievement.name
            : "🔒 ???";

        fameContainer.appendChild(div);

    });

}


/* ==========================================
   ACHIEVEMENT BUTTON
========================================== */

achievementBtn.addEventListener("click", () => {

    updateAchievementPanel();

    achievementPanel.hidden = false;

});


closeAchievements.addEventListener("click", () => {

    achievementPanel.hidden = true;

});


/* ==========================================
   EXIT SYSTEM
========================================== */

exitBtn.addEventListener("click", () => {

    exitStage++;

    if (exitStage === 1) {

        exitMessage.textContent =
            "Leaving already? We just started!";

        stayBtn.textContent = "Stay and fight";
        leaveBtn.textContent = "I'm leaving";

    } else {

        exitMessage.textContent =
            "You haven't even managed to hit me properly.";

        stayBtn.textContent = "One last try";
        leaveBtn.textContent = "GET ME OUT OF HERE";

    }

    exitPanel.hidden = false;

    checkAchievements();

});


stayBtn.addEventListener("click", () => {

    exitPanel.hidden = true;

});


leaveBtn.addEventListener("click", () => {

    if (exitStage === 1) {

        exitStage = 2;

        exitMessage.textContent =
            "You haven't even managed to hit me properly.";

        stayBtn.textContent = "One last try";
        leaveBtn.textContent = "GET ME OUT OF HERE";

    } else {

        showDialogue("Finally. Some peace and quiet.");

        exitPanel.hidden = true;

        isFainted = true;

        stickman.style.display = "none";

        setTimeout(() => {

            alert("Thanks for playing THE UNBEATABLE ONE!");

        }, 500);

    }

});


/* ==========================================
   GAME TIMER
========================================== */

setInterval(() => {

    checkAchievements();

}, 1000);


/* ==========================================
   INITIAL GAME STATE
========================================== */

dialogueBox.style.display = "block";

showDialogue("Too slow.");

updateAchievementPanel();

console.log("THE UNBEATABLE ONE loaded successfully!");
