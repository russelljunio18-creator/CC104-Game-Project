// ==================== players.js (Russ) ====================
// Player select screen + the chosen teammate's face on the cashier.
// Uses the rush-* classes already styled in css/players.css.
// It never changes game data: it only reports which player was picked.

const PLAYERS = [
    { id: "russel",   name: "Russel",   shirt: "#537c4a" },
    { id: "frederic", name: "Frederic", shirt: "#3b7eb8" },
    { id: "jared",    name: "Jared",    shirt: "#d65b45" },
    { id: "eric",     name: "Eric",     shirt: "#825ea3" }
];

let selectedPlayer = null;   // the PLAYERS entry currently on shift
let onPlayerChosen = null;   // what to do after a pick (set by openPlayerSelect)

function playerImage(player) {
    return "assets/players/" + player.id + ".png";
}

// Build the overlay once, from PLAYERS, and add it to the page (hidden).
function buildPlayerSelect() {
    const $overlay = $(
        '<section id="rushPlayerSelect" class="modal-overlay" hidden>' +
            '<div class="modal-content rush-player-panel">' +
                '<p class="rush-kicker">WHO IS ON SHIFT?</p>' +
                '<h2>CHOOSE YOUR CASHIER</h2>' +
                '<p class="rush-intro">Pick a teammate to run the counter.</p>' +
                '<div class="rush-player-grid"></div>' +
                '<button type="button" class="rush-back">BACK</button>' +
            '</div>' +
        '</section>'
    );

    const $grid = $overlay.find(".rush-player-grid");

    PLAYERS.forEach(function (player) {
        const $card = $(
            '<button type="button" class="rush-player-card">' +
                '<span class="rush-avatar">' +
                    '<img class="rush-head" alt="">' +
                    '<span class="rush-torso"><span class="rush-apron"></span></span>' +
                    '<span class="rush-arm rush-arm-left"></span>' +
                    '<span class="rush-arm rush-arm-right"></span>' +
                    '<span class="rush-leg rush-leg-left"></span>' +
                    '<span class="rush-leg rush-leg-right"></span>' +
                    '<span class="rush-shadow"></span>' +
                '</span>' +
                '<strong></strong>' +
                '<span class="rush-choose">CHOOSE</span>' +
            '</button>'
        );

        $card.attr("data-player", player.id);
        $card.find(".rush-avatar").css("--rush-shirt", player.shirt);
        $card.find(".rush-head").attr("src", playerImage(player));
        $card.find("strong").text(player.name);

        $grid.append($card);
    });

    $(".game-container").append($overlay);
}

// Put the chosen face on the cashier and show a small badge in the header.
function applyPlayer(player) {
    selectedPlayer = player;

    const $cashier = $(".cashier");
    $cashier.addClass("rush-personalized").css("--rush-shirt", player.shirt);
    $cashier.find(".rush-cashier-face").remove();
    $("<img class='rush-cashier-face' alt=''>")
        .attr("src", playerImage(player))
        .appendTo($cashier);

    $(".rush-player-badge").remove();
    $("<div class='rush-player-badge'></div>")
        .append($("<img alt=''>").attr("src", playerImage(player)))
        .append($("<span></span>").text("CASHIER: " + player.name.toUpperCase()))
        .appendTo(".game-title");
}

// ui.js calls this, e.g. openPlayerSelect(function () { startShift(difficulty); })
function openPlayerSelect(afterPick) {
    onPlayerChosen = afterPick || null;
    $("#rushPlayerSelect").prop("hidden", false);
    $("#rushPlayerSelect .rush-player-card").first().trigger("focus");
}

function closePlayerSelect() {
    $("#rushPlayerSelect").prop("hidden", true);
}

const PlayerSelection = {
    reset: function () {
        onPlayerChosen = null;   // forget the old "after pick" callback
        closePlayerSelect();     // hide the picker if it's open
    }
};

$(function () {
    buildPlayerSelect();

    $("#rushPlayerSelect").on("click", ".rush-player-card", function () {
        const id = $(this).attr("data-player");
        const player = PLAYERS.find(function (p) { return p.id === id; });

        applyPlayer(player);
        closePlayerSelect();

        if (onPlayerChosen) {
            onPlayerChosen(player);
        }
    });

    $("#rushPlayerSelect").on("click", ".rush-back", closePlayerSelect);
});
