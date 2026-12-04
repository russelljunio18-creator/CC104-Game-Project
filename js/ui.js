// ==================== ui.js (Russ) ====================
// Everything on screen: screens, buttons, keys, customers, stats.
// It reads game data only through Fred's functions (getState, getLine)
// and changes it only by calling them (startShift, serveFood, ...).

// ---------- Screens ----------

const SCREENS = ["#startMenu", "#howToPlayModal", "#pauseScreen", "#gameOver"];

const DIFFICULTY_TEXT = {
    easy:   "Slower customer arrivals and more patience.",
    normal: "Balanced customer arrivals and patience.",
    hard:   "Fast arrivals and impatient customers."
};

// Show one screen (or none, with null) and hide the others.
function showScreen(selector) {
    SCREENS.forEach(function (s) {
        $(s).prop("hidden", s !== selector);
    });
}

function selectedDifficulty() {
    return $("input[name='difficulty']:checked").val();
}

// Pause / Restart / Main Menu only work during a shift.
function setShiftControls(on) {
    $("#pauseBtn, #restartBtn, #menuBtn").prop("disabled", !on);
}

// The four food buttons only work while a shift is running (not paused).
function setFoodButtons(on) {
    $(".food-btn").prop("disabled", !on);
}

function setMessage(text) {
    $("#gameMessage").text(text);
}

// ---------- Sound ----------

let soundOn = true;

// Both sound buttons (menu and control panel) share one setting.
function toggleSound() {
    soundOn = !soundOn;
    setSound(soundOn);                        // Fred's audio.js
    $("#soundBtn, #menuSoundBtn").text(soundOn ? "SOUND: ON" : "SOUND: OFF");
}

// ---------- Serving ----------

const FLASH_MS = 300;

// Briefly colour a food button green (correct) or red (incorrect).
function flashButton(foodId, className) {
    const $btn = $(".food-btn[data-food='" + foodId + "']");
    $btn.removeClass("correct incorrect").addClass(className);
    clearTimeout($btn.data("flashTimer"));
    $btn.data("flashTimer", setTimeout(function () {
        $btn.removeClass(className);
    }, FLASH_MS));
}

// Used by both the buttons and keys 1-4. Fred's serveFood checks the
// FRONT customer only; onServed / onWrong then update the screen.
function tryServe(foodId) {
    const result = serveFood(foodId);

    if (result === "served") {
        flashButton(foodId, "correct");
    } else if (result === "wrong") {
        flashButton(foodId, "incorrect");
    } else if (result === "empty") {
        setMessage("No customers waiting. Nobody to serve yet.");
    }
    // "closed": no shift running, so do nothing
}

// ---------- Shift flow ----------

function beginShift() {
    showScreen(null);
    clearCustomers();
    setShiftControls(true);
    setFoodButtons(true);
    setMessage("Shift started! Serve the customer at the FRONT.");
    startShift(selectedDifficulty());
}

function pauseGame() {
    if (getState().status !== "playing") return;
    pauseShift();
    setFoodButtons(false);
    showScreen("#pauseScreen");
}

function resumeGame() {
    if (getState().status !== "paused") return;
    showScreen(null);
    setFoodButtons(true);
    resumeShift();
}

function restartGame() {
    quitShift();
    beginShift(); // same difficulty, same cashier
}

function backToMenu() {
    quitShift();
    clearCustomers();
    resetDisplay();
    setShiftControls(false);
    setFoodButtons(false);
    setMessage("Start a shift to open the canteen.");
    showScreen("#startMenu");
}

// ---------- Customers ----------

const LINE_SLOTS = 6;   // the line holds 6; each customer is 1/6 of the queue width
const WALK_MS = 550;    // matches the CSS "transition: left 0.55s" on .customer

function foodById(foodId) {
    return FOODS.find(function (food) { return food.id === foodId; });
}

function padNumber(n) {
    return "#" + String(n).padStart(3, "0");   // 7 -> "#007"
}

// The element on screen for one customer (found by their number).
function customerElement(customer) {
    return $("#customerQueue .customer[data-number='" + customer.number + "']");
}

// Copy #customerTemplate and fill in this customer's number and order.
function buildCustomer(customer) {
    const $el = $($("#customerTemplate").html().trim());
    const food = foodById(customer.order);

    $el.attr("data-number", customer.number);
    $el.find(".customer-order-icon").text(food.icon).attr("title", food.name);
    $el.find(".customer-number").text(padNumber(customer.number));

    return $el;
}

// Slide one customer to a spot in line (0 = FRONT, at the counter).
function walkTo($el, index) {
    $el.addClass("walking").css("left", (index * 100 / LINE_SLOTS) + "%");

    clearTimeout($el.data("walkTimer"));
    $el.data("walkTimer", setTimeout(function () {
        $el.removeClass("walking");
    }, WALK_MS));
}

// Put everyone where the game's line says they should be.
// Call this whenever the line changes (arrive, served, walk-out).
function placeLine() {
    getLine().forEach(function (customer, index) {
        const $el = customerElement(customer);
        if ($el.length === 0) return;   // not drawn yet
        $el.toggleClass("is-front", index === 0);
        if ($el.data("slot") !== index) {   // only walk if their spot changed
            $el.data("slot", index);
            walkTo($el, index);
        }
    });
}

// A customer who left the line plays an animation, then is removed.
// "served" floats up happily; "leaving" storms out to the right.
function customerLeaves(customer, animationClass) {
    const $el = customerElement(customer);
    $el.removeClass("walking is-front").addClass("departing " + animationClass);
    $el.removeAttr("data-number");   // so the next customer is never mixed up with it
    setTimeout(function () { $el.remove(); }, 400);   // the CSS animations last 0.4s

    placeLine();   // everyone behind steps forward one spot
}

// Remove every customer from the screen (new shift or back to menu).
function clearCustomers() {
    $("#customerQueue").empty();
}

// ---------- Stats, order panel and patience ----------

const IMPATIENT_AT = 0.5;   // below half patience: gold bar
const ANGRY_AT = 0.25;      // below a quarter: red bar, angry face

function formatTime(seconds) {
    const total = Math.ceil(seconds);              // 59.3 s shows as 01:00 -> 00:59
    const min = Math.floor(total / 60);
    const sec = total % 60;
    return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
}

// The four boxes in the header.
function updateStats(state, line) {
    $("#score").text(state.served + "/" + state.target);
    $("#timer").text(formatTime(state.timeLeft));
    $("#queueCount").text(line.length);
    $("#missed").text(String(state.walkOuts).padStart(2, "0"));
}

// The CURRENT ORDER panel shows the FRONT customer (the queue's peek).
function updateOrderPanel(front) {
    if (!front) {
        $("#orderNumber").text("#---");
        $("#orderIcon").text("🍽️");
        $("#orderName").text("No Customer");
        $("#orderStatus").text("Waiting for customers...");
        $("#currentPatience").css({ width: "0%", background: "" });
        return;
    }

    const food = foodById(front.order);
    const left = front.patience / front.maxPatience;   // 1 = full, 0 = walks out

    $("#orderNumber").text(padNumber(front.number));
    $("#orderIcon").text(food.icon);
    $("#orderName").text(food.name);
    $("#orderStatus").text(
        left < ANGRY_AT ? "Hurry! About to walk out!" :
        left < IMPATIENT_AT ? "Getting impatient..." :
        "Ready to order"
    );
    $("#currentPatience").css({
        width: (left * 100) + "%",
        background: left < ANGRY_AT ? "var(--danger)" :
                    left < IMPATIENT_AT ? "var(--gold)" : ""   // "" = CSS green
    });
}

// The small bar above each customer. Only the front one drains,
// but setting all of them keeps the code simple.
function updateCustomerPatience(line) {
    line.forEach(function (customer) {
        const $el = customerElement(customer);
        const left = customer.patience / customer.maxPatience;

        $el.find(".customer-patience-fill").css("width", (left * 100) + "%");
        $el.toggleClass("impatient", left < IMPATIENT_AT && left >= ANGRY_AT);
        $el.toggleClass("angry", left < ANGRY_AT);
    });
}

// Put everything back to the "no shift" look.
function resetDisplay() {
    updateStats({ served: 0, target: 10, timeLeft: 60, walkOuts: 0 }, []);
    updateOrderPanel(null);
}

// ---------- Callbacks Fred's game.js calls ----------
// Steps 5-7 fill in the rest. They must exist so the game can call them.

function onArrive(customer) {
    const $el = buildCustomer(customer);

    // CSS starts every .customer at left: 100% (the entrance side).
    $("#customerQueue").append($el);
    $el.addClass("entering");
    setTimeout(function () { $el.removeClass("entering"); }, 450);

    // Wait one frame so the browser sees the start spot, then walk in.
    requestAnimationFrame(function () {
        requestAnimationFrame(placeLine);
    });
}
function onServed(customer) {
    customerLeaves(customer, "served");
    playSfx("served");
    setMessage(padNumber(customer.number) + " got their " + foodById(customer.order).name + ". Next!");
}

function onWrong(customer) {
    const $el = customerElement(customer);
    $el.removeClass("wrong-order");
    void $el[0].offsetWidth;          // restart the shake if it is already playing
    $el.addClass("wrong-order");
    playSfx("wrong");
    setMessage("Wrong food! " + padNumber(customer.number) + " wants " +
               foodById(customer.order).name + ". Their patience drops faster.");
}

function onWalkOut(customer) {
    customerLeaves(customer, "leaving");
    playSfx("walkout");
    setMessage(padNumber(customer.number) + " got tired of waiting and walked out!");
}
// Called many times a second while playing.
function onTick(state) {
    const line = getLine();             // front customer first
    updateStats(state, line);
    updateOrderPanel(line[0]);
    updateCustomerPatience(line);
}

function onShiftEnd(state) {
    setShiftControls(false);
    setFoodButtons(false);
    const won = state.status === "won";
    $("#resultIcon").text(won ? "🏆" : "⏰");
    $("#resultTitle").text(won ? "SHIFT COMPLETED!" : "SHIFT OVER");
    $("#resultMessage").text(won ? "Great work at the canteen!" : "Better luck next lunch break.");

    updateStats(state, getLine());   // so the header shows the final numbers too

    // Accuracy = right foods out of every food handed over.
    const attempts = state.served + state.wrong;
    const accuracy = attempts === 0 ? 0 : Math.round(state.served / attempts * 100);

    $("#finalScore").text(state.served + "/" + state.target);
    $("#finalMissed").text(state.walkOuts);
    $("#finalWrong").text(state.wrong);
    $("#finalAccuracy").text(accuracy + "%");

    playSfx(won ? "win" : "lose");
    showScreen("#gameOver");
}

// ---------- Buttons ----------

$(function () {
    // Start menu
    $("#startBtn").on("click", function () {
        openPlayerSelect(beginShift); // from players.js
    });

    $("input[name='difficulty']").on("change", function () {
        $("#difficultyDescription").text(DIFFICULTY_TEXT[selectedDifficulty()]);
    });

    // How to Play opens on top of the start menu, which stays underneath
    $("#howToPlayBtn").on("click", function () { $("#howToPlayModal").prop("hidden", false); });
    $("#closeHowToPlayBtn").on("click", function () { $("#howToPlayModal").prop("hidden", true); });

    // Control panel
    $("#pauseBtn").on("click", pauseGame);
    $("#restartBtn").on("click", restartGame);
    $("#menuBtn").on("click", backToMenu);

    // Pause screen
    $("#resumeBtn").on("click", resumeGame);
    $("#pauseRestartBtn").on("click", restartGame);
    $("#pauseMenuBtn").on("click", backToMenu);

    // Game over screen
    $("#playAgainBtn").on("click", restartGame);
    $("#resultMenuBtn").on("click", backToMenu);

    // Food buttons
    $(".food-btn").on("click", function () {
        tryServe($(this).attr("data-food"));
    });

    // Sound buttons
    $("#soundBtn, #menuSoundBtn").on("click", toggleSound);

    // Keys: 1-4 press the matching food button, Space pauses / resumes
    $(document).on("keydown", function (event) {
        if (event.repeat) return;                  // holding a key down acts once

        if (event.key === " ") {
            const status = getState().status;
            if (status === "playing" || status === "paused") {
                event.preventDefault();            // stop Space also clicking a focused button
                if (status === "playing") { pauseGame(); } else { resumeGame(); }
            }
            return;
        }

        const keyNumber = Number(event.key);       // "1" -> 1, "a" -> NaN
        if (keyNumber >= 1 && keyNumber <= 4) {
            const $btn = $(".food-btn").eq(keyNumber - 1);
            if (!$btn.prop("disabled")) {
                tryServe($btn.attr("data-food"));
            }
        }
    });
});
