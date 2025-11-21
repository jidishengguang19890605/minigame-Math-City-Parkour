import React, { useState, useEffect, useCallback } from 'react';
import { GameState, Difficulty, MathQuestion } from './types';
import { GameEngine } from './components/GameEngine';
import { MathModal } from './components/MathModal';
import { Button } from './components/Button';
import { fetchMathQuestion } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.EASY);
  const [score, setScore] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion | null>(null);
  const [nextQuestion, setNextQuestion] = useState<MathQuestion | null>(null);
  const [isFetching, setIsFetching] = useState(false);

  // Pre-fetch logic
  const loadQuestion = useCallback(async () => {
    if (isFetching) return;
    setIsFetching(true);
    try {
      const q = await fetchMathQuestion(difficulty);
      setNextQuestion(q);
    } catch (e) {
      console.error(e);
    } finally {
      setIsFetching(false);
    }
  }, [difficulty, isFetching]);

  // Initial fetch on game start
  useEffect(() => {
    if (gameState === GameState.MENU) {
        // Reset questions
        setNextQuestion(null);
        setCurrentQuestion(null);
    }
  }, [gameState]);

  // If we are playing and don't have a next question buffered, fetch one
  useEffect(() => {
    if (gameState === GameState.PLAYING && !nextQuestion && !isFetching) {
        loadQuestion();
    }
  }, [gameState, nextQuestion, isFetching, loadQuestion]);

  const startGame = (diff: Difficulty) => {
    setDifficulty(diff);
    setScore(0);
    setGameState(GameState.PLAYING);
    // Trigger first fetch immediately
    fetchMathQuestion(diff).then(setNextQuestion);
  };

  const handleObstacleHit = () => {
    setGameState(GameState.OBSTACLE_HIT);
    if (nextQuestion) {
        setCurrentQuestion(nextQuestion);
        setNextQuestion(null); // clear buffer
    } else {
        // Emergency fetch if buffer empty
        setIsFetching(true);
        fetchMathQuestion(difficulty).then(q => {
            setCurrentQuestion(q);
            setIsFetching(false);
        });
    }
  };

  const handleAnswer = (correct: boolean) => {
    if (correct) {
      setGameState(GameState.PLAYING);
      // Bonus points for math!
      setScore(prev => prev + 100);
      setCurrentQuestion(null);
      // Start fetching the next one immediately
      loadQuestion();
    } else {
      setGameState(GameState.GAME_OVER);
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-sky-200 select-none">
      
      {/* Game Layer */}
      <GameEngine 
        gameState={gameState} 
        onObstacleHit={handleObstacleHit} 
        score={score}
        setScore={setScore}
      />

      {/* UI Overlay Layer */}
      <div className="absolute top-4 left-4 z-10">
        <div className="bg-white/80 backdrop-blur rounded-xl p-3 border-4 border-sky-400 shadow-lg">
            <span className="text-2xl font-black text-sky-600">SCORE: {score}</span>
        </div>
      </div>

      {/* Menu Screen */}
      {gameState === GameState.MENU && (
        <div className="absolute inset-0 bg-sky-300/80 flex flex-col items-center justify-center z-40 backdrop-blur-sm">
            <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-md w-full text-center border-8 border-white wiggle">
                <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-green-500 mb-2 drop-shadow-sm">
                  CITY RUN
                </h1>
                <p className="text-gray-500 mb-8 text-xl font-bold">Math Parkour Adventure</p>
                
                <div className="space-y-4 flex flex-col">
                    <Button onClick={() => startGame(Difficulty.EASY)} color="green">
                        EASY (Grade 1-2)
                    </Button>
                    <Button onClick={() => startGame(Difficulty.MEDIUM)} color="blue">
                        MEDIUM (Grade 3-4)
                    </Button>
                    <Button onClick={() => startGame(Difficulty.HARD)} color="red">
                        HARD (Grade 5+)
                    </Button>
                </div>
            </div>
            <p className="mt-8 text-sky-800 font-semibold text-shadow">Tap Space or Screen to Jump!</p>
        </div>
      )}

      {/* Game Over Screen */}
      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 bg-red-500/80 flex flex-col items-center justify-center z-40 backdrop-blur-sm">
            <div className="bg-white p-8 rounded-3xl shadow-2xl text-center animate-bounce">
                <h2 className="text-5xl font-black text-red-500 mb-4">GAME OVER</h2>
                <p className="text-2xl text-gray-700 mb-6">Final Score: {score}</p>
                <Button onClick={() => setGameState(GameState.MENU)} color="yellow">
                    TRY AGAIN
                </Button>
            </div>
        </div>
      )}

      {/* Math Challenge Modal */}
      {(gameState === GameState.OBSTACLE_HIT) && (
          <MathModal 
            question={currentQuestion} 
            onAnswer={handleAnswer}
            isLoading={!currentQuestion}
          />
      )}

    </div>
  );
};

export default App;
