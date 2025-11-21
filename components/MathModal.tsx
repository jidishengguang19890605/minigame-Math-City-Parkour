import React, { useState, useEffect } from 'react';
import { MathQuestion } from '../types';
import { Button } from './Button';

interface MathModalProps {
  question: MathQuestion | null;
  onAnswer: (correct: boolean) => void;
  isLoading: boolean;
}

export const MathModal: React.FC<MathModalProps> = ({ question, onAnswer, isLoading }) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');

  // Reset state when a new question arrives
  useEffect(() => {
    setFeedback('none');
    setSelectedIdx(null);
  }, [question]);

  const handleOptionClick = (idx: number) => {
    if (!question || feedback !== 'none') return;

    setSelectedIdx(idx);

    if (idx === question.correctIndex) {
      setFeedback('correct');
      setTimeout(() => {
        onAnswer(true);
      }, 1000);
    } else {
      setFeedback('wrong');
      setTimeout(() => {
        // Give them a visual cue it's wrong, then proceed
        onAnswer(false); 
      }, 1000);
    }
  };

  if (isLoading) {
    return (
      <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
         <div className="bg-white p-8 rounded-3xl shadow-2xl text-center border-4 border-sky-400 animate-bounce">
            <p className="text-2xl font-bold text-sky-600">Loading Challenge...</p>
            <p className="text-sm text-gray-500">AI is writing a math problem!</p>
         </div>
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-8 border-sky-400 overflow-hidden transform transition-all scale-100">
        
        {/* Header */}
        <div className="bg-sky-400 p-4 text-center border-b-4 border-sky-500">
          <h2 className="text-3xl font-black text-white drop-shadow-md tracking-wide">CHALLENGE!</h2>
        </div>

        {/* Question Body */}
        <div className="p-6 flex flex-col items-center space-y-6">
          <div className="bg-slate-100 w-full py-8 rounded-2xl border-2 border-slate-200 text-center">
             <p className="text-4xl font-bold text-slate-700">{question.question}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full">
            {question.options.map((opt, idx) => {
              let btnColor: 'blue' | 'green' | 'red' = 'blue';
              
              if (feedback === 'correct' && idx === question.correctIndex) btnColor = 'green';
              else if (feedback === 'wrong' && idx === selectedIdx) btnColor = 'red';

              return (
                <Button
                  key={idx}
                  onClick={() => handleOptionClick(idx)}
                  color={btnColor}
                  disabled={feedback !== 'none'}
                  className="text-2xl h-20"
                >
                  {opt}
                </Button>
              );
            })}
          </div>
          
          {feedback === 'correct' && (
             <div className="text-green-500 text-2xl font-bold animate-pulse">Correct! Go Go Go!</div>
          )}
          {feedback === 'wrong' && (
             <div className="text-red-500 text-2xl font-bold animate-pulse">Oh no!</div>
          )}

        </div>
      </div>
    </div>
  );
};
