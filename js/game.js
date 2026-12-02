const intro = document.querySelector("#intro");
const levelSelect = document.querySelector("#level-select");
const gameScreen = document.querySelector("#game-screen");
const startButton = document.querySelector("#start-button");
const titleBackButton = document.querySelector("#back-button");
const gameplayBackButton = document.querySelector("#gameplay-back");
const levelCards = [...document.querySelectorAll(".level-card")];
const gameTitle = document.querySelector("#gameplay-title");
const gameLevelLabel = document.querySelector("#game-level-label");
const gameHudDetail = document.querySelector("#game-hud-detail");
const gameHudStatus = document.querySelector("#game-hud-status");
const thermalPuzzle = document.querySelector("#thermal-puzzle");
const ballastPuzzle = document.querySelector("#ballast-puzzle");
const thermalStatus = document.querySelector("#thermal-status");
const ballastStatus = document.querySelector("#ballast-status");
const thermalNodes = {
  a: { value: 0, label: document.querySelector("#node-a-temperature") },
  b: { value: 0, label: document.querySelector("#node-b-temperature") },
};
const strips = {
  one: {
    angle: 0,
    target: 30,
    element: document.querySelector("#thermal-strip-one"),
    angleLabel: document.querySelector("#strip-one-angle"),
    latch: document.querySelector('[data-latch="one"]'),
    locked: false,
  },
  two: {
    angle: 0,
    target: -30,
    element: document.querySelector("#thermal-strip-two"),
    angleLabel: document.querySelector("#strip-two-angle"),
    latch: document.querySelector('[data-latch="two"]'),
    locked: false,
  },
};
const ballast = {
  depth: 6000,
  crushDepth: 7400,
  hull: 100,
  cycles: 0,
  phase: "hot",
  phaseStartedAt: 0,
  animationFrame: null,
};
const ballastGauge = {
  minimum: 5600,
  maximum: 7600,
  lockMinimum: 6400,
  lockMaximum: 6800,
};

let activeLevel = null;
let thermalComplete = false;
let ballastComplete = false;

function stopBallastCycle() {
  if (ballast.animationFrame !== null) {
    window.cancelAnimationFrame(ballast.animationFrame);
    ballast.animationFrame = null;
  }
}

function showLevelSelect() {
  stopBallastCycle();
  intro.hidden = true;
  gameScreen.hidden = true;
  thermalPuzzle.hidden = true;
  ballastPuzzle.hidden = true;
  levelSelect.hidden = false;
  (activeLevel?.card ?? levelCards[0]).focus();
}

function launchLevel(card) {
  const levelNumber = Number(card.dataset.level);
  if (levelNumber !== 1 && levelNumber !== 2) return;

  stopBallastCycle();
  activeLevel = { number: levelNumber, card };
  thermalComplete = false;
  ballastComplete = false;
  levelCards.forEach((levelCard) => {
    levelCard.setAttribute("aria-pressed", String(levelCard === card));
  });

  gameTitle.textContent = levelNumber === 1 ? "THE TWILIGHT SHELF" : "THE ABYSSAL TRENCH";
  gameLevelLabel.textContent = `LEVEL ${String(levelNumber).padStart(2, "0")}`;
  thermalPuzzle.hidden = levelNumber !== 1;
  ballastPuzzle.hidden = levelNumber !== 2;
  gameScreen.hidden = false;

  if (levelNumber === 1) {
    resetThermalPuzzle();
  } else {
    resetBallastPuzzle();
  }
  gameplayBackButton.focus();
}

function resetThermalPuzzle() {
  for (const node of Object.values(thermalNodes)) {
    node.value = 0;
  }

  for (const strip of Object.values(strips)) {
    strip.angle = 0;
    strip.locked = false;
  }
  thermalStatus.textContent = "Circuit unpowered. Warm node A and cool node B to begin.";
  updateThermalPuzzle();
}

function nodeSettingsAreCorrect() {
  return thermalNodes.a.value === 1 && thermalNodes.b.value === -1;
}

function stripIsAligned(strip) {
  return strip.angle === strip.target;
}

function updateThermalPuzzle() {
  for (const node of Object.values(thermalNodes)) {
    const temperature = node.value === 1 ? "HOT" : node.value === -1 ? "COLD" : "NEUTRAL";
    node.label.textContent = temperature;
    node.label.dataset.temperature = temperature.toLowerCase();
  }

  for (const strip of Object.values(strips)) {
    strip.element.style.setProperty("--bend", `${strip.angle}deg`);
    strip.angleLabel.textContent = `BEND ${strip.angle}°`;
    strip.latch.setAttribute("aria-pressed", String(strip.locked));
    strip.latch.textContent = strip.locked ? "LATCH CLOSED" : "LATCH OPEN";
  }

  const latchedCount = Object.values(strips).filter((strip) => strip.locked).length;
  const temperatureA = thermalNodes.a.value === 1 ? "HOT" : thermalNodes.a.value === -1 ? "COLD" : "NEUTRAL";
  const temperatureB = thermalNodes.b.value === 1 ? "HOT" : thermalNodes.b.value === -1 ? "COLD" : "NEUTRAL";
  gameHudDetail.textContent = `NODES ${temperatureA} / ${temperatureB}`;
  gameHudStatus.textContent = thermalComplete ? "CIRCUIT ONLINE" : `${latchedCount} / 2 LATCHES`;
}

function updateThermalStatus() {
  if (Object.values(strips).every((strip) => strip.locked)) {
    thermalComplete = true;
    thermalStatus.textContent = "CIRCUIT ONLINE — both thermal strips are latched. Level complete.";
    updateThermalPuzzle();
    return;
  }
  thermalStatus.textContent = nodeSettingsAreCorrect()
    ? "Thermal differential is stable. Bend strip 01 to +30° and strip 02 to −30°, then latch both."
    : "Set node A to HOT and node B to COLD to create the required thermal differential.";
  updateThermalPuzzle();
}

function resetBallastPuzzle() {
  ballast.depth = 6000;
  ballast.crushDepth = 7400;
  ballast.hull = 100;
  ballast.cycles = 0;
  ballast.phase = "hot";
  ballast.phaseStartedAt = 0;
  ballastComplete = false;
  setBallastStatus("Reach 6,600–6,800 m during the HOT opening, then lock the chamber.");
  renderBallast();
}

function setBallastStatus(message, outcome = "neutral") {
  ballastStatus.textContent = message;
  ballastStatus.dataset.outcome = outcome;
}

function renderBallast() {
  const depthPosition = depthToGaugePercent(ballast.depth);
  const crushPosition = depthToGaugePercent(ballast.crushDepth);

  gameHudDetail.textContent = `CHAMBER ${ballast.depth.toLocaleString()} M`;
  gameHudStatus.textContent = `HULL ${ballast.hull}%`;
  document.querySelector("#ballast-temperature").textContent =
    ballast.phase === "hot" ? "HOT · OPENING" : "COLD · COMPRESSING";
  document.querySelector("#crush-depth").textContent = `${ballast.crushDepth.toLocaleString()} M`;
  document.querySelector("#cycle-count").textContent = `${ballast.cycles} / 2`;
  document.querySelector("#chamber-depth-label").textContent = `${ballast.depth.toLocaleString()} M`;
  document.querySelector("#chamber-marker").style.setProperty(
    "--depth-position",
    `${Math.min(100, Math.max(0, depthPosition))}%`,
  );
  document.querySelector("#crush-band").style.setProperty(
    "--crush-position",
    `${Math.min(100, Math.max(0, crushPosition))}%`,
  );
  ballastPuzzle.classList.toggle("ballast-puzzle--cold", ballast.phase === "cold");
  document.querySelector("#ballast-flood").disabled = ballastComplete;
  document.querySelector("#ballast-vent").disabled = ballastComplete;
  document.querySelector("#chamber-lock").disabled = ballastComplete;
}

function depthToGaugePercent(depth) {
  const range = ballastGauge.maximum - ballastGauge.minimum;
  return ((depth - ballastGauge.minimum) / range) * 100;
}

function moveBallast(direction) {
  if (ballastComplete) return;
  ballast.depth = Math.min(7400, Math.max(5600, ballast.depth + direction * 200));
  renderBallast();

  if (ballast.phase === "hot") {
    setBallastStatus(ballast.depth > 6800
      ? "Too deep for the chamber lock. Vent ballast back to 6,600–6,800 m."
      : ballast.depth < 6400
        ? "Flood ballast to reach the 6,600–6,800 m lock window."
        : "Lock window reached. Engage the chamber before the temperature cycle.");
  } else {
    setBallastStatus(ballast.depth < ballast.crushDepth - 250
      ? "Safe depth. Hold above the moving crush line until compression ends."
      : "WARNING — chamber is close to the moving crush line. Vent ballast now.");
  }
}

function startColdCompression() {
  ballast.phase = "cold";
  ballast.phaseStartedAt = performance.now();
  ballast.crushDepth = 7400;
  setBallastStatus("COLD COMPRESSION — vent ballast as the crush gradient descends.");
  renderBallast();
  ballast.animationFrame = window.requestAnimationFrame(updateColdCompression);
}

function finishBallastCycle(successMessage) {
  stopBallastCycle();
  ballast.cycles += 1;
  if (ballast.cycles === 2) {
    ballastComplete = true;
    setBallastStatus(`${successMessage} Both temperature cycles survived. Level complete.`, "success");
  } else {
    setBallastStatus(`${successMessage} Flood ballast back to 6,600–6,800 m for the next cycle.`, "success");
  }
  ballast.phase = "hot";
  ballast.crushDepth = 7400;
  renderBallast();
}

function failBallastCycle(message) {
  stopBallastCycle();
  ballast.hull = Math.max(0, ballast.hull - 25);
  ballast.phase = "hot";
  ballast.crushDepth = 7400;
  setBallastStatus(`${message} Chamber depth is preserved. Adjust ballast and retry.`, "failure");
  renderBallast();
}

function updateColdCompression() {
  const cycleDuration = 8000;
  const elapsed = performance.now() - ballast.phaseStartedAt;
  const progress = Math.min(1, elapsed / cycleDuration);
  ballast.crushDepth = Math.round(7400 - progress * 1300);

  renderBallast();
  const gauge = document.querySelector("#ballast-gauge");
  const chamberMarker = document.querySelector("#chamber-marker");
  const gaugeHeight = gauge.clientHeight;
  const chamberPosition = (depthToGaugePercent(ballast.depth) / 100) * gaugeHeight;
  const crushPosition = (depthToGaugePercent(ballast.crushDepth) / 100) * gaugeHeight;
  const contactDistance = chamberMarker.offsetHeight / 2 + 1;
  const crushTouchesChamber = crushPosition <= chamberPosition + contactDistance;

  if (crushTouchesChamber) {
    if (ballast.depth >= ballastGauge.lockMinimum && ballast.depth <= ballastGauge.lockMaximum) {
      finishBallastCycle(`SUCCESS — thruster latched at ${ballast.depth.toLocaleString()} m as the crush line reached the chamber.`);
    } else {
      failBallastCycle(
        `FAILURE — thruster reached the chamber outside the ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m lock range at ${ballast.depth.toLocaleString()} m.`,
      );
    }
    return;
  }

  if (progress === 1) {
    if (ballast.depth < ballast.crushDepth - 250) {
      finishBallastCycle("SUCCESS — chamber cleared the full compression cycle.");
    } else {
      failBallastCycle("FAILURE — the chamber did not clear the crush zone with enough safety margin.");
    }
    return;
  }

  ballast.animationFrame = window.requestAnimationFrame(updateColdCompression);
}

startButton.addEventListener("click", () => {
  intro.hidden = true;
  levelSelect.hidden = false;
  levelCards[0].focus();
});

titleBackButton.addEventListener("click", () => {
  levelSelect.hidden = true;
  intro.hidden = false;
  startButton.focus();
});

gameplayBackButton.addEventListener("click", showLevelSelect);

levelCards.forEach((card) => {
  card.addEventListener("click", () => launchLevel(card));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      launchLevel(card);
    }
  });
});

document.querySelectorAll("[data-thermal-node]").forEach((button) => {
  button.addEventListener("click", () => {
    if (thermalComplete) return;
    const node = thermalNodes[button.dataset.thermalNode];
    node.value = node.value === 0 ? 1 : node.value === 1 ? -1 : 0;
    updateThermalStatus();
  });
});

document.querySelectorAll("[data-bend]").forEach((button) => {
  button.addEventListener("click", () => {
    if (thermalComplete) return;
    const strip = strips[button.dataset.bend];
    strip.angle = Math.min(60, Math.max(-60, strip.angle + Number(button.dataset.step) * 15));
    if (strip.locked && !stripIsAligned(strip)) strip.locked = false;
    updateThermalStatus();
  });
});

document.querySelectorAll("[data-latch]").forEach((button) => {
  button.addEventListener("click", () => {
    if (thermalComplete) return;
    const strip = strips[button.dataset.latch];
    if (strip.locked) {
      strip.locked = false;
      updateThermalStatus();
      return;
    }
    if (!nodeSettingsAreCorrect() || !stripIsAligned(strip)) {
      thermalStatus.textContent = "Latch denied. Match the hot/cold nodes and align this strip with its marked terminal.";
      return;
    }
    strip.locked = true;
    updateThermalStatus();
  });
});

document.querySelector("#ballast-flood").addEventListener("click", () => moveBallast(1));
document.querySelector("#ballast-vent").addEventListener("click", () => moveBallast(-1));
document.querySelector("#chamber-lock").addEventListener("click", () => {
  if (ballastComplete) return;
  if (ballast.phase !== "hot") {
    setBallastStatus("The chamber is already cycling. Vent ballast until the compression ends.");
    return;
  }
  if (ballast.depth < 6400 || ballast.depth > 6800) {
    setBallastStatus("Lock denied. Flood ballast to the 6,600–6,800 m window first.", "failure");
    return;
  }
  startColdCompression();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !gameScreen.hidden) showLevelSelect();
});
