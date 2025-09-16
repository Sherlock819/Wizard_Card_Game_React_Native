import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  ReactNode,
} from "react";
import {
  WizardGameState,
  WizardPlayer,
  WizardCard,
  Suit,
  GamePhase,
} from "@/types";
import { WizardEngine } from "@/game";

// Game Actions
type GameAction =
  | {
      type: "GAME_STARTED";
      payload: { engine: WizardEngine; gameState: WizardGameState };
    }
  | { type: "GAME_STATE_UPDATED"; payload: { gameState: WizardGameState } }
  | {
      type: "BID_MADE";
      payload: { playerId: string; amount: number; gameState: WizardGameState };
    }
  | {
      type: "CARD_PLAYED";
      payload: { playerId: string; cardId: string; gameState: WizardGameState };
    }
  | { type: "ROUND_STARTED"; payload: { gameState: WizardGameState } }
  | {
      type: "TRUMP_CHOSEN";
      payload: { suit: Suit; gameState: WizardGameState };
    }
  | { type: "GAME_RESET" }
  | { type: "ERROR_SET"; payload: { error: string } }
  | { type: "ERROR_CLEARED" }
  | { type: "LOADING_SET"; payload: { loading: boolean } };

// Game State
interface GameContextState {
  wizardEngine: WizardEngine | null;
  gameState: WizardGameState | null;
  error: string | null;
  loading: boolean;
  lastAction: string | null;
}

// Context Type
interface WizardGameContextType {
  // State
  wizardEngine: WizardEngine | null;
  gameState: WizardGameState | null;
  error: string | null;
  loading: boolean;
  lastAction: string | null;

  // Actions
  startNewGame: (players: WizardPlayer[]) => Promise<void>;
  makeBid: (playerId: string, bidAmount: number) => Promise<void>;
  playCard: (playerId: string, cardId: string) => Promise<void>;
  startNextRound: () => Promise<void>;
  chooseTrumpSuit: (suit: Suit) => Promise<void>;
  resetGame: () => void;
  clearError: () => void;

  // Selectors
  isGameActive: boolean;
  currentPlayer: WizardPlayer | null;
  currentPhase: GamePhase | null;
  canMakeBid: (playerId: string) => boolean;
  canPlayCard: (playerId: string, cardId: string) => boolean;
  getLegalCards: (playerId: string) => WizardCard[];
  getPlayerBid: (playerId: string) => number | null;
  getTrickWinner: () => WizardPlayer | null;
  getGameStats: () => {
    round: number;
    maxRounds: number;
    tricksPlayed: number;
    totalTricks: number;
    leadingPlayer: WizardPlayer | null;
  } | null;
}

// Initial State
const initialState: GameContextState = {
  wizardEngine: null,
  gameState: null,
  error: null,
  loading: false,
  lastAction: null,
};

// Reducer
const gameReducer = (
  state: GameContextState,
  action: GameAction
): GameContextState => {
  switch (action.type) {
    case "GAME_STARTED":
      return {
        ...state,
        wizardEngine: action.payload.engine,
        gameState: action.payload.gameState,
        error: null,
        loading: false,
        lastAction: "GAME_STARTED",
      };

    case "GAME_STATE_UPDATED":
      return {
        ...state,
        gameState: action.payload.gameState,
        lastAction: "GAME_STATE_UPDATED",
      };

    case "BID_MADE":
      return {
        ...state,
        gameState: action.payload.gameState,
        error: null,
        lastAction: `BID_MADE:${action.payload.playerId}:${action.payload.amount}`,
      };

    case "CARD_PLAYED":
      return {
        ...state,
        gameState: action.payload.gameState,
        error: null,
        lastAction: `CARD_PLAYED:${action.payload.playerId}:${action.payload.cardId}`,
      };

    case "ROUND_STARTED":
      return {
        ...state,
        gameState: action.payload.gameState,
        error: null,
        lastAction: "ROUND_STARTED",
      };

    case "TRUMP_CHOSEN":
      return {
        ...state,
        gameState: action.payload.gameState,
        error: null,
        lastAction: `TRUMP_CHOSEN:${action.payload.suit}`,
      };

    case "GAME_RESET":
      return {
        ...initialState,
        lastAction: "GAME_RESET",
      };

    case "ERROR_SET":
      return {
        ...state,
        error: action.payload.error,
        loading: false,
        lastAction: "ERROR_SET",
      };

    case "ERROR_CLEARED":
      return {
        ...state,
        error: null,
        lastAction: "ERROR_CLEARED",
      };

    case "LOADING_SET":
      return {
        ...state,
        loading: action.payload.loading,
        lastAction: action.payload.loading ? "LOADING_START" : "LOADING_END",
      };

    default:
      return state;
  }
};

const WizardGameContext = createContext<WizardGameContextType | undefined>(
  undefined
);

interface WizardGameProviderProps {
  children: ReactNode;
}

export const GameProvider: React.FC<WizardGameProviderProps> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  // Action Creators
  const startNewGame = useCallback(async (players: WizardPlayer[]) => {
    try {
      dispatch({ type: "LOADING_SET", payload: { loading: true } });
      dispatch({ type: "ERROR_CLEARED" });

      const newEngine = new WizardEngine(players);
      newEngine.initializeGame();
      newEngine.startRound();

      const gameState = newEngine.getGameState();
      dispatch({
        type: "GAME_STARTED",
        payload: { engine: newEngine, gameState },
      });
    } catch (err) {
      dispatch({
        type: "ERROR_SET",
        payload: {
          error: err instanceof Error ? err.message : "Failed to start game",
        },
      });
    }
  }, []);

  const makeBid = useCallback(
    async (playerId: string, bidAmount: number) => {
      if (!state.wizardEngine) {
        dispatch({ type: "ERROR_SET", payload: { error: "No active game" } });
        return;
      }

      try {
        dispatch({ type: "LOADING_SET", payload: { loading: true } });

        state.wizardEngine.makeBid(playerId, bidAmount);
        const gameState = state.wizardEngine.getGameState();

        dispatch({
          type: "BID_MADE",
          payload: { playerId, amount: bidAmount, gameState },
        });
        dispatch({ type: "LOADING_SET", payload: { loading: false } });
      } catch (err) {
        dispatch({
          type: "ERROR_SET",
          payload: {
            error: err instanceof Error ? err.message : "Failed to make bid",
          },
        });
      }
    },
    [state.wizardEngine]
  );

  const playCard = useCallback(
    async (playerId: string, cardId: string) => {
      if (!state.wizardEngine) {
        dispatch({ type: "ERROR_SET", payload: { error: "No active game" } });
        return;
      }

      try {
        dispatch({ type: "LOADING_SET", payload: { loading: true } });

        state.wizardEngine.playCard(playerId, cardId);
        const gameState = state.wizardEngine.getGameState();

        dispatch({
          type: "CARD_PLAYED",
          payload: { playerId, cardId, gameState },
        });
        dispatch({ type: "LOADING_SET", payload: { loading: false } });
      } catch (err) {
        dispatch({
          type: "ERROR_SET",
          payload: {
            error: err instanceof Error ? err.message : "Failed to play card",
          },
        });
      }
    },
    [state.wizardEngine]
  );

  const startNextRound = useCallback(async () => {
    if (!state.wizardEngine) {
      dispatch({ type: "ERROR_SET", payload: { error: "No active game" } });
      return;
    }

    try {
      dispatch({ type: "LOADING_SET", payload: { loading: true } });

      state.wizardEngine.startNextRound();
      const gameState = state.wizardEngine.getGameState();

      dispatch({
        type: "ROUND_STARTED",
        payload: { gameState },
      });
      dispatch({ type: "LOADING_SET", payload: { loading: false } });
    } catch (err) {
      dispatch({
        type: "ERROR_SET",
        payload: {
          error:
            err instanceof Error ? err.message : "Failed to start next round",
        },
      });
    }
  }, [state.wizardEngine]);

  const chooseTrumpSuit = useCallback(
    async (suit: Suit) => {
      if (!state.wizardEngine) {
        dispatch({ type: "ERROR_SET", payload: { error: "No active game" } });
        return;
      }

      try {
        dispatch({ type: "LOADING_SET", payload: { loading: true } });

        state.wizardEngine.chooseTrumpSuit(suit);
        const gameState = state.wizardEngine.getGameState();

        dispatch({
          type: "TRUMP_CHOSEN",
          payload: { suit, gameState },
        });
        dispatch({ type: "LOADING_SET", payload: { loading: false } });
      } catch (err) {
        dispatch({
          type: "ERROR_SET",
          payload: {
            error:
              err instanceof Error
                ? err.message
                : "Failed to choose trump suit",
          },
        });
      }
    },
    [state.wizardEngine]
  );

  const resetGame = useCallback(() => {
    dispatch({ type: "GAME_RESET" });
  }, []);

  const clearError = useCallback(() => {
    dispatch({ type: "ERROR_CLEARED" });
  }, []);

  // Selectors
  const isGameActive =
    state.wizardEngine !== null && state.gameState?.isGameActive === true;

  const currentPlayer = state.gameState
    ? state.gameState.players[state.gameState.currentPlayerIndex]
    : null;

  const currentPhase = state.gameState?.phase || null;

  const canMakeBid = useCallback(
    (playerId: string): boolean => {
      if (!state.wizardEngine || !state.gameState) return false;
      if (state.gameState.phase !== GamePhase.BIDDING) return false;
      return currentPlayer?.id === playerId;
    },
    [state.wizardEngine, state.gameState, currentPlayer]
  );

  const canPlayCard = useCallback(
    (playerId: string, cardId: string): boolean => {
      if (!state.wizardEngine || !state.gameState) return false;
      if (state.gameState.phase !== GamePhase.PLAYING) return false;
      if (currentPlayer?.id !== playerId) return false;

      try {
        const validation = state.wizardEngine.validateCardPlay(cardId);
        return validation.isValid;
      } catch {
        return false;
      }
    },
    [state.wizardEngine, state.gameState, currentPlayer]
  );

  const getLegalCards = useCallback(
    (playerId: string): WizardCard[] => {
      if (!state.wizardEngine || !state.gameState) return [];
      if (currentPlayer?.id !== playerId) return [];

      try {
        return state.wizardEngine.getLegalCards();
      } catch {
        return [];
      }
    },
    [state.wizardEngine, state.gameState, currentPlayer]
  );

  const getPlayerBid = useCallback(
    (playerId: string): number | null => {
      if (!state.gameState) return null;
      const bid = state.gameState.bids.find((b) => b.playerId === playerId);
      return bid ? bid.amount : null;
    },
    [state.gameState]
  );

  const getTrickWinner = useCallback((): WizardPlayer | null => {
    if (!state.wizardEngine || !state.gameState) return null;

    try {
      const trickStatus = state.wizardEngine.getTrickStatus();
      const winner = trickStatus.currentWinner;
      if (!winner) return null;
      return (
        state.gameState.players.find((p) => p.id === winner.playerId) || null
      );
    } catch {
      return null;
    }
  }, [state.wizardEngine, state.gameState]);

  const getGameStats = useCallback(() => {
    if (!state.gameState) return null;

    const leadingPlayer = [...state.gameState.players].sort(
      (a, b) => b.totalScore - a.totalScore
    )[0];

    return {
      round: state.gameState.round,
      maxRounds: state.gameState.maxRounds,
      tricksPlayed: state.gameState.completedTricks.length,
      totalTricks: state.gameState.round,
      leadingPlayer,
    };
  }, [state.gameState]);

  return (
    <WizardGameContext.Provider
      value={{
        // State
        wizardEngine: state.wizardEngine,
        gameState: state.gameState,
        error: state.error,
        loading: state.loading,
        lastAction: state.lastAction,

        // Actions
        startNewGame,
        makeBid,
        playCard,
        startNextRound,
        chooseTrumpSuit,
        resetGame,
        clearError,

        // Selectors
        isGameActive,
        currentPlayer,
        currentPhase,
        canMakeBid,
        canPlayCard,
        getLegalCards,
        getPlayerBid,
        getTrickWinner,
        getGameStats,
      }}
    >
      {children}
    </WizardGameContext.Provider>
  );
};

export const useGame = (): WizardGameContextType => {
  const context = useContext(WizardGameContext);
  if (context === undefined) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
};

// Specialized hooks for common use cases
export const useGameState = () => {
  const { gameState } = useGame();
  return gameState;
};

export const useCurrentPlayer = () => {
  const { currentPlayer } = useGame();
  return currentPlayer;
};

export const useGamePhase = () => {
  const { currentPhase } = useGame();
  return currentPhase;
};

export const usePlayerActions = (playerId: string) => {
  const {
    makeBid,
    playCard,
    canMakeBid,
    canPlayCard,
    getLegalCards,
    getPlayerBid,
  } = useGame();

  return {
    makeBid: (amount: number) => makeBid(playerId, amount),
    playCard: (cardId: string) => playCard(playerId, cardId),
    canMakeBid: canMakeBid(playerId),
    canPlayCard: (cardId: string) => canPlayCard(playerId, cardId),
    getLegalCards: () => getLegalCards(playerId),
    getBid: () => getPlayerBid(playerId),
  };
};

export const useGameStats = () => {
  const { getGameStats } = useGame();
  return getGameStats();
};

export const useTrickInfo = () => {
  const { gameState, getTrickWinner } = useGame();

  if (!gameState) return null;

  return {
    currentTrick: gameState.currentTrick,
    completedTricks: gameState.completedTricks,
    trickWinner: getTrickWinner(),
    trumpSuit: gameState.trumpSuit,
  };
};
