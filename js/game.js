const intro = document.querySelector("#intro");
const levelSelect = document.querySelector("#level-select");
const missionBriefing = document.querySelector("#mission-briefing");
const gameScreen = document.querySelector("#game-screen");
const gameScreenHeader = document.querySelector(".game-screen__header");
const gameHud = document.querySelector(".game-hud");
const victoryScreen = document.querySelector("#victory-screen");
const victoryLevel = document.querySelector("#victory-level");
const victoryTitle = document.querySelector("#victory-title");
const victoryMessage = document.querySelector("#victory-message");
const homeLink = document.querySelector(".wordmark");
const startButton = document.querySelector("#start-button");
const titleBackButton = document.querySelector("#back-button");
const briefingBeginButton = document.querySelector("#briefing-begin");
const briefingBackButton = document.querySelector("#briefing-back");
const gameplayBackButton = document.querySelector("#gameplay-back");
const replayLevelButton = document.querySelector("#replay-level");
const victoryReturnButton = document.querySelector("#victory-return");
const soundToggle = document.querySelector("#sound-toggle");
const levelCards = [...document.querySelectorAll(".level-card")];
const briefingContent = {
  sector: document.querySelector("#briefing-sector"),
  title: document.querySelector("#briefing-title"),
  story: document.querySelector("#briefing-story"),
  objective: document.querySelector("#briefing-objective"),
  instructions: document.querySelector("#briefing-instructions"),
};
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
const ballastView = {
  hullPressure: document.querySelector("#hull-pressure"),
  hullPressureLabel: document.querySelector("#hull-pressure-label"),
  hullPressureMeter: document.querySelector("#hull-pressure-meter"),
  hullPressureMeterTrack: document.querySelector("#hull-pressure [role='meter']"),
  temperature: document.querySelector("#ballast-temperature"),
  crushDepth: document.querySelector("#crush-depth"),
  cycleCount: document.querySelector("#cycle-count"),
  chamberDepthLabel: document.querySelector("#chamber-depth-label"),
  chamberDepthCurrent: document.querySelector("#chamber-depth-current"),
  chamberDepthReadout: document.querySelector("#chamber-depth-readout"),
  depthMotionLabel: document.querySelector("#depth-motion-label"),
  gauge: document.querySelector("#ballast-gauge"),
  chamberMarker: document.querySelector("#chamber-marker"),
  crushBand: document.querySelector("#crush-band"),
  floodButton: document.querySelector("#ballast-flood"),
  ventButton: document.querySelector("#ballast-vent"),
  chamberLockButton: document.querySelector("#chamber-lock"),
};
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
  visualDepth: 6000,
  crushDepth: 7400,
  visualCrushDepth: 7400,
  hull: 100,
  cycles: 0,
  phase: "hot",
  depthMotion: "steady",
  pressureState: "nominal",
  visualPressureRatio: 0.2,
  floodValveAngle: 0,
  ventValveAngle: 0,
  motionHoldUntil: 0,
  lastFrameTime: 0,
  phaseStartedAt: 0,
  animationFrame: null,
  hotTimer: null,
  chamberLocked: false,
  thrusterWindowOpen: false,
};
const prefersReducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const ballastGauge = {
  minimum: 5600,
  maximum: 7600,
  lockMinimum: 6400,
  lockMaximum: 6800,
  thrusterWindowStart: 650,
  thrusterWindowEnd: 100,
};
const ballastDepthRange = ballastGauge.maximum - ballastGauge.minimum;
const ballastCycleTiming = {
  hotDuration: 8000,
  coldDuration: 8000,
};
const sound = {
  enabled: false,
  started: false,
  startPromise: null,
  context: null,
  output: null,
  ambience: null,
};

let activeLevel = null;
let pendingLevel = null;
let thermalComplete = false;
let ballastComplete = false;
let navigationTransition = false;
let levelAdvanceTimer = null;

function fadeOutScreen(screen) {
  screen.classList.remove("screen-exiting");
  void screen.offsetWidth;
  screen.classList.add("screen-exiting");
  return new Promise((resolve) => {
    let timeoutId;
    const finish = (event) => {
      if (event && (event.target !== screen || event.animationName !== "screen-depart")) return;
      window.clearTimeout(timeoutId);
      screen.removeEventListener("animationend", finish);
      resolve();
    };
    screen.addEventListener("animationend", finish);
    timeoutId = window.setTimeout(finish, 180);
  });
}

async function transitionScreens(current, next, prepare = () => {}) {
  if (navigationTransition) return false;
  navigationTransition = true;
  try {
    await fadeOutScreen(current);
    current.hidden = true;
    current.classList.remove("screen-exiting");
    prepare();
    next.classList.remove("screen-exiting");
    next.hidden = false;
    return true;
  } finally {
    navigationTransition = false;
  }
}

function stopBallastCycle() {
  if (ballast.animationFrame !== null) {
    window.cancelAnimationFrame(ballast.animationFrame);
    ballast.animationFrame = null;
  }
  if (ballast.hotTimer !== null) {
    window.clearTimeout(ballast.hotTimer);
    ballast.hotTimer = null;
  }
  ballast.lastFrameTime = 0;
}

function stopAmbientCycle() {
  if (ambient.timer !== null) {
    window.clearInterval(ambient.timer);
    ambient.timer = null;
  }
}

function initializeSound() {
  if (sound.context) return true;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    soundToggle.disabled = true;
    soundToggle.title = "Sound is not supported by this browser";
    soundToggle.setAttribute("aria-label", "Sound is not supported by this browser");
    return false;
  }

  const context = new AudioContextConstructor();
  const output = context.createGain();
  output.gain.value = 0.55;
  output.connect(context.destination);

  const ambience = context.createGain();
  ambience.gain.value = 0;
  ambience.connect(output);

  for (const [frequency, volume] of [[78, 0.1], [116, 0.035]]) {
    const oscillator = context.createOscillator();
    const voice = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    voice.gain.value = volume;
    oscillator.connect(voice);
    voice.connect(ambience);
    oscillator.start();
  }

  const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = (Math.random() * 2 - 1) * 0.5;
  }
  const noiseSource = context.createBufferSource();
  const lowPass = context.createBiquadFilter();
  const noiseGain = context.createGain();
  const currentOscillator = context.createOscillator();
  const currentDepth = context.createGain();
  noiseSource.buffer = noiseBuffer;
  noiseSource.loop = true;
  lowPass.type = "lowpass";
  lowPass.frequency.value = 360;
  lowPass.Q.value = 0.55;
  noiseGain.gain.value = 0.32;
  currentOscillator.type = "sine";
  currentOscillator.frequency.value = 0.075;
  currentDepth.gain.value = 110;
  noiseSource.connect(lowPass);
  lowPass.connect(noiseGain);
  noiseGain.connect(ambience);
  currentOscillator.connect(currentDepth);
  currentDepth.connect(lowPass.frequency);
  currentOscillator.start();
  noiseSource.start();

  sound.context = context;
  sound.output = output;
  sound.ambience = ambience;
  return true;
}

function playButtonSound() {
  if (!sound.enabled || !sound.context || sound.context.state !== "running") return;
  const context = sound.context;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(740, now);
  oscillator.frequency.exponentialRampToValueAtTime(460, now + 0.075);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  oscillator.connect(gain);
  gain.connect(sound.output);
  oscillator.start(now);
  oscillator.stop(now + 0.095);
}

function updateAmbientAudio() {
  if (!sound.started || !sound.context || !sound.ambience) return;
  const targetVolume = sound.enabled && !gameScreen.hidden ? 0.62 : 0;
  sound.ambience.gain.setTargetAtTime(targetVolume, sound.context.currentTime, 0.8);
}

async function toggleSound() {
  const wasEnabled = sound.enabled;
  if (!sound.started) {
    await startSound();
  } else if (sound.enabled) {
    sound.enabled = false;
    updateAmbientAudio();
  } else {
    await startSound();
  }

  updateSoundControl();
  if (!wasEnabled && sound.enabled) playButtonSound();
}

async function startSound() {
  if (sound.startPromise) return sound.startPromise;

  sound.startPromise = (async () => {
    try {
      if (!initializeSound()) return false;
      await sound.context.resume();
      if (sound.context.state !== "running") {
        throw new Error(`Audio context is ${sound.context.state} after resume.`);
      }
      sound.started = true;
      sound.enabled = true;
      updateAmbientAudio();
      updateSoundControl();
      return true;
    } catch (error) {
      console.error("Unable to start game audio.", error);
      soundToggle.title = "Unable to enable sound — check browser audio settings";
      soundToggle.setAttribute("aria-label", "Unable to enable sound; check browser audio settings");
      return false;
    } finally {
      sound.startPromise = null;
    }
  })();

  return sound.startPromise;
}

function updateSoundControl() {
  soundToggle.setAttribute("aria-pressed", String(sound.enabled));
  soundToggle.setAttribute(
    "aria-label",
    sound.enabled ? "Mute ambient and interface sounds" : "Enable ambient and interface sounds",
  );
  soundToggle.title = sound.enabled ? "Sound on — mute sound" : "Sound off — enable sound";
}

function setAmbientPhase(phase) {
  if (ambient.phase === phase) return;
  ambient.phase = phase;
  const isHot = phase === "hot";
  ambientIndicator.dataset.temperature = phase;
  ambientTemperatureLabel.textContent = isHot ? "HOT · EXPANDING" : "COLD · CONTRACTING";
  gameScreen.dataset.ambient = phase;
  updateThermalPuzzle();
}

function startAmbientCycle() {
  stopAmbientCycle();
  setAmbientPhase("hot");
  ambient.timer = window.setInterval(() => {
    setAmbientPhase(ambient.phase === "hot" ? "cold" : "hot");
  }, ambient.interval);
}

async function showTitleScreen() {
  if (navigationTransition) return;
  clearLevelAdvanceTimer();
  const visibleScreen = [levelSelect, missionBriefing, gameScreen].find((screen) => !screen.hidden);
  if (!visibleScreen) {
    startButton.focus();
    return;
  }
  const transitioned = await transitionScreens(visibleScreen, intro, () => {
    pendingLevel = null;
    delete missionBriefing.dataset.entry;
    stopBallastCycle();
    stopAmbientCycle();
    thermalPuzzle.hidden = true;
    ballastPuzzle.hidden = true;
    victoryScreen.hidden = true;
  });
  if (!transitioned) return;
  updateAmbientAudio();
  startButton.focus();
}

async function showLevelSelect() {
  if (navigationTransition) return;
  clearLevelAdvanceTimer();
  const transitioned = await transitionScreens(gameScreen, levelSelect, () => {
    stopBallastCycle();
    stopAmbientCycle();
    thermalPuzzle.hidden = true;
    ballastPuzzle.hidden = true;
    victoryScreen.hidden = true;
  });
  if (!transitioned) return;
  intro.hidden = true;
  updateAmbientAudio();
  (activeLevel?.card ?? levelCards[0]).focus();
}

async function launchLevel(card) {
  const levelNumber = Number(card.dataset.level);
  if ((levelNumber !== 1 && levelNumber !== 2) || navigationTransition) return;

  const transitioned = await transitionScreens(levelSelect, missionBriefing, () => {
    pendingLevel = { number: levelNumber, card };
    prepareMissionBriefing(levelNumber, false);
  });
  if (transitioned) briefingContent.title.focus();
}

function prepareMissionBriefing(levelNumber, automaticEntry) {
  const levelOne = levelNumber === 1;
  briefingContent.sector.textContent = `DESCENT ${String(levelNumber).padStart(2, "0")} · ${levelOne ? "1,200 M" : "6,000 M"}`;
  briefingContent.title.textContent = levelOne ? "THERMAL CONTROL FAILURE" : "CRUSH DEPTH APPROACHING";
  briefingContent.story.textContent = levelOne
    ? "A damaged thermal-control system is twisting the NAUTILUS's hull as it crosses the Twilight Shelf. The paired bimetallic strips bend with temperature; calibrating both restores a balanced frame before the deeper drop."
    : "At 6,000 m, trench pressure is compressing the hull and the crush line is closing in. Ballast control keeps the sub inside a safe depth window; precisely timed thrusters are the only way through each compression cycle.";
  briefingContent.objective.textContent = levelOne
    ? "Set Strip 01 to HOT and +30°, Strip 02 to COLD and −30°, then secure both latches."
    : "Survive two cycles: lock between 6,400–6,800 m during HOT, then fire in the COLD thruster window.";
  briefingContent.instructions.textContent = levelOne
    ? "Use BEND + / − at Node A for Strip 01 and Node B for Strip 02. Each strip has its own latch."
    : "FLOOD descends +200 m; VENT rises −200 m. Lock in the safe depth band, then fire only when the window opens.";
  missionBriefing.dataset.entry = automaticEntry ? "automatic" : "selection";
}

async function beginBriefedLevel() {
  if (!pendingLevel || navigationTransition) return;
  const { number, card } = pendingLevel;
  const transitioned = await transitionScreens(missionBriefing, gameScreen, () => {
    pendingLevel = null;
    delete missionBriefing.dataset.entry;
    prepareLevel(number, card);
  });
  if (transitioned) {
    updateAmbientAudio();
    gameplayBackButton.focus();
  }
}

async function returnToLevelSelect() {
  if (navigationTransition) return;
  const transitioned = await transitionScreens(missionBriefing, levelSelect, () => {
    pendingLevel = null;
    delete missionBriefing.dataset.entry;
  });
  if (transitioned) (activeLevel?.card ?? levelCards[0]).focus();
}

function prepareLevel(levelNumber, card) {
  activeLevel = { number: levelNumber, card };
  levelCards.forEach((levelCard) => {
    levelCard.setAttribute("aria-pressed", String(levelCard === card));
  });

  gameTitle.textContent = levelNumber === 1 ? "THE TWILIGHT SHELF" : "THE ABYSSAL TRENCH";
  gameLevelLabel.textContent = `LEVEL ${String(levelNumber).padStart(2, "0")}`;
  resetLevelGameplay(levelNumber);
}

async function advanceToLevelTwo() {
  if (activeLevel?.number !== 1 || victoryScreen.hidden) return;
  const levelTwoCard = levelCards.find((card) => card.dataset.level === "2");
  if (!levelTwoCard) throw new Error("Unable to advance: Level 2 is missing from the level list.");

  const transitioned = await transitionScreens(gameScreen, missionBriefing, () => {
    pendingLevel = { number: 2, card: levelTwoCard };
    prepareMissionBriefing(2, true);
  });
  if (!transitioned) {
    if (activeLevel?.number === 1 && !victoryScreen.hidden) {
      levelAdvanceTimer = window.setTimeout(() => {
        levelAdvanceTimer = null;
        void advanceToLevelTwo();
      }, 120);
    }
    return;
  }
  updateAmbientAudio();
  briefingContent.title.focus();
}

function clearLevelAdvanceTimer() {
  if (levelAdvanceTimer !== null) {
    window.clearTimeout(levelAdvanceTimer);
    levelAdvanceTimer = null;
  }
}

function resetLevelGameplay(levelNumber) {
  clearLevelAdvanceTimer();
  stopBallastCycle();
  stopAmbientCycle();
  thermalComplete = false;
  ballastComplete = false;
  gameScreenHeader.hidden = false;
  gameHud.hidden = false;
  victoryScreen.hidden = true;
  victoryTitle.textContent = "EXPEDITION COMPLETE";
  delete victoryScreen.dataset.autoAdvance;
  thermalPuzzle.hidden = levelNumber !== 1;
  ballastPuzzle.hidden = levelNumber !== 2;
  bimetallicRig.hidden = levelNumber !== 1;
  updateAmbientAudio();
  resetRig(levelNumber);

  if (levelNumber === 1) {
    resetThermalPuzzle();
    startAmbientCycle();
  } else {
    resetBallastPuzzle();
  }
}

function showVictoryScreen(message) {
  if (victoryScreen.hidden === false) return;
  clearLevelAdvanceTimer();
  const advancesAutomatically = activeLevel.number === 1;
  stopAmbientCycle();
  for (const strip of Object.values(strips)) {
    if (strip.latchFeedbackTimer !== null) {
      window.clearTimeout(strip.latchFeedbackTimer);
      strip.latchFeedbackTimer = null;
    }
  }
  gameScreenHeader.hidden = true;
  gameHud.hidden = true;
  bimetallicRig.hidden = true;
  thermalPuzzle.hidden = true;
  ballastPuzzle.hidden = true;
  if (advancesAutomatically) {
    victoryScreen.dataset.autoAdvance = "true";
    victoryLevel.textContent = "THE TWILIGHT SHELF · DESCENT 01";
    victoryTitle.textContent = "SECTOR SECURED";
    victoryMessage.textContent = "Circuit online. Preparing automatic descent to the Abyssal Trench.";
  } else {
    delete victoryScreen.dataset.autoAdvance;
    victoryLevel.textContent = "THE ABYSSAL TRENCH";
    victoryTitle.textContent = "EXPEDITION COMPLETE";
    victoryMessage.textContent = message;
  }
  victoryScreen.hidden = false;
  if (advancesAutomatically) {
    victoryTitle.focus();
    const delay = prefersReducedMotionQuery.matches ? 0 : 950;
    levelAdvanceTimer = window.setTimeout(() => {
      levelAdvanceTimer = null;
      void advanceToLevelTwo();
    }, delay);
  } else {
    replayLevelButton.focus();
  }
}

function replayCurrentLevel() {
  if (!activeLevel || navigationTransition) return;
  resetLevelGameplay(activeLevel.number);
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

function currentStripAngle(strip) {
  return thermalNodes[strip.node].value * 30;
}

function stripIsAligned(strip) {
  return currentStripAngle(strip) === strip.target;
}

function stripMeetsTemperatureThreshold(strip) {
  const temperature = rigTemperatureCelsius.get(thermalNodes[strip.node].value);
  return strip.temperatureCondition === "at-least"
    ? temperature >= strip.temperatureThreshold
    : temperature <= strip.temperatureThreshold;
}

function stripReadinessFailure(strip) {
  const temperature = rigTemperatureCelsius.get(thermalNodes[strip.node].value);
  const angle = currentStripAngle(strip);
  const angleText = `${angle > 0 ? "+" : ""}${angle}°`;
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
    nodeElement.style.setProperty("--temperature-ratio", String(temperatureCelsius / 100));
  }

  for (const [stripKey, strip] of Object.entries(strips)) {
    const nodeTemperature = thermalNodes[strip.node].value;
    strip.angle = currentStripAngle(strip);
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
    showVictoryScreen("Both thermal strips are aligned, correctly heated, and secured. The circuit is online.");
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
  ballast.visualDepth = 6000;
  ballast.depthMotion = "steady";
  ballast.pressureState = "nominal";
  ballast.crushDepth = 7400;
  ballast.visualCrushDepth = 7400;
  ballast.visualPressureRatio = 0.2;
  ballast.floodValveAngle = 0;
  ballast.ventValveAngle = 0;
  ballast.motionHoldUntil = 0;
  ballast.lastFrameTime = 0;
  ballast.hull = 100;
  ballast.cycles = 0;
  ballast.phase = "hot";
  ballast.phaseStartedAt = 0;
  ballast.chamberLocked = false;
  ballast.thrusterWindowOpen = false;
  ballastComplete = false;
  setStylePropertyIfChanged(ballastView.floodButton, "--valve-rotation", "0deg");
  setStylePropertyIfChanged(ballastView.ventButton, "--valve-rotation", "0deg");
  startHotOpening(
    `Reach ${ballastGauge.lockMinimum.toLocaleString()}–${ballastGauge.lockMaximum.toLocaleString()} m and lock before HOT expansion ends.`,
  );
}

function setBallastStatus(message, outcome = "neutral") {
  ballastStatus.textContent = message;
  ballastStatus.dataset.outcome = outcome;
}

function setTextContentIfChanged(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function setAttributeIfChanged(element, name, value) {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

function setDataIfChanged(element, name, value) {
  if (element.dataset[name] !== value) element.dataset[name] = value;
}

function setStylePropertyIfChanged(element, name, value) {
  if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
}

function setDisabledIfChanged(element, disabled) {
  if (element.disabled !== disabled) element.disabled = disabled;
}

function smoothStepValue(current, target, speed, dt, epsilon) {
  if (prefersReducedMotionQuery.matches || Math.abs(target - current) <= epsilon) {
    return target;
  }
  const next = current + (target - current) * (1 - Math.exp(-speed * dt));
  return Math.abs(target - next) <= epsilon ? target : next;
}

function ensureBallastAnimationLoop() {
  if (ballast.animationFrame !== null || ballastComplete || activeLevel?.number !== 2) return;
  ballast.lastFrameTime = 0;
  ballast.animationFrame = window.requestAnimationFrame(stepBallastFrame);
}

function renderBallast() {
  const depthPosition = depthToGaugePercent(ballast.depth);
  const approachDepth = ballast.crushDepth - ballast.depth;
  ballast.thrusterWindowOpen = isThrusterWindowOpen(approachDepth);
  const previousPressureState = ballast.pressureState;
  const hullPressure = getHullPressure(depthPosition);
  ballast.pressureState = hullPressure.state;

  const visualDepthRatio = Math.min(1, Math.max(0, depthToGaugePercent(ballast.visualDepth) / 100));
  const visualCrushRatio = Math.min(1, Math.max(0, depthToGaugePercent(ballast.visualCrushDepth) / 100));
  const visualApproachDepth = ballast.visualCrushDepth - ballast.visualDepth;
  const visualTimingRatio = Math.min(1, Math.max(
    0,
    (ballastDepthRange - visualApproachDepth) / ballastDepthRange,
  ));

  const depthText = ballast.depth.toLocaleString();
  const displayDepthText = Math.round(ballast.visualDepth).toLocaleString();
  const crushDepthText = ballast.crushDepth.toLocaleString();
  const crushGapText = Math.max(0, approachDepth).toLocaleString();
  setTextContentIfChanged(gameHudDetail, `CHAMBER ${depthText} M`);
  setTextContentIfChanged(gameHudStatus, `HULL ${ballast.hull}%`);
  setDataIfChanged(gameHudStatus, "integrity", ballast.hull <= 50 ? "critical" : ballast.hull <= 75 ? "strained" : "stable");
  setDataIfChanged(ballastView.hullPressure, "state", hullPressure.state);
  setTextContentIfChanged(ballastView.hullPressureLabel, `${hullPressure.label} · ${hullPressure.percent}%`);
  setStylePropertyIfChanged(
    ballastView.hullPressureMeter,
    "--pressure-ratio",
    ballast.visualPressureRatio.toFixed(4),
  );
  setAttributeIfChanged(ballastView.hullPressureMeterTrack, "aria-valuenow", String(hullPressure.percent));
  setAttributeIfChanged(
    ballastView.hullPressureMeterTrack,
    "aria-valuetext",
    `${hullPressure.label.toLowerCase()} hull pressure, ${hullPressure.percent}% load`,
  );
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
  setTextContentIfChanged(ballastView.temperature, ballastComplete
    ? "CYCLE COMPLETE"
    : ballast.phase === "hot"
      ? "HOT · OPENING"
      : "COLD · COMPRESSING");
  setAmbientPhase(ballast.phase);
  setTextContentIfChanged(ballastView.crushDepth, `${crushDepthText} M`);
  const activeCycle = Math.min(ballast.cycles + 1, 2);
  setTextContentIfChanged(ballastView.cycleCount, ballastComplete
    ? `${ballast.cycles} / 2 COMPLETE`
    : `${ballast.cycles} / 2 COMPLETE · RUN ${activeCycle} / 2`);
  const timingPercent = Math.min(100, Math.max(
    0,
    ((ballastDepthRange - approachDepth) / ballastDepthRange) * 100,
  ));
  const windowState = ballast.thrusterWindowOpen
    ? "open"
    : ballast.phase !== "cold"
      ? "offline"
      : !ballast.chamberLocked
        ? "unlocked"
        : approachDepth > ballastGauge.thrusterWindowStart
          ? "approaching"
          : "passed";
  setTextContentIfChanged(thrusterWindowLabel, ballast.thrusterWindowOpen
    ? "OPEN · FIRE NOW"
    : windowState === "approaching"
      ? "APPROACHING"
      : windowState === "passed"
        ? "WINDOW PASSED"
        : windowState === "unlocked"
          ? "LOCK REQUIRED"
          : "OFFLINE");
  setTextContentIfChanged(thrusterCountdown, ballast.thrusterWindowOpen
    ? "WINDOW OPEN · FIRE NOW"
    : windowState === "approaching"
      ? "CRUSH LINE APPROACHING"
      : windowState === "passed"
        ? "WINDOW PASSED"
        : windowState === "unlocked"
          ? "NO CHAMBER LOCKED"
          : "WAIT FOR WINDOW");
  setDataIfChanged(thrusterWindowTrack, "state", windowState);
  setAttributeIfChanged(thrusterWindowTrack, "aria-valuenow", String(Math.round(timingPercent)));
  setAttributeIfChanged(
    thrusterWindowTrack,
    "aria-valuetext",
    `${ballast.thrusterWindowOpen
      ? "Thruster window open"
      : windowState === "approaching"
        ? "Thruster window approaching"
        : windowState === "passed"
          ? "Thruster window passed"
          : windowState === "unlocked"
            ? "No chamber locked; no thruster window"
            : "Waiting for thruster window"}; crush gap ${crushGapText} m`,
  );
  setStylePropertyIfChanged(thrusterWindowMeter, "--timing-ratio", visualTimingRatio.toFixed(4));
  setTextContentIfChanged(ballastView.chamberDepthLabel, `${displayDepthText} M`);
  setTextContentIfChanged(ballastView.chamberDepthCurrent, `${displayDepthText} M`);
  setDataIfChanged(ballastView.chamberDepthReadout, "motion", ballast.depthMotion);
  setDataIfChanged(ballastView.chamberMarker, "motion", ballast.depthMotion);
  setTextContentIfChanged(ballastView.depthMotionLabel, ballast.depthMotion === "descending"
    ? "DESCENDING · FLOODING"
    : ballast.depthMotion === "ascending"
      ? "ASCENDING · VENTING"
      : "HOLDING DEPTH");
  setDataIfChanged(ballastView.floodButton, "actionState", ballast.depthMotion === "descending" ? "recent" : "idle");
  setDataIfChanged(ballastView.ventButton, "actionState", ballast.depthMotion === "ascending" ? "recent" : "idle");
  setStylePropertyIfChanged(
    ballastView.chamberMarker,
    "--depth-ratio",
    visualDepthRatio.toFixed(4),
  );
  setStylePropertyIfChanged(
    ballastView.gauge,
    "--crush-ratio",
    visualCrushRatio.toFixed(4),
  );
  const chamberInDangerZone = ballast.depth >= ballast.crushDepth;
  setDataIfChanged(ballastView.chamberMarker, "zone", chamberInDangerZone ? "danger" : "safe");
  setAttributeIfChanged(
    ballastView.gauge,
    "aria-label",
    `Chamber depth graph. Chamber at ${depthText} meters, ${chamberInDangerZone ? "in the danger zone" : "above the crush line"}. Crush line at ${crushDepthText} meters.`,
  );
  ballastPuzzle.classList.toggle("ballast-puzzle--cold", ballast.phase === "cold");
  setDisabledIfChanged(ballastView.floodButton, ballastComplete);
  setDisabledIfChanged(ballastView.ventButton, ballastComplete);
  setDisabledIfChanged(
    ballastView.chamberLockButton,
    ballastComplete || ballast.chamberLocked || ballast.phase === "cold",
  );
  setDisabledIfChanged(thrusterFireButton, ballastComplete || !ballast.thrusterWindowOpen);
  return hullPressure;
}

function isThrusterWindowOpen(approachDepth) {
  return ballast.phase === "cold"
    && ballast.chamberLocked
    && approachDepth <= ballastGauge.thrusterWindowStart
    && approachDepth > ballastGauge.thrusterWindowEnd;
}

function depthToGaugePercent(depth) {
  return ((depth - ballastGauge.minimum) / ballastDepthRange) * 100;
}

function getHullPressure(depthLoadPercent = depthToGaugePercent(ballast.depth)) {
  const depthLoad = Math.min(100, Math.max(0, depthLoadPercent));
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
  if (ballastComplete || navigationTransition) return;
  if (!nodeSettingsAreCorrect()) {
    setBallastStatus("Ballast controls locked. Set Node A HOT and Node B COLD to engage both bimetallic chamber strips.", "failure");
    return;
  }
  const previousDepth = ballast.depth;
  ballast.depth = Math.min(
    ballastGauge.maximum,
    Math.max(ballastGauge.minimum, ballast.depth + direction * 200),
  );
  if (ballast.depth === previousDepth) {
    ballast.depthMotion = "steady";
    ballast.motionHoldUntil = 0;
  } else {
    ballast.depthMotion = direction > 0 ? "descending" : "ascending";
    ballast.motionHoldUntil = performance.now() + 260;
    if (direction > 0) {
      ballast.floodValveAngle += 90;
      setStylePropertyIfChanged(ballastView.floodButton, "--valve-rotation", `${ballast.floodValveAngle}deg`);
    } else {
      ballast.ventValveAngle -= 90;
      setStylePropertyIfChanged(ballastView.ventButton, "--valve-rotation", `${ballast.ventValveAngle}deg`);
    }
    if (prefersReducedMotionQuery.matches) {
      ballast.visualDepth = ballast.depth;
      ballast.visualPressureRatio = getHullPressure(depthToGaugePercent(ballast.depth)).percent / 100;
    }
  }
  const pressure = renderBallast();
  if (ballast.depth !== previousDepth || ballast.depthMotion !== "steady") {
    ensureBallastAnimationLoop();
  }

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
  if (
    ballast.visualCrushDepth !== ballast.crushDepth
    || ballast.visualDepth !== ballast.depth
    || ballast.depthMotion !== "steady"
  ) {
    ensureBallastAnimationLoop();
  }
  ballast.hotTimer = window.setTimeout(startColdCompression, ballastCycleTiming.hotDuration);
}

function startColdCompression() {
  ballast.hotTimer = null;
  ballast.phase = "cold";
  ballast.phaseStartedAt = performance.now();
  ballast.crushDepth = 7400;
  ballast.visualCrushDepth = 7400;
  ballast.thrusterWindowOpen = false;
  setBallastStatus(
    ballast.chamberLocked
      ? "COLD COMPRESSION — vent ballast and fire thrusters inside the moving crush window."
      : "COLD CONTRACTION — the chamber was not locked during HOT expansion. Survive the descent and prepare for the next HOT window.",
  );
  renderBallast();
  ensureBallastAnimationLoop();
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
    showVictoryScreen("You survived both temperature cycles and fired the thrusters inside each active window.");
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
  if (ballast.hull === 0) {
    ballast.hull = 100;
    ballast.cycles = 0;
    ballast.depth = 6000;
    ballast.depthMotion = "steady";
    ballast.motionHoldUntil = 0;
    if (prefersReducedMotionQuery.matches) {
      ballast.visualDepth = 6000;
      ballast.visualPressureRatio = 0.2;
    }
    startHotOpening(`${message} HULL BREACH — structural integrity lost. Emergency surface reset to 6,000 m; complete both cycles to survive.`);
  } else {
    startHotOpening(`${message} Hull ${ballast.hull}%. Chamber depth is preserved. Adjust ballast and lock during HOT to retry.`);
  }
  ballastStatus.dataset.outcome = "failure";
}

function stepBallastFrame(now) {
  const dt = ballast.lastFrameTime ? Math.min(0.05, (now - ballast.lastFrameTime) / 1000) : 0.016;
  ballast.lastFrameTime = now;

  let coldProgress = 0;
  if (ballast.phase === "cold") {
    coldProgress = Math.min(1, (now - ballast.phaseStartedAt) / ballastCycleTiming.coldDuration);
    const exactCrushDepth = 7400 - coldProgress * 1300;
    ballast.crushDepth = Math.round(exactCrushDepth);
    ballast.visualCrushDepth = exactCrushDepth;
  } else {
    ballast.visualCrushDepth = smoothStepValue(ballast.visualCrushDepth, ballast.crushDepth, 16, dt, 0.5);
  }

  ballast.visualDepth = smoothStepValue(ballast.visualDepth, ballast.depth, 22, dt, 0.5);
  if (
    ballast.depthMotion !== "steady"
    && Math.abs(ballast.depth - ballast.visualDepth) <= 0.5
    && now >= ballast.motionHoldUntil
  ) {
    ballast.depthMotion = "steady";
  }

  const targetPressureRatio = getHullPressure(depthToGaugePercent(ballast.depth)).percent / 100;
  ballast.visualPressureRatio = smoothStepValue(
    ballast.visualPressureRatio,
    targetPressureRatio,
    20,
    dt,
    0.002,
  );

  renderBallast();

  if (ballast.phase === "cold") {
    const crushTouchesChamber = ballast.chamberLocked
      && ballast.crushDepth <= ballast.depth;

    if (crushTouchesChamber) {
      failBallastCycle(`FAILURE — the crush zone reached the chamber at ${ballast.depth.toLocaleString()} m before the thrusters fired.`);
      return;
    }

    if (coldProgress === 1) {
      if (ballast.chamberLocked) {
        failBallastCycle("FAILURE — the thruster window passed without a pulse.");
      } else {
        startHotOpening("COLD cycle complete — no chamber was locked. Prepare the ballast for the next HOT window.");
      }
      return;
    }
  }

  const needsMoreFrames = ballast.phase === "cold"
    || ballast.visualDepth !== ballast.depth
    || ballast.visualCrushDepth !== ballast.crushDepth
    || Math.abs(ballast.visualPressureRatio - targetPressureRatio) > 0.002
    || ballast.depthMotion !== "steady";

  if (needsMoreFrames) {
    ballast.animationFrame = window.requestAnimationFrame(stepBallastFrame);
  } else {
    ballast.animationFrame = null;
    ballast.lastFrameTime = 0;
  }
}

function fireThrusters() {
  if (ballastComplete || navigationTransition || ballast.phase !== "cold" || !ballast.chamberLocked) return;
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

homeLink.addEventListener("click", (event) => {
  event.preventDefault();
  void showTitleScreen();
});

startButton.addEventListener("click", async () => {
  const transitioned = await transitionScreens(intro, levelSelect);
  if (transitioned) levelCards[0].focus();
});

titleBackButton.addEventListener("click", async () => {
  const transitioned = await transitionScreens(levelSelect, intro);
  if (transitioned) startButton.focus();
});

gameplayBackButton.addEventListener("click", showLevelSelect);
replayLevelButton.addEventListener("click", replayCurrentLevel);
victoryReturnButton.addEventListener("click", showLevelSelect);
briefingBeginButton.addEventListener("click", beginBriefedLevel);
briefingBackButton.addEventListener("click", returnToLevelSelect);

levelCards.forEach((card) => {
  card.addEventListener("click", () => launchLevel(card));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (sound.enabled) playButtonSound();
      launchLevel(card);
    }
  });
});

document.querySelectorAll("[data-thermal-node][data-temperature-step]").forEach((button) => {
  button.addEventListener("click", () => {
    if (thermalComplete || navigationTransition) return;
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
    if (thermalComplete || navigationTransition) return;
    const strip = strips[button.dataset.latch];
    if (strip.locked) {
      strip.locked = false;
      showLatchState(strip, "open");
      updateThermalStatus(`OPEN — Strip ${strip === strips.one ? "1" : "2"} latch released. Secure it again when its angle and temperature targets are met.`, "neutral");
      return;
    }
    const readinessFailure = stripReadinessFailure(strip);
    if (readinessFailure) {
      showLatchState(strip, "denied", "open", 700);
      setThermalStatus(`LATCH DENIED — ${readinessFailure}`, "failure");
      updateThermalPuzzle();
      return;
    }
    strip.locked = true;
    showLatchState(strip, "success", "closed", 600);
    const stripNumber = strip === strips.one ? "1" : "2";
    const temperature = rigTemperatureCelsius.get(thermalNodes[strip.node].value);
    const angleText = `${strip.target > 0 ? "+" : ""}${strip.target}°`;
    updateThermalStatus(`SECURED — Strip ${stripNumber} locked at ${angleText} and ${temperature}°C.`, "success");
  });
});

ballastView.floodButton.addEventListener("click", () => moveBallast(1));
ballastView.ventButton.addEventListener("click", () => moveBallast(-1));
soundToggle.addEventListener("click", () => {
  void toggleSound();
});
ballastView.chamberLockButton.addEventListener("click", () => {
  if (ballastComplete || navigationTransition) return;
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

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest("button, a, [role='button']");
  if (!control || control === soundToggle || control.matches(":disabled")) return;
  if (sound.enabled && (!sound.started || (sound.context && sound.context.state !== "running"))) {
    void startSound().then((started) => {
      if (started && sound.enabled) playButtonSound();
    });
    return;
  }
  playButtonSound();
}, true);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !gameScreen.hidden) showLevelSelect();
});
