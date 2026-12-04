// ==================== fake-game.js (Russ, TEMPORARY) ====================
// A stand-in for Fred's game.js so the UI can be built and tested now.
// It follows the "Shared names" in the split doc. When Fred's game.js is
// ready, delete this file and load game.js in index.html instead.
// It uses a plain array, not the Queue class: that is Fred's job.

const FOODS = [
    { id: "siomai",  name: "Siomai Rice",    icon: "🍚" },
    { id: "adobo",   name: "Chicken Adobo",  icon: "🍗" },
    { id: "pancit",  name: "Pancit Canton",  icon: "🍜" },
    { id: "gulaman", name: "Sago't Gulaman", icon: "🥤" }
];

const FAKE_MODES = {
    easy:   { arriveEvery: 4, patience: 14 },
    normal: { arriveEvery: 3, patience: 10 },
    hard:   { arriveEvery: 2, patience: 7 }
};

let fakeLine = [];
let fakeTimerId = null;
let fakeNextNumber = 1;
let fakeArrivalClock = 0;
let fakeState = {
    status: "menu", difficulty: "normal",
    served: 0, target: 10, timeLeft: 60, walkOuts: 0, wrong: 0
};

// Russ's callbacks are optional here, so the fake works before they exist.
function fakeCall(name, arg) {
    if (typeof window[name] === "function") {
        window[name](arg);
    }
}

function fakeTick() {
    const mode = FAKE_MODES[fakeState.difficulty];
    const step = 0.1; // seconds per tick

    fakeState.timeLeft = Math.max(0, fakeState.timeLeft - step);

    fakeArrivalClock += step;
    if (fakeArrivalClock >= mode.arriveEvery && fakeLine.length < 6) {
        fakeArrivalClock = 0;
        const food = FOODS[Math.floor(Math.random() * FOODS.length)];
        const customer = {
            number: fakeNextNumber++,
            order: food.id,
            patience: mode.patience,
            maxPatience: mode.patience
        };
        fakeLine.push(customer);
        fakeCall("onArrive", customer);
    }

    const front = fakeLine[0];
    if (front) {
        front.patience -= step;
        if (front.patience <= 0) {
            fakeLine.shift();
            fakeState.walkOuts += 1;
            fakeCall("onWalkOut", front);
        }
    }

    if (fakeState.served >= fakeState.target) {
        fakeEnd("won");
    } else if (fakeState.timeLeft <= 0 || fakeState.walkOuts >= 3) {
        fakeEnd("lost");
    } else {
        fakeCall("onTick", getState());
    }
}

function fakeEnd(status) {
    clearInterval(fakeTimerId);
    fakeTimerId = null;
    fakeState.status = status;
    fakeCall("onShiftEnd", getState());
}

function startShift(difficulty) {
    clearInterval(fakeTimerId);
    fakeLine = [];
    fakeNextNumber = 1;
    fakeArrivalClock = 99; // first customer arrives on the first tick
    fakeState = {
        status: "playing", difficulty: difficulty || "normal",
        served: 0, target: 10, timeLeft: 60, walkOuts: 0, wrong: 0
    };
    fakeTimerId = setInterval(fakeTick, 100);
    fakeCall("onTick", getState());
}

function serveFood(foodId) {
    if (fakeState.status !== "playing") return "closed";
    const front = fakeLine[0];
    if (!front) return "empty";
    if (front.order !== foodId) {
        fakeState.wrong += 1;
        fakeCall("onWrong", front);
        return "wrong";
    }
    fakeLine.shift();
    fakeState.served += 1;
    fakeCall("onServed", front);
    return "served";
}

function pauseShift() {
    if (fakeState.status !== "playing") return;
    clearInterval(fakeTimerId);
    fakeTimerId = null;
    fakeState.status = "paused";
}

function resumeShift() {
    if (fakeState.status !== "paused") return;
    fakeState.status = "playing";
    fakeTimerId = setInterval(fakeTick, 100);
}

function quitShift() {
    clearInterval(fakeTimerId);
    fakeTimerId = null;
    fakeLine = [];
    fakeState.status = "menu";
}

function getState() { return Object.assign({}, fakeState); }
function getLine()  { return fakeLine.slice(); } // front customer first

function playSfx(name) { /* Fred's audio.js does the real sounds */ }
function setSound(on)  { /* Fred's audio.js does the real sounds */ }
