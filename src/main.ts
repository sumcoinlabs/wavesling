import { Game } from "./game/Game";

const canvas = document.getElementById("game-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("WaveSling canvas missing");
}

const game = new Game(canvas);
game.start();
