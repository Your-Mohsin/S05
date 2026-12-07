/* =========================================================
   THE UNBEATABLE ONE
   MAIN GAME ENGINE
   Version: Foundation Gameplay Build

   Same permanent project.
   HTML5 Canvas + JavaScript.
========================================================= */

(() => {

"use strict";

/* =========================================================
   01. DOM REFERENCES
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const moodLabel = document.getElementById("characterMood");
const dialogue = document.getElementById("dialogue");

const toast = document.getElementById("achievementToast");
const toastTitle = document.getElementById("toastTitle");
const toastDescription = document.getElementById("toastDescription");

const candyPanel = document.getElementById("secretCandy");
const candyButton = document.getElementById("candyButton");

const faintOverlay = document.getElementById("faintOverlay");
const replayButton = document.getElementById("replayButton");

const achievementButton =
    document.getElementById("achievementButton");

const achievementModal =
    document.getElementById("achievementModal");

const closeAchievements =
    document.getElementById("closeAchievements");

const shameList = document.getElementById("shameList");
const fameList = document.getElementById("fameList");

const throwCounter =
    document.getElementById("throwCounter");


/* =========================================================
   02. GAME CONFIGURATION
========================================================= */

const CONFIG = {

    gravity: 950,

    playerCenter: 0.50,

    playerGround: 0.77,

    dodgeDuration: 0.62,

    candyUnlockSequence: [
        "camera",
        "axe",
        "notebook",
        "drum",
        "yoyo"
    ],

    objectSpeed: 720,

    maxObjects: 20,

    characterScale: 1

};


/* =========================================================
   03. CANVAS AND SCREEN
========================================================= */

let WIDTH = 0;
let HEIGHT = 0;

let DPR = 1;

let lastFrame = 0;
let gameTime = 0;

let animationFrame = null;

function resizeCanvas() {

    const rect = canvas.getBoundingClientRect();

    WIDTH = rect.width;
    HEIGHT = rect.height;

    DPR = Math.min(
        window.devicePixelRatio || 1,
        2
    );

    canvas.width = Math.round(WIDTH * DPR);
    canvas.height = Math.round(HEIGHT * DPR);

    ctx.setTransform(
        DPR,
        0,
        0,
        DPR,
        0,
        0
    );

}

window.addEventListener("resize", resizeCanvas);

if ("ResizeObserver" in window) {

    new ResizeObserver(resizeCanvas).observe(canvas);

}

resizeCanvas();


/* =========================================================
   04. GENERAL UTILITIES
========================================================= */

const clamp = (v, min, max) =>
    Math.max(min, Math.min(max, v));

const lerp = (a, b, t) =>
    a + (b - a) * t;

const random = (min, max) =>
    Math.random() * (max - min) + min;

const distance = (a, b) =>
    Math.hypot(a.x - b.x, a.y - b.y);

const smoothStep = t => {

    t = clamp(t, 0, 1);

    return t * t * (3 - 2 * t);

};

const easeOut = t =>
    1 - Math.pow(1 - clamp(t, 0, 1), 3);

const easeInOut = t => {

    t = clamp(t, 0, 1);

    return t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;

};


/* =========================================================
   05. GAME STATE
========================================================= */

const state = {

    throws: 0,

    candyUnlocked: false,

    defeated: false,

    running: true,

    sequence: [],

    objects: [],

    particles: [],

    achievements: {

        shame: [],

        fame: []

    }

};


/* =========================================================
   06. PLAYER CHARACTER
========================================================= */

const player = {

    x: 0.50,

    ground: 0.77,

    mode: "idle",

    reaction: "none",

    reactionTime: 0,

    reactionDuration: 0,

    rotation: 0,

    lean: 0,

    duck: 0,

    twist: 0,

    recoil: 0,

    jump: 0,

    flip: 0,

    blink: 0,

    eyeExpression: "normal",

    mouthExpression: "smile",

    headTilt: 0,

    armSpread: 0,

    leftArm: 0,

    rightArm: 0,

    leftLeg: 0,

    rightLeg: 0,

    balance: 0,

    breathing: 0,

    idleTimer: 0,

    faintTime: 0,

    faintRotation: 0,

    faintScale: 1,

    lookDirection: 0,

    expressionTimer: 0,

    dodgeCount: 0

};


/* =========================================================
   07. BACKGROUND ENVIRONMENT
========================================================= */

const room = {

    stars: [],

    dust: [],

    initialized: false

};


function initializeEnvironment() {

    room.stars = [];
    room.dust = [];

    for (let i = 0; i < 35; i++) {

        room.stars.push({

            x: random(0.02, 0.98),

            y: random(0.04, 0.43),

            size: random(0.6, 1.8),

            phase: random(0, Math.PI * 2)

        });

    }

    for (let i = 0; i < 35; i++) {

        room.dust.push({

            x: random(0, WIDTH),

            y: random(0, HEIGHT),

            size: random(0.8, 2),

            speed: random(5, 15),

            alpha: random(0.08, 0.25)

        });

    }

    room.initialized = true;

}

initializeEnvironment();


/* =========================================================
   08. DRAWING HELPERS
========================================================= */

function roundedRect(
    x,
    y,
    w,
    h,
    radius,
    fill,
    stroke = null
) {

    ctx.beginPath();

    ctx.roundRect(
        x,
        y,
        w,
        h,
        radius
    );

    if (fill) {

        ctx.fillStyle = fill;
        ctx.fill();

    }

    if (stroke) {

        ctx.strokeStyle = stroke;
        ctx.stroke();

    }

}


function drawGlow(x, y, radius, color) {

    const gradient = ctx.createRadialGradient(
        x,
        y,
        0,
        x,
        y,
        radius
    );

    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");

    ctx.fillStyle = gradient;

    ctx.fillRect(
        x - radius,
        y - radius,
        radius * 2,
        radius * 2
    );

}


function drawLine(
    x1,
    y1,
    x2,
    y2,
    width,
    color
) {

    ctx.beginPath();

    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);

    ctx.lineWidth = width;
    ctx.strokeStyle = color;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.stroke();

}


function drawCircle(
    x,
    y,
    radius,
    color
) {

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = color;
    ctx.fill();

}


/* =========================================================
   09. ROOM BACKGROUND
========================================================= */

function drawBackground() {

    const sky = ctx.createLinearGradient(
        0,
        0,
        0,
        HEIGHT
    );

    sky.addColorStop(0, "#17172f");
    sky.addColorStop(0.45, "#28213f");
    sky.addColorStop(1, "#111426");

    ctx.fillStyle = sky;

    ctx.fillRect(
        0,
        0,
        WIDTH,
        HEIGHT
    );


    drawGlow(
        WIDTH * 0.77,
        HEIGHT * 0.20,
        WIDTH * 0.50,
        "#677bc22a"
    );


    /* WALL */

    ctx.fillStyle = "#211d39";

    ctx.fillRect(
        0,
        0,
        WIDTH,
        HEIGHT * 0.73
    );


    /* WALL LIGHTING */

    const wallGlow = ctx.createLinearGradient(
        0,
        0,
        0,
        HEIGHT * 0.72
    );

    wallGlow.addColorStop(0, "#35305255");
    wallGlow.addColorStop(1, "#16172c00");

    ctx.fillStyle = wallGlow;

    ctx.fillRect(
        0,
        0,
        WIDTH,
        HEIGHT * 0.73
    );


    drawWindow();

    drawPoster();

    drawShelves();

    drawDesk();

    drawDoor();

    drawBeanbag();

    drawFloor();

    drawAmbientDust();

}


/* =========================================================
   10. WINDOW AND MOON
========================================================= */

function drawWindow() {

    const x = WIDTH * 0.07;
    const y = HEIGHT * 0.12;

    const w = WIDTH * 0.28;
    const h = HEIGHT * 0.33;


    roundedRect(
        x - 7,
        y - 7,
        w + 14,
        h + 14,
        6,
        "#0b1024",
        "#9b9ac35a"
    );


    const gradient = ctx.createLinearGradient(
        x,
        y,
        x + w,
        y + h
    );

    gradient.addColorStop(0, "#172746");
    gradient.addColorStop(1, "#34476d");

    roundedRect(
        x,
        y,
        w,
        h,
        2,
        gradient
    );


    drawGlow(
        x + w * 0.73,
        y + h * 0.25,
        w * 0.5,
        "#91baff45"
    );


    /* MOON */

    drawCircle(
        x + w * 0.72,
        y + h * 0.27,
        Math.min(WIDTH, HEIGHT) * 0.027,
        "#e7edff"
    );


    drawCircle(
        x + w * 0.75,
        y + h * 0.23,
        Math.min(WIDTH, HEIGHT) * 0.025,
        "#8299c8"
    );


    /* STARS */

    room.stars.forEach(star => {

        const alpha =
            0.35 +
            Math.sin(gameTime * 1.5 + star.phase) * 0.2;

        ctx.globalAlpha = alpha;

        drawCircle(
            x + star.x * w,
            y + star.y * h,
            star.size,
            "#edf2ff"
        );

    });

    ctx.globalAlpha = 1;


    /* WINDOW FRAME */

    ctx.strokeStyle = "#8f91b96b";
    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);

    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);

    ctx.stroke();


    /* CURTAINS */

    ctx.fillStyle = "#403050";

    ctx.beginPath();

    ctx.moveTo(x - 8, y - 10);
    ctx.lineTo(x + w * 0.17, y - 10);
    ctx.lineTo(x + w * 0.12, y + h);
    ctx.lineTo(x - 5, y + h * 0.82);

    ctx.fill();


    ctx.beginPath();

    ctx.moveTo(x + w * 0.83, y - 10);
    ctx.lineTo(x + w + 8, y - 10);
    ctx.lineTo(x + w + 5, y + h * 0.82);
    ctx.lineTo(x + w * 0.88, y + h);

    ctx.fill();

}


/* =========================================================
   11. WALL POSTER
========================================================= */

function drawPoster() {

    const x = WIDTH * 0.47;
    const y = HEIGHT * 0.12;

    const w = WIDTH * 0.20;
    const h = HEIGHT * 0.23;


    ctx.save();

    ctx.shadowColor = "#0008";
    ctx.shadowBlur = 12;

    roundedRect(
        x,
        y,
        w,
        h,
        3,
        "#111327",
        "#9b91ce66"
    );

    ctx.restore();


    roundedRect(
        x + 6,
        y + 6,
        w - 12,
        h - 12,
        2,
        "#292445"
    );


    ctx.textAlign = "center";

    ctx.fillStyle = "#e3d9ff";

    ctx.font =
        `900 ${Math.max(9, WIDTH * 0.019)}px Arial`;

    ctx.fillText(
        "NO LIMITS",
        x + w / 2,
        y + h * 0.47
    );


    ctx.fillStyle = "#a99bd6";

    ctx.font =
        `bold ${Math.max(6, WIDTH * 0.009)}px Arial`;

    ctx.fillText(
        "NEVER BACK DOWN",
        x + w / 2,
        y + h * 0.68
    );


    ctx.restore();

}


/* =========================================================
   12. SHELVES
========================================================= */

function drawShelves() {

    const x = WIDTH * 0.77;
    const w = WIDTH * 0.16;

    for (let row = 0; row < 2; row++) {

        const y = HEIGHT * (0.21 + row * 0.18);

        ctx.fillStyle = "#46364b";

        ctx.fillRect(
            x,
            y,
            w,
            5
        );


        const colors = [
            "#64769a",
            "#a47787",
            "#ba9669",
            "#596b89"
        ];

        for (let i = 0; i < 4; i++) {

            const bx = x + 8 + i * (w - 20) / 4;

            ctx.fillStyle = colors[(i + row) % colors.length];

            roundedRect(
                bx,
                y - 22,
                w * 0.10,
                22,
                2,
                ctx.fillStyle
            );

        }

    }

}


/* =========================================================
   13. GAMING DESK
========================================================= */

function drawDesk() {

    const x = WIDTH * 0.59;
    const y = HEIGHT * 0.54;

    const w = WIDTH * 0.30;


    /* DESK TOP */

    ctx.fillStyle = "#291f35";

    ctx.fillRect(
        x,
        y,
        w,
        9
    );


    /* DESK LEGS */

    ctx.fillStyle = "#493349";

    ctx.fillRect(
        x + w * 0.12,
        y + 9,
        6,
        HEIGHT * 0.19
    );

    ctx.fillRect(
        x + w * 0.84,
        y + 9,
        6,
        HEIGHT * 0.19
    );


    /* MONITOR */

    roundedRect(
        x + w * 0.25,
        y - HEIGHT * 0.15,
        w * 0.49,
        HEIGHT * 0.15,
        5,
        "#090f1e",
        "#8c84b75a"
    );


    roundedRect(
        x + w * 0.28,
        y - HEIGHT * 0.135,
        w * 0.43,
        HEIGHT * 0.12,
        3,
        "#263e63"
    );


    drawGlow(
        x + w * 0.5,
        y - HEIGHT * 0.08,
        w * 0.25,
        "#6dbdff38"
    );


    /* MONITOR STAND */

    ctx.fillStyle = "#72718d";

    ctx.fillRect(
        x + w * 0.49,
        y - 5,
        3,
        8
    );

    ctx.fillRect(
        x + w * 0.40,
        y + 2,
        w * 0.2,
        3
    );


    /* KEYBOARD */

    roundedRect(
        x + w * 0.36,
        y - 3,
        w * 0.28,
        5,
        2,
        "#4d4b69"
    );

}


/* =========================================================
   14. DOOR
========================================================= */

function drawDoor() {

    const x = WIDTH * 0.91;
    const y = HEIGHT * 0.23;

    const w = WIDTH * 0.075;
    const h = HEIGHT * 0.49;


    roundedRect(
        x,
        y,
        w,
        h,
        5,
        "#17152c",
        "#a79acb5a"
    );


    roundedRect(
        x + 5,
        y + 5,
        w - 10,
        h - 10,
        3,
        "#352b49"
    );


    drawCircle(
        x + w * 0.78,
        y + h * 0.52,
        3,
        "#d9c28d"
    );

}


/* =========================================================
   15. BEANBAG
========================================================= */

function drawBeanbag() {

    const x = WIDTH * 0.20;
    const y = HEIGHT * 0.75;


    ctx.fillStyle = "#352749";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y,
        WIDTH * 0.11,
        HEIGHT * 0.075,
        -0.15,
        0,
        Math.PI * 2
    );

    ctx.fill();


    ctx.fillStyle = "#61446e";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y - 8,
        WIDTH * 0.08,
        HEIGHT * 0.05,
        -0.15,
        Math.PI,
        Math.PI * 2
    );

    ctx.fill();

}


/* =========================================================
   16. FLOOR
========================================================= */

function drawFloor() {

    const floorY = HEIGHT * 0.73;

    const gradient = ctx.createLinearGradient(
        0,
        floorY,
        0,
        HEIGHT
    );

    gradient.addColorStop(0, "#302541");
    gradient.addColorStop(1, "#101426");


    ctx.fillStyle = gradient;

    ctx.fillRect(
        0,
        floorY,
        WIDTH,
        HEIGHT - floorY
    );


    ctx.strokeStyle = "#b49cd51b";
    ctx.lineWidth = 1;


    for (let i = 0; i < 8; i++) {

        const y =
            floorY +
            Math.pow(i / 7, 1.7) * (HEIGHT - floorY);

        ctx.beginPath();

        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);

        ctx.stroke();

    }


    for (let i = -4; i <= 4; i++) {

        ctx.beginPath();

        ctx.moveTo(
            WIDTH * 0.5 + i * WIDTH * 0.09,
            floorY
        );

        ctx.lineTo(
            WIDTH * 0.5 + i * WIDTH * 0.25,
            HEIGHT
        );

        ctx.stroke();

    }


    /* RUG */

    ctx.save();

    ctx.translate(
        WIDTH * 0.50,
        HEIGHT * 0.87
    );

    ctx.scale(1, 0.28);

    ctx.fillStyle = "#11172a";

    ctx.beginPath();

    ctx.ellipse(
        0,
        0,
        WIDTH * 0.29,
        HEIGHT * 0.30,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();


    ctx.strokeStyle = "#9585c43b";
    ctx.lineWidth = 3;

    ctx.stroke();

    ctx.restore();


    drawGlow(
        WIDTH * 0.52,
        HEIGHT * 0.84,
        WIDTH * 0.36,
        "#9b7bff18"
    );

}


/* =========================================================
   17. AMBIENT DUST
========================================================= */

function drawAmbientDust() {

    room.dust.forEach(p => {

        p.y -= p.speed * 0.016;

        if (p.y < 0) {

            p.y = HEIGHT;

            p.x = random(0, WIDTH);

        }


        ctx.globalAlpha =
            p.alpha *
            (0.7 + Math.sin(gameTime + p.x) * 0.3);


        drawCircle(
            p.x,
            p.y,
            p.size,
            "#d9d7ff"
        );

    });

    ctx.globalAlpha = 1;

}


/* =========================================================
   18. CHARACTER JOINT SYSTEM
========================================================= */

function point(x, y) {

    return { x, y };

}


function drawJoint(
    p,
    radius,
    color
) {

    drawCircle(
        p.x,
        p.y,
        radius,
        color
    );

}


function drawLimb(
    start,
    joint,
    end,
    width,
    color
) {

    drawLine(
        start.x,
        start.y,
        joint.x,
        joint.y,
        width,
        color
    );


    drawLine(
        joint.x,
        joint.y,
        end.x,
        end.y,
        width * 0.85,
        color
    );


    drawJoint(
        joint,
        width * 0.48,
        color
    );

}


/* =========================================================
   19. CHARACTER FACE
========================================================= */

function drawFace(s) {

    const headRadius = s * 0.145;

    const headY = -s * 0.77;


    ctx.save();

    ctx.translate(
        0,
        headY
    );

    ctx.rotate(player.headTilt);


    /* FACE */

    ctx.fillStyle = "#f7f5ff";

    ctx.strokeStyle = "#c8c5e6";

    ctx.lineWidth = 1.5;

    ctx.beginPath();

    ctx.arc(
        0,
        0,
        headRadius,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.stroke();


    /* EYES */

    const eyeX = s * 0.052;
    const eyeY = -s * 0.005;

    const blinking =
        player.blink < 0.12;


    ctx.fillStyle = "#211f37";


    if (!blinking) {

        if (player.eyeExpression === "surprised") {

            drawCircle(
                -eyeX,
                eyeY,
                s * 0.025,
                "#211f37"
            );

            drawCircle(
                eyeX,
                eyeY,
                s * 0.025,
                "#211f37"
            );

        } else {

            ctx.beginPath();

            ctx.ellipse(
                -eyeX,
                eyeY,
                s * 0.019,
                s * 0.028,
                0,
                0,
                Math.PI * 2
            );

            ctx.ellipse(
                eyeX,
                eyeY,
                s * 0.019,
                s * 0.028,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();

        }

    } else {

        drawLine(
            -eyeX - 4,
            eyeY,
            -eyeX + 4,
            eyeY,
            s * 0.013,
            "#211f37"
        );

        drawLine(
            eyeX - 4,
            eyeY,
            eyeX + 4,
            eyeY,
            s * 0.013,
            "#211f37"
        );

    }


    /* EYEBROWS */

    const browWidth = s * 0.04;

    let browTilt =
        player.eyeExpression === "angry"
            ? -0.10
            : 0;


    drawLine(
        -eyeX - browWidth / 2,
        eyeY - s * 0.05,
        -eyeX + browWidth / 2,
        eyeY - s * (0.05 + browTilt),
        s * 0.012,
        "#29233d"
    );


    drawLine(
        eyeX - browWidth / 2,
        eyeY - s * (0.05 + browTilt),
        eyeX + browWidth / 2,
        eyeY - s * 0.05,
        s * 0.012,
        "#29233d"
    );


    /* MOUTH */

    ctx.strokeStyle = "#49334d";

    ctx.lineWidth = s * 0.012;

    ctx.beginPath();


    if (player.mouthExpression === "surprised") {

        ctx.ellipse(
            0,
            s * 0.055,
            s * 0.018,
            s * 0.028,
            0,
            0,
            Math.PI * 2
        );

    } else if (player.mouthExpression === "neutral") {

        ctx.moveTo(
            -s * 0.035,
            s * 0.05
        );

        ctx.lineTo(
            s * 0.035,
            s * 0.05
        );

    } else {

        ctx.arc(
            0,
            s * 0.025,
            s * 0.042,
            0.15,
            Math.PI - 0.15
        );

    }

    ctx.stroke();


    /* CHEEKS */

    ctx.globalAlpha = 0.45;

    drawCircle(
        -s * 0.095,
        s * 0.02,
        s * 0.012,
        "#f2a5bd"
    );

    drawCircle(
        s * 0.095,
        s * 0.02,
        s * 0.012,
        "#f2a5bd"
    );

    ctx.globalAlpha = 1;


    ctx.restore();

}


/* =========================================================
   20. CHARACTER BODY
========================================================= */

function drawCharacter() {

    if (state.defeated) {

        drawFaintedCharacter();

        return;

    }


    const s = Math.min(
        WIDTH,
        HEIGHT
    ) * 0.31;


    const ground =
        HEIGHT * player.ground;


    const x =
        WIDTH * player.x;


    const y =
        ground -
        player.jump;


    const idleBreath =
        Math.sin(gameTime * 2.2) * 0.008;


    const movement =
        player.reaction === "none"
            ? 0
            : player.recoil;


    const lean =
        player.lean;


    const bodyColor = "#f6f4ff";

    const darkColor = "#24213a";


    /* SHADOW */

    ctx.save();

    const shadowSize =
        1 - clamp(player.jump / (s * 0.8), 0, 0.7);

    ctx.globalAlpha = 0.30 * shadowSize;

    ctx.fillStyle = "#050611";

    ctx.beginPath();

    ctx.ellipse(
        x,
        ground + 4,
        s * 0.35 * shadowSize,
        s * 0.06,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();


    /* BODY TRANSFORM */

    ctx.save();

    ctx.translate(
        x,
        y
    );


    ctx.rotate(
        player.rotation
    );


    const shoulderY =
        -s * (0.53 - player.duck * 0.16);


    const hipY =
        -s * (0.18 - player.duck * 0.06);


    const torsoLean =
        lean + idleBreath;


    /* BODY JOINTS */

    const shoulderL = point(
        -s * 0.105,
        shoulderY
    );

    const shoulderR = point(
        s * 0.105,
        shoulderY
    );


    const hipL = point(
        -s * 0.075,
        hipY
    );

    const hipR = point(
        s * 0.075,
        hipY
    );


    /* ARM ANIMATION */

    const armSwing =
        player.leftArm;


    const elbowL = point(
        -s * (0.22 + armSwing * 0.13),
        -s * 0.37
    );

    const elbowR = point(
        s * (0.22 + player.rightArm * 0.13),
        -s * 0.37
    );


    const handL = point(
        elbowL.x - s * 0.12,
        elbowL.y + s * 0.16
    );

    const handR = point(
        elbowR.x + s * 0.12,
        elbowR.y + s * 0.16
    );


    /* LEG ANIMATION */

    const kneeL = point(
        -s * (0.13 + player.leftLeg * 0.10),
        -s * 0.04
    );

    const kneeR = point(
        s * (0.13 + player.rightLeg * 0.10),
        -s * 0.04
    );


    const footL = point(
        kneeL.x - s * 0.04,
        s * 0.035
    );

    const footR = point(
        kneeR.x + s * 0.04,
        s * 0.035
    );


    /* BACK ARM */

    drawLimb(
        shoulderL,
        elbowL,
        handL,
        s * 0.043,
        darkColor
    );


    /* BACK LEG */

    drawLimb(
        hipL,
        kneeL,
        footL,
        s * 0.055,
        darkColor
    );


    /* TORSO */

    ctx.strokeStyle = darkColor;

    ctx.lineWidth = s * 0.075;

    ctx.lineCap = "round";

    ctx.beginPath();

    ctx.moveTo(
        0,
        shoulderY
    );

    ctx.quadraticCurveTo(
        -s * torsoLean * 0.20,
        -s * 0.36,
        0,
        hipY
    );

    ctx.stroke();


    /* FRONT ARM */

    drawLimb(
        shoulderR,
        elbowR,
        handR,
        s * 0.047,
        bodyColor
    );


    /* FRONT LEG */

    drawLimb(
        hipR,
        kneeR,
        footR,
        s * 0.057,
        bodyColor
    );


    /* HANDS AND FINGERS */

    drawHands(
        handL,
        handR,
        s
    );


    /* NECK */

    drawLine(
        0,
        shoulderY,
        0,
        -s * 0.65,
        s * 0.055,
        darkColor
    );


    /* HEAD */

    drawFace(s);


    ctx.restore();

}


/* =========================================================
   21. HAND DETAILS
========================================================= */

function drawHands(
    left,
    right,
    s
) {

    const hands = [left, right];

    hands.forEach(hand => {

        drawCircle(
            hand.x,
            hand.y,
            s * 0.027,
            "#f7f5ff"
        );


        const direction =
            hand.x < 0 ? -1 : 1;


        for (let i = 0; i < 3; i++) {

            const offset =
                (i - 1) * s * 0.014;


            drawLine(
                hand.x + offset,
                hand.y + s * 0.008,
                hand.x + offset + direction * s * 0.014,
                hand.y + s * 0.035,
                s * 0.010,
                "#f7f5ff"
            );

        }

    });

}


/* =========================================================
   22. DODGE ANIMATION SYSTEM
========================================================= */

function dodge(type, direction = 1) {

    if (state.defeated) return;


    player.reaction = type;

    player.reactionTime = 0;

    player.reactionDuration =
        CONFIG.dodgeDuration;


    player.dodgeCount++;


    player.rotation = 0;

    player.lean = 0;

    player.duck = 0;

    player.twist = 0;

    player.jump = 0;

    player.flip = 0;


    switch (type) {


        /* SIDE LEAN */

        case "side":

            player.lean =
                direction * 0.65;

            player.headTilt =
                direction * 0.16;

            player.leftArm =
                direction * 0.55;

            player.rightArm =
                -direction * 0.30;

            player.eyeExpression = "surprised";

            player.mouthExpression = "smile";

            say(randomChoice([
                "Too slow.",
                "Missed me!",
                "Nice try.",
                "Seriously?"
            ]));

            break;


        /* BACKWARD BEND */

        case "backbend":

            player.lean =
                -direction * 0.85;

            player.headTilt =
                -direction * 0.12;

            player.leftArm = -0.8;

            player.rightArm = 0.8;

            player.eyeExpression = "surprised";

            say("Was that supposed to hit me?");

            break;


        /* FORWARD BEND */

        case "forward":

            player.lean =
                direction * 0.55;

            player.duck = 0.22;

            player.leftArm = 0.7;

            player.rightArm = -0.5;

            player.mouthExpression = "smile";

            say("Wrong direction.");

            break;


        /* DUCK */

        case "duck":

            player.duck = 0.75;

            player.lean = 0.08;

            player.leftArm = -0.4;

            player.rightArm = 0.4;

            player.eyeExpression = "normal";

            say("Understood. Dodged.");

            break;


        /* JUMP */

        case "jump":

            player.jump =
                Math.min(WIDTH, HEIGHT) * 0.23;

            player.leftLeg = -0.8;

            player.rightLeg = 0.8;

            player.leftArm = -0.8;

            player.rightArm = 0.8;

            say("Too low!");

            break;


        /* TWIST */

        case "twist":

            player.rotation =
                direction * 0.40;

            player.lean =
                direction * 0.35;

            player.leftArm = -0.8;

            player.rightArm = 0.8;

            say("Excuse me.");

            break;


        /* PARKOUR FLIP */

        case "flip":

            player.flip = 1;

            player.leftArm = -1;

            player.rightArm = 1;

            player.leftLeg = 0.8;

            player.rightLeg = -0.8;

            say("Clean.");

            break;

    }


    moodLabel.textContent =
        "DODGING";


    updateCharacterExpression();

}


/* =========================================================
   23. REACTION CHOICE
========================================================= */

function chooseDodge(projectile) {

    const centerX =
        WIDTH * player.x;

    const centerY =
        HEIGHT * player.ground -
        Math.min(WIDTH, HEIGHT) * 0.35;


    const dx =
        projectile.vx;

    const dy =
        projectile.vy;


    const horizontal =
        Math.abs(dx);

    const vertical =
        Math.abs(dy);


    const direction =
        dx >= 0 ? -1 : 1;


    if (vertical > horizontal * 1.35) {

        if (Math.random() < 0.55) {

            dodge("duck", direction);

        } else {

            dodge("jump", direction);

        }

        return;

    }


    if (horizontal > vertical * 1.3) {

        const options = [
            "side",
            "twist",
            "backbend"
        ];

        dodge(
            randomChoice(options),
            direction
        );

        return;

    }


    const options = [
        "side",
        "forward",
        "backbend",
        "twist",
        "duck"
    ];


    if (Math.random() < 0.09) {

        dodge("flip", direction);

    } else {

        dodge(
            randomChoice(options),
            direction
        );

    }

}


/* =========================================================
   24. UPDATE CHARACTER
========================================================= */

function updateCharacter(dt) {

    player.blink += dt;

    player.breathing += dt;

    player.idleTimer += dt;

    player.expressionTimer += dt;


    if (player.blink > random(3.0, 4.8)) {

        player.blink = 0;

    }


    if (state.defeated) {

        player.faintTime += dt;

        player.faintRotation =
            lerp(
                player.faintRotation,
                Math.PI / 2,
                dt * 3
            );

        return;

    }


    if (player.reaction === "none") {

        const breathing =
            Math.sin(gameTime * 2.2);


        player.lean =
            lerp(
                player.lean,
                breathing * 0.025,
                dt * 3
            );


        player.leftArm =
            lerp(
                player.leftArm,
                Math.sin(gameTime * 1.7) * 0.035,
                dt * 3
            );


        player.rightArm =
            lerp(
                player.rightArm,
                -Math.sin(gameTime * 1.7) * 0.035,
                dt * 3
            );


        player.leftLeg =
            lerp(
                player.leftLeg,
                0,
                dt * 3
            );


        player.rightLeg =
            lerp(
                player.rightLeg,
                0,
                dt * 3
            );


        player.rotation =
            lerp(
                player.rotation,
                0,
                dt * 3
            );


        player.duck =
            lerp(
                player.duck,
                0,
                dt * 3
            );


        player.jump =
            lerp(
                player.jump,
                0,
                dt * 4
            );


        player.headTilt =
            lerp(
                player.headTilt,
                Math.sin(gameTime) * 0.025,
                dt * 2
            );


        if (player.idleTimer > 8) {

            performIdleAction();

            player.idleTimer = 0;

        }

        return;

    }


    player.reactionTime += dt;


    const progress =
        player.reactionTime /
        player.reactionDuration;


    if (progress >= 1) {

        resetReaction();

        return;

    }


    const returnAmount =
        easeInOut(progress);


    if (progress > 0.45) {

        player.lean =
            lerp(
                player.lean,
                0,
                dt * 5
            );


        player.rotation =
            lerp(
                player.rotation,
                0,
                dt * 5
            );


        player.duck =
            lerp(
                player.duck,
                0,
                dt * 5
            );


        player.jump =
            lerp(
                player.jump,
                0,
                dt * 4
            );


        player.leftArm =
            lerp(
                player.leftArm,
                0,
                dt * 4
            );


        player.rightArm =
            lerp(
                player.rightArm,
                0,
                dt * 4
            );


        player.leftLeg =
            lerp(
                player.leftLeg,
                0,
                dt * 4
            );


        player.rightLeg =
            lerp(
                player.rightLeg,
                0,
                dt * 4
            );


        player.headTilt =
            lerp(
                player.headTilt,
                0,
                dt * 4
            );

    }

}


/* =========================================================
   25. RESET REACTION
========================================================= */

function resetReaction() {

    player.reaction = "none";

    player.reactionTime = 0;

    player.rotation = 0;

    player.lean = 0;

    player.duck = 0;

    player.jump = 0;

    player.flip = 0;

    player.headTilt = 0;

    player.leftArm = 0;

    player.rightArm = 0;

    player.leftLeg = 0;

    player.rightLeg = 0;

    player.eyeExpression = "normal";

    player.mouthExpression = "smile";

    moodLabel.textContent = "UNBOTHERED";

}


/* =========================================================
   26. IDLE ACTIONS
========================================================= */

function performIdleAction() {

    const action = randomChoice([
        "look",
        "stretch",
        "smirk",
        "wave"
    ]);


    if (action === "look") {

        player.headTilt = 0.15;

        say("Hmm...");

    }


    if (action === "stretch") {

        player.leftArm = -0.7;

        player.rightArm = 0.7;

        say("Stretch break.");

    }


    if (action === "smirk") {

        player.eyeExpression = "normal";

        player.mouthExpression = "smile";

        say("Still unbeatable.");

    }


    if (action === "wave") {

        player.rightArm = -0.8;

        say("Hello there.");

    }

}


/* =========================================================
   27. CHARACTER EXPRESSIONS
========================================================= */

function updateCharacterExpression() {

    player.expressionTimer = 0;

}


/* =========================================================
   28. DIALOGUE SYSTEM
========================================================= */

let dialogueTimer = null;


function say(text) {

    dialogue.textContent = text;

    dialogue.classList.add("show");

    clearTimeout(dialogueTimer);


    dialogueTimer = setTimeout(() => {

        dialogue.classList.remove("show");

    }, 1200);

}


function randomChoice(array) {

    return array[
        Math.floor(Math.random() * array.length)
    ];

}


/* =========================================================
   29. OBJECT DEFINITIONS
========================================================= */

const OBJECTS = {

    camera: {
        emoji: "📷",
        name: "Camera",
        size: 28
    },

    axe: {
        emoji: "🪓",
        name: "Axe",
        size: 30
    },

    notebook: {
        emoji: "📓",
        name: "Notebook",
        size: 27
    },

    drum: {
        emoji: "🥁",
        name: "Drum",
        size: 30
    },

    yoyo: {
        emoji: "🪀",
        name: "Yoyo",
        size: 27
    },

    tomato: {
        emoji: "🍅",
        name: "Tomato",
        size: 28
    },

    candy: {
        emoji: "🍬",
        name: "Candy",
        size: 28
    }

};


/* =========================================================
   30. PROJECTILE CREATION
========================================================= */

function createProjectile(
    kind,
    startX,
    startY,
    targetX,
    targetY
) {

    if (state.defeated) return;


    if (state.objects.length >= CONFIG.maxObjects) {

        state.objects.shift();

    }


    const dx = targetX - startX;

    const dy = targetY - startY;

    const length =
        Math.hypot(dx, dy) || 1;


    const speed =
        kind === "candy"
            ? CONFIG.objectSpeed * 0.95
            : CONFIG.objectSpeed;


    const projectile = {

        kind,

        x: startX,

        y: startY,

        startX,

        startY,

        targetX,

        targetY,

        vx: dx / length * speed,

        vy: dy / length * speed,

        angle: Math.atan2(dy, dx),

        rotationSpeed: random(-5, 5),

        rotation: random(-1, 1),

        radius: OBJECTS[kind].size,

        active: true,

        dodged: false,

        life: 4,

        trail: []

    };


    state.objects.push(projectile);


    state.throws++;


    throwCounter.textContent =
        "THROWS: " + state.throws;


    if (kind !== "candy") {

        registerSequence(kind);

    }


    return projectile;

}


/* =========================================================
   31. DRAG AND THROW
========================================================= */

let activeDrag = null;


function getCanvasPosition(event) {

    const rect =
        canvas.getBoundingClientRect();


    return {

        x: event.clientX - rect.left,

        y: event.clientY - rect.top

    };

}


function beginDrag(event, button) {

    if (state.defeated) return;


    event.preventDefault();


    activeDrag = {

        item: button.dataset.item,

        pointerId: event.pointerId,

        x: event.clientX,

        y: event.clientY,

        moved: false

    };


    button.classList.add("dragging");


    try {

        button.setPointerCapture(
            event.pointerId
        );

    } catch (error) {

        // Pointer capture may not be available
        // on every browser implementation.

    }

}


function moveDrag(event, button) {

    if (!activeDrag) return;


    if (
        activeDrag.pointerId !==
        event.pointerId
    ) return;


    const dx =
        event.clientX - activeDrag.x;

    const dy =
        event.clientY - activeDrag.y;


    if (Math.hypot(dx, dy) > 10) {

        activeDrag.moved = true;

    }

}


function finishDrag(event, button) {

    if (!activeDrag) return;


    if (
        activeDrag.pointerId !==
        event.pointerId
    ) return;


    const drag = activeDrag;

    activeDrag = null;

    button.classList.remove("dragging");


    const rect =
        canvas.getBoundingClientRect();


    const insideArena =

        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;


    if (!drag.moved) {

        say(
            OBJECTS[drag.item].name +
            " selected."
        );

        return;

    }


    if (!insideArena) {

        return;

    }


    const position =
        getCanvasPosition(event);


    const targetX =
        WIDTH * player.x;

    const targetY =
        HEIGHT * player.ground -
        Math.min(WIDTH, HEIGHT) * 0.36;


    createProjectile(
        drag.item,
        position.x,
        position.y,
        targetX,
        targetY
    );

}


/* =========================================================
   32. INVENTORY EVENT LISTENERS
========================================================= */

document.querySelectorAll(".inventory-item").forEach(button => {

    button.addEventListener(
        "pointerdown",
        event => beginDrag(event, button)
    );


    button.addEventListener(
        "pointermove",
        event => moveDrag(event, button)
    );


    button.addEventListener(
        "pointerup",
        event => finishDrag(event, button)
    );


    button.addEventListener(
        "pointercancel",
        () => {

            activeDrag = null;

            button.classList.remove("dragging");

        }
    );

});


/* =========================================================
   33. PROJECTILE TRAJECTORY
========================================================= */

function updateProjectiles(dt) {

    for (
        let i = state.objects.length - 1;
        i >= 0;
        i--
    ) {

        const p = state.objects[i];


        p.trail.push({

            x: p.x,

            y: p.y

        });


        if (p.trail.length > 5) {

            p.trail.shift();

        }


        p.x += p.vx * dt;

        p.y += p.vy * dt;


        p.rotation +=
            p.rotationSpeed * dt;


        p.life -= dt;


        const playerX =
            WIDTH * player.x;

        const playerY =
            HEIGHT * player.ground -
            Math.min(WIDTH, HEIGHT) * 0.36;


        const distanceToPlayer =
            Math.hypot(
                p.x - playerX,
                p.y - playerY
            );


        if (
            !p.dodged &&
            distanceToPlayer < Math.min(WIDTH, HEIGHT) * 0.31
        ) {

            handleProjectileNearPlayer(p);

        }


        if (
            distanceToPlayer < 24 ||
            p.life <= 0 ||
            p.x < -100 ||
            p.x > WIDTH + 100 ||
            p.y < -100 ||
            p.y > HEIGHT + 100
        ) {

            state.objects.splice(i, 1);

        }

    }

}


/* =========================================================
   34. OBJECT REACTION
========================================================= */

function handleProjectileNearPlayer(projectile) {

    if (projectile.dodged) return;


    projectile.dodged = true;


    if (projectile.kind === "candy") {

        defeatCharacter();

        return;

    }


    if (state.defeated) return;


    chooseDodge(projectile);


    createDodgeParticles(
        WIDTH * player.x,
        HEIGHT * player.ground -
        Math.min(WIDTH, HEIGHT) * 0.35
    );


}


/* =========================================================
   35. DRAW PROJECTILES
========================================================= */

function drawProjectiles() {

    state.objects.forEach(p => {

        ctx.save();


        /* TRAIL */

        p.trail.forEach((trail, index) => {

            ctx.globalAlpha =
                (index / p.trail.length) * 0.18;


            drawCircle(
                trail.x,
                trail.y,
                3 + index,
                "#d7c8ff"
            );

        });


        ctx.globalAlpha = 1;


        ctx.translate(
            p.x,
            p.y
        );


        ctx.rotate(
            p.rotation
        );


        ctx.font =
            `${OBJECTS[p.kind].size}px Arial`;

        ctx.textAlign = "center";

        ctx.textBaseline = "middle";


        ctx.shadowColor = "#0009";

        ctx.shadowBlur = 8;


        ctx.fillText(
            OBJECTS[p.kind].emoji,
            0,
            0
        );


        ctx.restore();

    });

}


/* =========================================================
   36. DODGE PARTICLES
========================================================= */

function createDodgeParticles(x, y) {

    for (let i = 0; i < 7; i++) {

        state.particles.push({

            x,

            y,

            vx: random(-60, 60),

            vy: random(-90, 20),

            life: random(0.25, 0.55),

            maxLife: 0.55,

            size: random(2, 5),

            color: "#c4b2ff"

        });

    }

}


function updateParticles(dt) {

    for (
        let i = state.particles.length - 1;
        i >= 0;
        i--
    ) {

        const p = state.particles[i];


        p.x += p.vx * dt;

        p.y += p.vy * dt;


        p.vy += 120 * dt;


        p.life -= dt;


        if (p.life <= 0) {

            state.particles.splice(i, 1);

        }

    }

}


function drawParticles() {

    state.particles.forEach(p => {

        ctx.globalAlpha =
            clamp(
                p.life / p.maxLife,
                0,
                1
            );


        drawCircle(
            p.x,
            p.y,
            p.size,
            p.color
        );

    });


    ctx.globalAlpha = 1;

}


/* =========================================================
   37. CANDY SEQUENCE
========================================================= */

function registerSequence(kind) {

    const required =
        CONFIG.candyUnlockSequence;


    const expected =
        required[state.sequence.length];


    if (kind === expected) {

        state.sequence.push(kind);

    } else if (kind === required[0]) {

        state.sequence = [kind];

    } else {

        state.sequence = [];

    }


    if (
        state.sequence.length ===
        required.length
    ) {

        unlockCandy();

    }

}


/* =========================================================
   38. CANDY UNLOCK
========================================================= */

function unlockCandy() {

    if (state.candyUnlocked) return;


    state.candyUnlocked = true;


    candyPanel.classList.remove("hidden");


    say("Wait... what is THAT?");


    showAchievementToast(
        "SECRET DISCOVERED",
        "You found his weakness."
    );


    addShameAchievement(
        "The Candy Conspiracy",
        "You discovered the secret sequence."
    );

}


/* =========================================================
   39. CANDY BUTTON
========================================================= */

candyButton.addEventListener(
    "click",
    () => {

        if (
            !state.candyUnlocked ||
            state.defeated
        ) return;


        const startX =
            WIDTH * 0.5;

        const startY =
            HEIGHT * 0.94;


        createProjectile(
            "candy",
            startX,
            startY,
            WIDTH * player.x,
            HEIGHT * player.ground -
            Math.min(WIDTH, HEIGHT) * 0.36
        );


        say("You... wouldn't dare.");

    }
);


/* =========================================================
   40. DEFEAT CHARACTER
========================================================= */

function defeatCharacter() {

    if (state.defeated) return;


    state.defeated = true;


    player.mode = "faint";

    player.reaction = "none";

    player.eyeExpression = "surprised";

    player.mouthExpression = "surprised";


    moodLabel.textContent =
        "UNBELIEVABLE";


    say("...");


    addFameAchievement();


    setTimeout(() => {

        faintOverlay.classList.add("show");

    }, 900);

}


/* =========================================================
   41. FAINTED CHARACTER
========================================================= */

function drawFaintedCharacter() {

    const s =
        Math.min(WIDTH, HEIGHT) * 0.31;


    const x =
        WIDTH * player.x;


    const ground =
        HEIGHT * player.ground;


    const progress =
        clamp(
            player.faintTime / 1.2,
            0,
            1
        );


    const rotation =
        easeOut(progress) *
        Math.PI / 2;


    ctx.save();


    ctx.translate(
        x,
        ground
    );


    ctx.rotate(rotation);


    ctx.strokeStyle = "#f5f4ff";

    ctx.lineWidth = s * 0.07;

    ctx.lineCap = "round";


    /* BODY LYING DOWN */

    drawLine(
        0,
        -s * 0.3,
        s * 0.42,
        -s * 0.3,
        s * 0.075,
        "#f5f4ff"
    );


    /* ARMS */

    drawLine(
        0,
        -s * 0.3,
        -s * 0.15,
        -s * 0.52,
        s * 0.045,
        "#f5f4ff"
    );


    drawLine(
        0,
        -s * 0.3,
        -s * 0.15,
        -s * 0.08,
        s * 0.045,
        "#f5f4ff"
    );


    /* LEGS */

    drawLine(
        s * 0.42,
        -s * 0.3,
        s * 0.58,
        -s * 0.12,
        s * 0.055,
        "#f5f4ff"
    );


    drawLine(
        s * 0.42,
        -s * 0.3,
        s * 0.62,
        -s * 0.42,
        s * 0.055,
        "#f5f4ff"
    );


    /* HEAD */

    drawCircle(
        -s * 0.14,
        -s * 0.30,
        s * 0.14,
        "#f5f4ff"
    );


    /* X EYES */

    drawLine(
        -s * 0.19,
        -s * 0.33,
        -s * 0.15,
        -s * 0.29,
        s * 0.015,
        "#25213a"
    );


    drawLine(
        -s * 0.15,
        -s * 0.33,
        -s * 0.19,
        -s * 0.29,
        s * 0.015,
        "#25213a"
    );


    drawLine(
        -s * 0.10,
        -s * 0.33,
        -s * 0.06,
        -s * 0.29,
        s * 0.015,
        "#25213a"
    );


    drawLine(
        -s * 0.06,
        -s * 0.33,
        -s * 0.10,
        -s * 0.29,
        s * 0.015,
        "#25213a"
    );


    ctx.restore();


    /* SPINNING STARS */

    ctx.save();

    ctx.translate(
        x,
        ground - s * 0.75
    );


    for (let i = 0; i < 3; i++) {

        const a =
            gameTime * 2 +
            i * Math.PI * 2 / 3;


        drawCircle(
            Math.cos(a) * s * 0.25,
            Math.sin(a) * s * 0.12,
            4,
            "#e9d2ff"
        );

    }


    ctx.restore();

}


/* =========================================================
   42. ACHIEVEMENTS
========================================================= */

function saveAchievements() {

    try {

        localStorage.setItem(
            "unbeatable_achievements",
            JSON.stringify(state.achievements)
        );

    } catch (error) {

        console.warn(
            "Achievement storage unavailable."
        );

    }

}


function loadAchievements() {

    try {

        const saved =
            localStorage.getItem(
                "unbeatable_achievements"
            );


        if (saved) {

            const data = JSON.parse(saved);


            if (Array.isArray(data.shame)) {

                state.achievements.shame =
                    data.shame;

            }


            if (Array.isArray(data.fame)) {

                state.achievements.fame =
                    data.fame;

            }

        }

    } catch (error) {

        console.warn(
            "Could not load achievements."
        );

    }

}


function addShameAchievement(
    title,
    description
) {

    const exists =
        state.achievements.shame.some(
            a => a.title === title
        );


    if (exists) return;


    const achievement = {

        title,

        description,

        date: new Date().toLocaleDateString()

    };


    state.achievements.shame.push(
        achievement
    );


    saveAchievements();

    showAchievementToast(
        title,
        description
    );


    renderAchievements();

}


function addFameAchievement() {

    if (state.achievements.fame.length > 0) {

        return;

    }


    const achievement = {

        title: "THE UNBEATABLE ONE HAS FALLEN",

        description:
            "You defeated him using his only weakness.",

        date: new Date().toLocaleDateString()

    };


    state.achievements.fame.push(
        achievement
    );


    saveAchievements();


    showAchievementToast(
        achievement.title,
        achievement.description
    );


    renderAchievements();

}


/* =========================================================
   43. ACHIEVEMENT TOAST
========================================================= */

let toastTimer = null;


function showAchievementToast(
    title,
    description
) {

    toastTitle.textContent = title;

    toastDescription.textContent =
        description;


    toast.classList.add("show");


    clearTimeout(toastTimer);


    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 3500);

}


/* =========================================================
   44. RENDER ACHIEVEMENTS
========================================================= */

function renderAchievements() {

    shameList.innerHTML = "";

    fameList.innerHTML = "";


    if (
        state.achievements.shame.length === 0
    ) {

        shameList.innerHTML =
            '<div class="achievement-entry">Nothing embarrassing... yet.</div>';

    }


    if (
        state.achievements.fame.length === 0
    ) {

        fameList.innerHTML =
            '<div class="achievement-entry">The legend remains undefeated.</div>';

    }


    state.achievements.shame.forEach(a => {

        const entry =
            document.createElement("div");


        entry.className =
            "achievement-entry";


        entry.textContent =
            "💀 " +
            a.title +
            " — " +
            a.description;


        shameList.appendChild(entry);

    });


    state.achievements.fame.forEach(a => {

        const entry =
            document.createElement("div");


        entry.className =
            "achievement-entry";


        entry.textContent =
            "👑 " +
            a.title +
            " — " +
            a.description;


        fameList.appendChild(entry);

    });

}


/* =========================================================
   45. ACHIEVEMENT MODAL
========================================================= */

achievementButton.addEventListener(
    "click",
    () => {

        renderAchievements();

        achievementModal.classList.remove("hidden");

    }
);


closeAchievements.addEventListener(
    "click",
    () => {

        achievementModal.classList.add("hidden");

    }
);


achievementModal.addEventListener(
    "click",
    event => {

        if (
            event.target === achievementModal
        ) {

            achievementModal.classList.add("hidden");

        }

    }
);


/* =========================================================
   46. REPLAY SYSTEM
========================================================= */

replayButton.addEventListener(
    "click",
    restartGame
);


function restartGame() {

    state.defeated = false;

    state.running = true;


    state.objects = [];

    state.particles = [];


    state.sequence = [];


    player.x = CONFIG.playerCenter;

    player.mode = "idle";

    player.faintTime = 0;

    player.faintRotation = 0;

    resetReaction();


    faintOverlay.classList.remove("show");


    moodLabel.textContent =
        "UNBOTHERED";


    say("Round two. Try harder.");

}


/* =========================================================
   47. BACKGROUND AND CHARACTER RENDERING
========================================================= */

function render() {

    ctx.clearRect(
        0,
        0,
        WIDTH,
        HEIGHT
    );


    drawBackground();


    drawParticles();


    drawProjectiles();


    drawCharacter();


    /* VIGNETTE */

    const gradient =
        ctx.createRadialGradient(
            WIDTH / 2,
            HEIGHT / 2,
            HEIGHT * 0.2,
            WIDTH / 2,
            HEIGHT / 2,
            WIDTH * 0.8
        );


    gradient.addColorStop(
        0,
        "transparent"
    );


    gradient.addColorStop(
        1,
        "#05061466"
    );


    ctx.fillStyle = gradient;


    ctx.fillRect(
        0,
        0,
        WIDTH,
        HEIGHT
    );

}


/* =========================================================
   48. MAIN UPDATE
========================================================= */

function update(dt) {

    gameTime += dt;


    updateCharacter(dt);


    updateProjectiles(dt);


    updateParticles(dt);

}


/* =========================================================
   49. MAIN GAME LOOP
========================================================= */

function gameLoop(timestamp) {

    if (!state.running) return;


    const dt = Math.min(
        (timestamp - lastFrame) / 1000 || 0,
        0.033
    );


    lastFrame = timestamp;


    update(dt);


    render();


    animationFrame =
        requestAnimationFrame(gameLoop);

}


/* =========================================================
   50. INITIALIZATION
========================================================= */

function initializeGame() {

    resizeCanvas();


    loadAchievements();


    renderAchievements();


    if (state.candyUnlocked) {

        candyPanel.classList.remove("hidden");

    }


    player.x =
        CONFIG.playerCenter;


    player.ground =
        CONFIG.playerGround;


    player.mode =
        "idle";


    moodLabel.textContent =
        "UNBOTHERED";


    say("Let's see what you've got.");


    lastFrame =
        performance.now();


    requestAnimationFrame(gameLoop);

}


/* =========================================================
   51. START GAME
========================================================= */

initializeGame();


})();
