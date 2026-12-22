(() => {
  const canvas = document.querySelector("#game-canvas");
  const ctx = canvas.getContext("2d");
  const playBounds = { left: 34, top: 34, right: 926, bottom: 506 };
  const platformInteractionRadius = 68;
  const landingRadius = 41;
  const landingSpeedLimit = 1.28;
  const taxiCollisionShape = { halfWidth: 28, halfHeight: 16, centerYOffset: 2 };
  const taxiLandingPointOffsetY = taxiCollisionShape.centerYOffset + taxiCollisionShape.halfHeight;
  const deliveryAnimationDuration = 1050;
  const pickupAnimationDuration = 760;
  const levelFlightDurations = Object.freeze({ 1: 120000, 2: 180000 });
  const standardMaxSpeed = 2.75;
  const boostMaxSpeed = 3.35;
  const GAME_STATE = Object.freeze({
    READY: "ready",
    PLAYING: "playing",
    PAUSED: "paused",
    WON: "won",
    LOST: "lost"
  });
  const allowedTransitions = {
    ready: ["playing"],
    playing: ["paused", "won", "lost", "ready"],
    paused: ["playing", "ready"],
    won: ["playing", "ready"],
    lost: ["playing", "ready"]
  };
  const level2UnlockKey = "skyTaxi.level2Unlocked";
  const $ = (selector) => document.querySelector(selector);
  const scoreEl = $("#score");
  const scoreCaptionEl = $("#score-caption");
  const tutorialTipEl = $("#tutorial-tip");
  const startEyebrowEl = $("#start-eyebrow");
  const startTitleEl = $("#start-title");
  const startCopyEl = $("#start-copy");
  const tutorialStepsEl = $("#tutorial-steps");
  const level2NoticeEl = $("#level2-notice");
  const startButtonLabelEl = $("#start-button-label");
  const replayLevel1ButtonEl = $("#replay-level1-button");
  const startNoteEl = $("#start-note");
  const continueButtonLabelEl = $("#continue-button-label");
  const remainingTimeEl = $("#remaining-time");
  const timerCardEl = $("#timer-card");
  const heartsEl = $("#hearts");
  const objectiveEl = $("#objective-text");
  const pickupNameEl = $("#pickup-name");
  const destinationNameEl = $("#destination-name");
  const pickupStateEl = $("#pickup-state");
  const destinationStateEl = $("#destination-state");
  const passengerCardEl = $("#passenger-card");
  const progressTrackEl = $("#progress-track");
  const progressFillEl = $("#progress-fill");
  const progressCaptionEl = $("#progress-caption");
  const progressStepsEl = $(".progress-steps");
  const singleRouteStopsEl = $("#single-route-stops");
  const level2RouteEl = $("#level2-route");
  const level2PickupStateEl = $("#level2-pickup-state");
  const level2RouteNoteEl = $("#level2-route-note");
  const pickupStepEl = $("#pickup-step");
  const deliveryStepEl = $("#delivery-step");
  const interactionPromptEl = $("#interaction-prompt");
  const names = ["Lemon Drop", "Cloudberry", "Mango Isle", "Puffin Point", "Sunbeam Bay", "Dewdrop Dock", "Peachy Peak"];
  const keys = new Set();
  const touchKeys = new Set();
  const taxi = { x: 147, y: 243, vx: 0, vy: 0, angle: 0, bob: 0, facing: 1, invulnerable: 0 };
  const platforms = [
    { x: 105, y: 377, name: "Lemon Drop", color: "#f7c96b", size: 1.03, landmark: "tree" },
    { x: 811, y: 340, name: "Cloudberry", color: "#81d0a6", size: 1.05, landmark: "lighthouse" },
    { x: 620, y: 188, name: "Mango Isle", color: "#f5a982", size: .91, landmark: "palm" },
    { x: 345, y: 285, name: "Puffin Point", color: "#8fc7e8", size: .96, landmark: "windmill" },
    { x: 475, y: 448, name: "Sunbeam Bay", color: "#e9abce", size: 1, landmark: "flowers" },
    { x: 850, y: 132, name: "Dewdrop Dock", color: "#93c6b5", size: .88, landmark: "dock" },
    { x: 160, y: 132, name: "Peachy Peak", color: "#f4b77a", size: .9, landmark: "flag" }
  ];
  const levelRoutes = {
    1: { pickup: platforms[0], destination: platforms[1] },
    2: { pickup: platforms[2], destination: platforms[5] }
  };
  const level2DeliveryTargets = [
    { id: "dewdrop", platform: platforms[5], marker: "A", color: "#e5b254", completed: false },
    { id: "cloudberry", platform: platforms[1], marker: "B", color: "#58b99a", completed: false }
  ];
  const level2Hazards = [
    { type: "drone", x: 770, y: 245, amplitudeX: 38, amplitudeY: 8, period: 16000, phase: 0, radius: 14 },
    { type: "cloud", x: 730, y: 315, amplitudeX: 20, amplitudeY: 28, period: 21000, phase: Math.PI / 2, radius: 20 }
  ];
  const clouds = [
    { x: 237, y: 91, s: .95, drift: 8, speed: .23 },
    { x: 471, y: 78, s: .72, drift: 12, speed: .31 },
    { x: 740, y: 235, s: 1.12, drift: 9, speed: .2 },
    { x: 320, y: 440, s: .8, drift: 10, speed: .27 },
    { x: 930, y: 460, s: .9, drift: 8, speed: .24 }
  ];
  const skySparkles = [
    { x: 94, y: 106, phase: .2 }, { x: 355, y: 147, phase: 1.4 },
    { x: 589, y: 88, phase: 2.3 }, { x: 892, y: 175, phase: 3.1 },
    { x: 532, y: 236, phase: 4.2 }, { x: 82, y: 260, phase: 5.1 }
  ];
  const obstacles = [
    { x: 272, y: 189, r: 21, phase: 1.1, type: "balloon", color: "#f49a9c" },
    { x: 511, y: 328, r: 23, phase: 2.4, type: "cloud", color: "#fff" },
    { x: 720, y: 410, r: 18, phase: .3, type: "balloon", color: "#f0bf67" },
    { x: 448, y: 113, r: 17, phase: 3.2, type: "cloud", color: "#fff" }
  ];
  const staticObstacles = [
    { type: "barrier", x: 260, y: 354, width: 64, height: 14 },
    { type: "rock", x: 445, y: 376, radius: 22 },
    { type: "suspended", x: 645, y: 350, width: 68, height: 46 }
  ];
  let state = GAME_STATE.READY;
  let level2Unlocked = localStorage.getItem(level2UnlockKey) === "true";
  let selectedLevel = 1;
  let currentLevel = 1;
  let passengerOnBoard = false;
  let score = 0;
  let flightDuration = levelFlightDurations[1];
  let remainingTime = flightDuration;
  let comfort = 3;
  let routeIndex = 0;
  let pickup = platforms[0];
  let destination = platforms[1];
  let interactionPlatform = null;
  let deliveryEffect = null;
  let pickupEffect = null;
  let lastTime = 0;
  let worldTime = 0;
  let toast = "";
  let toastUntil = 0;
  let landingFeedbackKey = null;
  let landingFeedbackUntil = 0;
  let muted = true;
  let audioContext;

  function setToast(message, duration = 1800) {
    toast = message;
    toastUntil = worldTime + duration;
  }

  function setLandingFeedback(key, message, duration = 1500) {
    if (landingFeedbackKey === key && worldTime < landingFeedbackUntil) return;
    landingFeedbackKey = key;
    landingFeedbackUntil = worldTime + duration;
    setToast(message, duration);
  }

  function getRequiredDeliveries() {
    return currentLevel === 2 ? level2DeliveryTargets.length : 1;
  }

  function formatClock(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(seconds / 60);
    return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function updateReadyScreen() {
    if (!level2Unlocked) return;
    selectedLevel = 2;
    startEyebrowEl.textContent = "LEVEL 2 UNLOCKED";
    startTitleEl.textContent = "Two fares are waiting.";
    startCopyEl.textContent = "Pick up twice at Mango Isle. Deliver to A at Dewdrop Dock and B at Cloudberry in either order. Fly high over the slow-moving hazards and land carefully.";
    tutorialStepsEl.classList.add("hidden");
    level2NoticeEl.classList.remove("hidden");
    startButtonLabelEl.textContent = "Start Level 2";
    replayLevel1ButtonEl.classList.remove("hidden");
    startNoteEl.textContent = "Three minutes for both fares. Return to Mango Isle for passenger two.";
  }

  function playChime(frequency = 660) {
    if (muted) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const notes = frequency < 400
        ? [{ pitch: frequency * .8, delay: 0, volume: .04 }, { pitch: frequency, delay: .08, volume: .035 }]
        : [{ pitch: frequency, delay: 0, volume: .045 }, { pitch: frequency * 1.25, delay: .075, volume: .028 }];
      for (const note of notes) {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const start = audioContext.currentTime + note.delay;
        oscillator.type = frequency < 400 ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(note.pitch, start);
        gain.gain.setValueAtTime(note.volume, start);
        gain.gain.exponentialRampToValueAtTime(.001, start + .24);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(start);
        oscillator.stop(start + .24);
      }
    } catch (error) {
      console.warn("Audio is unavailable in this browser.", error);
    }
  }

  function updateObjectiveText() {
    const requiredDeliveries = getRequiredDeliveries();
    if (state === GAME_STATE.WON) {
      objectiveEl.textContent = `Level ${currentLevel} complete - delivered to ${destination.name}`;
      return;
    }
    if (state === GAME_STATE.LOST) {
      objectiveEl.textContent = `Flight over - ${score} of ${requiredDeliveries} deliveries complete`;
      return;
    }
    if (currentLevel === 2) {
      const openTargets = level2DeliveryTargets.filter((target) => !target.completed);
      if (!interactionPlatform) {
        objectiveEl.textContent = passengerOnBoard
          ? `Deliver this passenger to either open target: ${openTargets.map((target) => target.platform.name).join(" or ")}`
          : score > 0
            ? `Pick up the next passenger at ${pickup.name} (${score} of ${requiredDeliveries} targets complete)`
            : `Pick up a passenger at ${pickup.name}, then deliver to both marked targets`;
        return;
      }

      const target = level2DeliveryTargets.find((objective) => objective.platform === interactionPlatform);
      if (target) {
        objectiveEl.textContent = target.completed
          ? `${target.platform.name} target complete - continue to another marked platform`
          : passengerOnBoard
            ? `${target.platform.name} target nearby - slow down to deliver`
            : `${target.platform.name} target marked - pick up at ${pickup.name}`;
        return;
      }
      if (interactionPlatform === pickup) {
        objectiveEl.textContent = passengerOnBoard
          ? `${pickup.name} nearby - deliver to either open target`
          : `${pickup.name} pickup zone - slow down to board`;
        return;
      }
      objectiveEl.textContent = `${interactionPlatform.name} nearby - follow either open target`;
      return;
    }

    if (!interactionPlatform) {
      objectiveEl.textContent = passengerOnBoard
        ? `Deliver your passenger to ${destination.name}`
        : `Pick up your passenger at ${pickup.name}`;
      return;
    }

    const activeStop = passengerOnBoard ? destination : pickup;
    objectiveEl.textContent = interactionPlatform === activeStop
      ? `${passengerOnBoard ? "Drop-off" : "Pickup"} zone: ${interactionPlatform.name} - slow down to land`
      : `${interactionPlatform.name} nearby - follow the marker to ${activeStop.name}`;
  }

  function updateTimerUI() {
    const totalSeconds = Math.ceil(remainingTime / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const display = formatClock(totalSeconds);
    if (remainingTimeEl.textContent !== display) {
      remainingTimeEl.textContent = display;
      remainingTimeEl.setAttribute("aria-label", `${minutes} minute${minutes === 1 ? "" : "s"} ${seconds} second${seconds === 1 ? "" : "s"} remaining`);
    }
    timerCardEl.classList.toggle("urgent", remainingTime <= 30000);
  }

  function updateInteractionPrompt() {
    if (state !== GAME_STATE.PLAYING) {
      interactionPromptEl.classList.add("hidden");
      return;
    }

    if (currentLevel === 2) {
      if (passengerOnBoard && interactionPlatform) {
        const target = level2DeliveryTargets.find((objective) =>
          !objective.completed && objective.platform === interactionPlatform
        );
        if (target) {
          const message = isLandingReady(target.platform)
            ? `Land to deliver at ${target.platform.name}`
            : Math.hypot(taxi.vx, taxi.vy) >= landingSpeedLimit
              ? `Slow down to land at ${target.platform.name}`
              : `Center over ${target.platform.name} to land`;
          interactionPromptEl.textContent = message;
          interactionPromptEl.classList.remove("hidden");
          return;
        }

        const openTargets = level2DeliveryTargets.filter((objective) => !objective.completed);
        const destinationHint = openTargets.map((objective) => `marker ${objective.marker} at ${objective.platform.name}`).join(" or ");
        const message = interactionPlatform === pickup
          ? `Pickup only - deliver to ${destinationHint}`
          : `Wrong platform - deliver to ${destinationHint}`;
        interactionPromptEl.textContent = message;
        interactionPromptEl.classList.remove("hidden");
        return;
      }
      if (!passengerOnBoard && interactionPlatform === pickup) {
        const message = isLandingReady(pickup)
          ? `Press E to ${score > 0 ? "pick up the next passenger" : "pick up passenger"}`
          : Math.hypot(taxi.vx, taxi.vy) >= landingSpeedLimit
            ? `Slow down to land at ${pickup.name}, then press E`
            : `Center over ${pickup.name}, then press E`;
        interactionPromptEl.textContent = message;
        interactionPromptEl.classList.remove("hidden");
        return;
      }
      interactionPromptEl.classList.add("hidden");
      return;
    }

    if (passengerOnBoard && interactionPlatform) {
      const message = interactionPlatform === destination
        ? isLandingReady(destination)
          ? `Land to deliver at ${destination.name}`
          : Math.hypot(taxi.vx, taxi.vy) >= landingSpeedLimit
            ? `Slow down to land at ${destination.name}`
            : `Center over ${destination.name} to land`
        : `Wrong platform - follow marker 2 to ${destination.name}`;
      interactionPromptEl.textContent = message;
      interactionPromptEl.classList.remove("hidden");
      return;
    }

    if (passengerOnBoard || interactionPlatform !== pickup) {
      interactionPromptEl.classList.add("hidden");
      return;
    }

    const speed = Math.hypot(taxi.vx, taxi.vy);
    const message = isLandingReady(pickup)
      ? "Press E to pick up passenger"
      : speed >= landingSpeedLimit
        ? `Slow down to land at ${pickup.name}, then press E`
        : `Center over ${pickup.name}, then press E`;
    if (interactionPromptEl.textContent !== message) interactionPromptEl.textContent = message;
    interactionPromptEl.classList.remove("hidden");
  }

  function updateRouteUI() {
    const requiredDeliveries = getRequiredDeliveries();
    const isLevel2 = currentLevel === 2;
    const flightWon = state === GAME_STATE.WON;
    pickupNameEl.textContent = pickup.name;
    destinationNameEl.textContent = destination.name;
    const scoreIncreased = Number(scoreEl.textContent) < score;
    scoreEl.textContent = String(score);
    if (scoreIncreased) {
      const scoreCard = $(".score-card");
      scoreCard.classList.remove("score-pop");
      void scoreCard.offsetWidth;
      scoreCard.classList.add("score-pop");
    }
    scoreCaptionEl.textContent = `${score} of ${requiredDeliveries} passenger ${requiredDeliveries === 1 ? "delivery" : "deliveries"} complete`;
    $(".route-card").classList.toggle("is-level2", isLevel2);
    singleRouteStopsEl.classList.toggle("hidden", isLevel2);
    level2RouteEl.classList.toggle("hidden", !isLevel2);
    $("#route-number").textContent = `LEVEL ${String(currentLevel).padStart(2, "0")}`;
    $("#route-title-text").textContent = isLevel2 ? "TWO DELIVERY TARGETS" : "TWO-STEP ROUTE";
    pickupStateEl.textContent = flightWon ? "DONE" : passengerOnBoard ? "ON BOARD" : "WAITING";
    pickupStateEl.classList.toggle("destination-state", passengerOnBoard);
    destinationStateEl.textContent = flightWon ? "DONE" : passengerOnBoard ? "DROP OFF" : "NEXT";
    level2PickupStateEl.textContent = flightWon ? "DONE" : passengerOnBoard ? "ON BOARD" : score > 0 ? "NEXT PICKUP" : "WAITING";
    level2PickupStateEl.classList.toggle("destination-state", passengerOnBoard);
    for (const target of level2DeliveryTargets) {
      const card = $(`#level2-target-${target.id}`);
      const status = $(`#level2-target-${target.id}-state`);
      card.classList.toggle("is-complete", target.completed);
      card.classList.toggle("is-active", passengerOnBoard && !target.completed && target.platform === destination);
      status.textContent = target.completed ? "DELIVERED" : passengerOnBoard ? "OPEN" : "WAITING";
    }
    level2RouteNoteEl.textContent = flightWon
      ? "Both passenger targets are complete."
      : passengerOnBoard
        ? "Deliver this passenger to either open target. Return to Mango Isle for the other fare."
        : score > 0
          ? `Target complete! Return to ${pickup.name} to pick up the second passenger.`
          : `Pick up at ${pickup.name}, then deliver to targets A and B in either order.`;
    passengerCardEl.querySelector("small").textContent = flightWon
      ? requiredDeliveries === 1 ? "Passenger delivered!" : "All passengers delivered!"
      : passengerOnBoard
        ? isLevel2 ? "Choose either open target." : "Enjoying the ride!"
        : isLevel2 && score > 0 ? "Return to Mango Isle." : "Ready when you are";
    passengerCardEl.classList.toggle("is-aboard", passengerOnBoard);
    passengerCardEl.classList.toggle("is-delivered", flightWon);
    passengerCardEl.querySelector(".passenger-heart").textContent = passengerOnBoard || flightWon ? "♥" : "♡";
    const progressValue = isLevel2 ? score : flightWon ? 2 : passengerOnBoard ? 1 : 0;
    const progressMaximum = isLevel2 ? requiredDeliveries : 2;
    progressCaptionEl.textContent = isLevel2
      ? `${score} of ${requiredDeliveries} targets complete`
      : flightWon ? "Delivery complete" : passengerOnBoard ? "En route to drop-off" : "Pickup needed";
    progressFillEl.style.width = `${progressValue / progressMaximum * 100}%`;
    progressTrackEl.setAttribute("aria-valuemax", String(progressMaximum));
    progressTrackEl.setAttribute("aria-valuenow", String(progressValue));
    progressTrackEl.setAttribute("aria-valuetext", isLevel2
      ? `${score} of ${requiredDeliveries} delivery targets complete`
      : flightWon ? "All delivery objectives complete" : passengerOnBoard ? "Passenger aboard; deliver passenger" : "Pickup passenger");
    progressStepsEl.classList.toggle("hidden", isLevel2);
    pickupStepEl.classList.toggle("is-current", !flightWon && !passengerOnBoard);
    pickupStepEl.classList.toggle("is-complete", flightWon || passengerOnBoard);
    deliveryStepEl.classList.toggle("is-current", !flightWon && passengerOnBoard);
    deliveryStepEl.classList.toggle("is-complete", flightWon);
    tutorialTipEl.textContent = flightWon
      ? `Level ${currentLevel} complete! You picked up and delivered ${requiredDeliveries === 1 ? "your passenger" : "your passengers"}.`
      : isLevel2
        ? passengerOnBoard
          ? "Deliver to A or B. Fly high over the moving hazards, then slow down over the marked platform."
          : score > 0
            ? `Return to ${pickup.name} and press E to pick up the second passenger.`
            : `Pick up at ${pickup.name}; deliver to markers A and B in either order.`
        : passengerOnBoard
          ? `Step 2 of 2: Follow marker 2 to ${destination.name}. Fly above the obstacles, then land slowly to deliver.`
          : `Step 1 of 2: Land at ${pickup.name} and press E to board. Steer with arrows or WASD.`;
    updateTimerUI();
    updateObjectiveText();
    $("#canvas-hint").innerHTML = '<span class="hint-key">SPACE</span> gentle boost';
    const hearts = [...heartsEl.children];
    hearts.forEach((heart, index) => heart.classList.toggle("empty", index >= comfort));
    heartsEl.setAttribute("aria-label", `${comfort} of 3 flight comfort hearts remaining`);
  }

  function transitionTo(nextState) {
    if (state !== nextState && !allowedTransitions[state].includes(nextState)) {
      throw new Error(`Invalid game state transition: ${state} -> ${nextState}`);
    }

    state = nextState;
    $("#start-overlay").classList.toggle("hidden", state !== GAME_STATE.READY);
    $("#end-overlay").classList.toggle("hidden", state !== GAME_STATE.WON && state !== GAME_STATE.LOST);
    $("#pause-indicator").classList.toggle("hidden", state !== GAME_STATE.PAUSED);
    updateObjectiveText();
    updateInteractionPrompt();
  }

  function resetFlight(level) {
    if (!levelRoutes[level]) throw new RangeError(`Unknown level: ${level}`);
    currentLevel = level;
    selectedLevel = level;
    flightDuration = levelFlightDurations[currentLevel];
    passengerOnBoard = false;
    score = 0;
    remainingTime = flightDuration;
    comfort = 3;
    routeIndex = 0;
    for (const target of level2DeliveryTargets) target.completed = false;
    pickup = levelRoutes[currentLevel].pickup;
    destination = currentLevel === 2
      ? level2DeliveryTargets.find((target) => !target.completed).platform
      : levelRoutes[currentLevel].destination;
    interactionPlatform = null;
    deliveryEffect = null;
    pickupEffect = null;
    landingFeedbackKey = null;
    landingFeedbackUntil = 0;
    taxi.x = pickup.x + 39;
    taxi.y = pickup.y - 54;
    taxi.vx = 0;
    taxi.vy = 0;
    taxi.angle = 0;
    taxi.bob = 0;
    taxi.facing = 1;
    taxi.invulnerable = 0;
    worldTime = 0;
    lastTime = 0;
    toast = "";
    toastUntil = 0;
    keys.clear();
    touchKeys.clear();
    $("#completion-stats").classList.add("hidden");
    $("#continue-button").classList.add("hidden");
  }

  function newFlight(level = selectedLevel) {
    resetFlight(level);
    transitionTo(GAME_STATE.PLAYING);
    setToast("Welcome aboard, captain!", 2400);
    updateRouteUI();
    updateInteractionPrompt();
  }

  function finishFlight(outcome, reason = "comfort") {
    if (outcome !== GAME_STATE.WON && outcome !== GAME_STATE.LOST) {
      throw new Error(`Invalid flight outcome: ${outcome}`);
    }

    const won = outcome === GAME_STATE.WON;
    const requiredDeliveries = getRequiredDeliveries();
    const passengerLabel = requiredDeliveries === 1 ? "passenger" : "passengers";
    transitionTo(outcome);
    $("#completion-stats").classList.toggle("hidden", !won);
    $("#completion-score").textContent = `${score} ${score === 1 ? "star" : "stars"}`;
    $("#completion-time").textContent = formatClock((flightDuration - remainingTime) / 1000);
    $("#continue-button").classList.toggle("hidden", !won);
    continueButtonLabelEl.textContent = currentLevel === 1 ? "Continue" : "Level Select";
    $("#again-button-label").textContent = `${won ? "Restart" : "Retry"} Level ${currentLevel}`;
    $("#end-icon").textContent = won ? "🌤️" : reason === "time" ? "⏱️" : "🛟";
    $("#end-eyebrow").textContent = won ? "NICE FLYING" : reason === "time" ? "TIME’S UP" : "TIME FOR A SOFT LANDING";
    $("#end-title").textContent = won ? `Level ${currentLevel} complete!` : reason === "time" ? "Your flight time ran out." : "Let’s try that again.";
    $("#end-copy").textContent = won
      ? `You completed Level ${currentLevel} and delivered ${score} ${passengerLabel} with ${score} ${score === 1 ? "star" : "stars"}.`
      : reason === "time"
        ? `You delivered ${score} of ${requiredDeliveries} ${passengerLabel}. Fly again to complete the route.`
        : `You delivered ${score} of ${requiredDeliveries} ${passengerLabel}. Your passenger is safe and sound.`;
    updateRouteUI();
    $("#again-button").focus();
  }

  function returnToMainMenu() {
    updateReadyScreen();
    resetFlight(selectedLevel);
    transitionTo(GAME_STATE.READY);
    updateRouteUI();
    $("#start-button").focus();
  }

  function continueToLevelSelect() {
    if (state !== GAME_STATE.WON) return;
    if (currentLevel === 1) {
      localStorage.setItem(level2UnlockKey, "true");
      level2Unlocked = true;
    }
    returnToMainMenu();
  }

  function togglePause() {
    if (state === GAME_STATE.PLAYING) {
      transitionTo(GAME_STATE.PAUSED);
      keys.clear();
      touchKeys.clear();
    } else if (state === GAME_STATE.PAUSED) {
      transitionTo(GAME_STATE.PLAYING);
    }
  }

  function active(name) {
    return keys.has(name) || touchKeys.has(name);
  }

  function updatePlatformInteraction() {
    let nearestPlatform = null;
    let nearestDistance = Infinity;
    for (const platform of platforms) {
      const distance = Math.hypot(taxi.x - platform.x, taxi.y + taxiLandingPointOffsetY - platform.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestPlatform = platform;
      }
    }

    const nextPlatform = nearestDistance < platformInteractionRadius ? nearestPlatform : null;
    if (nextPlatform !== interactionPlatform) {
      interactionPlatform = nextPlatform;
      landingFeedbackKey = null;
      updateObjectiveText();
    }
  }

  function getTaxiLocalPoint(pointX, pointY, x = taxi.x, y = taxi.y, angle = taxi.angle) {
    const dx = pointX - x;
    const dy = pointY - (y + taxiCollisionShape.centerYOffset);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x: dx * cos + dy * sin,
      y: -dx * sin + dy * cos
    };
  }

  function approachPlatform(platform) {
    if (!isLandingReady(platform)) return false;
    taxi.x = platform.x + 31;
    taxi.y = platform.y - 31;
    taxi.vx *= .45;
    taxi.vy *= .45;
    return true;
  }

  function isWithinLandingArea(platform) {
    const dx = taxi.x - platform.x;
    const dy = taxi.y + taxiLandingPointOffsetY - platform.y;
    return Math.hypot(dx, dy) < landingRadius;
  }

  function isLandingReady(platform) {
    const speed = Math.hypot(taxi.vx, taxi.vy);
    return isWithinLandingArea(platform) && speed < landingSpeedLimit;
  }

  function taxiOverlapsCircle(centerX, centerY, radius, x = taxi.x, y = taxi.y, angle = taxi.angle) {
    const localPoint = getTaxiLocalPoint(centerX, centerY, x, y, angle);
    const closestX = Math.max(-taxiCollisionShape.halfWidth, Math.min(taxiCollisionShape.halfWidth, localPoint.x));
    const closestY = Math.max(-taxiCollisionShape.halfHeight, Math.min(taxiCollisionShape.halfHeight, localPoint.y));
    return (localPoint.x - closestX) ** 2 + (localPoint.y - closestY) ** 2 < radius ** 2;
  }

  function taxiOverlapsStaticObstacle(obstacle, x = taxi.x, y = taxi.y, angle = taxi.angle) {
    const localPoint = getTaxiLocalPoint(obstacle.x, obstacle.y, x, y, angle);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    if (obstacle.type === "rock") {
      const closestX = Math.max(-taxiCollisionShape.halfWidth, Math.min(taxiCollisionShape.halfWidth, localPoint.x));
      const closestY = Math.max(-taxiCollisionShape.halfHeight, Math.min(taxiCollisionShape.halfHeight, localPoint.y));
      return (localPoint.x - closestX) ** 2 + (localPoint.y - closestY) ** 2 < obstacle.radius ** 2;
    }

    const obstacleHalfWidth = obstacle.width / 2;
    const obstacleHalfHeight = obstacle.height / 2;
    const taxiOnLocalX = taxiCollisionShape.halfWidth + obstacleHalfWidth * Math.abs(cos) + obstacleHalfHeight * Math.abs(sin);
    const taxiOnLocalY = taxiCollisionShape.halfHeight + obstacleHalfWidth * Math.abs(sin) + obstacleHalfHeight * Math.abs(cos);
    if (Math.abs(localPoint.x) > taxiOnLocalX || Math.abs(localPoint.y) > taxiOnLocalY) return false;

    const dx = obstacle.x - x;
    const dy = obstacle.y - (y + taxiCollisionShape.centerYOffset);
    const taxiOnWorldX = taxiCollisionShape.halfWidth * Math.abs(cos) + taxiCollisionShape.halfHeight * Math.abs(sin);
    const taxiOnWorldY = taxiCollisionShape.halfWidth * Math.abs(sin) + taxiCollisionShape.halfHeight * Math.abs(cos);
    return Math.abs(dx) <= taxiOnWorldX + obstacleHalfWidth
      && Math.abs(dy) <= taxiOnWorldY + obstacleHalfHeight;
  }

  function resolveStaticObstacleCollision(previousX, previousY, previousAngle) {
    for (const obstacle of staticObstacles) {
      if (!taxiOverlapsStaticObstacle(obstacle)) continue;

      taxi.x = previousX;
      taxi.y = previousY;
      taxi.angle = previousAngle;
      taxi.vx *= -.35;
      taxi.vy *= -.35;
      if (taxi.invulnerable <= 0) {
        taxi.invulnerable = 600;
        setToast("Bumped an obstacle! Find another path.", 1600);
        playChime(300);
      }
      return true;
    }
    return false;
  }

  function getLevel2HazardPosition(hazard) {
    const phase = worldTime / hazard.period * Math.PI * 2 + hazard.phase;
    return {
      x: hazard.x + Math.sin(phase) * hazard.amplitudeX,
      y: hazard.y + Math.cos(phase) * hazard.amplitudeY
    };
  }

  function registerAirborneHazardHit(message) {
    comfort -= 1;
    taxi.invulnerable = 1500;
    taxi.vx *= -.68;
    taxi.vy = Math.min(taxi.vy - 1.25, -1.6);
    setToast(comfort > 0 ? message : "A little turbulence!", 1800);
    playChime(260);
    heartsEl.children[Math.max(0, comfort)].classList.add("empty");
    heartsEl.setAttribute("aria-label", `${comfort} of 3 flight comfort hearts remaining`);
    if (comfort <= 0) finishFlight(GAME_STATE.LOST);
  }

  function resolveAirborneHazardCollision() {
    if (taxi.invulnerable > 0 || currentLevel !== 2) return;

    for (const obstacle of obstacles) {
      const ox = obstacle.x + Math.sin(worldTime * .0007 + obstacle.phase) * 7;
      const oy = obstacle.y + Math.cos(worldTime * .0008 + obstacle.phase) * 5;
      if (taxiOverlapsCircle(ox, oy, obstacle.r)) {
        registerAirborneHazardHit("Bumpy clouds! Take it easy.");
        return;
      }
    }

    for (const hazard of level2Hazards) {
      const position = getLevel2HazardPosition(hazard);
      if (taxiOverlapsCircle(position.x, position.y, hazard.radius)) {
        registerAirborneHazardHit("Watch the moving hazards! Find a clear path.");
        return;
      }
    }
  }

  function handleLanding() {
    if (!passengerOnBoard || !interactionPlatform) return;

    const deliveryTarget = currentLevel === 2
      ? level2DeliveryTargets.find((target) => !target.completed && target.platform === interactionPlatform)
      : interactionPlatform === destination ? { platform: destination } : null;
    const landingSpeed = Math.hypot(taxi.vx, taxi.vy);
    if (!deliveryTarget) {
      if (isWithinLandingArea(interactionPlatform) && landingSpeed < landingSpeedLimit) {
        setLandingFeedback(
          `wrong-platform:${interactionPlatform.name}`,
          "Wrong platform!"
        );
      }
      return;
    }

    if (!isLandingReady(deliveryTarget.platform)) {
      if (isWithinLandingArea(deliveryTarget.platform) && landingSpeed >= landingSpeedLimit) {
        setLandingFeedback(
          `hard-landing:${deliveryTarget.platform.name}`,
          "Too fast! Slow down to land."
        );
      }
      return;
    }
    if (!approachPlatform(deliveryTarget.platform)) return;

    const deliveredPlatform = deliveryTarget.platform;
    landingFeedbackKey = null;
    destination = deliveredPlatform;
    if (currentLevel === 2) deliveryTarget.completed = true;
    deliveryEffect = {
      platform: deliveredPlatform,
      startX: taxi.x + 5,
      startY: taxi.y - 2,
      startedAt: worldTime
    };
    pickupEffect = null;
    score += 1;
    routeIndex += 1;
    passengerOnBoard = false;
    playChime(880);

    if (score >= getRequiredDeliveries()) {
      setToast(currentLevel === 2
        ? `${deliveredPlatform.name} reached! Both targets complete.`
        : "Passenger delivered! +1 star", 2300);
      finishFlight(GAME_STATE.WON);
      return;
    }

    if (currentLevel === 2) {
      pickup = levelRoutes[2].pickup;
      destination = level2DeliveryTargets.find((target) => !target.completed).platform;
      setToast(`${deliveredPlatform.name} complete! Return to ${pickup.name} for the next fare.`, 2600);
    } else {
      pickup = destination;
      let nextIndex = (platforms.indexOf(destination) + 2 + routeIndex) % platforms.length;
      if (platforms[nextIndex] === pickup) nextIndex = (nextIndex + 1) % platforms.length;
      destination = platforms[nextIndex];
      setToast("Passenger delivered! +1 star", 2300);
    }
    updateRouteUI();
  }

  function tryPickupPassenger() {
    if (state !== GAME_STATE.PLAYING || passengerOnBoard || interactionPlatform !== pickup || !approachPlatform(pickup)) return;
    pickupEffect = {
      startX: pickup.x - 30,
      startY: pickup.y - 19,
      endX: taxi.x + 5,
      endY: taxi.y - 4,
      startedAt: worldTime
    };
    passengerOnBoard = true;
    setToast(currentLevel === 2
      ? "Passenger aboard! Deliver to either open target."
      : "Passenger aboard! Off to " + destination.name + "!", 2600);
    playChime(740);
    updateRouteUI();
    updateInteractionPrompt();
  }

  function update(delta) {
    const requiredDeliveries = getRequiredDeliveries();
    if (state !== GAME_STATE.PLAYING) return;
    remainingTime = Math.max(0, remainingTime - delta);
    updateTimerUI();
    if (remainingTime === 0) {
      finishFlight(score >= requiredDeliveries ? GAME_STATE.WON : GAME_STATE.LOST, "time");
      return;
    }
    const dt = Math.min(delta, 34) / 16.667;
    const previousX = taxi.x;
    const previousY = taxi.y;
    const previousAngle = taxi.angle;
    worldTime += delta;
    if (deliveryEffect && worldTime - deliveryEffect.startedAt >= deliveryAnimationDuration) {
      deliveryEffect = null;
    }
    if (pickupEffect && worldTime - pickupEffect.startedAt >= pickupAnimationDuration) {
      pickupEffect = null;
    }
    let ax = 0;
    let ay = 0;
    if (active("left")) ax -= .15;
    if (active("right")) ax += .15;
    if (active("up")) ay -= .15;
    if (active("down")) ay += .15;
    const inputMagnitude = Math.hypot(ax, ay);
    if (inputMagnitude > .15) {
      ax *= .15 / inputMagnitude;
      ay *= .15 / inputMagnitude;
    }
    if (active("boost")) {
      ax *= 1.43;
      ay *= 1.43;
    }
    taxi.vx = (taxi.vx + ax * dt) * Math.pow(.982, dt);
    taxi.vy = (taxi.vy + ay * dt) * Math.pow(.982, dt);
    if (Math.abs(taxi.vx) > .12) taxi.facing = Math.sign(taxi.vx);
    const maxSpeed = active("boost") ? boostMaxSpeed : standardMaxSpeed;
    const speed = Math.hypot(taxi.vx, taxi.vy);
    if (speed > maxSpeed) {
      taxi.vx = taxi.vx / speed * maxSpeed;
      taxi.vy = taxi.vy / speed * maxSpeed;
    }
    taxi.x += taxi.vx * dt;
    taxi.y += taxi.vy * dt;
    taxi.bob += delta * .006;
    taxi.invulnerable = Math.max(0, taxi.invulnerable - delta);
    const targetAngle = Math.max(-.35, Math.min(.35, taxi.vy * .1 - taxi.vx * .035));
    taxi.angle += (targetAngle - taxi.angle) * .12 * dt;

    if (taxi.x < playBounds.left) {
      taxi.x = playBounds.left;
      if (taxi.vx < 0) taxi.vx = 0;
    } else if (taxi.x > playBounds.right) {
      taxi.x = playBounds.right;
      if (taxi.vx > 0) taxi.vx = 0;
    }
    if (taxi.y < playBounds.top) {
      taxi.y = playBounds.top;
      if (taxi.vy < 0) taxi.vy = 0;
    } else if (taxi.y > playBounds.bottom) {
      taxi.y = playBounds.bottom;
      if (taxi.vy > 0) taxi.vy = 0;
    }
    resolveStaticObstacleCollision(previousX, previousY, previousAngle);
    resolveAirborneHazardCollision();
    if (state !== GAME_STATE.PLAYING) return;
    updatePlatformInteraction();
    handleLanding();
    updateInteractionPrompt();
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, 540);
    gradient.addColorStop(0, "#a9ddf2");
    gradient.addColorStop(.66, "#d4eff5");
    gradient.addColorStop(1, "#e5f5ee");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 960, 540);
    const sun = ctx.createRadialGradient(785, 88, 8, 785, 88, 105);
    sun.addColorStop(0, "rgba(255,247,205,.74)");
    sun.addColorStop(1, "rgba(255,247,205,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(660, 0, 250, 210);
    ctx.fillStyle = "rgba(255,244,197,.87)";
    ctx.beginPath();
    ctx.arc(785, 88, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.36)";
    ctx.beginPath();
    ctx.moveTo(0, 347); ctx.bezierCurveTo(150, 308, 220, 361, 350, 338);
    ctx.bezierCurveTo(500, 306, 650, 364, 785, 332);
    ctx.bezierCurveTo(860, 315, 917, 329, 960, 315);
    ctx.lineTo(960, 540); ctx.lineTo(0, 540); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.24)";
    ctx.beginPath();
    ctx.moveTo(0, 423); ctx.bezierCurveTo(155, 394, 220, 431, 394, 412);
    ctx.bezierCurveTo(572, 390, 699, 434, 830, 408);
    ctx.bezierCurveTo(887, 396, 920, 404, 960, 395);
    ctx.lineTo(960, 540); ctx.lineTo(0, 540); ctx.fill();
    for (const cloud of clouds) {
      const x = cloud.x + Math.sin(worldTime * .00016 * cloud.speed) * cloud.drift;
      drawCloud(x, cloud.y, cloud.s, .52);
    }
    drawSkySparkles();
    drawBirds();
  }

  function drawCloud(x, y, scale, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const cloudFill = ctx.createLinearGradient(x, y - 18 * scale, x, y + 15 * scale);
    cloudFill.addColorStop(0, "#fff");
    cloudFill.addColorStop(1, "#e8f7fb");
    ctx.fillStyle = cloudFill;
    ctx.beginPath();
    ctx.ellipse(x - 25 * scale, y + 5 * scale, 25 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x, y - 3 * scale, 29 * scale, 19 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 25 * scale, y + 5 * scale, 24 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSkySparkles() {
    ctx.save();
    for (const sparkle of skySparkles) {
      const pulse = .35 + (Math.sin(worldTime * .002 + sparkle.phase) + 1) * .22;
      const drift = Math.sin(worldTime * .00035 + sparkle.phase) * 4;
      const size = 1.4 + pulse;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(sparkle.x + drift, sparkle.y - size * 2);
      ctx.lineTo(sparkle.x + drift + size * .55, sparkle.y - size * .55);
      ctx.lineTo(sparkle.x + drift + size * 2, sparkle.y);
      ctx.lineTo(sparkle.x + drift + size * .55, sparkle.y + size * .55);
      ctx.lineTo(sparkle.x + drift, sparkle.y + size * 2);
      ctx.lineTo(sparkle.x + drift - size * .55, sparkle.y + size * .55);
      ctx.lineTo(sparkle.x + drift - size * 2, sparkle.y);
      ctx.lineTo(sparkle.x + drift - size * .55, sparkle.y - size * .55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBirds() {
    ctx.save();
    ctx.strokeStyle = "rgba(75,133,156,.54)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const offset = (worldTime * .025) % 75;
    for (let i = 0; i < 3; i++) {
      const x = 420 + i * 18 - offset;
      const y = 225 + i * 7 + Math.sin(worldTime * .002 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.quadraticCurveTo(x, y - 5, x + 5, y);
      ctx.quadraticCurveTo(x + 10, y - 5, x + 15, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlatformLandmark(platform) {
    const x = platform.x + 22 * platform.size;
    const y = platform.y;
    const scale = platform.size;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (platform.landmark === "tree") {
      ctx.strokeStyle = "#98704f";
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(x, y - 5 * scale);
      ctx.lineTo(x, y - 18 * scale);
      ctx.stroke();
      ctx.fillStyle = "#59b987";
      for (const leaf of [[-5, -17], [0, -21], [5, -17]]) {
        ctx.beginPath();
        ctx.arc(x + leaf[0] * scale, y + leaf[1] * scale, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f3bd55";
      ctx.beginPath();
      ctx.arc(x - 3 * scale, y - 14 * scale, 1.6 * scale, 0, Math.PI * 2);
      ctx.arc(x + 4 * scale, y - 19 * scale, 1.6 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (platform.landmark === "lighthouse") {
      ctx.fillStyle = "#fff8e9";
      roundRect(ctx, x - 5 * scale, y - 24 * scale, 10 * scale, 20 * scale, 2 * scale);
      ctx.fill();
      ctx.fillStyle = "#e98f82";
      ctx.fillRect(x - 5 * scale, y - 15 * scale, 10 * scale, 4 * scale);
      ctx.fillStyle = "#f2c56c";
      ctx.fillRect(x - 7 * scale, y - 25 * scale, 14 * scale, 3 * scale);
      ctx.fillStyle = "#7daebe";
      ctx.fillRect(x - 2 * scale, y - 21 * scale, 4 * scale, 4 * scale);
    } else if (platform.landmark === "palm") {
      ctx.strokeStyle = "#a97852";
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(x - 2 * scale, y - 5 * scale);
      ctx.quadraticCurveTo(x + 2 * scale, y - 14 * scale, x, y - 22 * scale);
      ctx.stroke();
      ctx.strokeStyle = "#4da978";
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(x, y - 21 * scale);
      ctx.lineTo(x - 11 * scale, y - 25 * scale);
      ctx.moveTo(x, y - 21 * scale);
      ctx.lineTo(x + 11 * scale, y - 25 * scale);
      ctx.moveTo(x, y - 21 * scale);
      ctx.lineTo(x - 8 * scale, y - 17 * scale);
      ctx.moveTo(x, y - 21 * scale);
      ctx.lineTo(x + 8 * scale, y - 17 * scale);
      ctx.stroke();
    } else if (platform.landmark === "windmill") {
      ctx.fillStyle = "#fff8e9";
      ctx.beginPath();
      ctx.moveTo(x - 5 * scale, y - 4 * scale);
      ctx.lineTo(x - 3 * scale, y - 19 * scale);
      ctx.lineTo(x + 3 * scale, y - 19 * scale);
      ctx.lineTo(x + 5 * scale, y - 4 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#d99b42";
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(x, y - 19 * scale);
      ctx.lineTo(x, y - 29 * scale);
      ctx.moveTo(x - 9 * scale, y - 24 * scale);
      ctx.lineTo(x + 9 * scale, y - 24 * scale);
      ctx.stroke();
      ctx.fillStyle = "#e9a978";
      ctx.beginPath();
      ctx.arc(x, y - 24 * scale, 2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (platform.landmark === "flowers") {
      for (const flower of [[-5, -13, "#f5bb55"], [4, -17, "#f18f9a"], [12, -12, "#fff5dc"]]) {
        const fx = x + flower[0] * scale;
        const fy = y + flower[1] * scale;
        ctx.strokeStyle = "#59ad7b";
        ctx.lineWidth = 1.2 * scale;
        ctx.beginPath();
        ctx.moveTo(fx, y - 4 * scale);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.fillStyle = flower[2];
        ctx.beginPath();
        ctx.arc(fx, fy, 3 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (platform.landmark === "dock") {
      ctx.strokeStyle = "#9c7756";
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(x - 8 * scale, y - 14 * scale);
      ctx.lineTo(x - 8 * scale, y - 4 * scale);
      ctx.moveTo(x + 8 * scale, y - 14 * scale);
      ctx.lineTo(x + 8 * scale, y - 4 * scale);
      ctx.stroke();
      ctx.fillStyle = "#d8aa6a";
      for (let plank = 0; plank < 3; plank++) {
        ctx.fillRect(x - 10 * scale, y - (14 - plank * 3) * scale, 20 * scale, 2 * scale);
      }
      ctx.fillStyle = "#fff8e9";
      ctx.fillRect(x - 3 * scale, y - 22 * scale, 6 * scale, 7 * scale);
    } else if (platform.landmark === "flag") {
      ctx.strokeStyle = "#9c7756";
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(x, y - 4 * scale);
      ctx.lineTo(x, y - 25 * scale);
      ctx.stroke();
      ctx.fillStyle = "#ee8b83";
      ctx.beginPath();
      ctx.moveTo(x, y - 24 * scale);
      ctx.lineTo(x + 12 * scale, y - 20 * scale);
      ctx.lineTo(x, y - 16 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff5dc";
      ctx.beginPath();
      ctx.arc(x, y - 25 * scale, 2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPlatform(platform, activePlatform, routeDestination) {
    const x = platform.x;
    const y = platform.y;
    const scale = platform.size;
    const w = 79 * scale;
    const level2Target = currentLevel === 2
      ? level2DeliveryTargets.find((target) => target.platform === platform)
      : null;
    const level2Pickup = currentLevel === 2 && platform === pickup;
    ctx.save();
    if (activePlatform || routeDestination || level2Target || level2Pickup) {
      const pulse = 1 + Math.sin(worldTime * .005) * .045;
      const glowColor = level2Target
        ? level2Target.completed
          ? "rgba(89,185,154,.13)"
          : level2Target.id === "dewdrop" ? "rgba(229,178,84,.18)" : "rgba(88,185,154,.18)"
        : level2Pickup || (!passengerOnBoard && platform === pickup)
          ? "rgba(89,190,160,.17)"
          : "rgba(236,179,89,.17)";
      const glow = ctx.createRadialGradient(x, y, 4, x, y, w * .95);
      glow.addColorStop(0, glowColor);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, w * .95, 40 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = level2Target
        ? level2Target.completed
          ? "rgba(89,185,154,.55)"
          : level2Target.id === "dewdrop" ? "rgba(229,178,84,.75)" : "rgba(88,185,154,.75)"
        : level2Pickup
          ? "rgba(89,190,160,.68)"
          : activePlatform
            ? (passengerOnBoard ? "rgba(236,179,89,.75)" : "rgba(89,190,160,.68)")
            : "rgba(236,179,89,.75)";
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = activePlatform ? 10 : 4;
      ctx.lineWidth = activePlatform ? 2.8 : 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.ellipse(x, y + 4, w * .73 * pulse, 28 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = "rgba(83,137,151,.13)";
    ctx.beginPath();
    ctx.ellipse(x, y + 14, w * .78, 14 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b58869";
    ctx.beginPath();
    ctx.moveTo(x - w * .65, y);
    ctx.lineTo(x - w * .48, y + 25 * scale);
    ctx.quadraticCurveTo(x, y + 42 * scale, x + w * .49, y + 25 * scale);
    ctx.lineTo(x + w * .65, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = platform.color;
    ctx.beginPath();
    ctx.ellipse(x, y, w * .7, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.31)";
    ctx.beginPath();
    ctx.ellipse(x - 6, y - 3, w * .43, 4 * scale, -.04, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5fba8c";
    for (const tuft of [-.42, -.14, .23, .48]) {
      const tx = x + w * tuft;
      ctx.beginPath();
      ctx.ellipse(tx, y - 10 * scale, 7 * scale, 4 * scale, tuft, 0, Math.PI * 2);
      ctx.fill();
    }
    drawPlatformLandmark(platform);
    if (platform === interactionPlatform) {
      const activeStop = passengerOnBoard
        ? currentLevel === 2
          ? Boolean(level2Target && !level2Target.completed)
          : platform === destination
        : platform === pickup;
      ctx.strokeStyle = activeStop
        ? (passengerOnBoard ? "rgba(236,179,89,.8)" : "rgba(89,190,160,.8)")
        : "rgba(111,157,179,.7)";
      ctx.lineWidth = 1.5;
      ctx.fillStyle = activeStop ? "rgba(89,190,160,.055)" : "rgba(111,157,179,.035)";
      ctx.beginPath();
      ctx.arc(x, y, platformInteractionRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(x, y, platformInteractionRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (level2Target) {
      ctx.fillStyle = level2Target.completed ? "#e4f4eb" : "#fff";
      ctx.beginPath();
      ctx.arc(x, y - 25 * scale, 11 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = level2Target.color;
      ctx.font = `bold ${11 * scale}px "DM Sans", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(level2Target.marker, x, y - 25 * scale);
      if (level2Target.completed) {
        ctx.fillStyle = "#4aab8d";
        ctx.beginPath();
        ctx.arc(x + 9 * scale, y - 34 * scale, 4 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${6 * scale}px "DM Sans", sans-serif`;
        ctx.fillText("✓", x + 9 * scale, y - 34 * scale);
      }
    } else if (platform === pickup || platform === destination) {
      const isPickup = platform === pickup;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x, y - 25 * scale, 11 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isPickup ? "#51b999" : "#e4ae52";
      ctx.font = `bold ${11 * scale}px "DM Sans", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const marker = currentLevel === 2 && isPickup ? "P" : state === GAME_STATE.WON ? "✓" : isPickup ? (passengerOnBoard ? "✓" : "1") : "2";
      ctx.fillText(marker, x, y - 25 * scale);
    }
    ctx.fillStyle = "#59786f";
    ctx.font = `600 ${9 * scale}px "DM Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(platform.name, x, y + 20 * scale);
    if (!passengerOnBoard && platform === pickup && (!deliveryEffect || deliveryEffect.platform !== platform)) {
      drawPassenger(x - 30, y - 19);
    }
    ctx.restore();
  }

  function drawPassenger(x, y) {
    ctx.save();
    ctx.fillStyle = "rgba(59,95,115,.1)";
    ctx.beginPath();
    ctx.ellipse(x, y + 11, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f3c7a0";
    ctx.beginPath();
    ctx.arc(x, y - 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f08c76";
    ctx.beginPath();
    ctx.arc(x, y - 1, 5.2, Math.PI, 0);
    ctx.lineTo(x + 5, y - 1);
    ctx.fill();
    ctx.fillStyle = "#7aafca";
    ctx.beginPath();
    ctx.roundRect(x - 5, y + 4, 10, 9, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawObstacle(obstacle) {
    const x = obstacle.x + Math.sin(worldTime * .0007 + obstacle.phase) * 7;
    const y = obstacle.y + Math.cos(worldTime * .0008 + obstacle.phase) * 5;
    ctx.save();
    if (obstacle.type === "balloon") {
      ctx.strokeStyle = "#ca8d78";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + obstacle.r - 3);
      ctx.quadraticCurveTo(x - 3, y + obstacle.r + 9, x + 2, y + obstacle.r + 15);
      ctx.stroke();
      ctx.fillStyle = obstacle.color;
      ctx.beginPath();
      ctx.ellipse(x, y, obstacle.r * .72, obstacle.r, -.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.68)";
      ctx.beginPath();
      ctx.ellipse(x - 5, y - 6, 4, 7, -.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 1); ctx.lineTo(x, y + 1); ctx.lineTo(x - 4, y + 3);
      ctx.moveTo(x + 1, y - 1); ctx.lineTo(x + 5, y + 1); ctx.lineTo(x + 1, y + 3);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2; ctx.stroke();
    } else {
      drawCloud(x, y, .64, .96);
      ctx.fillStyle = "#8bafbd";
      ctx.beginPath();
      ctx.arc(x - 2, y + 1, 1.25, 0, Math.PI * 2);
      ctx.arc(x + 6, y + 1, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLevel2Hazard(hazard) {
    const position = getLevel2HazardPosition(hazard);
    if (hazard.type === "cloud") {
      drawCloud(position.x, position.y, .76, .96);
      ctx.save();
      ctx.fillStyle = "#efb95e";
      ctx.beginPath();
      ctx.arc(position.x + 19, position.y - 12, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 7px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", position.x + 19, position.y - 12);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.rotate(Math.sin(worldTime * .0007 + hazard.phase) * .08);
    ctx.strokeStyle = "#718b99";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-17, -3);
    ctx.lineTo(-8, -1);
    ctx.moveTo(8, -1);
    ctx.lineTo(17, -3);
    ctx.stroke();
    for (const rotorX of [-17, 17]) {
      ctx.save();
      ctx.translate(rotorX, -3);
      ctx.rotate(worldTime * .006);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(0, -3);
      ctx.lineTo(0, 3);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#e99479";
    roundRect(ctx, -10, -6, 20, 12, 5);
    ctx.fill();
    ctx.fillStyle = "#dff7f4";
    roundRect(ctx, -4, -4, 8, 6, 2);
    ctx.fill();
    ctx.fillStyle = "#f4c767";
    ctx.beginPath();
    ctx.arc(8, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLevel2Hazards() {
    if (currentLevel !== 2) return;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.45)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    for (const hazard of level2Hazards) {
      ctx.beginPath();
      ctx.ellipse(hazard.x, hazard.y, hazard.amplitudeX, hazard.amplitudeY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    for (const hazard of level2Hazards) drawLevel2Hazard(hazard);
  }

  function drawStaticObstacle(obstacle) {
    ctx.save();
    if (obstacle.type === "rock") {
      ctx.fillStyle = "rgba(54,91,107,.13)";
      ctx.beginPath();
      ctx.ellipse(obstacle.x, obstacle.y + 21, 29, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#819aa4";
      ctx.beginPath();
      ctx.moveTo(obstacle.x - 24, obstacle.y + 9);
      ctx.lineTo(obstacle.x - 18, obstacle.y - 12);
      ctx.lineTo(obstacle.x - 3, obstacle.y - 25);
      ctx.lineTo(obstacle.x + 14, obstacle.y - 18);
      ctx.lineTo(obstacle.x + 24, obstacle.y + 5);
      ctx.lineTo(obstacle.x + 12, obstacle.y + 17);
      ctx.lineTo(obstacle.x - 13, obstacle.y + 17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.3)";
      ctx.beginPath();
      ctx.moveTo(obstacle.x - 17, obstacle.y - 10);
      ctx.lineTo(obstacle.x - 3, obstacle.y - 23);
      ctx.lineTo(obstacle.x + 2, obstacle.y - 7);
      ctx.lineTo(obstacle.x - 8, obstacle.y - 2);
      ctx.closePath();
      ctx.fill();
    } else if (obstacle.type === "suspended") {
      ctx.strokeStyle = "#758e9b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(obstacle.x - 22, obstacle.y - 25);
      ctx.lineTo(obstacle.x - 22, obstacle.y + 2);
      ctx.moveTo(obstacle.x + 22, obstacle.y - 25);
      ctx.lineTo(obstacle.x + 22, obstacle.y + 2);
      ctx.stroke();
      ctx.fillStyle = "#91aab3";
      roundRect(ctx, obstacle.x - obstacle.width / 2, obstacle.y + 2, obstacle.width, 16, 5);
      ctx.fill();
      ctx.fillStyle = "#d9e8e8";
      for (let mark = -2; mark <= 2; mark++) {
        ctx.fillRect(obstacle.x + mark * 12 - 2, obstacle.y + 7, 4, 6);
      }
      ctx.fillStyle = "#f3c76c";
      ctx.beginPath();
      ctx.arc(obstacle.x - 22, obstacle.y - 25, 4, 0, Math.PI * 2);
      ctx.arc(obstacle.x + 22, obstacle.y - 25, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const left = obstacle.x - obstacle.width / 2;
      const top = obstacle.y - obstacle.height / 2;
      ctx.fillStyle = "#edb95e";
      roundRect(ctx, left, top, obstacle.width, obstacle.height, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(left, top, obstacle.width, obstacle.height, 4);
      ctx.clip();
      ctx.strokeStyle = "#fff4d8";
      ctx.lineWidth = 7;
      for (let stripe = -1; stripe < 7; stripe++) {
        ctx.beginPath();
        ctx.moveTo(left + stripe * 15, top + obstacle.height);
        ctx.lineTo(left + stripe * 15 + 13, top);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawTaxi() {
    ctx.save();
    const speed = Math.hypot(taxi.vx, taxi.vy);
    const boosted = active("boost");
    ctx.translate(taxi.x, taxi.y + Math.sin(taxi.bob) * (.8 + Math.min(speed, 3) * .22));
    ctx.scale(taxi.facing, 1);
    ctx.rotate(taxi.angle);
    if (taxi.invulnerable > 0 && Math.floor(worldTime / 110) % 2 === 0) ctx.globalAlpha = .45;
    ctx.fillStyle = "rgba(65,116,139,.15)";
    ctx.beginPath();
    ctx.ellipse(0, 18, 30, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (speed > .35) {
      const flicker = 1 + Math.sin(worldTime * .045) * .18;
      const flameLength = (4 + Math.min(speed, 3) * 1.6 + (boosted ? 5 : 0)) * flicker;
      ctx.globalAlpha = .72;
      ctx.fillStyle = boosted ? "#f5a46d" : "#8edbc9";
      ctx.beginPath();
      ctx.moveTo(-25, -2.5);
      ctx.quadraticCurveTo(-28 - flameLength * .55, 0, -25, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = "#557c92";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -17); ctx.lineTo(14, -17);
    ctx.moveTo(0, -17); ctx.lineTo(0, -23);
    ctx.stroke();
    ctx.save();
    ctx.translate(Math.sin(worldTime * .025) * 1.4, -23);
    ctx.rotate(worldTime * (.003 + speed * .0016 + (boosted ? .004 : 0)));
    ctx.fillStyle = "rgba(255,255,255,.8)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(-22, 0, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(22, 0, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#f8c861";
    ctx.beginPath();
    ctx.moveTo(-27, 6);
    ctx.quadraticCurveTo(-28, -5, -17, -8);
    ctx.lineTo(10, -8);
    ctx.quadraticCurveTo(21, -7, 26, 4);
    ctx.lineTo(28, 8);
    ctx.quadraticCurveTo(27, 14, 20, 14);
    ctx.lineTo(-19, 14);
    ctx.quadraticCurveTo(-28, 14, -27, 6);
    ctx.fill();
    roundRect(ctx, -16, -14, 12, 7, 2);
    ctx.fillStyle = "#58c4a9";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "700 5px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("T", -10, -10.5);
    ctx.fillStyle = "#fff7e2";
    ctx.beginPath();
    ctx.moveTo(-15, -6);
    ctx.quadraticCurveTo(-14, -3, -13, 3);
    ctx.lineTo(-2, 3);
    ctx.lineTo(-2, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#dff4f5";
    ctx.beginPath();
    ctx.moveTo(1, -6); ctx.lineTo(10, -6);
    ctx.quadraticCurveTo(17, -5, 20, 3);
    ctx.lineTo(1, 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(110,132,132,.72)";
    ctx.lineWidth = .8;
    ctx.beginPath();
    ctx.moveTo(-1, -5); ctx.lineTo(-1, 8);
    ctx.stroke();
    for (let index = 0; index < 6; index++) {
      ctx.fillStyle = index % 2 === 0 ? "#fff7e2" : "#d99b42";
      ctx.fillRect(-10 + index * 4, 5, 4, 3);
    }
    ctx.fillStyle = "#e5a944";
    ctx.fillRect(-18, 9, 8, 3);
    ctx.fillRect(13, 9, 8, 3);
    ctx.fillStyle = "#fff1b7";
    ctx.beginPath();
    ctx.arc(25, 6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e9897e";
    ctx.beginPath();
    ctx.arc(-25, 6, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#55768a";
    for (const wheelX of [-17, 16]) {
      ctx.beginPath();
      ctx.arc(wheelX, 14, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eff8f8";
      ctx.beginPath();
      ctx.arc(wheelX, 14, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#55768a";
    }
    if (passengerOnBoard) {
      drawPassenger(5, -2);
      const pulse = 1 + Math.sin(worldTime * .008) * .08;
      ctx.save();
      ctx.translate(22, -15);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#55bda7";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(0, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 4, 3.5, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPickupEffect() {
    if (!pickupEffect) return;
    const progress = Math.min(1, (worldTime - pickupEffect.startedAt) / pickupAnimationDuration);
    const eased = progress * progress * (3 - 2 * progress);
    const x = pickupEffect.startX + (pickupEffect.endX - pickupEffect.startX) * eased;
    const y = pickupEffect.startY + (pickupEffect.endY - pickupEffect.startY) * eased - Math.sin(progress * Math.PI) * 13;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress * .72);
    drawPassenger(x, y);
    for (let index = 0; index < 4; index++) {
      const angle = index * Math.PI / 2 + worldTime * .004;
      const radius = 8 + progress * 10;
      const sparkleX = x + Math.cos(angle) * radius;
      const sparkleY = y + Math.sin(angle) * radius;
      ctx.fillStyle = index % 2 ? "#f4bd65" : "#fff";
      ctx.beginPath();
      ctx.arc(sparkleX, sparkleY, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDeliveryEffect() {
    if (!deliveryEffect) return;
    const progress = Math.min(1, (worldTime - deliveryEffect.startedAt) / deliveryAnimationDuration);
    const travelProgress = Math.min(1, progress / .62);
    const easedTravel = travelProgress * travelProgress * (3 - 2 * travelProgress);
    const passengerX = deliveryEffect.startX + (deliveryEffect.platform.x - 30 - deliveryEffect.startX) * easedTravel;
    const passengerY = deliveryEffect.startY + (deliveryEffect.platform.y - 19 - deliveryEffect.startY) * easedTravel
      - Math.sin(travelProgress * Math.PI) * 10;

    ctx.save();
    ctx.globalAlpha = progress < .72 ? 1 : Math.max(0, 1 - (progress - .72) / .28);
    drawPassenger(passengerX, passengerY);
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = "#f4bd65";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(deliveryEffect.platform.x, deliveryEffect.platform.y - 20, 12 + progress * 34, 0, Math.PI * 2);
    ctx.stroke();

    for (let index = 0; index < 8; index++) {
      const angle = index * Math.PI / 4 + progress * .7;
      const radius = 16 + progress * 30;
      const x = deliveryEffect.platform.x + Math.cos(angle) * radius;
      const y = deliveryEffect.platform.y - 20 + Math.sin(angle) * radius * .55 - progress * 8;
      const size = 2 + Math.sin(progress * Math.PI) * 1.5;
      ctx.fillStyle = index % 2 === 0 ? "#fff3c9" : "#f4bd65";
      ctx.beginPath();
      ctx.moveTo(x, y - size * 2);
      ctx.lineTo(x + size * .6, y - size * .6);
      ctx.lineTo(x + size * 2, y);
      ctx.lineTo(x + size * .6, y + size * .6);
      ctx.lineTo(x, y + size * 2);
      ctx.lineTo(x - size * .6, y + size * .6);
      ctx.lineTo(x - size * 2, y);
      ctx.lineTo(x - size * .6, y - size * .6);
      ctx.closePath();
      ctx.fill();
    }

    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = "#fff";
    ctx.font = "800 13px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+1 STAR", deliveryEffect.platform.x, deliveryEffect.platform.y - 58 - progress * 12);
    ctx.restore();
  }

  function drawLandingLine() {
    const target = passengerOnBoard ? destination : pickup;
    const distance = Math.hypot(taxi.x - target.x, taxi.y + taxiLandingPointOffsetY - target.y);
    if (distance < 104) {
      const progress = Math.max(0, Math.min(1, (104 - distance) / 63));
      ctx.save();
      ctx.strokeStyle = passengerOnBoard ? "rgba(224,169,85,.72)" : "rgba(71,175,145,.72)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(target.x, target.y, 37, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawToast() {
    if (!toast || worldTime > toastUntil || state !== GAME_STATE.PLAYING) return;
    ctx.save();
    ctx.font = "700 13px 'DM Sans', sans-serif";
    const width = ctx.measureText(toast).width + 30;
    ctx.fillStyle = "rgba(255,255,255,.91)";
    roundRect(ctx, 480 - width / 2, 54, width, 34, 12);
    ctx.fill();
    ctx.fillStyle = "#42647a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(toast, 480, 71);
    ctx.restore();
  }

  function roundRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    for (const platform of platforms) {
      drawPlatform(platform, platform === (passengerOnBoard ? destination : pickup), platform === destination);
    }
    drawLandingLine();
    if (currentLevel === 2) {
      for (const obstacle of obstacles) drawObstacle(obstacle);
    }
    drawLevel2Hazards();
    for (const obstacle of staticObstacles) drawStaticObstacle(obstacle);
    drawPickupEffect();
    drawTaxi();
    drawDeliveryEffect();
    drawToast();
    if (state === GAME_STATE.PAUSED) {
      ctx.fillStyle = "rgba(246,252,253,.28)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  function frame(timestamp) {
    const delta = lastTime ? timestamp - lastTime : 16;
    lastTime = timestamp;
    update(delta);
    render();
    requestAnimationFrame(frame);
  }

  const keyMap = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    Space: "boost"
  };
  window.addEventListener("keydown", (event) => {
    if (keyMap[event.code]) {
      event.preventDefault();
      keys.add(keyMap[event.code]);
    }
    if (event.code === "KeyP" && !event.repeat) togglePause();
    if (event.code === "KeyE" && !event.repeat) {
      event.preventDefault();
      tryPickupPassenger();
    }
    if (event.code === "Enter" && (state === GAME_STATE.READY || state === GAME_STATE.WON || state === GAME_STATE.LOST)) newFlight();
  });
  window.addEventListener("keyup", (event) => {
    if (keyMap[event.code]) keys.delete(keyMap[event.code]);
  });
  window.addEventListener("blur", () => {
    keys.clear();
    touchKeys.clear();
  });
  document.querySelectorAll("[data-control]").forEach((button) => {
    const key = button.dataset.control;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      touchKeys.add(key);
      button.setPointerCapture(event.pointerId);
    });
    const release = () => touchKeys.delete(key);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });
  $("#start-button").addEventListener("click", () => newFlight());
  replayLevel1ButtonEl.addEventListener("click", () => newFlight(1));
  $("#again-button").addEventListener("click", () => newFlight());
  $("#continue-button").addEventListener("click", continueToLevelSelect);
  $("#restart-button").addEventListener("click", () => newFlight());
  $("#home-button").addEventListener("click", (event) => {
    event.preventDefault();
    returnToMainMenu();
  });
  $("#end-menu-button").addEventListener("click", returnToMainMenu);
  $("#sound-button").addEventListener("click", () => {
    muted = !muted;
    $("#sound-button").setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
    $("#sound-button").title = muted ? "Turn sound on" : "Turn sound off";
    $("#sound-button").innerHTML = muted
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="m17 9 5 6m0-6-5 6"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11"/></svg>';
    if (!muted) playChime(660);
  });

  updateReadyScreen();
  resetFlight(selectedLevel);
  updateRouteUI();
  requestAnimationFrame(frame);
})();
