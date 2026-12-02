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
const ambientIndicator = document.querySelector("#ambient-indicator");
const ambientTemperatureLabel = document.querySelector("#ambient-temperature");
const bimetallicRig = document.querySelector(".bimetallic-rig");
const thermalPuzzle = document.querySelector("#thermal-puzzle");
const ballastPuzzle = document.querySelector("#ballast-puzzle");
const thermalStatus = document.querySelector("#thermal-status");
const rigFeedback = document.querySelector("#rig-feedback");
const stripStateLabels = {
  one: document.querySelector("#strip-one-state"),
  two: document.querySelector("#strip-two-state"),
};
const ballastStatus = document.querySelector("#ballast-status");
const thrusterFireButton = document.querySelector("#thruster-fire");
const thrusterWindowLabel = document.querySelector("#thruster-window-label");
const thrusterCountdown = document.querySelector("#thruster-countdown");
const thrusterWindowTrack = document.querySelector(".thruster-timing__track");
const thrusterWindowMeter = document.querySelector("#thruster-window-meter");
const thermalNodes = {
  a: { value: 0, label: document.querySelector("#node-a-temperature") },
  b: { value: 0, label: document.querySelector("#node-b-temperature") },
};
const ambient = {
  phase: "hot",
  timer: null,
  interval: 4500,
  strain: 8,
};
const rigTemperatureNames = new Map([[-1, "COLD"], [0, "NEUTRAL"], [1, "HOT"]]);
const rigTemperatureCelsius = new Map([[-1, 0], [0, 50], [1, 100]]);
const strips = {
  one: {
    angle: 0,
    target: 30,
    node: "a",
    temperatureThreshold: 100,
    temperatureCondition: "at-least",
    element: document.querySelector("#thermal-strip-one"),
    angleLabel: document.querySelector("#strip-one-angle"),
    latch: document.querySelector('[data-latch="one"]'),
    latchControl: document.querySelector('[data-latch="one"]').closest(".strip-control"),
    locked: false,
    latchState: "open",
    latchFeedbackTimer: null,
  },
  two: {
    angle: 0,
    target: -30,
    node: "b",
    temperatureThreshold: 0,
    temperatureCondition: "at-most",
    element: document.querySelector("#thermal-strip-two"),
    angleLabel: document.querySelector("#strip-two-angle"),
    latch: document.querySelector('[data-latch="two"]'),
    latchControl: document.querySelector('[data-latch="two"]').closest(".strip-control"),
    locked: false,
    latchState: "open",
    latchFeedbackTimer: null,
  },
};
const ballast = {
  depth: 6000,
  crushDepth: 7400,
  hull: 100,
  cycles: 0,
  phase: "hot",
  depthMotion: "steady",
  pressureState: "nominal",
  phaseStartedAt: 0,
  animationFrame: null,
  hotTimer: null,
  chamberLocked: false,
  thrusterWindowOpen: false,
};
const ballastGauge = {
  minimum: 5600,
  maximum: 7600,
  lockMinimum: 6400,
  lockMaximum: 6800,
  thrusterWindowStart: 650,
  thrusterWindowEnd: 100,
};
const ballastCycleTiming = {
  hotDuration: 8000,
  coldDuration: 8000,
};

let activeLevel = null;
let thermalComplete = false;
let ballastComplete = false;

function stopBallastCycle() {
  if (ballast.animationFrame !== null) {
    window.cancelAnimationFrame(ballast.animationFrame);
    ballast.animationFrame = null;
  }
  if (ballast.hotTimer !== null) {
    window.clearTimeout(ballast.hotTimer);
    ballast.hotTimer = null;
  }
}

function stopAmbientCycle() {
  if (ambient.timer !== null) {
    window.clearInterval(ambient.timer);
    ambient.timer = null;
  }
}

function setAmbientPhase(phase) {
  const phaseChanged = ambient.phase !== phase;
  ambient.phase = phase;
  const isHot = phase === "hot";
  ambientIndicator.dataset.temperature = phase;
  ambientTemperatureLabel.textContent = isHot ? "HOT · EXPANDING" : "COLD · CONTRACTING";
  gameScreen.dataset.ambient = phase;
  if (phaseChanged) updateThermalPuzzle();
}

function startAmbientCycle() {
  stopAmbientCycle();
  setAmbientPhase("hot");
  ambient.timer = window.setInterval(() => {
    setAmbientPhase(ambient.phase === "hot" ? "cold" : "hot");
  }, ambient.interval);
}

function showLevelSelect() {
  stopBallastCycle();
  stopAmbientCycle();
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
  stopAmbientCycle();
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
  bimetallicRig.hidden = levelNumber !== 1;
  gameScreen.hidden = false;
  resetRig(levelNumber);

  if (levelNumber === 1) {
    resetThermalPuzzle();
    startAmbientCycle();
  } else {
    resetBallastPuzzle();
  }
  gameplayBackButton.focus();
}

function resetRig(levelNumber) {
  thermalNodes.a.value = levelNumber === 2 ? 1 : 0;
  thermalNodes.b.value = levelNumber === 2 ? -1 : 0;
  for (const strip of Object.values(strips)) {
    if (strip.latchFeedbackTimer !== null) {
      window.clearTimeout(strip.latchFeedbackTimer);
      strip.latchFeedbackTimer = null;
    }
    strip.angle = 0;
    strip.locked = false;
    strip.latchState = "open";
  }
  updateThermalPuzzle();
}

function resetThermalPuzzle() {
  for (const strip of Object.values(strips)) {
    strip.locked = false;
  }
  setThermalStatus("Circuit unpowered. Set Node A to 100°C / +30° and Node B to 0°C / −30° before latching.");
  updateThermalPuzzle();
}

function nodeSettingsAreCorrect() {
  return thermalNodes.a.value === 1 && thermalNodes.b.value === -1;
}

function stripIsAligned(strip) {
  return strip.angle === strip.target;
}

function stripMeetsTemperatureThreshold(strip) {
  const temperature = rigTemperatureCelsius.get(thermalNodes[strip.node].value);
  return strip.temperatureCondition === "at-least"
    ? temperature >= strip.temperatureThreshold
    : temperature <= strip.temperatureThreshold;
}

function stripReadinessFailure(strip) {
  const temperature = rigTemperatureCelsius.get(thermalNodes[strip.node].value);
  const angleText = `${strip.angle > 0 ? "+" : ""}${strip.angle}°`;
  const targetText = `${strip.target > 0 ? "+" : ""}${strip.target}°`;
  const stripNumber = strip === strips.one ? "1" : "2";
  const nodeName = strip.node.toUpperCase();
  const thresholdText = strip.temperatureCondition === "at-least"
    ? `at least ${strip.temperatureThreshold}°C`
    : `at most ${strip.temperatureThreshold}°C`;

  const failures = [];
  if (!stripIsAligned(strip)) failures.push(`angle ${angleText} instead of exactly ${targetText}`);
  if (!stripMeetsTemperatureThreshold(strip)) {
    failures.push(`Node ${nodeName} temperature ${temperature}°C instead of ${thresholdText}`);
  }
  return failures.length ? `Strip ${stripNumber} requires ${failures.join(" and ")}.` : "";
}

function showLatchState(strip, state, settleTo = null, duration = 0) {
  if (strip.latchFeedbackTimer !== null) {
    window.clearTimeout(strip.latchFeedbackTimer);
    strip.latchFeedbackTimer = null;
  }
  strip.latchState = state;
  if (settleTo !== null) {
    strip.latchFeedbackTimer = window.setTimeout(() => {
      strip.latchFeedbackTimer = null;
      strip.latchState = settleTo;
      updateThermalPuzzle();
    }, duration);
  }
}

function updateThermalPuzzle() {
  for (const node of Object.values(thermalNodes)) {
    const temperature = rigTemperatureNames.get(node.value);
    const temperatureCelsius = rigTemperatureCelsius.get(node.value);
    node.label.textContent = `${temperature} · ${temperatureCelsius}°C`;
    node.label.dataset.temperature = temperature.toLowerCase();
    const nodeElement = node.label.closest(".thermal-node");
    nodeElement.dataset.temperature = temperature.toLowerCase();
    nodeElement.style.setProperty("--temperature-fill", `${temperatureCelsius}%`);
  }

  for (const [stripKey, strip] of Object.entries(strips)) {
    const nodeTemperature = thermalNodes[strip.node].value;
    strip.angle = nodeTemperature * 30;
    strip.element.dataset.temperature = rigTemperatureNames.get(nodeTemperature).toLowerCase();
    strip.element.style.setProperty("--bend", `${strip.angle}deg`);
    const temperature = rigTemperatureCelsius.get(nodeTemperature);
    const angleText = `${strip.angle > 0 ? "+" : ""}${strip.angle}°`;
    strip.angleLabel.textContent = `STRIP ${strip === strips.one ? "01" : "02"} · ${angleText} · ${temperature}°C`;
    const isReady = stripIsAligned(strip) && stripMeetsTemperatureThreshold(strip);
    strip.element.dataset.state = strip.locked ? "latched" : isReady ? "ready" : "adjusting";
    stripStateLabels[stripKey].textContent = strip.locked
      ? "CIRCUIT LOCKED"
      : isReady
        ? "READY TO LATCH"
        : "ADJUST TO TARGET";
    stripStateLabels[stripKey].dataset.state = strip.element.dataset.state;
    strip.latch.setAttribute("aria-pressed", String(strip.locked));
    const latchState = strip.latchState === "success" || strip.latchState === "denied"
      ? strip.latchState
      : strip.locked ? "closed" : "open";
    strip.latch.dataset.state = latchState;
    strip.latchControl.dataset.latchState = latchState;
    strip.latch.textContent = latchState === "success"
      ? "SUCCESS"
      : latchState === "denied"
        ? "DENIED"
        : latchState === "closed"
          ? "SECURED"
          : "LATCH OPEN";
  }

  const latchedCount = Object.values(strips).filter((strip) => strip.locked).length;
  const temperatureA = rigTemperatureNames.get(thermalNodes.a.value);
  const temperatureB = rigTemperatureNames.get(thermalNodes.b.value);
  if (activeLevel?.number === 1) {
    gameHudDetail.textContent = `NODES ${temperatureA} / ${temperatureB}`;
    gameHudStatus.textContent = thermalComplete ? "CIRCUIT ONLINE" : `${latchedCount} / 2 LATCHES`;
    rigFeedback.textContent = `STRIP 01: +30° / ≥100°C · STRIP 02: −30° / ≤0°C. Node A and Node B remain independent; ambient ${ambient.phase.toUpperCase()} does not change strip angles.`;
  }
}

function setThermalStatus(message, outcome = "neutral") {
  thermalStatus.textContent = message;
  thermalStatus.dataset.outcome = outcome;
}

function updateThermalStatus(message = "", outcome = "neutral") {
  thermalComplete = Object.values(strips).every(
    (strip) => strip.locked && stripIsAligned(strip) && stripMeetsTemperatureThreshold(strip),
  );
  if (thermalComplete) {
    setThermalStatus("SUCCESS — both strips reached their target angle and temperature. Circuit online; Level complete.", "success");
    updateThermalPuzzle();
    return;
  }
  if (message) {
    setThermalStatus(message, outcome);
  } else {
    const strip = Object.values(strips).find((candidate) => !candidate.locked && stripReadinessFailure(candidate));
    setThermalStatus(strip
      ? `ALIGNMENT — ${stripReadinessFailure(strip)}`
      : "READY — both strips meet their independent angle and heat targets. Secure both latches to finish.", strip ? "neutral" : "success");
  }
  updateThermalPuzzle();
}

function resetBallastPuzzle() {
  ballast.depth = 6000;
  ballast.depthMotion = "steady";
  ballast.pressureState = "nominal";
  ballast.crushDepth = 7400;
  ballast.hull = 100;
  ballast.cycles = 0;
  ballast.phase = "hot";
  ballast.phaseStartedAt = 0;
  ballast.chamberLocked = false;
  ballast.thrusterWindowOpen = false;
  ballastComplete = false;
  startHotOpening(
    `Reach ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m and lock before HOT expansion ends.`,
  );
}

function setBallastStatus(message, outcome = "neutral") {
  ballastStatus.textContent = message;
  ballastStatus.dataset.outcome = outcome;
}

function renderBallast() {
  const depthPosition = depthToGaugePercent(ballast.depth);
  const crushPosition = depthToGaugePercent(ballast.crushDepth);
  const approachDepth = ballast.crushDepth - ballast.depth;
  ballast.thrusterWindowOpen = isThrusterWindowOpen(approachDepth);
  const previousPressureState = ballast.pressureState;
  const hullPressure = getHullPressure();
  ballast.pressureState = hullPressure.state;

  gameHudDetail.textContent = `CHAMBER ${ballast.depth.toLocaleString()} M`;
  gameHudStatus.textContent = `HULL ${ballast.hull}%`;
  gameHudStatus.dataset.integrity = ballast.hull <= 50 ? "critical" : ballast.hull <= 75 ? "strained" : "stable";
  const hullPressureElement = document.querySelector("#hull-pressure");
  hullPressureElement.dataset.state = hullPressure.state;
  document.querySelector("#hull-pressure-label").textContent = `${hullPressure.label} · ${hullPressure.percent}%`;
  document.querySelector("#hull-pressure-meter").style.width = `${hullPressure.percent}%`;
  const hullPressureMeter = hullPressureElement.querySelector('[role="meter"]');
  hullPressureMeter.setAttribute("aria-valuenow", String(hullPressure.percent));
  hullPressureMeter.setAttribute("aria-valuetext", `${hullPressure.label.toLowerCase()} hull pressure, ${hullPressure.percent}% load`);
  if (
    ballast.phase === "cold"
    && hullPressure.state !== previousPressureState
    && (hullPressure.state === "elevated" || hullPressure.state === "critical")
  ) {
    setBallastStatus(
      hullPressure.state === "critical"
        ? "WARNING — critical hull pressure. Vent ballast immediately."
        : "WARNING — hull pressure is elevated. Vent ballast to reduce structural load.",
      "failure",
    );
  }
  document.querySelector("#ballast-temperature").textContent = ballastComplete
    ? "CYCLE COMPLETE"
    : ballast.phase === "hot"
      ? "HOT · OPENING"
      : "COLD · COMPRESSING";
  setAmbientPhase(ballast.phase);
  document.querySelector("#crush-depth").textContent = `${ballast.crushDepth.toLocaleString()} M`;
  const activeCycle = Math.min(ballast.cycles + 1, 2);
  document.querySelector("#cycle-count").textContent = ballastComplete
    ? `${ballast.cycles} / 2 COMPLETE`
    : `${ballast.cycles} / 2 COMPLETE · RUN ${activeCycle} / 2`;
  const timingRange = ballastGauge.maximum - ballastGauge.minimum;
  const timingPercent = Math.min(100, Math.max(
    0,
    ((timingRange - approachDepth) / timingRange) * 100,
  ));
  const windowState = ballast.thrusterWindowOpen
    ? "open"
    : ballast.phase !== "cold"
      ? "offline"
      : approachDepth > ballastGauge.thrusterWindowStart
        ? "approaching"
        : "passed";
  thrusterWindowLabel.textContent = ballast.thrusterWindowOpen
    ? "OPEN · FIRE NOW"
    : windowState === "approaching"
      ? "APPROACHING"
      : windowState === "passed"
        ? "WINDOW PASSED"
        : "OFFLINE";
  thrusterCountdown.textContent = ballast.thrusterWindowOpen
    ? "WINDOW OPEN · FIRE NOW"
    : windowState === "approaching"
      ? "CRUSH LINE APPROACHING"
      : windowState === "passed"
        ? "WINDOW PASSED"
        : "WAIT FOR WINDOW";
  thrusterWindowTrack.dataset.state = windowState;
  thrusterWindowTrack.setAttribute("aria-valuenow", String(Math.round(timingPercent)));
  thrusterWindowTrack.setAttribute(
    "aria-valuetext",
    `${ballast.thrusterWindowOpen
      ? "Thruster window open"
      : windowState === "approaching"
        ? "Thruster window approaching"
        : windowState === "passed"
          ? "Thruster window passed"
          : "Waiting for thruster window"}; crush gap ${Math.max(0, approachDepth).toLocaleString()} m`,
  );
  thrusterWindowMeter.style.width = `${timingPercent}%`;
  document.querySelector("#chamber-depth-label").textContent = `${ballast.depth.toLocaleString()} M`;
  document.querySelector("#chamber-depth-current").textContent = `${ballast.depth.toLocaleString()} M`;
  document.querySelector("#chamber-depth-readout").dataset.motion = ballast.depthMotion;
  document.querySelector("#chamber-marker").dataset.motion = ballast.depthMotion;
  document.querySelector("#depth-motion-label").textContent = ballast.depthMotion === "descending"
    ? "DESCENDING · FLOODING"
    : ballast.depthMotion === "ascending"
      ? "ASCENDING · VENTING"
      : "HOLDING DEPTH";
  document.querySelector("#ballast-flood").dataset.actionState = ballast.depthMotion === "descending" ? "recent" : "idle";
  document.querySelector("#ballast-vent").dataset.actionState = ballast.depthMotion === "ascending" ? "recent" : "idle";
  document.querySelector("#chamber-marker").style.setProperty(
    "--depth-position",
    `${Math.min(100, Math.max(0, depthPosition))}%`,
  );
  document.querySelector("#crush-band").style.setProperty(
    "--crush-position",
    `${Math.min(100, Math.max(0, crushPosition))}%`,
  );
  const chamberInDangerZone = ballast.depth >= ballast.crushDepth;
  document.querySelector("#chamber-marker").dataset.zone = chamberInDangerZone ? "danger" : "safe";
  document.querySelector("#ballast-gauge").setAttribute(
    "aria-label",
    `Chamber depth graph. Chamber at ${ballast.depth.toLocaleString()} meters, ${chamberInDangerZone ? "in the danger zone" : "above the crush line"}. Crush line at ${ballast.crushDepth.toLocaleString()} meters.`,
  );
  ballastPuzzle.classList.toggle("ballast-puzzle--cold", ballast.phase === "cold");
  document.querySelector("#ballast-flood").disabled = ballastComplete;
  document.querySelector("#ballast-vent").disabled = ballastComplete;
  document.querySelector("#chamber-lock").disabled = ballastComplete || ballast.chamberLocked || ballast.phase === "cold";
  thrusterFireButton.disabled = ballastComplete || !ballast.thrusterWindowOpen;
}

function isThrusterWindowOpen(approachDepth) {
  return ballast.phase === "cold"
    && approachDepth <= ballastGauge.thrusterWindowStart
    && approachDepth > ballastGauge.thrusterWindowEnd;
}

function depthToGaugePercent(depth) {
  const range = ballastGauge.maximum - ballastGauge.minimum;
  return ((depth - ballastGauge.minimum) / range) * 100;
}

function getHullPressure() {
  const depthLoad = Math.min(100, Math.max(0, depthToGaugePercent(ballast.depth)));
  const crushGap = ballast.crushDepth - ballast.depth;
  const crushLoad = ballast.phase === "cold"
    ? Math.min(100, Math.max(
      0,
      ((ballastGauge.thrusterWindowStart - crushGap)
        / (ballastGauge.thrusterWindowStart - ballastGauge.thrusterWindowEnd)) * 100,
    ))
    : 0;
  const percent = Math.round(Math.max(depthLoad, crushLoad));
  const state = percent >= 85
    ? "critical"
    : percent >= 65
      ? "elevated"
      : percent >= 40
        ? "rising"
        : "nominal";
  const label = state === "critical"
    ? "CRITICAL"
    : state === "elevated"
      ? "ELEVATED"
      : state === "rising"
        ? "RISING"
        : "NOMINAL";
  return { percent, state, label };
}

function moveBallast(direction) {
  if (ballastComplete) return;
  if (!nodeSettingsAreCorrect()) {
    setBallastStatus("Ballast controls locked. Set Node A HOT and Node B COLD to engage both bimetallic chamber strips.", "failure");
    return;
  }
  const previousDepth = ballast.depth;
  ballast.depth = Math.min(7400, Math.max(5600, ballast.depth + direction * 200));
  ballast.depthMotion = ballast.depth === previousDepth
    ? "steady"
    : direction > 0
      ? "descending"
      : "ascending";
  renderBallast();

  let movementMessage;
  if (ballast.phase === "hot") {
    movementMessage = ballast.depth > ballastGauge.lockMaximum
      ? `Too deep for the chamber lock. Vent ballast back to ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m.`
      : ballast.depth < ballastGauge.lockMinimum
        ? `Flood ballast to reach the ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m lock window.`
        : "Lock window reached. Engage the chamber before the temperature cycle.";
  } else {
    movementMessage = ballast.depth < ballast.crushDepth - 250
      ? "Safe depth. Hold above the moving crush line until compression ends."
      : "WARNING — chamber is close to the moving crush line. Vent ballast now.";
  }
  const pressure = getHullPressure();
  const pressureMessage = ballast.depth === previousDepth
    ? "Depth limit reached; hull pressure is unchanged."
    : direction > 0
      ? `Hull pressure rising — ${pressure.label.toLowerCase()} at ${pressure.percent}% load.`
      : `Hull pressure easing — ${pressure.label.toLowerCase()} at ${pressure.percent}% load.`;
  const warningMessage = pressure.state === "critical"
    ? "WARNING — critical hull pressure. Vent ballast immediately."
    : pressure.state === "elevated"
      ? "WARNING — elevated hull pressure. Vent ballast to reduce structural load."
      : "";
  setBallastStatus(
    [movementMessage, pressureMessage, warningMessage].filter(Boolean).join(" "),
    warningMessage ? "failure" : "neutral",
  );
}

function startHotOpening(message = `HOT EXPANSION — ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m lock window is open.`) {
  stopBallastCycle();
  ballast.phase = "hot";
  ballast.chamberLocked = false;
  ballast.thrusterWindowOpen = false;
  ballast.crushDepth = 7400;
  setBallastStatus(message);
  renderBallast();
  ballast.hotTimer = window.setTimeout(startColdCompression, ballastCycleTiming.hotDuration);
}

function startColdCompression() {
  ballast.hotTimer = null;
  ballast.phase = "cold";
  ballast.phaseStartedAt = performance.now();
  ballast.crushDepth = 7400;
  ballast.thrusterWindowOpen = false;
  setBallastStatus(
    ballast.chamberLocked
      ? "COLD COMPRESSION — vent ballast and fire thrusters inside the moving crush window."
      : "COLD CONTRACTION — the chamber was not locked during HOT expansion. Survive the descent and prepare for the next HOT window.",
  );
  renderBallast();
  ballast.animationFrame = window.requestAnimationFrame(updateColdCompression);
}

function finishBallastCycle(successMessage) {
  stopBallastCycle();
  ballast.cycles += 1;
  ballast.chamberLocked = false;
  ballast.thrusterWindowOpen = false;
  if (ballast.cycles === 2) {
    ballastComplete = true;
    ballast.phase = "hot";
    setBallastStatus(`${successMessage} Both temperature cycles survived. Level complete.`, "success");
    renderBallast();
  } else {
    startHotOpening(
      `${successMessage} Cycle ${ballast.cycles} complete. Flood to ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m and lock for the next run.`,
    );
    ballastStatus.dataset.outcome = "success";
  }
}

function failBallastCycle(message) {
  stopBallastCycle();
  ballast.hull = Math.max(0, ballast.hull - 25);
  ballast.chamberLocked = false;
  ballast.thrusterWindowOpen = false;
  startHotOpening(`${message} Hull ${ballast.hull}%. Chamber depth is preserved. Adjust ballast and lock during HOT to retry.`);
  ballastStatus.dataset.outcome = "failure";
}

function updateColdCompression() {
  const cycleDuration = ballastCycleTiming.coldDuration;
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
  const crushTouchesChamber = ballast.chamberLocked
    && crushPosition <= chamberPosition + contactDistance;

  if (crushTouchesChamber) {
    failBallastCycle(`FAILURE — the crush zone reached the chamber at ${ballast.depth.toLocaleString()} m before the thrusters fired.`);
    return;
  }

  if (progress === 1) {
    if (ballast.chamberLocked) {
      failBallastCycle("FAILURE — the thruster window passed without a pulse.");
    } else {
      startHotOpening("COLD cycle complete — no chamber was locked. Prepare the ballast for the next HOT window.");
    }
    return;
  }

  ballast.animationFrame = window.requestAnimationFrame(updateColdCompression);
}

function fireThrusters() {
  if (ballastComplete || ballast.phase !== "cold") return;
  const windowOpen = isThrusterWindowOpen(ballast.crushDepth - ballast.depth);
  ballast.thrusterWindowOpen = windowOpen;
  if (!windowOpen) {
    renderBallast();
    setBallastStatus("Thrusters are not aligned. Wait for the crush line to enter the firing window.", "failure");
    return;
  }

  const firedAtDepth = ballast.depth;
  finishBallastCycle(`SUCCESS — thrusters fired at ${firedAtDepth.toLocaleString()} m inside the crush window.`);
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

document.querySelectorAll("[data-thermal-node][data-temperature-step]").forEach((button) => {
  button.addEventListener("click", () => {
    const node = thermalNodes[button.dataset.thermalNode];
    node.value = Math.min(1, Math.max(-1, node.value + Number(button.dataset.temperatureStep)));
    if (activeLevel?.number === 1) {
      const controlledStrip = Object.values(strips).find((strip) => strip.node === button.dataset.thermalNode);
      if (controlledStrip?.locked && (
        !stripIsAligned(controlledStrip) || !stripMeetsTemperatureThreshold(controlledStrip)
      )) {
        controlledStrip.locked = false;
        showLatchState(controlledStrip, "open");
        updateThermalStatus(`FAILURE — Strip ${controlledStrip === strips.one ? "1" : "2"} latch released. ${stripReadinessFailure(controlledStrip)}`, "failure");
        return;
      }
      updateThermalStatus();
    } else {
      updateThermalPuzzle();
    }
  });
});

document.querySelectorAll("[data-latch]").forEach((button) => {
  button.addEventListener("click", () => {
    const strip = strips[button.dataset.latch];
    if (strip.locked) {
      strip.locked = false;
      showLatchState(strip, "open");
      updateThermalStatus(`OPEN — Strip ${strip === strips.one ? "1" : "2"} latch released. Secure it again when its angle and temperature targets are met.`, "neutral");
      return;
    }
    const readinessFailure = stripReadinessFailure(strip);
    if (readinessFailure) {
      showLatchState(strip, "denied", "open", 1400);
      setThermalStatus(`LATCH DENIED — ${readinessFailure}`, "failure");
      updateThermalPuzzle();
      return;
    }
    strip.locked = true;
    showLatchState(strip, "success", "closed", 1000);
    const stripNumber = strip === strips.one ? "1" : "2";
    const temperature = rigTemperatureCelsius.get(thermalNodes[strip.node].value);
    const angleText = `${strip.target > 0 ? "+" : ""}${strip.target}°`;
    updateThermalStatus(`SECURED — Strip ${stripNumber} locked at ${angleText} and ${temperature}°C.`, "success");
  });
});

document.querySelector("#ballast-flood").addEventListener("click", () => moveBallast(1));
document.querySelector("#ballast-vent").addEventListener("click", () => moveBallast(-1));
document.querySelector("#chamber-lock").addEventListener("click", () => {
  if (ballastComplete) return;
  if (ballast.phase !== "hot" || ballast.chamberLocked) {
    setBallastStatus("The chamber cannot be locked now. Wait for the next HOT opening.");
    return;
  }
  if (!nodeSettingsAreCorrect() || !Object.values(strips).every(stripIsAligned)) {
    setBallastStatus("Lock denied. Set Node A HOT and Node B COLD to bend both rig strips into the chamber-control position.", "failure");
    return;
  }
  if (ballast.depth < ballastGauge.lockMinimum || ballast.depth > ballastGauge.lockMaximum) {
    setBallastStatus(
      `Lock denied. Flood ballast to the ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m window first.`,
      "failure",
    );
    return;
  }
  ballast.chamberLocked = true;
  setBallastStatus("CHAMBER LOCKED — HOT expansion continues. COLD compression begins automatically.");
  renderBallast();
});
thrusterFireButton.addEventListener("click", fireThrusters);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !gameScreen.hidden) showLevelSelect();
});
