import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react';
import { type BuildingId } from './data';
import {
  buyBuilding,
  clickGame,
  createInitialState,
  tickGame,
  type GameState,
} from './engine';

type GameAction =
  | { type: 'CLICK' }
  | { type: 'BUY_BUILDING'; buildingId: BuildingId }
  | { type: 'TICK'; elapsedSeconds: number };

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'CLICK':
      return clickGame(state);
    case 'BUY_BUILDING':
      return buyBuilding(state, action.buildingId);
    case 'TICK':
      return tickGame(state, action.elapsedSeconds);
    default:
      return state;
  }
}

interface GameContextValue {
  state: GameState;
  playClick: () => void;
  purchaseBuilding: (buildingId: BuildingId) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);

  useEffect(() => {
    let lastTime = Date.now();
    const timerId = window.setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = (now - lastTime) / 1000;
      lastTime = now;
      dispatch({ type: 'TICK', elapsedSeconds });
    }, 100);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  const value: GameContextValue = {
    state,
    playClick: () => dispatch({ type: 'CLICK' }),
    purchaseBuilding: (buildingId) => dispatch({ type: 'BUY_BUILDING', buildingId }),
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return ctx;
}
