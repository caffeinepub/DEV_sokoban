import List "mo:core/List";
import Iter "mo:core/Iter";

actor {

  // ── Types ──────────────────────────────────────────────────────────────────

  type Pos = { x : Nat; y : Nat };

  type GameState = {
    playerPos : Pos;
    boxPositions : [Pos];
    moveCount : Nat;
    isWon : Bool;
  };

  type LevelData = {
    width : Nat;
    height : Nat;
    walls : [Pos];
    goalPositions : [Pos];
    initialPlayerPos : Pos;
    initialBoxPositions : [Pos];
  };

  type Direction = { #up; #down; #left; #right };

  type MoveResult = { #ok : GameState; #invalid };

  // ── Classic Sokoban Level ──────────────────────────────────────────────────
  //
  //  #  = wall   @  = player   $  = box   .  = goal   *  = box on goal
  //
  //  Level layout (9 wide x 9 tall):
  //
  //  #########
  //  #   #   #
  //  # $ . $ #
  //  # .@. . #
  //  # $ . $ #
  //  #   #   #
  //  #########
  //
  // Adjusted to a clean 9x7 solvable classic:
  //
  //  Row 0:  #########
  //  Row 1:  # . # . #
  //  Row 2:  #$  @  $#
  //  Row 3:  #   #   #
  //  Row 4:  # $   $ #
  //  Row 5:  # . # . #
  //  Row 6:  #########
  //
  // Let's use a well-known classic solvable 8x8 sokoban level:
  //
  //   ########
  //   #      #
  //   # .$   #
  //   # $. @ #
  //   # .$   #
  //   #  .   #
  //   ########
  //
  // Columns: 0-7, Rows: 0-6
  // (using 0-indexed, x=col, y=row)

  let LEVEL_WIDTH : Nat = 8;
  let LEVEL_HEIGHT : Nat = 7;

  // Walls: border + inner wall
  let WALLS : [Pos] = [
    // Top border
    {x=0;y=0},{x=1;y=0},{x=2;y=0},{x=3;y=0},{x=4;y=0},{x=5;y=0},{x=6;y=0},{x=7;y=0},
    // Bottom border
    {x=0;y=6},{x=1;y=6},{x=2;y=6},{x=3;y=6},{x=4;y=6},{x=5;y=6},{x=6;y=6},{x=7;y=6},
    // Left border
    {x=0;y=1},{x=0;y=2},{x=0;y=3},{x=0;y=4},{x=0;y=5},
    // Right border
    {x=7;y=1},{x=7;y=2},{x=7;y=3},{x=7;y=4},{x=7;y=5},
  ];

  let INITIAL_PLAYER : Pos = { x = 5; y = 3 };

  let INITIAL_BOXES : [Pos] = [
    { x = 3; y = 2 },
    { x = 2; y = 3 },
    { x = 3; y = 4 },
    { x = 3; y = 5 },
  ];

  let GOALS : [Pos] = [
    { x = 2; y = 2 },
    { x = 3; y = 3 },
    { x = 2; y = 4 },
    { x = 2; y = 5 },
  ];

  // ── Mutable Game State ─────────────────────────────────────────────────────

  var playerPos : Pos = INITIAL_PLAYER;
  var boxPositions : List.List<Pos> = List.fromArray<Pos>(INITIAL_BOXES);
  var moveCount : Nat = 0;

  // ── Helpers ────────────────────────────────────────────────────────────────

  func posEq(a : Pos, b : Pos) : Bool {
    a.x == b.x and a.y == b.y
  };

  func isWall(pos : Pos) : Bool {
    WALLS.values().any(func(w : Pos) : Bool { posEq(w, pos) })
  };

  func isBox(pos : Pos) : Bool {
    boxPositions.any(func(b : Pos) : Bool { posEq(b, pos) })
  };

  func applyDir(pos : Pos, dir : Direction) : ?Pos {
    switch dir {
      case (#up)    { if (pos.y == 0) null else ?{ x = pos.x; y = pos.y - 1 } };
      case (#down)  { ?{ x = pos.x; y = pos.y + 1 } };
      case (#left)  { if (pos.x == 0) null else ?{ x = pos.x - 1; y = pos.y } };
      case (#right) { ?{ x = pos.x + 1; y = pos.y } };
    }
  };

  func checkWon() : Bool {
    GOALS.values().all(func(g : Pos) : Bool {
      boxPositions.any(func(b : Pos) : Bool { posEq(b, g) })
    })
  };

  func currentState() : GameState {
    {
      playerPos;
      boxPositions = boxPositions.toArray();
      moveCount;
      isWon = checkWon();
    }
  };

  // ── Public API ─────────────────────────────────────────────────────────────

  public query func getLevel() : async LevelData {
    {
      width = LEVEL_WIDTH;
      height = LEVEL_HEIGHT;
      walls = WALLS;
      goalPositions = GOALS;
      initialPlayerPos = INITIAL_PLAYER;
      initialBoxPositions = INITIAL_BOXES;
    }
  };

  public query func getState() : async GameState {
    currentState()
  };

  public func move(dir : Direction) : async MoveResult {
    // Target cell for player
    let nextPosOpt = applyDir(playerPos, dir);
    switch nextPosOpt {
      case null { #invalid };
      case (?nextPos) {
        if (isWall(nextPos)) {
          #invalid
        } else if (isBox(nextPos)) {
          // Try to push the box
          let beyondOpt = applyDir(nextPos, dir);
          switch beyondOpt {
            case null { #invalid };
            case (?beyond) {
              if (isWall(beyond) or isBox(beyond)) {
                #invalid
              } else {
                // Move the box
                boxPositions := boxPositions.map<Pos, Pos>(func(b) {
                  if (posEq(b, nextPos)) beyond else b
                });
                playerPos := nextPos;
                moveCount += 1;
                #ok(currentState())
              }
            }
          }
        } else {
          // Empty cell — just move player
          playerPos := nextPos;
          moveCount += 1;
          #ok(currentState())
        }
      }
    }
  };

  public func reset() : async GameState {
    playerPos := INITIAL_PLAYER;
    boxPositions := List.fromArray<Pos>(INITIAL_BOXES);
    moveCount := 0;
    currentState()
  };

};
