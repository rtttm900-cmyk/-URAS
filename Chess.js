/* ============================================================
   CHESS ARENA
   MAIN APPLICATION CONTROLLER
   FILE: Chess.js
   VERSION: 1.1.0

   RESPONSIBILITY:
   - Application management
   - Module integration
   - Local chess games
   - Computer games
   - AI integration
   - Board rendering and interaction
   - Move history and undo
   - Promotion
   - Game timer
   - Hints
   - Training
   - Analysis
   - Statistics
   - Storage
   - Sound and settings

   SCRIPT LOAD ORDER:
   1. Engine.js
   2. AI.js
   3. Analysis.js
   4. Training.js
   5. Sound.js
   6. Stats.js
   7. Storage.js
   8. Chess.js
============================================================ */

"use strict";

(() => {

    /* ========================================================
       1. APPLICATION CONFIGURATION
    ======================================================== */

    const CONFIG = Object.freeze({

        name: "Chess Arena",

        version: "1.1.0",

        storageKey: "chessArenaData",

        defaultRating: 1200,

        defaultDifficulty: 1,

        updateInterval: 1000,

        boardSize: 8,

        aiDelay: 350,

        maxUndoPerComputerTurn: 2

    });


    /* ========================================================
       2. APPLICATION MODULES
    ======================================================== */

    const Modules = {

        Engine: () => window.ChessEngine,

        AI: () => window.ChessAI,

        Analysis: () => window.ChessAnalysis,

        Training: () => window.ChessTraining,

        Sound: () => window.ChessSound,

        Stats: () => window.ChessStats,

        Storage: () => window.ChessStorage

    };


    /* ========================================================
       3. APPLICATION STATE
    ======================================================== */

    const State = {

        initialized: false,

        game: null,

        mode: "local",

        selectedSquare: null,

        legalMoves: [],

        playerColor: "white",

        difficulty: CONFIG.defaultDifficulty,

        soundEnabled: true,

        currentPage: "home",

        boardFlipped: false,

        gameStarted: false,

        gameEnded: false,

        startTime: null,

        elapsedSeconds: 0,

        timer: null,

        moveHistory: [],

        lastMove: null,

        aiThinking: false,

        promotionPending: false,

        promotionElement: null,

        resultRecorded: false

    };


    /* ========================================================
       4. DOM ELEMENTS
    ======================================================== */

    const DOM = {};

    function cacheDOM() {

        const ids = [

            "app",
            "mainHeader",
            "mainContent",
            "sidebar",
            "pageContent",
            "chessBoard",
            "gameStatus",
            "gameDuration",
            "moveCount",
            "moveHistory",
            "newGameBtn",
            "undoMoveBtn",
            "flipBoardBtn",
            "hintBtn",
            "resignBtn",
            "soundToggle",
            "themeToggle",
            "aiDifficulty",
            "playerColor",
            "startComputerGame",
            "trainingContent",
            "analysisContent",
            "historyContent",
            "statsContent",
            "settingsContent"

        ];

        ids.forEach(id => {

            DOM[id] = document.getElementById(id);

        });

    }


    function getElement(id) {

        return document.getElementById(id);

    }


    /* ========================================================
       5. MODULE VALIDATION
    ======================================================== */

    function validateModules() {

        const required = [

            "Engine",
            "AI",
            "Analysis",
            "Training",
            "Sound",
            "Stats",
            "Storage"

        ];

        const missing = required.filter(name => {

            try {

                return !Modules[name]();

            } catch (error) {

                return true;

            }

        });

        if (missing.length) {

            console.error(
                "[Chess Arena] Missing modules:",
                missing
            );

            return false;

        }

        const engine = Modules.Engine();

        const requiredEngineMethods = [

            "createGame",
            "getBoard",
            "getLegalMoves",
            "makeMove",
            "undoMove",
            "getStatus",
            "getHistory"

        ];

        const invalid = requiredEngineMethods.filter(

            method => typeof engine[method] !== "function"

        );

        if (invalid.length) {

            console.error(
                "[Chess Arena] Invalid Engine API:",
                invalid
            );

            return false;

        }

        const ai = Modules.AI();

        if (typeof ai.chooseMove !== "function") {

            console.error(
                "[Chess Arena] AI.chooseMove is missing."
            );

            return false;

        }

        return true;

    }


    /* ========================================================
       6. APPLICATION INITIALIZATION
    ======================================================== */

    function initialize() {

        if (State.initialized) return;

        cacheDOM();

        bindNavigation();

        bindHeaderActions();

        bindGameActions();

        bindComputerControls();

        loadSettings();

        if (!validateModules()) {

            showApplicationError(
                "تعذر تشغيل اللعبة. تأكد من وجود جميع الملفات وترتيب تحميلها بشكل صحيح."
            );

            return;

        }

        initializeGame();

        restoreSavedData();

        startApplicationTimer();

        State.initialized = true;

        navigateTo("home");

        console.info(

            `[${CONFIG.name}] Version ${CONFIG.version} initialized successfully.`

        );

    }


    /* ========================================================
       7. APPLICATION ERROR HANDLING
    ======================================================== */

    function showApplicationError(message) {

        if (DOM.gameStatus) {

            DOM.gameStatus.textContent = message;

        }

        if (DOM.chessBoard) {

            DOM.chessBoard.innerHTML = `

                <div class="application-error">

                    <h3>تعذر تشغيل الشطرنج</h3>

                    <p>${escapeHTML(message)}</p>

                </div>

            `;

        }

    }


    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, char => ({

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#039;"

        })[char]);

    }


    /* ========================================================
       8. NAVIGATION SYSTEM
    ======================================================== */

    function bindNavigation() {

        document.querySelectorAll("[data-page]").forEach(button => {

            button.addEventListener("click", () => {

                const page = button.dataset.page;

                if (page) {

                    navigateTo(page);

                }

            });

        });

    }


    function navigateTo(page) {

        const pageMap = {

            home: "homePage",

            play: "playPage",

            computer: "computerPage",

            training: "trainingPage",

            analysis: "analysisPage",

            history: "historyPage",

            stats: "statsPage",

            settings: "settingsPage"

        };

        if (!pageMap[page]) {

            console.warn("Unknown page:", page);

            return;

        }

        State.currentPage = page;

        Object.values(pageMap).forEach(id => {

            const element = getElement(id);

            if (element) {

                element.hidden = true;

            }

        });

        const target = getElement(pageMap[page]);

        if (target) {

            target.hidden = false;

        }

        document.querySelectorAll("[data-page]").forEach(button => {

            button.classList.toggle(

                "active",

                button.dataset.page === page

            );

        });

        renderPage(page);

    }


    function renderPage(page) {

        switch (page) {

            case "play":

            case "computer":

                renderBoard();

                updateGameInterface();

                break;

            case "training":

                renderTraining();

                break;

            case "analysis":

                renderAnalysis();

                break;

            case "history":

                renderHistory();

                break;

            case "stats":

                renderStats();

                break;

            case "settings":

                renderSettings();

                break;

        }

    }


    /* ========================================================
       9. HEADER ACTIONS
    ======================================================== */

    function bindHeaderActions() {

        if (DOM.soundToggle) {

            DOM.soundToggle.addEventListener(

                "click",

                toggleSound

            );

        }

        if (DOM.themeToggle) {

            DOM.themeToggle.addEventListener(

                "click",

                toggleTheme

            );

        }

    }


    function toggleSound() {

        State.soundEnabled = !State.soundEnabled;

        if (DOM.soundToggle) {

            DOM.soundToggle.textContent =

                State.soundEnabled ? "🔊" : "🔇";

        }

        saveSettings();

    }


    function toggleTheme() {

        document.body.classList.toggle("light-theme");

        const light = document.body.classList.contains(

            "light-theme"

        );

        if (DOM.themeToggle) {

            DOM.themeToggle.textContent =

                light ? "☀️" : "🌙";

        }

        saveSettings();

    }


    /* ========================================================
       10. GAME INITIALIZATION
    ======================================================== */

    function initializeGame() {

        const engine = Modules.Engine();

        stopGameTimer();

        removePromotionDialog();

        State.game = engine.createGame();

        State.selectedSquare = null;

        State.legalMoves = [];

        State.moveHistory = [];

        State.lastMove = null;

        State.gameStarted = false;

        State.gameEnded = false;

        State.elapsedSeconds = 0;

        State.startTime = null;

        State.aiThinking = false;

        State.promotionPending = false;

        State.resultRecorded = false;

        renderBoard();

        updateGameInterface();

        updateDuration();

    }


    /* ========================================================
       11. GAME ACTIONS
    ======================================================== */

    function bindGameActions() {

        if (DOM.newGameBtn) {

            DOM.newGameBtn.addEventListener(

                "click",

                startNewGame

            );

        }

        if (DOM.undoMoveBtn) {

            DOM.undoMoveBtn.addEventListener(

                "click",

                undoMove

            );

        }

        if (DOM.flipBoardBtn) {

            DOM.flipBoardBtn.addEventListener(

                "click",

                flipBoard

            );

        }

        if (DOM.hintBtn) {

            DOM.hintBtn.addEventListener(

                "click",

                requestHint

            );

        }

        if (DOM.resignBtn) {

            DOM.resignBtn.addEventListener(

                "click",

                resignGame

            );

        }

    }


    function startNewGame() {

        if (

            State.gameStarted &&

            !State.gameEnded &&

            !window.confirm("هل تريد بدء مباراة جديدة؟")

        ) {

            return;

        }

        const previousMode = State.mode;

        const previousDifficulty = State.difficulty;

        const previousColor = State.playerColor;

        stopGameTimer();

        if (previousMode === "computer") {

            State.mode = "computer";

            State.difficulty = previousDifficulty;

            State.playerColor = previousColor;

        } else {

            State.mode = "local";

            State.playerColor = "white";

        }

        initializeGame();

        navigateTo("play");

        if (

            State.mode === "computer" &&

            State.playerColor === "black"

        ) {

            requestComputerMove();

        }

    }


    function undoMove() {

        if (

            !State.game ||

            State.aiThinking ||

            State.promotionPending

        ) {

            return;

        }

        const engine = Modules.Engine();

        let history = engine.getHistory(State.game);

        if (!history || !history.length) return;

        stopGameTimer();

        let undoCount = 1;

        if (State.mode === "computer") {

            undoCount = CONFIG.maxUndoPerComputerTurn;

        }

        let undone = 0;

        for (let i = 0; i < undoCount; i++) {

            history = engine.getHistory(State.game);

            if (!history || !history.length) break;

            const success = engine.undoMove(State.game);

            if (!success) break;

            undone++;

            if (State.mode === "computer") {

                const status = engine.getStatus(State.game);

                if (

                    !status ||

                    status.turn === State.playerColor

                ) {

                    break;

                }

            }

        }

        if (!undone) {

            updateGameInterface();

            return;

        }

        State.selectedSquare = null;

        State.lastMove = null;

        State.legalMoves = [];

        State.promotionPending = false;

        State.moveHistory = engine.getHistory(State.game);

        const status = engine.getStatus(State.game);

        State.gameEnded = Boolean(status && status.over);

        State.gameStarted = State.moveHistory.length > 0;

        State.resultRecorded = false;

        if (State.gameStarted && !State.gameEnded) {

            State.startTime =

                Date.now() - State.elapsedSeconds * 1000;

            startGameTimer();

        } else {

            State.startTime = null;

            State.elapsedSeconds = 0;

        }

        updateGameInterface();

        renderBoard();

        updateDuration();

        saveGame();

    }


    function flipBoard() {

        State.boardFlipped = !State.boardFlipped;

        renderBoard();

    }


    function resignGame() {

        if (

            !State.game ||

            State.gameEnded ||

            State.aiThinking

        ) {

            return;

        }

        if (!window.confirm("هل تريد إنهاء المباراة؟")) {

            return;

        }

        State.gameEnded = true;

        stopGameTimer();

        updateStatus("تم إنهاء المباراة.");

        recordGameResult("resigned");

        updateGameInterface();

    }


    /* ========================================================
       12. COMPUTER CONTROLS
    ======================================================== */

    function bindComputerControls() {

        if (!DOM.startComputerGame) return;

        DOM.startComputerGame.addEventListener(

            "click",

            startComputerGame

        );

    }


    function startComputerGame() {

        if (

            State.gameStarted &&

            !State.gameEnded &&

            !window.confirm("هل تريد إنهاء المباراة الحالية وبدء مباراة مع الروبوت؟")

        ) {

            return;

        }

        const difficulty = DOM.aiDifficulty

            ? Number(DOM.aiDifficulty.value)

            : CONFIG.defaultDifficulty;

        const color = DOM.playerColor

            ? DOM.playerColor.value

            : "white";

        if (![1, 2, 3, 4].includes(difficulty)) {

            updateStatus("مستوى الصعوبة غير صالح.");

            return;

        }

        if (!["white", "black", "random"].includes(color)) {

            updateStatus("لون القطع غير صالح.");

            return;

        }

        State.mode = "computer";

        State.difficulty = difficulty;

        State.playerColor = color === "random"

            ? (Math.random() < 0.5 ? "white" : "black")

            : color;

        initializeGame();

        State.mode = "computer";

        navigateTo("play");

        if (State.playerColor === "black") {

            requestComputerMove();

        }

    }


    /* ========================================================
       13. BOARD PIECES
    ======================================================== */

    const PIECES = {

        wK: "♔",

        wQ: "♕",

        wR: "♖",

        wB: "♗",

        wN: "♘",

        wP: "♙",

        bK: "♚",

        bQ: "♛",

        bR: "♜",

        bB: "♝",

        bN: "♞",

        bP: "♟"

    };


    /* ========================================================
       14. BOARD RENDERING
    ======================================================== */

    function renderBoard() {

        if (!DOM.chessBoard || !State.game) return;

        const engine = Modules.Engine();

        const board = engine.getBoard(State.game);

        if (

            !Array.isArray(board) ||

            board.length !== CONFIG.boardSize

        ) {

            showApplicationError("بيانات الرقعة غير صالحة.");

            return;

        }

        DOM.chessBoard.innerHTML = "";

        const rows = [];

        for (let row = 0; row < 8; row++) {

            for (let col = 0; col < 8; col++) {

                rows.push({

                    row,

                    col,

                    square:

                        String.fromCharCode(97 + col) +

                        (8 - row)

                });

            }

        }

        if (State.boardFlipped) {

            rows.reverse();

        }

        rows.forEach(item => {

            const { row, col, square } = item;

            const piece = board[row]?.[col] || null;

            const cell = document.createElement("div");

            cell.className =

                "chess-square " +

                ((row + col) % 2 === 0 ? "light" : "dark");

            cell.dataset.square = square;

            cell.setAttribute("role", "gridcell");

            cell.setAttribute(

                "aria-label",

                `مربع ${square}`

            );

            if (State.selectedSquare === square) {

                cell.classList.add("selected");

            }

            if (

                State.lastMove &&

                (

                    State.lastMove.from === square ||

                    State.lastMove.to === square

                )

            ) {

                cell.classList.add("last-move");

            }

            if (piece) {

                const pieceElement = document.createElement("span");

                pieceElement.className = "chess-piece";

                pieceElement.textContent = PIECES[piece] || "";

                pieceElement.dataset.piece = piece;

                cell.appendChild(pieceElement);

            }

            if (

                State.legalMoves.some(

                    move => move.to === square

                )

            ) {

                const indicator = document.createElement("span");

                indicator.className = piece

                    ? "capture-indicator"

                    : "move-indicator";

                cell.appendChild(indicator);

            }

            cell.addEventListener("click", () => {

                handleSquareClick(square);

            });

            DOM.chessBoard.appendChild(cell);

        });

    }


    /* ========================================================
       15. BOARD INTERACTION
    ======================================================== */

    function handleSquareClick(square) {

        if (

            !State.game ||

            State.gameEnded ||

            State.aiThinking ||

            State.promotionPending

        ) {

            return;

        }

        if (

            State.mode === "computer" &&

            !isPlayerTurn()

        ) {

            return;

        }

        const engine = Modules.Engine();

        const moves = engine.getLegalMoves(State.game);

        if (State.selectedSquare) {

            const matching = moves.filter(move =>

                move.from === State.selectedSquare &&

                move.to === square

            );

            if (matching.length) {

                if (matching.length > 1) {

                    handlePromotion(matching);

                } else {

                    executeMove(matching[0]);

                }

                return;

            }

        }

        const hasPiece = getPieceAt(square);

        if (

            hasPiece &&

            isCurrentPlayerPiece(hasPiece)

        ) {

            State.selectedSquare = square;

            State.legalMoves = moves.filter(

                move => move.from === square

            );

            playSound("select");

            renderBoard();

            return;

        }

        State.selectedSquare = null;

        State.legalMoves = [];

        renderBoard();

    }


    function getPieceAt(square) {

        if (!State.game) return null;

        const board = Modules.Engine().getBoard(State.game);

        const file = square.charCodeAt(0) - 97;

        const rank = 8 - Number(square[1]);

        return board[rank]?.[file] || null;

    }


    function isCurrentPlayerPiece(piece) {

        const engine = Modules.Engine();

        const turn = typeof engine.getTurn === "function"

            ? engine.getTurn(State.game)

            : engine.getStatus(State.game).turn;

        return piece.startsWith(

            turn === "white" ? "w" : "b"

        );

    }


    function isPlayerTurn() {

        if (!State.game) return false;

        const engine = Modules.Engine();

        const status = engine.getStatus(State.game);

        return Boolean(

            status &&

            status.turn === State.playerColor

        );

    }


    /* ========================================================
       16. PROMOTION
    ======================================================== */

    function handlePromotion(moves) {

        const promotionMoves = moves.filter(

            move => move.promotion

        );

        if (!promotionMoves.length) return;

        if (!DOM.pageContent) return;

        removePromotionDialog();

        State.promotionPending = true;

        const choices = {

            q: "وزير",

            r: "قلعة",

            b: "فيل",

            n: "حصان"

        };

        const wrapper = document.createElement("div");

        wrapper.className = "promotion-dialog";

        const title = document.createElement("h3");

        title.textContent = "اختر قطعة الترقية";

        wrapper.appendChild(title);

        promotionMoves.forEach(move => {

            const button = document.createElement("button");

            button.type = "button";

            button.textContent =

                choices[move.promotion] || move.promotion;

            button.addEventListener("click", () => {

                removePromotionDialog();

                State.promotionPending = false;

                executeMove(move);

            });

            wrapper.appendChild(button);

        });

        const cancel = document.createElement("button");

        cancel.type = "button";

        cancel.textContent = "إلغاء";

        cancel.addEventListener("click", () => {

            removePromotionDialog();

            State.promotionPending = false;

        });

        wrapper.appendChild(cancel);

        DOM.pageContent.appendChild(wrapper);

        State.promotionElement = wrapper;

    }


    function removePromotionDialog() {

        if (State.promotionElement) {

            State.promotionElement.remove();

            State.promotionElement = null;

        }

        const existing = document.querySelector(

            ".promotion-dialog"

        );

        if (existing) {

            existing.remove();

        }

        State.promotionPending = false;

    }


    /* ========================================================
       17. MOVE EXECUTION
    ======================================================== */

    function executeMove(move) {

        if (

            State.gameEnded ||

            !State.game ||

            !move

        ) {

            return false;

        }

        const engine = Modules.Engine();

        const result = engine.makeMove(

            State.game,

            move

        );

        if (!result || result.ok !== true) {

            console.warn("Move rejected:", move, result);

            return false;

        }

        if (!State.gameStarted) {

            State.gameStarted = true;

            State.startTime = Date.now();

            startGameTimer();

        }

        State.lastMove = {

            from: move.from,

            to: move.to

        };

        State.selectedSquare = null;

        State.legalMoves = [];

        State.moveHistory = engine.getHistory(State.game);

        playSound("move");

        updateGameInterface();

        renderBoard();

        saveGame();

        checkGameEnd();

        if (

            !State.gameEnded &&

            State.mode === "computer" &&

            !isPlayerTurn()

        ) {

            requestComputerMove();

        }

        return true;

    }


    /* ========================================================
       18. COMPUTER MOVE
    ======================================================== */

    async function requestComputerMove() {

        if (

            State.gameEnded ||

            State.aiThinking ||

            State.mode !== "computer" ||

            !State.game

        ) {

            return;

        }

        if (isPlayerTurn()) {

            return;

        }

        const ai = Modules.AI();

        if (

            !ai ||

            typeof ai.chooseMove !== "function"

        ) {

            updateStatus("محرك الروبوت غير جاهز.");

            return;

        }

        State.aiThinking = true;

        updateStatus("الروبوت يفكر...");

        if (DOM.undoMoveBtn) {

            DOM.undoMoveBtn.disabled = true;

        }

        try {

            await new Promise(resolve =>

                window.setTimeout(

                    resolve,

                    CONFIG.aiDelay

                )

            );

            if (State.gameEnded || !State.game) {

                return;

            }

            /*
             * AI.js returns:
             *
             * {
             *   ok: true,
             *   move: {...},
             *   analysis: {...},
             *   difficulty: 1,
             *   totalAnalyzed: 20
             * }
             *
             * Therefore, executeMove must receive
             * result.move, not the entire result.
             */

            const result = await ai.chooseMove(

                State.game,

                State.difficulty

            );

            if (

                !result ||

                result.ok !== true ||

                !result.move

            ) {

                checkGameEnd();

                if (result && result.error) {

                    updateStatus(result.error);

                } else if (!State.gameEnded) {

                    updateStatus("لم يتمكن الروبوت من اختيار نقلة.");

                }

                return;

            }

            executeMove(result.move);

        } catch (error) {

            console.error("AI error:", error);

            updateStatus(

                "حدث خطأ أثناء تفكير الروبوت."

            );

        } finally {

            State.aiThinking = false;

            if (DOM.undoMoveBtn) {

                const history = State.game

                    ? Modules.Engine().getHistory(State.game)

                    : [];

                DOM.undoMoveBtn.disabled =

                    !history || history.length === 0;

            }

        }

    }


    /* ========================================================
       19. GAME STATUS
    ======================================================== */

    function checkGameEnd() {

        if (!State.game) return;

        const status = Modules.Engine().getStatus(

            State.game

        );

        if (!status) return;

        if (status.over) {

            State.gameEnded = true;

            stopGameTimer();

            updateStatus(status.message || "انتهت المباراة.");

            playSound("gameEnd");

            const result = status.checkmate

                ? "checkmate"

                : "draw";

            recordGameResult(result);

            updateGameInterface();

            return;

        }

        State.gameEnded = false;

        updateStatus(status.message || "");

    }


    function updateStatus(message) {

        if (DOM.gameStatus) {

            DOM.gameStatus.textContent = message || "";

        }

    }


    /* ========================================================
       20. GAME INTERFACE
    ======================================================== */

    function updateGameInterface() {

        if (!State.game) return;

        const engine = Modules.Engine();

        const history = engine.getHistory(State.game) || [];

        State.moveHistory = history;

        if (DOM.moveCount) {

            DOM.moveCount.textContent = history.length;

        }

        if (DOM.moveHistory) {

            DOM.moveHistory.innerHTML = "";

            history.forEach((move, index) => {

                const item = document.createElement("div");

                item.className = "history-entry";

                item.textContent =

                    `${index + 1}. ` +

                    (

                        move.san ||

                        move.notation ||

                        `${move.from} → ${move.to}`

                    );

                DOM.moveHistory.appendChild(item);

            });

        }

        const status = engine.getStatus(State.game);

        if (status && !State.aiThinking) {

            updateStatus(status.message || "");

        }

        if (DOM.undoMoveBtn) {

            DOM.undoMoveBtn.disabled =

                history.length === 0 ||

                State.aiThinking ||

                State.promotionPending;

        }

        if (DOM.hintBtn) {

            DOM.hintBtn.disabled =

                State.gameEnded ||

                State.aiThinking ||

                State.promotionPending;

        }

    }


    /* ========================================================
       21. GAME TIMER
    ======================================================== */

    function startApplicationTimer() {

        stopGameTimer();

    }


    function startGameTimer() {

        if (State.timer) return;

        State.timer = window.setInterval(() => {

            if (

                !State.gameStarted ||

                State.gameEnded

            ) {

                return;

            }

            if (State.startTime) {

                State.elapsedSeconds = Math.floor(

                    (Date.now() - State.startTime) / 1000

                );

            }

            updateDuration();

        }, CONFIG.updateInterval);

    }


    function stopGameTimer() {

        if (State.timer) {

            window.clearInterval(State.timer);

            State.timer = null;

        }

    }


    function updateDuration() {

        if (!DOM.gameDuration) return;

        const minutes = Math.floor(

            State.elapsedSeconds / 60

        );

        const seconds = State.elapsedSeconds % 60;

        DOM.gameDuration.textContent =

            String(minutes).padStart(2, "0") +

            ":" +

            String(seconds).padStart(2, "0");

    }


    /* ========================================================
       22. HINT SYSTEM
    ======================================================== */

    async function requestHint() {

        if (

            !State.game ||

            State.gameEnded ||

            State.aiThinking ||

            State.promotionPending

        ) {

            return;

        }

        if (

            State.mode === "computer" &&

            !isPlayerTurn()

        ) {

            return;

        }

        const analysis = Modules.Analysis();

        if (

            !analysis ||

            typeof analysis.getHint !== "function"

        ) {

            updateStatus("نظام التلميحات غير جاهز.");

            return;

        }

        try {

            const hint = await analysis.getHint(State.game);

            if (!hint) {

                updateStatus("لا يوجد تلميح متاح حاليًا.");

                return;

            }

            const suggestedMove = hint.move || hint;

            if (!suggestedMove.from) {

                updateStatus("لم يتم العثور على نقلة مقترحة.");

                return;

            }

            State.selectedSquare = suggestedMove.from;

            State.legalMoves =

                Modules.Engine()

                    .getLegalMoves(State.game)

                    .filter(

                        move => move.from === suggestedMove.from

                    );

            renderBoard();

            updateStatus(

                hint.explanation ||

                "تم تحديد نقلة مقترحة."

            );

        } catch (error) {

            console.error("Hint error:", error);

            updateStatus("تعذر الحصول على تلميح.");

        }

    }


    /* ========================================================
       23. TRAINING MODULE
    ======================================================== */

    function renderTraining() {

        const training = Modules.Training();

        if (

            !training ||

            typeof training.render !== "function"

        ) {

            if (DOM.trainingContent) {

                DOM.trainingContent.textContent =

                    "نظام التدريب غير جاهز.";

            }

            return;

        }

        training.render(DOM.trainingContent);

    }


    /* ========================================================
       24. ANALYSIS MODULE
    ======================================================== */

    function renderAnalysis() {

        const analysis = Modules.Analysis();

        if (

            !analysis ||

            typeof analysis.render !== "function"

        ) {

            if (DOM.analysisContent) {

                DOM.analysisContent.textContent =

                    "نظام التحليل غير جاهز.";

            }

            return;

        }

        analysis.render(

            DOM.analysisContent,

            State.game

        );

    }


    /* ========================================================
       25. STATISTICS MODULE
    ======================================================== */

    function renderStats() {

        const stats = Modules.Stats();

        if (

            !stats ||

            typeof stats.render !== "function"

        ) {

            if (DOM.statsContent) {

                DOM.statsContent.textContent =

                    "نظام الإحصائيات غير جاهز.";

            }

            return;

        }

        stats.render(DOM.statsContent);

    }


    /* ========================================================
       26. HISTORY MODULE
    ======================================================== */

    function renderHistory() {

        if (!DOM.historyContent) return;

        const storage = Modules.Storage();

        if (

            !storage ||

            typeof storage.getGames !== "function"

        ) {

            DOM.historyContent.textContent =

                "سجل المباريات غير جاهز.";

            return;

        }

        const games = storage.getGames() || [];

        DOM.historyContent.innerHTML = "";

        if (!games.length) {

            DOM.historyContent.textContent =

                "لا توجد مباريات محفوظة حتى الآن.";

            return;

        }

        games.forEach(game => {

            const item = document.createElement("div");

            item.className = "card";

            item.textContent =

                `${game.result} - ${game.date}`;

            DOM.historyContent.appendChild(item);

        });

    }


    /* ========================================================
       27. SETTINGS MODULE
    ======================================================== */

    function renderSettings() {

        if (!DOM.settingsContent) return;

        DOM.settingsContent.textContent =

            "إعدادات Chess Arena";

    }


    function loadSettings() {

        try {

            const saved = localStorage.getItem(

                CONFIG.storageKey + ":settings"

            );

            if (!saved) return;

            const settings = JSON.parse(saved);

            if (

                typeof settings.soundEnabled === "boolean"

            ) {

                State.soundEnabled = settings.soundEnabled;

            }

            if (settings.theme === "light") {

                document.body.classList.add("light-theme");

            } else {

                document.body.classList.remove("light-theme");

            }

            if (DOM.soundToggle) {

                DOM.soundToggle.textContent =

                    State.soundEnabled ? "🔊" : "🔇";

            }

            if (DOM.themeToggle) {

                DOM.themeToggle.textContent =

                    settings.theme === "light"

                        ? "☀️"

                        : "🌙";

            }

        } catch (error) {

            console.error(

                "Settings loading error:",

                error

            );

        }

    }


    function saveSettings() {

        try {

            localStorage.setItem(

                CONFIG.storageKey + ":settings",

                JSON.stringify({

                    soundEnabled: State.soundEnabled,

                    theme: document.body.classList.contains(

                        "light-theme"

                    ) ? "light" : "dark"

                })

            );

        } catch (error) {

            console.error(

                "Settings saving error:",

                error

            );

        }

    }


    /* ========================================================
       28. GAME STORAGE
    ======================================================== */

    function saveGame() {

        try {

            const storage = Modules.Storage();

            if (

                storage &&

                typeof storage.saveGame === "function"

            ) {

                storage.saveGame({

                    mode: State.mode,

                    history: State.moveHistory,

                    duration: State.elapsedSeconds,

                    difficulty: State.difficulty,

                    playerColor: State.playerColor,

                    gameEnded: State.gameEnded,

                    date: new Date().toISOString()

                });

            }

        } catch (error) {

            console.error(

                "Game saving error:",

                error

            );

        }

    }


    function restoreSavedData() {

        try {

            const storage = Modules.Storage();

            if (

                storage &&

                typeof storage.initialize === "function"

            ) {

                storage.initialize();

            }

        } catch (error) {

            console.error(

                "Saved data restoration error:",

                error

            );

        }

    }


    /* ========================================================
       29. GAME RESULTS
    ======================================================== */

    function recordGameResult(result) {

        if (State.resultRecorded) return;

        State.resultRecorded = true;

        const stats = Modules.Stats();

        if (

            stats &&

            typeof stats.recordGame === "function"

        ) {

            stats.recordGame({

                result,

                mode: State.mode,

                moves: State.moveHistory.length,

                duration: State.elapsedSeconds,

                difficulty: State.difficulty,

                playerColor: State.playerColor,

                date: new Date().toISOString()

            });

        }

        saveGame();

    }


    /* ========================================================
       30. SOUND SYSTEM
    ======================================================== */

    function playSound(type) {

        if (!State.soundEnabled) return;

        const sound = Modules.Sound();

        if (

            sound &&

            typeof sound.play === "function"

        ) {

            try {

                sound.play(type);

            } catch (error) {

                console.warn(

                    "[Chess Arena] Sound error:",

                    error

                );

            }

        }

    }


    /* ========================================================
       31. PUBLIC APPLICATION API
    ======================================================== */

    window.ChessApp = Object.freeze({

        initialize,

        navigateTo,

        startNewGame,

        startComputerGame,

        undoMove,

        flipBoard,

        requestHint,

        getState() {

            return {

                mode: State.mode,

                currentPage: State.currentPage,

                gameStarted: State.gameStarted,

                gameEnded: State.gameEnded,

                elapsedSeconds: State.elapsedSeconds,

                moveCount: State.moveHistory.length,

                playerColor: State.playerColor,

                difficulty: State.difficulty,

                aiThinking: State.aiThinking

            };

        },

        getGame() {

            return State.game;

        },

        getHistory() {

            return State.moveHistory.slice();

        },

        getEngine() {

            return Modules.Engine();

        },

        getAI() {

            return Modules.AI();

        },

        refresh() {

            renderBoard();

            updateGameInterface();

        }

    });


    /* ========================================================
       32. START APPLICATION
    ======================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initialize,

            { once: true }

        );

    } else {

        initialize();

    }

})();
