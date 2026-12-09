# Canteen Rush!

A browser game about serving students in a school canteen. Customers line up, and the first one in line must be served first. The game shows how a **queue** works using **FIFO (First In, First Out)**.

- **Course:** CC104 – Data Structures and Algorithms
- **Project:** Customer Queue Challenge
- **Section and group:** BSIT DA 2-1, Group 9

## Group Members

- Adrian Russell Junio
- Frederic Resultay
- John Eric De Vera
- Jared Ray Fernandez

## How to Launch the Game

1. On the GitHub page, click **Code**, then **Download ZIP**.
2. Extract the ZIP file.
3. Open the extracted folder and double-click `index.html`.

The game opens in your web browser. It does not need an installer, a server, or a database. It also works without internet, but the fonts may look different because they come from Google Fonts.

## How to Play

**Goal:** Serve 10 customers before the 60-second timer runs out.

1. Choose a difficulty: Easy, Normal, or Hard.
2. Click **START SHIFT** and choose your cashier.
3. Look at the order of the customer at the front of the line.
4. Click the matching food or press its number key.
5. Keep serving until you reach 10 customers.

### Controls

| Control | Action |
| --- | --- |
| `1` or click | Serve Siomai Rice |
| `2` or click | Serve Chicken Adobo |
| `3` or click | Serve Pancit Canton |
| `4` or click | Serve Sago't Gulaman |
| `Space` | Pause or resume |

### Rules

- Only the customer at the front can be served.
- Every waiting customer loses patience over time.
- A wrong order reduces the front customer's patience.
- When the front customer has no patience left, they leave and count as a walk-out.
- The line can hold up to 6 customers.
- You win when you serve 10 customers. You lose if time runs out first.

### Difficulty Levels

| Difficulty | New customer every | Patience | Wrong order penalty |
| --- | --- | --- | --- |
| Easy | 4 seconds | 15 seconds | 1 second |
| Normal | 3 seconds | 10 seconds | 2 seconds |
| Hard | 1.8 seconds | 7 seconds | 3 seconds |

## Data Structures

### Queue

The waiting line is a `Queue` class that we wrote in `js/game.js`. It stores the customers in an array. The start of the array is the front of the line, and the end is the rear.

| Operation | What it does | Where the game uses it |
| --- | --- | --- |
| `enqueue(customer)` | Adds a customer at the rear | A new customer arrives |
| `dequeue()` | Removes and returns the front customer | A customer is served or walks out |
| `peek()` | Returns the front customer without removing them | Checking and showing the current order |
| `isEmpty()` | Checks if there are no customers | Blocks serving an empty line |
| `isFull(limit)` | Checks if the line has reached its limit | Stops a 7th customer from joining |
| `getItems()` | Returns a copy of the list of customers | Drawing the line and updating patience |
| `clear()` | Removes all customers | Restarting or returning to the menu |

```js
enqueue(customer) {
    this.items.push(customer)
}

dequeue() {
    if (this.isEmpty()) {
        return null;
    }
    return this.items.shift()
}
```

### Other Data Structures

- **Objects** store each customer's number, food order, patience, and colors.
- **An array of objects** stores the four foods.
- **A Map** connects each customer's number to their character on the screen.

## Algorithms

### Adding a customer

1. Check if the line is full. If it is, count a walk-out and stop.
2. Give the customer the next number and a random food order.
3. Use `enqueue()` to add them at the rear.
4. Update the screen.

### Serving a customer

1. Check if the line is empty. If it is, show a message and stop.
2. Use `peek()` to get the front customer.
3. Compare their order with the chosen food.
4. If it is correct, use `dequeue()` to remove them and add 1 to the score.
5. If it is wrong, reduce their patience. If no patience is left, they walk out.
6. If the score reaches 10, end the game with a win.

### Updating patience

1. Go through every waiting customer and subtract the time that passed.
2. Check the front customer with `peek()`.
3. While the front customer has no patience left, use `dequeue()` to remove them and count a walk-out.

### Choosing a random order

`Math.random()` is multiplied by the number of foods, and `Math.floor()` rounds it down to get a position in the food array.

### Computing accuracy

Accuracy = customers served ÷ (customers served + wrong orders) × 100, rounded to the nearest whole number.

## Key Functions

| Function | Purpose |
| --- | --- |
| `startGame()` | Resets the game and starts a new shift |
| `spawnCustomer()` | Creates a customer and adds them to the queue |
| `gameLoop()` | Updates the time, patience, and arrivals about every 0.1 second |
| `updatePatience()` | Lowers patience and checks for walk-outs |
| `serveCustomer()` | Checks the chosen food against the front customer's order |
| `removeImpatientCustomer()` | Removes the front customer when their patience runs out |
| `renderQueue()` | Makes the customers on the screen match the queue |
| `updateUI()` | Updates the score, timer, waiting count, and walk-outs |
| `pauseGame()` and `resumeGame()` | Stop and continue the shift |
| `endGame()` | Stops the shift and shows the results |
| `openPlayerSelect()` | Opens the cashier selection screen (`js/players.js`) |

## Technologies Used

- **HTML** for the page structure
- **CSS** for the design, layout, and animations
- **JavaScript** for the queue and game logic
- **jQuery 3.6.3** for events and screen updates

## Project Structure

```text
CC104-Game-Project/
├── index.html          Page structure and customer template
├── css/
│   ├── style.css       Main design and animations
│   ├── players.css     Cashier selection design
│   └── vendor/         Bootstrap file
├── js/
│   ├── game.js         Queue class, game logic, and controls
│   ├── players.js      Cashier selection
│   └── vendor/         jQuery file
├── assets/             Food, canteen, and cashier pictures, and screenshots
└── README.md
```

## Screenshots

### Main Menu

![Main menu with the Start Shift button and three difficulty levels](assets/screenshots/01-main-menu.png)

### Choosing a Cashier

![Cashier selection screen with the four group members](assets/screenshots/02-choose-cashier.png)

### Gameplay

![Three customers in line, with customer 002 at the front ordering Chicken Adobo](assets/screenshots/03-gameplay.png)

### Shift Completed

![Results screen after serving 10 customers](assets/screenshots/04-shift-completed.png)
