class Queue {
    constructor() {
        this.items = []
        
    }

    // Add customer to the end of the queue
    enqueue(customer) {
        this.items.push(customer)
    }

    // remove customer from the front of the queue
    dequeue() {
        if(this.isEmpty()){
            return null;
        } 

        return this.items.shift()
    }

    // check the front customer
    peek() {
        if(this.isEmpty()) {
            return null;

        }

        return this.items[0]
    }

    // check the last customer
    rear(){
        if(this.isEmpty()) {
            return null;
        }
        return this.items[this.items.length - 1]
    }

    // Check if queue is empty
    isEmpty() {
        return this.items.length === 0;
    }

    // Check size of queue
    isFull(limit = 6) {
        return this.items.length >= limit;
    }

    // get all 
    getItems(){
        return [...this.items]
    }

    // Clear stack
    clear() {
        this.items = []
        
    }
}

$(document).ready(function () {
    //trabaho ni fred(1-4)
    // ========================================
    // 01. QUEUE INITIALIZATION
    // ========================================

    const queue = new Queue();

    const MAX_QUEUE = 6;
    const SHIFT_DURATION = 60;
    const TARGET_SCORE = 10;


    // ========================================
    // 02. FOOD ITEMS
    // ========================================

    const foods = [
        {
            id: "siomai",
            name: "Siomai Rice",
            icon: "🍚",
            image: "assets/img/product/siomai-rice"
        },
        {
            id: "adobo",
            name: "Chicken Adobo",
            icon: "🍗",
            image: "assets/img/product/chicken-adobo"
        },
        {
            id: "pancit",
            name: "Pancit Canton",
            icon: "🍜",
            image: "assets/img/product/pancit-canton"
        },
        {
            id: "gulaman",
            name: "Sago't Gulaman",
            icon: "🥤",
            image: "assets/img/product/sago-gulaman"
        }
    ];

    // Food pictures live in assets/img/product/ (see the "image" of each food:
    // siomai-rice, chicken-adobo, pancit-canton, sago-gulaman).
    // .png is tried first, then .jpg.
    // If no picture is found, the emoji icon above is shown instead.
    const FOOD_IMAGE_TYPES = [".png", ".jpg"];

    function setFoodIcon($target, food) {
        // Already showing this food: do nothing (stops flicker on every update)
        if ($target.attr("data-food-shown") === food.id) {
            return;
        }
        $target.attr("data-food-shown", food.id);

        const $img = $("<img>", {
            class: "food-img",
            alt: food.name,
            title: food.name,
            draggable: false
        });
        let tryIndex = 0;

        $img.on("error", function () {
            tryIndex++;
            if (tryIndex < FOOD_IMAGE_TYPES.length) {
                this.src = food.image + FOOD_IMAGE_TYPES[tryIndex];
            } else {
                $target.empty().text(food.icon);   // no picture: use the emoji
            }
        });

        $target.empty().append($img);
        $img.attr("src", food.image + FOOD_IMAGE_TYPES[0]);
    }

    // Put the pictures on the four food buttons
    foods.forEach(function (food) {
        setFoodIcon($('.food-btn[data-food="' + food.id + '"] .food-icon'), food);
    });


    // ========================================
    // 03. DIFFICULTY SETTINGS
    // ========================================

    const difficulties = {

        easy: {
            arrival: 4,
            patience: 15,
            penalty: 1,
            description: "Easy: A student every 4s, patience 15s."
        },

        normal: {
            arrival: 3,
            patience: 10,
            penalty: 2,
            description: "Normal: A student every 3s, patience 10s."
        },

        hard: {
            arrival: 1.8,
            patience: 7,
            penalty: 3,
            description: "Hard: A student every 1.8s, patience 7s."
        }

    };


    // ========================================
    // 04. GAME VARIABLES
    // ========================================

    let difficulty = "normal";
    let settings = difficulties.normal;

    let score = 0;
    let missed = 0;
    let wrongOrders = 0;

    let customerNumber = 0;
    let timeLeft = SHIFT_DURATION;
    let arrivalTimer = 0;

    let gameState = "menu";

    let gameInterval = null;
    let lastUpdate = 0;

    let soundEnabled = true;
    let audioContext = null;

    const customerNodes = new Map();

    // TRABAHO NI RUSS(5-6)
    // ========================================
    // 05. CUSTOMER APPEARANCE
    // ========================================

    const shirtColors = ["#4b8f48", "#3b7eb8", "#d65b45", "#825ea3", "#d99b38", "#3d8c85"];
    const hairColors  = ["#2e1d14", "#211814", "#5c3824"];
    const skinColors  = ["#f0be96", "#d9a27a", "#b97f5a", "#8d5a3c"];

    function randomItem(list) {
        return list[Math.floor(Math.random() * list.length)];
    }

    // ========================================
    // 06. DIFFICULTY SELECTION
    // ========================================
    
    $('input[name="difficulty"]').on("change", function () {
        const chosen = $(this).val();   // "easy", "normal", "hard"
        $("#difficultyDescription").text(difficulties[chosen].description);
    });

    //trabaho ni fred(7-8)
    // ========================================
    // 07. START GAME
    // ========================================

    function startGame() {

        clearInterval(gameInterval);

        queue.clear();

        customerNodes.clear();

        $("#customerQueue").empty();

        score = 0;
        missed = 0;
        wrongOrders = 0;

        customerNumber = 0;

        timeLeft = SHIFT_DURATION;
        arrivalTimer = 0;

        difficulty = $('input[name="difficulty"]:checked').val()
            || "normal";

        settings = difficulties[difficulty];

        gameState = "running";

        $("#startMenu").prop("hidden", true);
        $("#pauseScreen").prop("hidden", true);
        $("#gameOver").prop("hidden", true);
        $("#howToPlayModal").prop("hidden", true);

        $("#pauseBtn").prop("disabled", false);
        $("#restartBtn").prop("disabled", false);
        $("#menuBtn").prop("disabled", false);

        setMessage("The canteen is open!");

        spawnCustomer();

        updateUI();

        lastUpdate = performance.now();

        gameInterval = setInterval(gameLoop, 100);

        playSound("start");

    }

    
    // ========================================
    // 08. GENERATE CUSTOMER
    // ========================================

    function spawnCustomer() {

        if (gameState !== "running") {
            return;
        }

        // Check whether the queue is full
        if (queue.isFull(MAX_QUEUE)) {

            missed++;

            setMessage(
                "The queue is full! A student walked away."
            );

            playSound("wrong");

            updateUI();

            return;

        }

        customerNumber++;

        const food = randomItem(foods);

        const customer = {

            id: customerNumber,

            food: food,

            patience: settings.patience,

            maxPatience: settings.patience,

            shirtColor: randomItem(shirtColors),

            hairColor: randomItem(hairColors),

            skinColor: randomItem(skinColors)

        };

        // ENQUEUE:
        // Add the new customer at the rear
        queue.enqueue(customer);

        renderQueue();

        updateUI();

    }
    //TRABAHO NI RUSS(9)
    // ========================================
    // 09. RENDER CUSTOMER QUEUE
    // ========================================
    
    const LINE_SLOTS = MAX_QUEUE;  
    const WALK_MS = 550;            

    //Place Holder
    function padNumber(n) {
        return "#" + String(n).padStart(3, "0");
    }

    // Fill Customer's Info
    function buildCustomer(customer) {
        const $el = $($("#customerTemplate").html().trim());

        setFoodIcon($el.find(".customer-order-icon"), customer.food);
        $el.find(".customer-number").text(padNumber(customer.id));

        // Random colours from section 5
        $el.css("--shirt-color", customer.shirtColor);
        $el.css("--hair-color", customer.hairColor);
        $el.css("--skin-color", customer.skinColor);

        return $el;
    }

    // Slide a customer to a spot in line 
    function walkTo($el, index) {
        $el.addClass("walking").css("left", (index * 100 / LINE_SLOTS) + "%");

        clearTimeout($el.data("walkTimer"));
        $el.data("walkTimer", setTimeout(function () {
            $el.removeClass("walking");
        }, WALK_MS));
    }

    // Make the screen match the queue
    function renderQueue(action) {
        const customers = queue.getItems(); 

        // Remove customers who are no longer in the queue
        customerNodes.forEach(function (node, id) {
            const stillInLine = customers.some(function (c) { return c.id === id; });

            if (!stillInLine) {
                const $el = $(node);
                const leaveAnimation = (action === "served") ? "served" : "leaving";

                $el.removeClass("walking is-front").addClass("departing " + leaveAnimation);
                setTimeout(function () { $el.remove(); }, 400);   // animation is 0.4s

                customerNodes.delete(id);
            }
        });

        // Draw new customers, and move everyone to their spot
        customers.forEach(function (customer, index) {
            let node = customerNodes.get(customer.id);

            // When new customer, build them
            if (!node) {
                const $new = buildCustomer(customer);
                $("#customerQueue").append($new);
                node = $new[0];                        
                customerNodes.set(customer.id, node);
            }

            const $el = $(node);
            $el.toggleClass("is-front", index === 0);

            // Walk when spot changed, wait before new walks in
            if ($el.data("slot") !== index) {
                $el.data("slot", index);
                requestAnimationFrame(function () { walkTo($el, index); });
            }
        });
    }

    //trabaho ni fred(10-13)
    // ========================================
    // 10. MAIN GAME LOOP
    // ========================================

    function gameLoop() {

        if (gameState !== "running") {
            return;
        }

        const now = performance.now();

        const elapsed = Math.min(
            (now - lastUpdate) / 1000,
            timeLeft
        );

        lastUpdate = now;

        timeLeft = Math.max(
            0,
            timeLeft - elapsed
        );

        updatePatience(elapsed);

        // End the shift when the timer reaches zero
        if (timeLeft <= 0) {

            updateUI();

            endGame();

            return;

        }

        // Control customer arrivals
        arrivalTimer += elapsed;

        if (arrivalTimer >= settings.arrival) {

            arrivalTimer %= settings.arrival;

            spawnCustomer();

        }

        updateUI();

    }


    // ========================================
    // 11. CUSTOMER PATIENCE
    // ========================================

    function updatePatience(elapsed) {

        const customers = queue.getItems();

        // Every waiting customer loses patience
        customers.forEach(function (customer) {

            customer.patience = Math.max(
                0,
                customer.patience - elapsed
            );

        });

        // Only remove expired customers from the front
        while (
            !queue.isEmpty() &&
            queue.peek().patience <= 0
        ) {

            removeImpatientCustomer();

        }

    }


    // ========================================
    // 12. REMOVE IMPATIENT CUSTOMER
    // ========================================

    function removeImpatientCustomer() {

        if (queue.isEmpty()) {
            return;
        }

        // DEQUEUE:
        // Remove the first customer
        const customer = queue.dequeue();

        missed++;

        setMessage(
            "Student #" + customer.id +
            " ran out of patience!"
        );

        renderQueue();

        playSound("wrong");

    }


    // ========================================
    // 13. SERVE CUSTOMER
    // ========================================

    function serveCustomer(selectedFood) {

        if (gameState !== "running") {
            return;
        }

        if (queue.isEmpty()) {

            setMessage("There are no customers!");

            return;

        }

        // PEEK:
        // Check the first customer in line
        const customer = queue.peek();

        const button = $(
            '.food-btn[data-food="' + selectedFood + '"]'
        );

        // CORRECT FOOD
        if (customer.food.id === selectedFood) {

            // DEQUEUE:
            // Remove the customer at the front
            queue.dequeue();

            score++;

            setMessage(
                "Student #" + customer.id +
                " received " + customer.food.name + "! +1"
            );

            button.addClass("correct");

            setTimeout(function () {

                button.removeClass("correct");

            }, 250);

            playSound("correct");

            renderQueue("served");

            // Complete the shift after serving 10 customers

if (score >= TARGET_SCORE) {
    updateUI();
    endGame();
    return;
    }
        }

        // WRONG FOOD
        else {

            wrongOrders++;

            customer.patience = Math.max(
                0,
                customer.patience - settings.penalty
            );

            setMessage(
                "Wrong order! The customer wants " +
                customer.food.name + "."
            );

            button.addClass("incorrect");

            setTimeout(function () {

                button.removeClass("incorrect");

            }, 250);

            const node = customerNodes.get(customer.id);

            if (node) {

                node.classList.add("wrong-order");

                setTimeout(function () {

                    node.classList.remove("wrong-order");

                }, 300);

            }

            playSound("wrong");

            // Customer leaves if patience reaches zero
            if (customer.patience <= 0) {

                removeImpatientCustomer();

            }

        }

        updateUI();

    }

    //trabaho ni russ(14-19)
    // ========================================
    // 14. FOOD BUTTON EVENTS
    // ========================================

    $(".food-btn").on("click", function () {
        serveCustomer($(this).attr("data-food"));  
    });

    $(document).on("keydown", function (event) {
        if (event.repeat) return;   

        if (event.key === " ") {
            if (gameState === "running" || gameState === "paused") {
                event.preventDefault();   
                togglePause();            
            }
            return;
        }

        const keyNumber = Number(event.key);   
        if (keyNumber >= 1 && keyNumber <= 4) {
            const $btn = $(".food-btn").eq(keyNumber - 1);
            if (!$btn.prop("disabled")) {
                serveCustomer($btn.attr("data-food"));
            }
        }
    });

    // ========================================
    // 15. UPDATE GAME INTERFACE
    // ========================================

    const IMPATIENT_AT = 0.5;   
    const ANGRY_AT = 0.25;    

    // Refresh screen
    function updateUI() {
        $("#score").text(score + "/" + TARGET_SCORE);
        $("#timer").text(formatTime(timeLeft));
        $("#queueCount").text(queue.getItems().length);
        $("#missed").text(String(missed).padStart(2, "0"));
        $(".food-btn").prop("disabled", gameState !== "running");

        updateOrderPanel();
        updatePatienceBars();
    }

    // ========================================
    // 16. FORMAT GAME TIMER
    // ========================================

    function formatTime(seconds) {
        const total = Math.ceil(seconds);
        const min = Math.floor(total / 60);
        const sec = total % 60;
        return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
    }

    // ========================================
    // 17. UPDATE CURRENT ORDER
    // ========================================

    // Current Order Pannel
    function updateOrderPanel() {
        const front = queue.peek();

        if (!front) {
            $("#orderNumber").text("#---");
            $("#orderIcon").removeAttr("data-food-shown").text("🍽️");
            $("#orderName").text("No Customer");
            $("#orderStatus").text("Waiting for customers...");
            $("#currentPatience").css({ width: "0%", background: "" });
            return;
        }

        const left = front.patience / front.maxPatience;   // 1 = full, 0 = walks out

        $("#orderNumber").text(padNumber(front.id));
        setFoodIcon($("#orderIcon"), front.food);
        $("#orderName").text(front.food.name);
        $("#orderStatus").text(
            left < ANGRY_AT ? "Hurry! About to walk out!" :
            left < IMPATIENT_AT ? "Getting impatient..." :
            "Ready to order"
        );
        $("#currentPatience").css({
            width: (left * 100) + "%",
            background: left < ANGRY_AT ? "var(--danger)" :
                        left < IMPATIENT_AT ? "var(--gold)" : ""   // "" = normal green
        });
    }

    // ========================================
    // 18. UPDATE CUSTOMER PATIENCE BARS
    // ========================================

     //Update Patience Bars
    function updatePatienceBars() {
        queue.getItems().forEach(function (customer) {
            const node = customerNodes.get(customer.id);
            if (!node) return;  

            const $el = $(node);
            const left = customer.patience / customer.maxPatience;

            $el.find(".customer-patience-fill").css("width", (left * 100) + "%");
            $el.toggleClass("impatient", left < IMPATIENT_AT && left >= ANGRY_AT);
            $el.toggleClass("angry", left < ANGRY_AT);
        });
    }

    // ========================================
    // 19. COUNTER MESSAGES
    // ========================================

    function setMessage(text) {
        $("#gameMessage").text(text);
    }


    //trabaho ni fred(20-24)
    // ========================================
    // 20. PAUSE GAME
    // ========================================

    function pauseGame() {

        if (gameState !== "running") {
            return;
        }

        gameState = "paused";

        clearInterval(gameInterval);

        $("#pauseScreen").prop("hidden", false);

        $("#pauseBtn").text("RESUME");

        updateUI();

        playSound("click");

    }


    // ========================================
    // 21. RESUME GAME
    // ========================================

    function resumeGame() {

        if (gameState !== "paused") {
            return;
        }

        gameState = "running";

        $("#pauseScreen").prop("hidden", true);

        $("#pauseBtn").text("PAUSE");

        lastUpdate = performance.now();

        clearInterval(gameInterval);

        gameInterval = setInterval(gameLoop, 100);

        updateUI();

        playSound("click");

    }


    // ========================================
    // 22. TOGGLE PAUSE
    // ========================================

    function togglePause() {

        if (gameState === "running") {

            pauseGame();

        } else if (gameState === "paused") {

            resumeGame();

        }

    }


    // ========================================
    // 23. END GAME
    // ========================================

    function endGame() {

        gameState = "over";

        clearInterval(gameInterval);

        const totalAttempts = score + wrongOrders;

        const accuracy = totalAttempts > 0
            ? Math.round((score / totalAttempts) * 100)
            : 0;

        $("#finalScore").text(score);

        $("#finalMissed").text(missed);

        $("#finalWrong").text(wrongOrders);

        $("#finalAccuracy").text(
            accuracy + "%"
        );

       $("#resultTitle").text(
        score >= TARGET_SCORE
        ? "SHIFT COMPLETED!"
        : "SHIFT FAILED!"

        );

if (score >= TARGET_SCORE) {
            $("#resultIcon").text("🏆");

            $("#resultMessage").text(
                "Excellent work! You're a canteen master!"
            );

        } else if (score >= 8) {

            $("#resultIcon").text("⭐");

            $("#resultMessage").text(
                "Great job! Keep practicing your FIFO skills."
            );

        } else {

            $("#resultIcon").text("🍱");

            $("#resultMessage").text(
                "Good effort! Try again to improve your score."
            );

        }

        $("#pauseBtn").prop("disabled", true);

        updateUI();

        $("#gameOver").prop("hidden", false);

        playSound("finish");

    }


    // ========================================
    // 24. RETURN TO MAIN MENU
    // ========================================

    function showMainMenu() {

    PlayerSelection.reset();

    clearInterval(gameInterval);

        gameState = "menu";

        queue.clear();

        customerNodes.clear();

        $("#customerQueue").empty();

        score = 0;
        missed = 0;
        wrongOrders = 0;

        customerNumber = 0;
        timeLeft = SHIFT_DURATION;
        arrivalTimer = 0;

        $("#pauseScreen").prop("hidden", true);

        $("#gameOver").prop("hidden", true);

        $("#howToPlayModal").prop("hidden", true);

        $("#pauseBtn")
            .prop("disabled", true)
            .text("PAUSE");

        $("#restartBtn").prop("disabled", true);

        $("#menuBtn").prop("disabled", true);

        setMessage(
            "Start a shift to open the canteen."
        );

        updateUI();

        $("#startMenu").prop("hidden", false);

    }

    // trabaho ni russ(25-27)
    // ========================================
    // 25. START MENU BUTTONS
    // ========================================

    $("#startBtn").on("click", function () {
        openPlayerSelect(startGame);
    });

    $("#howToPlayBtn").on("click", function () {
        $("#howToPlayModal").prop("hidden", false);
    });

    $("#closeHowToPlayBtn").on("click", function () {
        $("#howToPlayModal").prop("hidden", true);
    });

    // ========================================
    // 26. CONTROL PANEL & PAUSE SCREEN BUTTONS
    // ========================================

    $("#pauseBtn").on("click", togglePause);
    $("#restartBtn").on("click", startGame);
    $("#menuBtn").on("click", showMainMenu);

    $("#resumeBtn").on("click", resumeGame);
    $("#pauseRestartBtn").on("click", startGame);
    $("#pauseMenuBtn").on("click", showMainMenu);

    // ========================================
    // 27. GAME OVER BUTTONS
    // ========================================

    $("#playAgainBtn").on("click", startGame);
    $("#resultMenuBtn").on("click", showMainMenu);

    //trabaho ni fred(28-29)
    // ========================================
    // 28. SOUND CONTROL
    // ========================================

    function toggleSound() {

        soundEnabled = !soundEnabled;

        const label = soundEnabled
            ? "SOUND: ON"
            : "SOUND: OFF";

        $("#soundBtn, #menuSoundBtn").text(label);

        if (soundEnabled) {

            playSound("click");

        }

    }

    $("#soundBtn, #menuSoundBtn").click(toggleSound);


    // ========================================
    // 29. SIMPLE SOUND EFFECTS
    // ========================================

    function playSound(type) {

        if (!soundEnabled) {
            return;
        }

        try {

            const AudioContextClass =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioContextClass) {
                return;
            }

            if (!audioContext) {

                audioContext = new AudioContextClass();

            }

            if (audioContext.state === "suspended") {

                audioContext.resume().catch(function () {});

            }

            const effects = {

                click: [440, 0.06],

                start: [660, 0.15],

                correct: [880, 0.12],

                wrong: [160, 0.18],

                finish: [1046, 0.3]

            };

            const effect = effects[type] || effects.click;

            const oscillator =
                audioContext.createOscillator();

            const gain =
                audioContext.createGain();

            const now = audioContext.currentTime;

            oscillator.type = "triangle";

            oscillator.frequency.value = effect[0];

            gain.gain.setValueAtTime(0.06, now);

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                now + effect[1]
            );

            oscillator.connect(gain);

            gain.connect(audioContext.destination);

            oscillator.start(now);

            oscillator.stop(now + effect[1]);

        } catch (error) {

            // The game continues even if audio is unavailable

        }

    }

    //trabaho ni russ(30-31)
    // ========================================
    // 30. AUTO-PAUSE WHEN LEAVING THE TAB
    // ========================================

    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            pauseGame();   // Fred's pauseGame only pauses if running
        }
    });

    // ========================================
    // 31. INITIALIZE GAME
    // ========================================

    showMainMenu();
    $('input[name="difficulty"]:checked').trigger("change");   // show the description of the default difficulty

});



