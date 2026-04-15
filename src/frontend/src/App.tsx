import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import type React from "react";
import { Direction, createActor } from "./backend";
import type { GameState, LevelData } from "./backend";

const CELL_SIZE = 48;

function getCellType(
  x: number,
  y: number,
  level: LevelData,
  state: GameState,
):
  | "wall"
  | "floor"
  | "player"
  | "box"
  | "goal"
  | "player-on-goal"
  | "box-on-goal" {
  const isWall = level.walls.some(
    (w) => Number(w.x) === x && Number(w.y) === y,
  );
  if (isWall) return "wall";

  const isGoal = level.goalPositions.some(
    (g) => Number(g.x) === x && Number(g.y) === y,
  );
  const isBox = state.boxPositions.some(
    (b) => Number(b.x) === x && Number(b.y) === y,
  );
  const isPlayer =
    Number(state.playerPos.x) === x && Number(state.playerPos.y) === y;

  if (isPlayer && isGoal) return "player-on-goal";
  if (isPlayer) return "player";
  if (isBox && isGoal) return "box-on-goal";
  if (isBox) return "box";
  if (isGoal) return "goal";
  return "floor";
}

const CELL_STYLES: Record<string, string> = {
  wall: "game-cell game-wall",
  floor: "game-cell game-floor",
  goal: "game-cell game-floor relative",
  player: "game-cell game-floor relative",
  "player-on-goal": "game-cell game-floor relative",
  box: "game-cell game-box",
  "box-on-goal": "game-cell game-box-on-goal",
};

function GameCell({ type }: { type: ReturnType<typeof getCellType> }) {
  return (
    <div
      className={CELL_STYLES[type]}
      style={{ width: CELL_SIZE, height: CELL_SIZE }}
    >
      {(type === "goal" || type === "player-on-goal") && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div
            className="rounded-full"
            style={{
              width: CELL_SIZE * 0.35,
              height: CELL_SIZE * 0.35,
              background: "oklch(var(--game-goal))",
              opacity: type === "player-on-goal" ? 0.6 : 1,
            }}
          />
        </div>
      )}
      {type === "player" && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div
            className="rounded-full"
            style={{
              width: CELL_SIZE * 0.6,
              height: CELL_SIZE * 0.6,
              background: "oklch(var(--game-player))",
              boxShadow: "0 0 10px oklch(var(--game-player) / 0.6)",
            }}
          />
        </div>
      )}
      {type === "player-on-goal" && (
        <div
          className="rounded-full z-10 absolute"
          style={{
            width: CELL_SIZE * 0.6,
            height: CELL_SIZE * 0.6,
            background: "oklch(var(--game-player))",
            boxShadow: "0 0 10px oklch(var(--game-player) / 0.6)",
          }}
        />
      )}
      {type === "box" && (
        <div
          className="flex items-center justify-center w-full h-full"
          style={{ fontSize: CELL_SIZE * 0.45 }}
          aria-hidden="true"
        >
          📦
        </div>
      )}
      {type === "box-on-goal" && (
        <div
          className="flex items-center justify-center w-full h-full"
          style={{ fontSize: CELL_SIZE * 0.45 }}
          aria-hidden="true"
        >
          ✅
        </div>
      )}
    </div>
  );
}

function WinOverlay({
  moves,
  onRestart,
}: { moves: bigint; onRestart: () => void }) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center z-20 rounded-lg"
      style={{
        background: "oklch(var(--card) / 0.92)",
        backdropFilter: "blur(4px)",
      }}
      data-ocid="win.dialog"
    >
      <div className="text-5xl mb-4" aria-hidden="true">
        🏆
      </div>
      <h2
        className="text-foreground font-mono font-bold uppercase tracking-widest text-2xl mb-2"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        Puzzle Solved!
      </h2>
      <p className="text-muted-foreground font-mono text-sm mb-6 tracking-wider uppercase">
        Completed in {moves.toString()} moves
      </p>
      <button
        type="button"
        data-ocid="win.restart_button"
        onClick={onRestart}
        className="px-8 py-3 rounded font-mono font-bold uppercase tracking-widest text-sm transition-smooth"
        style={{
          background: "oklch(var(--accent))",
          color: "oklch(var(--accent-foreground))",
        }}
      >
        Play Again
      </button>
    </div>
  );
}

export default function App() {
  const queryClient = useQueryClient();
  const { actor, isFetching: actorFetching } = useActor(createActor);

  const { data: level, isLoading: levelLoading } = useQuery<LevelData>({
    queryKey: ["level"],
    queryFn: async () => {
      if (!actor) return null as unknown as LevelData;
      return actor.getLevel();
    },
    enabled: !!actor && !actorFetching,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const { data: state, isLoading: stateLoading } = useQuery<GameState>({
    queryKey: ["state"],
    queryFn: async () => {
      if (!actor) return null as unknown as GameState;
      return actor.getState();
    },
    enabled: !!actor && !actorFetching,
  });

  const moveMutation = useMutation({
    mutationFn: async (dir: Direction) => {
      if (!actor) return;
      const result = await actor.move(dir);
      if (result.__kind__ === "ok") {
        return result.ok;
      }
      return undefined;
    },
    onSuccess: (newState) => {
      if (newState) {
        queryClient.setQueryData(["state"], newState);
      }
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      if (!actor) return;
      return actor.reset();
    },
    onSuccess: (newState) => {
      if (newState) {
        queryClient.setQueryData(["state"], newState);
      }
    },
  });

  const movePending = useRef(false);

  const handleMove = useCallback(
    (dir: Direction) => {
      if (movePending.current || state?.isWon) return;
      movePending.current = true;
      moveMutation.mutate(dir, {
        onSettled: () => {
          movePending.current = false;
        },
      });
    },
    [moveMutation, state?.isWon],
  );

  const handleReset = useCallback(() => {
    resetMutation.mutate();
  }, [resetMutation]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Direction> = {
        ArrowUp: Direction.up,
        ArrowDown: Direction.down,
        ArrowLeft: Direction.left,
        ArrowRight: Direction.right,
        w: Direction.up,
        s: Direction.down,
        a: Direction.left,
        d: Direction.right,
        W: Direction.up,
        S: Direction.down,
        A: Direction.left,
        D: Direction.right,
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        handleMove(dir);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleMove]);

  const isLoading = actorFetching || levelLoading || stateLoading;
  const gridWidth = level ? Number(level.width) : 0;
  const gridHeight = level ? Number(level.height) : 0;

  const moveCount = state?.moveCount ?? BigInt(0);
  const moveStr = moveCount.toString().padStart(4, "0");

  const boardPx = gridWidth * CELL_SIZE;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center"
      style={{ background: "oklch(var(--background))" }}
      data-ocid="game.page"
    >
      <div className="flex flex-col items-center gap-4 w-full px-4">
        {/* Header */}
        <div
          className="flex flex-col items-center gap-1 px-8 py-4 rounded-lg"
          style={{ background: "oklch(var(--card))" }}
          data-ocid="game.header"
        >
          <span
            className="text-xs font-mono font-bold tracking-[0.3em] uppercase"
            style={{
              color: "oklch(var(--muted-foreground))",
              fontFamily: "var(--font-mono)",
            }}
          >
            Sokoban
          </span>
          <div
            className="text-3xl font-mono font-bold tracking-wider"
            style={{
              color: "oklch(var(--foreground))",
              fontFamily: "var(--font-mono)",
            }}
            data-ocid="game.move_counter"
          >
            Moves: {moveStr}
          </div>
        </div>

        {/* Board */}
        <div
          className="relative rounded-lg overflow-hidden"
          style={{
            border: "2px solid oklch(var(--border))",
            background: "oklch(var(--game-wall))",
          }}
          data-ocid="game.board"
        >
          {isLoading && (
            <div
              className="flex items-center justify-center"
              style={{
                width: Math.max(boardPx, 300),
                height: Math.max(gridHeight * CELL_SIZE, 300),
              }}
              data-ocid="game.loading_state"
            >
              <div className="flex flex-col items-center gap-3">
                <div
                  className="w-8 h-8 rounded-full animate-spin"
                  style={{
                    border: "2px solid oklch(var(--border))",
                    borderTop: "2px solid oklch(var(--accent))",
                  }}
                />
                <span
                  className="text-xs font-mono tracking-widest uppercase"
                  style={{
                    color: "oklch(var(--muted-foreground))",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  Loading...
                </span>
              </div>
            </div>
          )}

          {!isLoading && level && state && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${gridWidth}, ${CELL_SIZE}px)`,
                gridTemplateRows: `repeat(${gridHeight}, ${CELL_SIZE}px)`,
              }}
              aria-label="Sokoban puzzle board"
            >
              {(() => {
                const cells: React.ReactElement[] = [];
                for (let rowY = 0; rowY < gridHeight; rowY++) {
                  for (let colX = 0; colX < gridWidth; colX++) {
                    const cellType = getCellType(colX, rowY, level, state);
                    cells.push(
                      <GameCell
                        key={`cell-r${rowY}-c${colX}`}
                        type={cellType}
                      />,
                    );
                  }
                }
                return cells;
              })()}
            </div>
          )}

          {state?.isWon && (
            <WinOverlay moves={moveCount} onRestart={handleReset} />
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            data-ocid="game.restart_button"
            onClick={handleReset}
            disabled={resetMutation.isPending}
            className="px-10 py-3 rounded font-mono font-bold uppercase tracking-[0.2em] text-sm transition-smooth disabled:opacity-50"
            style={{
              background: "oklch(var(--secondary))",
              color: "oklch(var(--secondary-foreground))",
              border: "1px solid oklch(var(--border))",
              fontFamily: "var(--font-mono)",
            }}
          >
            {resetMutation.isPending ? "Resetting..." : "Restart"}
          </button>

          <p
            className="text-xs font-mono tracking-widest uppercase"
            style={{
              color: "oklch(var(--muted-foreground))",
              fontFamily: "var(--font-mono)",
            }}
          >
            Arrow Keys or WASD to Move
          </p>
        </div>
      </div>
    </div>
  );
}
