export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  OBSTACLE_HIT = 'OBSTACLE_HIT', // Paused waiting for answer
  GAME_OVER = 'GAME_OVER',
}

export enum Difficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

export interface MathQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface GameConfig {
  difficulty: Difficulty;
  score: number;
  highScore: number;
}
