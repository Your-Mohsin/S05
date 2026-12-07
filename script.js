(() => {
  const toast = document.getElementById("toast");
  const hint = document.getElementById("inventory-hint");
  const buttons = [...document.querySelectorAll(".item")];

  const labels = {
    camera: "CAMERA", axe: "AXE", notebook: "NOTEBOOK",
    drum: "DRUM", yoyo: "YOYO", tomato: "TOMATO"
  };

  let selectedItem = null;
  let sceneRef = null;

  function showToast(message) {
    toast.textContent = message;
    toast.style.opacity = "1";
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.style.opacity = ".25", 1900);
  }

  buttons.forEach(button => {
    button.addEventListener("click", () => {
      selectedItem = button.dataset.item;
      buttons.forEach(b => b.classList.toggle("selected", b === button));
      hint.textContent = `${labels[selectedItem]} selected`;
      showToast(`${labels[selectedItem]} ready. Tap the arena!`);
    });
  });

  class UnbeatableScene extends Phaser.Scene {
    constructor() {
      super("UnbeatableScene");
      this.projectiles = [];
      this.elapsed = 0;
      this.dodgeCooldown = 0;
      this.faintTimer = 0;
      this.thrownSet = new Set();
      this.candyUnlocked = false;
    }

    create() {
      sceneRef = this;
      this.bg = this.add.graphics();
      this.actor = this.add.graphics();
      this.projectileLayer = this.add.graphics();
      this.fx = this.add.graphics();

      this.player = {
        x: this.scale.width * .5,
        y: this.scale.height * .63,
        vx: 0, vy: 0, targetX: this.scale.width * .5,
        targetY: this.scale.height * .63,
        facing: 1, pose: "idle", blink: 0
      };

      this.drawBackground();
      this.scale.on("resize", size => {
        this.drawBackground();
        this.player.y = Math.min(size.height * .68, size.height - 90);
        this.player.x = Phaser.Math.Clamp(this.player.x, 45, size.width - 45);
      });

      this.input.on("pointerdown", pointer => {
        if (!selectedItem) {
          showToast("Choose an object from your inventory first.");
          return;
        }
        this.throwObject(selectedItem, pointer.x, pointer.y);
      });

      this.events.on("shutdown", () => { sceneRef = null; });
      showToast("He never gets hit. Or does he?");
    }

    drawBackground() {
      const w = this.scale.width, h = this.scale.height;
      this.bg.clear();
      // Layered night-sky arena.
      this.bg.fillGradientStyle(0x101830, 0x231c45, 0x080d1b, 0x0c1122, 1);
      this.bg.fillRect(0, 0, w, h);
      // Soft distant lights.
      for (let i = 0; i < 9; i++) {
        const x = (i + .5) * w / 9;
        const y = h * (.17 + (i % 3) * .055);
        this.bg.fillStyle(115 + (i % 2) * 35, .08);
        this.bg.fillCircle(x, y, 24 + (i % 3) * 8);
        this.bg.fillStyle(190, .45);
        this.bg.fillCircle(x, y, 1.2);
      }
      // Distant skyline silhouettes.
      this.bg.fillStyle(10, .42);
      for (let i = 0; i < 11; i++) {
        const bw = w / 13;
        const bh = h * (.12 + ((i * 7) % 5) * .025);
        this.bg.fillRect(i * w / 10.5 - 5, h * .59 - bh, bw, bh);
      }
      // Arena glow and floor.
      this.bg.fillStyle(74, .13);
      this.bg.fillEllipse(w * .5, h * .76, w * .9, h * .25);
      this.bg.fillGradientStyle(0x222d47, 0x111a2b, 0x222d47, 0x111a2b, 1);
      this.bg.fillRect(0, h * .77, w, h * .23);
      this.bg.lineStyle(1, 132, .18);
      this.bg.lineBetween(0, h * .77, w, h * .77);
      // Perspective floor lines.
      this.bg.lineStyle(1, 130, .08);
      for (let i = -3; i <= 3; i++) {
        this.bg.lineBetween(w * .5, h * .77, w * .5 + i * w * .24, h);
      }
      for (let i = 0; i < 4; i++) {
        const y = h * (.82 + i * .045);
        this.bg.lineBetween(0, y, w, y);
      }
      // Side pillars / arena framing.
      this.bg.fillStyle(105, .12);
      this.bg.fillRect(0, h * .25, 5, h * .52);
      this.bg.fillRect(w - 5, h * .25, 5, h * .52);
    }

    throwObject(kind, targetX, targetY) {
      const w = this.scale.width, h = this.scale.height;
      const startX = w * .5;
      const startY = h * .92;
      const tx = Phaser.Math.Clamp(targetX, 12, w - 12);
      const ty = Phaser.Math.Clamp(targetY, h * .12, h * .82);
      const isCandy = kind === "candy";
      const speed = isCandy ? 560 : 470;
      const dx = tx - startX, dy = ty - startY;
      const length = Math.max(1, Math.hypot(dx, dy));
      this.projectiles.push({
        kind, x: startX, y: startY, vx: dx / length * speed, vy: dy / length * speed,
        rotation: 0, radius: isCandy ? 13 : 15, alive: true, candy: isCandy
      });
      if (kind !== "tomato" && kind !== "candy") {
        this.thrownSet.add(kind);
        if (this.thrownSet.size === 5 && !this.candyUnlocked) {
          this.candyUnlocked = true;
          showToast("C-A-N-D-Y sequence complete… something unlocked.");
        } else {
          showToast(`${labels[kind]} thrown. He dodged it.`);
        }
      } else if (kind === "tomato") {
        showToast("Tomato incoming. Easy dodge.");
      } else {
        showToast("CANDY! His one weakness!");
      }
      selectedItem = null;
      buttons.forEach(b => b.classList.remove("selected"));
      hint.textContent = "Choose an object";
    }

    update(_, delta) {
      const dt = Math.min(delta / 1000, .033);
      this.elapsed += dt;
      this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
      this.faintTimer = Math.max(0, this.faintTimer - dt);

      this.updatePlayer(dt);
      this.updateProjectiles(dt);
      this.drawPlayer();
      this.drawProjectiles();
    }

    updatePlayer(dt) {
      const p = this.player, w = this.scale.width, h = this.scale.height;
      if (this.faintTimer > 0) {
        p.pose = "faint";
        p.vx *= .88;
        p.vy = 0;
        return;
      }

      let danger = null;
      for (const obj of this.projectiles) {
        if (!obj.alive || obj.candy) continue;
        const near = Math.hypot(obj.x - p.x, obj.y - (p.y - 25));
        if (near < 145 && obj.y < p.y + 50) { danger = obj; break; }
      }

      if (danger && this.dodgeCooldown <= 0) {
        const direction = (danger.x < p.x) ? 1 : -1;
        p.targetX = Phaser.Math.Clamp(p.x + direction * (95 + Math.random() * 55), 38, w - 38);
        p.targetY = Phaser.Math.Clamp(p.y + (Math.random() > .5 ? -20 : 12), h * .43, h * .73);
        p.pose = Math.random() > .5 ? "lean" : "dash";
        this.dodgeCooldown = .28;
      } else if (!danger && Math.abs(p.x - p.targetX) < 12 && Math.abs(p.y - p.targetY) < 10) {
        // Natural idle drift: he never stands perfectly still.
        if (Math.random() < dt * .55) {
          p.targetX = Phaser.Math.Clamp(w * (.28 + Math.random() * .44), 40, w - 40);
          p.targetY = h * (.60 + Math.random() * .06);
        }
        p.pose = "idle";
      }

      const dx = p.targetX - p.x, dy = p.targetY - p.y;
      const desiredVx = Phaser.Math.Clamp(dx * 7.5, -430, 430);
      const desiredVy = Phaser.Math.Clamp(dy * 6.5, -250, 250);
      const response = Math.min(1, dt * 11);
      p.vx += (desiredVx - p.vx) * response;
      p.vy += (desiredVy - p.vy) * response;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = Phaser.Math.Clamp(p.x, 35, w - 35);
      p.y = Phaser.Math.Clamp(p.y, h * .48, h * .73);
      if (Math.abs(p.vx) > 35) p.facing = Math.sign(p.vx);
    }

    updateProjectiles(dt) {
      const p = this.player;
      for (const obj of this.projectiles) {
        if (!obj.alive) continue;
        obj.x += obj.vx * dt;
        obj.y += obj.vy * dt;
        obj.rotation += dt * 7;
        const hitDistance = Math.hypot(obj.x - p.x, obj.y - (p.y - 24));
        if (obj.candy && hitDistance < 29 && this.faintTimer <= 0) {
          obj.alive = false;
          this.faintTimer = 3.2;
          p.pose = "faint";
          p.targetX = p.x;
          showToast("DIRECT HIT! THE UNBEATABLE ONE HAS FAINTED!");
        } else if (!obj.candy && hitDistance < 34) {
          // All ordinary objects pass through harmlessly: the stickman dodges them.
          obj.alive = false;
          showToast("Too slow. He dodged it.");
        }
        if (obj.x < -45 || obj.x > this.scale.width + 45 || obj.y < -60 || obj.y > this.scale.height + 50) {
          obj.alive = false;
        }
      }
      this.projectiles = this.projectiles.filter(o => o.alive);
    }

    drawPlayer() {
      const p = this.player, g = this.actor, t = this.elapsed;
      g.clear();
      const faint = this.faintTimer > 0;
      const bob = faint ? 0 : Math.sin(t * 8) * 2.2;
      const lean = p.pose === "lean" ? -.42 : p.pose === "dash" ? .32 : 0;
      const x = p.x, y = p.y + bob;
      g.fillStyle(0x000000, .24);
      g.fillEllipse(x, y + 5, faint ? 83 : 48, 13);
      g.lineStyle(5, 0xe9efff, 1);
      g.fillStyle(0xe9efff, 1);
      if (faint) {
        // Dramatic sideways faint pose.
        g.lineBetween(x - 31, y - 8, x + 22, y - 8);
        g.strokeCircle(x + 30, y - 8, 10);
        g.lineBetween(x - 12, y - 8, x - 27, y + 4);
        g.lineBetween(x + 3, y - 8, x + 17, y + 3);
        g.lineBetween(x - 19, y - 8, x - 34, y - 18);
        g.lineBetween(x + 13, y - 8, x + 28, y - 20);
        g.lineStyle(2, 0xffdf83, .9);
        for (let i = 0; i < 3; i++) {
          const a = t * 2 + i * Math.PI * 2 / 3;
          g.strokeCircle(x + 28 + Math.cos(a) * 17, y - 28 + Math.sin(a) * 7, 2.5);
        }
        return;
      }
      const headX = x + lean * 9, headY = y - 59;
      g.fillCircle(headX, headY, 10);
      const shoulderX = x + lean * 15, shoulderY = y - 43;
      const hipX = x - lean * 8, hipY = y - 17;
      g.lineBetween(shoulderX, shoulderY, hipX, hipY);
      const swing = Math.sin(t * 12) * (Math.abs(p.vx) > 45 ? 11 : 3);
      // Arms move independently for a more flexible silhouette.
      g.lineBetween(shoulderX, shoulderY + 2, shoulderX - 17 - swing * .45, shoulderY + 17 + Math.abs(swing) * .25);
      g.lineBetween(shoulderX, shoulderY + 2, shoulderX + 17 + swing * .45, shoulderY + 15 - Math.abs(swing) * .2);
      // Legs: quick alternating stride.
      g.lineBetween(hipX, hipY, hipX - 11 + swing, y + 2);
      g.lineBetween(hipX, hipY, hipX + 11 - swing, y + 2);
      // Face detail.
      g.fillStyle(0x0a1020, 1);
      g.fillCircle(headX + 3, headY - 1, 1.4);
    }

    drawProjectiles() {
      const g = this.projectileLayer;
      g.clear();
      for (const obj of this.projectiles) {
        const x = obj.x, y = obj.y;
        if (obj.candy) {
          g.fillStyle(0xff5b9c, 1); g.fillCircle(x, y, 12);
          g.fillStyle(0xffffff, .9); g.fillCircle(x - 3, y - 4, 3);
          g.lineStyle(3, 0xffd8e8, 1);
          g.lineBetween(x - 17, y - 9, x - 11, y - 5);
          g.lineBetween(x + 11, y + 5, x + 17, y + 9);
        } else {
          const colors = { camera:0x657da8, axe:0xb8c2d8, notebook:0x8d73cf, drum:0xd58c56, yoyo:0x64c7bd, tomato:0xe94c55 };
          g.fillStyle(colors[obj.kind] || 0xffffff, 1);
          if (obj.kind === "tomato") {
            g.fillCircle(x, y, 13);
            g.fillStyle(0x67b66d, 1); g.fillTriangle(x - 3, y - 11, x, y - 17, x + 4, y - 10);
          } else if (obj.kind === "axe") {
            g.fillTriangle(x - 14, y, x + 8, y - 10, x + 13, y + 2);
            g.fillRect(x - 3, y - 2, 5, 19);
          } else if (obj.kind === "notebook") {
            g.fillRoundedRect(x - 10, y - 13, 20, 26, 3);
            g.lineStyle(2, 0xe9e0ff, 1); g.lineBetween(x - 5, y - 8, x - 5, y + 9);
          } else if (obj.kind === "drum") {
            g.fillRoundedRect(x - 13, y - 9, 26, 18, 5);
            g.lineStyle(2, 0xffe0b8, 1); g.strokeRect(x - 13, y - 9, 26, 18);
          } else if (obj.kind === "yoyo") {
            g.fillCircle(x, y, 12);
            g.lineStyle(2, 0xd8ffff, 1); g.strokeCircle(x, y, 5);
          } else {
            g.fillRoundedRect(x - 12, y - 9, 24, 18, 4);
            g.fillStyle(0x26334d, 1); g.fillCircle(x, y, 5);
          }
        }
      }
    }
  }

  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "game-container",
    backgroundColor: "#111a2b",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 390,
      height: 640
    },
    render: { antialias: true, pixelArt: false, roundPixels: false },
    scene: [UnbeatableScene]
  });

  // Candy is deliberately not one of the six normal inventory slots.
  // This prototype unlocks it after the five C-A-N-D-Y objects have each been thrown once.
  // Later we can connect the final unlock to the exact secret-sequence interaction.
  window.addEventListener("keydown", event => {
    if (event.key.toLowerCase() === "c" && sceneRef && sceneRef.candyUnlocked) {
      sceneRef.throwObject("candy", sceneRef.player.x, sceneRef.player.y - 20);
    }
  });
})(); 
