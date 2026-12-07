/* ==========================================
   THE UNBEATABLE ONE
   Main Game Engine
========================================== */

const game = document.getElementById("game");
const room = document.getElementById("gameRoom");
const stickman = document.getElementById("stickman");
const dialogueBox = document.getElementById("dialogueBox");
const inventory = document.getElementById("inventory");
const candyItem = document.getElementById("candyItem");

const scoreDisplay = document.getElementById("score");
const throwArea = document.getElementById("throwArea");
const candyEffect = document.getElementById("candyEffect");

const achievementPanel = document.getElementById("achievementPanel");
const exitPanel = document.getElementById("exitPanel");

const notification = document.getElementById("achievementNotification");
const notificationText = document.getElementById("notificationText");


/* ==========================================
   GAME CONFIGURATION
========================================== */

const CONFIG = {
    normalProjectileSpeed: 330,
    candyProjectileSpeed: 650,

    stickmanMoveMin: 350,
    stickmanMoveMax: 650,

    dodgeDuration: 230,
    dialogueDuration: 2600,

    candyScore: 100
};


/* ==========================================
   GAME STATE
========================================== */

let score = 0;

let totalThrows = 0;
let totalDodges = 0;
let misses = 0;

let gameStartedAt = Date.now();

let stickmanX = 50;
let stickmanY = 56;

let moving = true;
let fainted = false;
let eatingCandy = false;
let candyUnlocked = false;

let sequenceIndex = 0;

let exitAttempts = 0;

let currentDialogue = "";
let dialogueTimeout = null;

let notificationTimeout = null;

let lastNormalDialogue = "";
let lastMohsinDialogue = "";
let lastIdleDialogue = "";

let lastHintTime = 0;

let achievementUnlocked = [];

let dragData = null;


/* ==========================================
   SECRET SEQUENCE
========================================== */

const secretSequence = [
    "camera",
    "axe",
    "notebook",
    "drum",
    "yoyo"
];


/* ==========================================
   DIALOGUE DATABASE
========================================== */

const normalDialogues = [
    "Too slow.",
    "Try again. I'm bored.",
    "Your aim needs medical attention."
];

const mohsinDialogues = [
    "By the way, Mohsin sent you here. Blame him.",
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

const candyDialogues = [
    "Wait... is that candy?",
    "For me?",
    "Ow! I'm eating!",
    "Can you wait?!",
    "LET ME FINISH MY CANDY!",
    "WHAT IS WRONG WITH YOU?!",
    "Just one more bite..."
];


/* ==========================================
   UTILITY FUNCTIONS
========================================== */

function random(min, max) {
    return Math.random() * (max - min) + min;
}

function randomItem(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}


/* ==========================================
   DIALOGUE SYSTEM
========================================== */

function showDialogue(message, duration = CONFIG.dialogueDuration) {

    if (fainted) return;

    currentDialogue = message;

    dialogueBox.textContent = message;
    dialogueBox.classList.add("show");

    positionDialogue();

    clearTimeout(dialogueTimeout);

    dialogueTimeout = setTimeout(() => {
        dialogueBox.classList.remove("show");
        currentDialogue = "";
    }, duration);
}


function positionDialogue() {

    if (!dialogueBox.classList.contains("show")) return;

    const roomRect = room.getBoundingClientRect();
    const manRect = stickman.getBoundingClientRect();

    const centerX =
        manRect.left + manRect.width / 2 - roomRect.left;

    const topY =
        manRect.top - roomRect.top - 10;

    dialogueBox.style.left = `${centerX}px`;
    dialogueBox.style.top = `${Math.max(5, topY)}px`;

    dialogueBox.style.transform = "translate(-50%, -100%)";
}


/* ==========================================
   STICKMAN POSITION
========================================== */

function setStickmanPosition(x, y) {

    stickmanX = clamp(x, 12, 88);
    stickmanY = clamp(y, 30, 79);

    stickman.style.left = `${stickmanX}%`;
    stickman.style.top = `${stickmanY}%`;

    positionDialogue();
}


function getStickmanCenter() {

    const rect = stickman.getBoundingClientRect();

    return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
    };
}


/* ==========================================
   FAST STICKMAN MOVEMENT
========================================== */

async function moveStickman() {

    if (!moving || fainted || eatingCandy) return;

    const nextX = random(15, 85);
    const nextY = random(34, 74);

    const startX = stickmanX;
    const startY = stickmanY;

    const duration = random(
        CONFIG.stickmanMoveMin,
        CONFIG.stickmanMoveMax
    );

    const startTime = performance.now();

    function animate(time) {

        if (!moving || fainted || eatingCandy) return;

        const progress = Math.min(
            (time - startTime) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 3);

        setStickmanPosition(
            startX + (nextX - startX) * eased,
            startY + (nextY - startY) * eased
        );

        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    }

    requestAnimationFrame(animate);

    await wait(duration);
}


async function movementLoop() {

    while (true) {

        if (!moving || fainted || eatingCandy) {
            await wait(100);
            continue;
        }

        await moveStickman();

        await wait(random(100, 350));
    }
}


/* ==========================================
   FAST DODGE SYSTEM
========================================== */

async function dodgeAttack() {

    if (fainted || eatingCandy) return;

    totalDodges++;

    const direction = Math.random();

    const oldX = stickmanX;
    const oldY = stickmanY;

    let newX = oldX;
    let newY = oldY;

    if (direction < 0.35) {

        newX = oldX < 50 ? random(55, 87) : random(13, 45);

    } else if (direction < 0.60) {

        newY = random(32, 45);

    } else if (direction < 0.82) {

        newY = random(65, 78);

    } else {

        newX = random(13, 87);
        newY = random(32, 76);
    }

    newX = clamp(newX, 12, 88);
    newY = clamp(newY, 30, 79);

    // Immediate dodge movement.
    setStickmanPosition(newX, newY);

    stickman.style.transition =
        "left 0.12s cubic-bezier(.1,.8,.2,1), top 0.12s cubic-bezier(.1,.8,.2,1)";

    await wait(CONFIG.dodgeDuration);

    stickman.style.transition = "none";

    // Most dodges remain silent.
    if (Math.random() < 0.22) {
        showDialogue(randomItem(normalDialogues));
    }

    checkAchievements();
}


/* ==========================================
   DIALOGUE RANDOMIZATION
========================================== */

function showRandomNormalDialogue() {

    let message;

    do {
        message = randomItem(normalDialogues);
    } while (message === lastNormalDialogue && normalDialogues.length > 1);

    lastNormalDialogue = message;

    showDialogue(message);
}


function showRandomMohsinDialogue() {

    let message;

    do {
        message = randomItem(mohsinDialogues);
    } while (message === lastMohsinDialogue && mohsinDialogues.length > 1);

    lastMohsinDialogue = message;

    showDialogue(message);
}


function showRandomIdleDialogue() {

    let message;

    do {
        message = randomItem(idleDialogues);
    } while (message === lastIdleDialogue && idleDialogues.length > 1);

    lastIdleDialogue = message;

    showDialogue(message);
}


/* ==========================================
   OCCASIONAL MOHSIN DIALOGUES
========================================== */

setInterval(() => {

    if (fainted || eatingCandy) return;

    if (Math.random() < 0.35) {
        showRandomMohsinDialogue();
    }

}, 45000);


/* ==========================================
   IDLE SYSTEM
========================================== */

setInterval(() => {

    if (fainted || eatingCandy) return;

    if (Math.random() < 0.35) {
        showRandomIdleDialogue();
    }

}, 30000);


/* ==========================================
   CANDY HINTS
========================================== */

setInterval(() => {

    if (fainted || eatingCandy || candyUnlocked) return;

    const now = Date.now();

    if (now - lastHintTime < 75000) return;

    if (totalThrows >= 4 && Math.random() < 0.35) {

        showDialogue(randomItem(candyHints));

        lastHintTime = now;
    }

}, 25000);


/* ==========================================
   INVENTORY DRAG SYSTEM
========================================== */

inventory.querySelectorAll(".inventory-item").forEach(item => {

    item.addEventListener("pointerdown", startDrag);

});


function startDrag(event) {

    if (fainted || eatingCandy) return;

    if (this.classList.contains("hidden")) return;

    event.preventDefault();

    const objectName = this.dataset.object;

    dragData = {
        object: objectName,
        element: this
    };

    const ghost = document.createElement("div");

    ghost.className = "drag-ghost";
    ghost.textContent = this.textContent;

    ghost.id = "dragGhost";

    document.body.appendChild(ghost);

    moveGhost(event.clientX, event.clientY);

    this.setPointerCapture?.(event.pointerId);
}


function moveGhost(x, y) {

    const ghost = document.getElementById("dragGhost");

    if (!ghost) return;

    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
}


document.addEventListener("pointermove", event => {

    if (!dragData) return;

    moveGhost(event.clientX, event.clientY);

});


document.addEventListener("pointerup", event => {

    if (!dragData) return;

    const objectName = dragData.object;

    const ghost = document.getElementById("dragGhost");

    if (ghost) ghost.remove();

    const roomRect = room.getBoundingClientRect();

    const stickCenter = getStickmanCenter();

    const releaseX = event.clientX;
    const releaseY = event.clientY;

    const distance = Math.hypot(
        releaseX - stickCenter.x,
        releaseY - stickCenter.y
    );

    // Must release inside the room and near the stickman.
    const insideRoom =
        releaseX >= roomRect.left &&
        releaseX <= roomRect.right &&
        releaseY >= roomRect.top &&
        releaseY <= roomRect.bottom;

    const aimedAtStickman = distance < 155;

    if (insideRoom && aimedAtStickman) {

        throwObject(objectName, releaseX, releaseY);

    }

    dragData = null;

});


/* ==========================================
   PROJECTILE THROWING
========================================== */

function throwObject(objectName, targetX, targetY) {

    if (fainted || eatingCandy) return;

    totalThrows++;

    const isCandy = objectName === "candy";

    const projectile = document.createElement("div");

    projectile.className = "projectile";

    const icons = {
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

    projectile.textContent = icons[objectName];

    throwArea.appendChild(projectile);

    const inventoryRect =
        dragData?.element?.getBoundingClientRect();

    const roomRect = room.getBoundingClientRect();

    const startX = inventoryRect
        ? inventoryRect.left + inventoryRect.width / 2
        : window.innerWidth / 2;

    const startY = inventoryRect
        ? inventoryRect.top + inventoryRect.height / 2
        : window.innerHeight - 50;

    projectile.style.left = `${startX}px`;
    projectile.style.top = `${startY}px`;

    const distance = Math.hypot(
        targetX - startX,
        targetY - startY
    );

    const speed = isCandy
        ? CONFIG.candyProjectileSpeed
        : CONFIG.normalProjectileSpeed;

    const duration = distance / speed * 1000;

    // Normal object attack:
    // Stickman dodges BEFORE the slow projectile arrives.

    if (!isCandy) {

        registerSecretThrow(objectName);

        dodgeAttack();

        misses++;

    }

    // Candy is the only object capable of hitting.
    if (isCandy) {

        if (!candyUnlocked) {
            projectile.remove();
            return;
        }

        startCandyAttack(projectile, targetX, targetY, duration);

        return;
    }

    // Animate normal projectile.
    projectile.animate(
        [
            {
                left: `${startX}px`,
                top: `${startY}px`,
                transform: "rotate(0deg) scale(1)"
            },
            {
                left: `${targetX}px`,
                top: `${targetY}px`,
                transform: "rotate(480deg) scale(0.75)"
            }
        ],
        {
            duration: Math.max(250, duration),
            easing: "linear",
            fill: "forwards"
        }
    ).onfinish = () => {

        projectile.remove();

    };

    checkAchievements();
}


/* ==========================================
   SECRET SEQUENCE VALIDATION
========================================== */

function registerSecretThrow(objectName) {

    if (candyUnlocked) return;

    const expected = secretSequence[sequenceIndex];

    if (objectName === expected) {

        sequenceIndex++;

        // Subtle feedback.
        stickman.style.filter =
            "drop-shadow(0 0 12px rgba(174,120,255,0.8))";

        setTimeout(() => {
            stickman.style.filter = "";
        }, 350);

        if (sequenceIndex === secretSequence.length) {

            summonCandy();

        }

    } else {

        // Wrong object resets the entire sequence.
        sequenceIndex = 0;

    }

}


/* ==========================================
   CANDY UNLOCK
========================================== */

function summonCandy() {

    if (candyUnlocked) return;

    candyUnlocked = true;

    candyItem.classList.remove("hidden");

    const message = document.createElement("div");

    message.textContent = "YOU SUMMONED THE CANDY!";

    message.style.cssText = `
        padding: 18px 24px;
        border-radius: 16px;
        color: white;
        font-size: 18px;
        font-weight: 900;
        text-align: center;
        background: linear-gradient(135deg,#8e50ce,#38205f);
        border: 1px solid #e3baff;
        box-shadow: 0 0 30px #a75cff;
        animation: candyReveal 0.8s ease-out;
    `;

    candyEffect.appendChild(message);

    setTimeout(() => {
        message.remove();
    }, 3500);

    showDialogue("Wait... what is that?", 2500);

}


/* ==========================================
   CANDY ATTACK
========================================== */

async function startCandyAttack(
    projectile,
    targetX,
    targetY,
    duration
) {

    if (!candyUnlocked || fainted || eatingCandy) {
        projectile.remove();
        return;
    }

    // Stickman becomes distracted by candy.
    moving = false;

    eatingCandy = true;

    const startX = projectile.getBoundingClientRect().left;
    const startY = projectile.getBoundingClientRect().top;

    const animation = projectile.animate(
        [
            {
                left: `${startX}px`,
                top: `${startY}px`,
                transform: "rotate(0deg) scale(1)"
            },
            {
                left: `${targetX}px`,
                top: `${targetY}px`,
                transform: "rotate(360deg) scale(1.2)"
            }
        ],
        {
            duration: Math.max(250, duration),
            easing: "ease-out",
            fill: "forwards"
        }
    );

    await animation.finished;

    projectile.remove();

    // Candy successfully hits.
    score += CONFIG.candyScore;

    scoreDisplay.textContent = `SCORE: ${score}`;

    scoreDisplay.style.transform = "scale(1.15)";

    setTimeout(() => {
        scoreDisplay.style.transform = "scale(1)";
    }, 250);

    await candyEatingSequence();

}


/* ==========================================
   CANDY EATING SEQUENCE
========================================== */

async function candyEatingSequence() {

    const head = document.getElementById("stickmanHead");
    const mouth = document.getElementById("stickmanMouth");

    head.setAttribute("fill", "#ffe3a6");

    for (const line of candyDialogues) {

        showDialogue(line, 1700);

        await wait(1900);

    }

    showDialogue("YOU USED CANDY AGAINST ME?!", 3000);

    head.setAttribute("fill", "#ffffff");

    await wait(2500);

    defeatStickman();

}


/* ==========================================
   STICKMAN DEFEAT
========================================== */

async function defeatStickman() {

    fainted = true;

    eatingCandy = false;

    moving = false;

    stickman.classList.remove("stickman-idle");

    stickman.classList.add("stickman-fainted");

    unlockAchievement(
        "THE UNBEATABLE ONE... DEFEATED!",
        "HALL OF FAME"
    );

    // Candy disappears after use.
    candyItem.classList.add("hidden");

    candyUnlocked = false;

    sequenceIndex = 0;

    await wait(5000);

    // Recover for replayability.
    stickman.classList.remove("stickman-fainted");

    stickman.style.transform = "translate(-50%, -50%)";

    fainted = false;

    moving = true;

    setStickmanPosition(random(20, 80), random(35, 70));

    showDialogue("I'M BACK. DID YOU MISS ME?", 3000);

    movementLoop();

}


/* ==========================================
   ACHIEVEMENT SYSTEM
========================================== */

function unlockAchievement(name, category) {

    if (achievementUnlocked.includes(name)) return;

    achievementUnlocked.push(name);

    localStorage.setItem(
        "unbeatableAchievements",
        JSON.stringify(achievementUnlocked)
    );

    showAchievementNotification(name);

    renderAchievements();

}


function showAchievementNotification(name) {

    notificationText.textContent =
        `🏆 Achievement Unlocked: ${name}`;

    notification.classList.add("show");

    clearTimeout(notificationTimeout);

    notificationTimeout = setTimeout(() => {

        notification.classList.remove("show");

    }, 3500);

}


function checkAchievements() {

    if (misses >= 10) {
        unlockAchievement("Nice Try!", "HALL OF SHAME");
    }

    if (misses >= 25) {
        unlockAchievement("Professional Miss", "HALL OF SHAME");
    }

    if (misses >= 50) {
        unlockAchievement("Bro Can't Aim", "HALL OF SHAME");
    }

    if (totalThrows >= 20) {
        unlockAchievement("Anger Issues", "HALL OF SHAME");
    }

    if (totalThrows >= 10) {
        unlockAchievement("Waste of Resources", "HALL OF SHAME");
    }

    if (totalDodges >= 50) {
        unlockAchievement("Can't Touch This", "HALL OF SHAME");
    }

    if (totalThrows >= 100) {
        unlockAchievement("You Need Help", "HALL OF SHAME");
    }

    if (Date.now() - gameStartedAt >= 300000) {
        unlockAchievement("Still Trying?", "HALL OF SHAME");
    }

}


/* ==========================================
   ACHIEVEMENT PANEL
========================================== */

function renderAchievements() {

    const shame = document.getElementById("shameAchievements");
    const fame = document.getElementById("fameAchievements");

    const hallOfFame =
        "THE UNBEATABLE ONE... DEFEATED!";
