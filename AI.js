/* ============================================================
   CHESS ARENA
   ADVANCED ARTIFICIAL INTELLIGENCE ENGINE
   FILE: AI.js
   VERSION: 2.0.0

   RESPONSIBILITY:
   - Beginner AI
   - Medium AI
   - Advanced AI
   - Expert AI
   - Minimax Search
   - Alpha-Beta Pruning
   - Position Evaluation
   - Tactical Analysis

   DEPENDENCY: Engine.js
============================================================ */

"use strict";

(() => {

    /* ========================================================
       1. CONFIGURATION
    ======================================================== */

    const CONFIG = Object.freeze({

        VERSION: "2.0.0",

        LEVELS: {
            EASY: 1,
            MEDIUM: 2,
            ADVANCED: 3,
            EXPERT: 4
        },

        PIECE_VALUES: {
            P: 100,
            N: 320,
            B: 335,
            R: 500,
            Q: 900,
            K: 20000
        },

        CENTER_BONUS: 12,
        CHECK_BONUS: 45,
        CHECKMATE_SCORE: 100000,

        SEARCH_DEPTH: {
            1: 1,
            2: 2,
            3: 3,
            4: 4
        },

        NODE_LIMIT: {
            1: 500,
            2: 3000,
            3: 12000,
            4: 30000
        }

    });

    /* ========================================================
       2. ENGINE CONNECTION
    ======================================================== */

    function getEngine() {

        if (!window.ChessEngine) {
            throw new Error(
                "[Chess AI] Engine.js is not loaded."
            );
        }

        return window.ChessEngine;
    }

    function validateState(state) {

        return Boolean(
            state &&
            Array.isArray(state.board) &&
            state.board.length === 8 &&
            state.turn &&
            window.ChessEngine
        );
    }

    function opposite(color) {

        return color === "white"
            ? "black"
            : "white";
    }

    function randomItem(items) {

        if (!items.length) return null;

        return items[
            Math.floor(Math.random() * items.length)
        ];
    }

    /* ========================================================
       3. PIECE VALUES
    ======================================================== */

    function getPieceValue(piece) {

        if (!piece) return 0;

        return CONFIG.PIECE_VALUES[piece[1]] || 0;
    }

    function getMaterialScore(state, color) {

        const engine = getEngine();

        const enemy = opposite(color);

        const own = engine.getMaterial(state, color);

        const opponent = engine.getMaterial(
            state,
            enemy
        );

        return (own - opponent) * 100;
    }

    /* ========================================================
       4. POSITION EVALUATION
    ======================================================== */

    function getCenterScore(state, color) {

        let score = 0;

        const board = getEngine().getBoard(state);

        for (let row = 0; row < 8; row++) {

            for (let col = 0; col < 8; col++) {

                const piece = board[row][col];

                if (!piece) continue;

                const pieceColor =
                    piece[0] === "w"
                        ? "white"
                        : "black";

                if (pieceColor !== color) continue;

                const distance =
                    Math.abs(3.5 - row) +
                    Math.abs(3.5 - col);

                const centrality = 7 - distance;

                if (
                    piece[1] === "N" ||
                    piece[1] === "B"
                ) {

                    score +=
                        centrality *
                        CONFIG.CENTER_BONUS;
                }

                if (piece[1] === "P") {

                    const advancement =
                        color === "white"
                            ? 6 - row
                            : row - 1;

                    score += advancement * 4;
                }
            }
        }

        return score;
    }

    function getCheckScore(state, color) {

        const enemy = opposite(color);

        if (
            getEngine().isInCheck(state, enemy)
        ) {

            return CONFIG.CHECK_BONUS;
        }

        return 0;
    }

    /* ========================================================
       5. COMPLETE POSITION EVALUATION
    ======================================================== */

    function evaluatePosition(state, aiColor) {

        const engine = getEngine();

        const status = engine.getStatus(state);

        if (status.checkmate) {

            return status.winner === aiColor
                ? CONFIG.CHECKMATE_SCORE
                : -CONFIG.CHECKMATE_SCORE;
        }

        if (status.draw) return 0;

        let score = 0;

        score += getMaterialScore(state, aiColor);

        score += getCenterScore(state, aiColor);

        score -= getCenterScore(
            state,
            opposite(aiColor)
        );

        score += getCheckScore(state, aiColor);

        return score;
    }

    /* ========================================================
       6. SINGLE MOVE ANALYSIS
    ======================================================== */

    function analyzeMove(state, move, aiColor) {

        const engine = getEngine();

        const result = engine.makeMove(state, move);

        if (!result || !result.ok) return null;

        try {

            const score = evaluatePosition(
                state,
                aiColor
            );

            const status = result.status || {};

            return {

                move: { ...move },

                score,

                check: Boolean(status.check),

                checkmate: Boolean(status.checkmate),

                draw: Boolean(status.draw)

            };

        } finally {

            engine.undoMove(state);

        }
    }

    /* ========================================================
       7. ANALYZE ALL LEGAL MOVES
    ======================================================== */

    function analyzeMoves(state) {

        if (!validateState(state)) return [];

        const engine = getEngine();

        const aiColor = engine.getTurn(state);

        const moves = engine.getLegalMoves(state);

        const results = [];

        for (const move of moves) {

            const result = analyzeMove(
                state,
                move,
                aiColor
            );

            if (result) results.push(result);
        }

        return results.sort(
            (a, b) => b.score - a.score
        );
    }

    /* ========================================================
       8. MINIMAX + ALPHA BETA
    ======================================================== */

    function minimax(
        state,
        depth,
        alpha,
        beta,
        aiColor,
        search
    ) {

        const engine = getEngine();

        search.nodes++;

        if (
            search.nodes >= search.nodeLimit ||
            depth <= 0
        ) {

            return evaluatePosition(
                state,
                aiColor
            );
        }

        const status = engine.getStatus(state);

        if (status.checkmate || status.draw) {

            return evaluatePosition(
                state,
                aiColor
            );
        }

        const moves = engine.getLegalMoves(state);

        if (!moves.length) {

            return evaluatePosition(
                state,
                aiColor
            );
        }

        const maximizing =
            engine.getTurn(state) === aiColor;

        let best = maximizing
            ? -Infinity
            : Infinity;

        for (const move of moves) {

            if (search.nodes >= search.nodeLimit) {
                break;
            }

            const result = engine.makeMove(
                state,
                move
            );

            if (!result || !result.ok) continue;

            let score;

            try {

                score = minimax(
                    state,
                    depth - 1,
                    alpha,
                    beta,
                    aiColor,
                    search
                );

            } finally {

                engine.undoMove(state);

            }

            if (maximizing) {

                best = Math.max(best, score);

                alpha = Math.max(alpha, best);

            } else {

                best = Math.min(best, score);

                beta = Math.min(beta, best);

            }

            if (beta <= alpha) break;
        }

        return best === Infinity || best === -Infinity
            ? evaluatePosition(state, aiColor)
            : best;
    }

    /* ========================================================
       9. DEEP MOVE ANALYSIS
    ======================================================== */

    function analyzeDeepMoves(state, level) {

        const engine = getEngine();

        const aiColor = engine.getTurn(state);

        const moves = engine.getLegalMoves(state);

        const depth = CONFIG.SEARCH_DEPTH[level];

        const search = {

            nodes: 0,

            nodeLimit: CONFIG.NODE_LIMIT[level]

        };

        const results = [];

        for (const move of moves) {

            if (search.nodes >= search.nodeLimit) {

                break;
            }

            const result = engine.makeMove(
                state,
                move
            );

            if (!result || !result.ok) continue;

            let score;

            try {

                score = minimax(
                    state,
                    depth - 1,
                    -Infinity,
                    Infinity,
                    aiColor,
                    search
                );

            } finally {

                engine.undoMove(state);

            }

            results.push({

                move: { ...move },

                score,

                check: Boolean(
                    result.status &&
                    result.status.check
                ),

                checkmate: Boolean(
                    result.status &&
                    result.status.checkmate
                ),

                draw: Boolean(
                    result.status &&
                    result.status.draw
                )

            });
        }

        results.sort(
            (a, b) => b.score - a.score
        );

        return {

            results,

            nodes: search.nodes,

            depth

        };
    }

    /* ========================================================
       10. DIFFICULTY NORMALIZATION
    ======================================================== */

    function normalizeDifficulty(difficulty) {

        if (typeof difficulty === "string") {

            const levels = {

                easy: 1,
                beginner: 1,

                medium: 2,

                hard: 3,
                advanced: 3,

                expert: 4

            };

            return levels[
                difficulty.toLowerCase()
            ] || 1;
        }

        const level = Number(difficulty) || 1;

        return Math.max(1, Math.min(4, level));
    }

    /* ========================================================
       11. BEGINNER AI
       Random legal moves.
    ======================================================== */

    function selectBeginnerMove(analyses) {

        return randomItem(analyses);
    }

    /* ========================================================
       12. MEDIUM AI
       Basic tactical understanding.
    ======================================================== */

    function selectMediumMove(analyses) {

        if (!analyses.length) return null;

        const candidates = analyses.slice(0, 8);

        return randomItem(candidates);
    }

    /* ========================================================
       13. ADVANCED AI
       Multi-move search and tactical planning.
    ======================================================== */

    function selectAdvancedMove(analyses) {

        if (!analyses.length) return null;

        const bestScore = analyses[0].score;

        const tolerance = 35;

        const candidates = analyses.filter(
            item =>
                item.score >= bestScore - tolerance
        );

        return randomItem(candidates);
    }

    /* ========================================================
       14. EXPERT AI
       Chooses the highest evaluated move.
    ======================================================== */

    function selectExpertMove(analyses) {

        if (!analyses.length) return null;

        const bestScore = analyses[0].score;

        const bestMoves = analyses.filter(
            item => item.score === bestScore
        );

        return randomItem(bestMoves);
    }

    /* ========================================================
       15. MAIN AI FUNCTION
    ======================================================== */

    function chooseMove(state, difficulty = 1) {

        if (!validateState(state)) {

            return {

                ok: false,

                error: "حالة المباراة غير صالحة."

            };
        }

        if (state.ended) {

            return {

                ok: false,

                error: "المباراة منتهية."

            };
        }

        const engine = getEngine();

        const level = normalizeDifficulty(
            difficulty
        );

        const legalMoves = engine.getLegalMoves(state);

        if (!legalMoves.length) {

            return {

                ok: false,

                error: "لا توجد حركات متاحة للروبوت."

            };
        }

        let analyses = [];

        let selected = null;

        let searchedNodes = 0;

        let searchedDepth = 0;

        /* BEGINNER */

        if (level === 1) {

            analyses = legalMoves.map(move => ({
                move,
                score: 0
            }));

            selected = selectBeginnerMove(analyses);

        }

        /* MEDIUM */

        else if (level === 2) {

            analyses = analyzeMoves(state);

            selected = selectMediumMove(analyses);

        }

        /* ADVANCED */

        else if (level === 3) {

            const search = analyzeDeepMoves(
                state,
                3
            );

            analyses = search.results;

            searchedNodes = search.nodes;

            searchedDepth = search.depth;

            selected = selectAdvancedMove(analyses);

        }

        /* EXPERT */

        else {

            const search = analyzeDeepMoves(
                state,
                4
            );

            analyses = search.results;

            searchedNodes = search.nodes;

            searchedDepth = search.depth;

            selected = selectExpertMove(analyses);

        }

        if (!selected) {

            return {

                ok: false,

                error: "تعذر اختيار حركة."

            };
        }

        return {

            ok: true,

            move: selected.move,

            analysis: {

                score: selected.score,

                check: Boolean(selected.check),

                checkmate: Boolean(selected.checkmate),

                draw: Boolean(selected.draw),

                searchedNodes,

                searchedDepth

            },

            difficulty: level,

            totalAnalyzed: analyses.length

        };
    }

    /* ========================================================
       16. RANDOM MOVE
    ======================================================== */

    function getRandomMove(state) {

        if (!validateState(state)) return null;

        return randomItem(
            getEngine().getLegalMoves(state)
        );
    }

    /* ========================================================
       17. BEST MOVE
    ======================================================== */

    function getBestMove(state) {

        const result = chooseMove(state, 4);

        return result.ok
            ? result.move
            : null;
    }

    /* ========================================================
       18. AI INFORMATION
    ======================================================== */

    function getInformation() {

        return {

            name: "Chess Arena AI",

            version: CONFIG.VERSION,

            levels: {

                1: "Beginner",

                2: "Medium",

                3: "Advanced",

                4: "Expert"

            },

            features: [

                "Legal move generation",

                "Material evaluation",

                "Center control",

                "Check detection",

                "Checkmate detection",

                "Promotion awareness",

                "Castling awareness",

                "En passant awareness",

                "Minimax search",

                "Alpha-Beta pruning",

                "Multi-ply analysis",

                "Difficulty selection",

                "Position evaluation"

            ]

        };
    }

    /* ========================================================
       19. PUBLIC API
    ======================================================== */

    const ChessAI = Object.freeze({

        chooseMove,

        getBestMove,

        getRandomMove,

        analyzeMoves,

        evaluatePosition,

        getInformation,

        getVersion() {

            return CONFIG.VERSION;

        },

        getLevels() {

            return { ...CONFIG.LEVELS };

        }

    });

    /* ========================================================
       20. REGISTER AI
    ======================================================== */

    window.ChessAI = ChessAI;

    console.info(
        "[Chess Arena] Advanced AI Engine loaded successfully."
    );

})();
