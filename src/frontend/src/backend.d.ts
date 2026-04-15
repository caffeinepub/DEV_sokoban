import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface LevelData {
    height: bigint;
    initialBoxPositions: Array<Pos>;
    initialPlayerPos: Pos;
    walls: Array<Pos>;
    width: bigint;
    goalPositions: Array<Pos>;
}
export type MoveResult = {
    __kind__: "ok";
    ok: GameState;
} | {
    __kind__: "invalid";
    invalid: null;
};
export interface Pos {
    x: bigint;
    y: bigint;
}
export interface GameState {
    playerPos: Pos;
    moveCount: bigint;
    boxPositions: Array<Pos>;
    isWon: boolean;
}
export enum Direction {
    up = "up",
    down = "down",
    left = "left",
    right = "right"
}
export interface backendInterface {
    getLevel(): Promise<LevelData>;
    getState(): Promise<GameState>;
    move(dir: Direction): Promise<MoveResult>;
    reset(): Promise<GameState>;
}
