import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Difficulty, MathQuestion } from '../types';

// Fallback questions in case API key is missing or fails, ensuring the game is playable offline-ish.
const FALLBACK_QUESTIONS: Record<Difficulty, MathQuestion[]> = {
  [Difficulty.EASY]: [
    { question: "5 + 3 = ?", options: ["7", "8", "9", "10"], correctIndex: 1 },
    { question: "10 - 4 = ?", options: ["5", "6", "7", "4"], correctIndex: 1 },
    { question: "2 + 2 = ?", options: ["3", "4", "5", "22"], correctIndex: 1 },
  ],
  [Difficulty.MEDIUM]: [
    { question: "12 x 2 = ?", options: ["20", "22", "24", "26"], correctIndex: 2 },
    { question: "15 / 3 = ?", options: ["3", "5", "6", "4"], correctIndex: 1 },
    { question: "25 + 17 = ?", options: ["42", "40", "32", "45"], correctIndex: 0 },
  ],
  [Difficulty.HARD]: [
    { question: "45 / 9 + 3 = ?", options: ["7", "8", "9", "6"], correctIndex: 1 },
    { question: "12 x 4 - 10 = ?", options: ["48", "38", "40", "36"], correctIndex: 1 },
    { question: "100 - 25 - 15 = ?", options: ["60", "50", "70", "55"], correctIndex: 0 },
  ],
};

const getSystemPrompt = (difficulty: Difficulty): string => {
  switch (difficulty) {
    case Difficulty.EASY:
      return "You are a math teacher for 1st graders (age 6-7). Generate a very simple addition or subtraction problem.";
    case Difficulty.MEDIUM:
      return "You are a math teacher for 3rd graders (age 8-9). Generate a multiplication table question or double-digit addition/subtraction.";
    case Difficulty.HARD:
      return "You are a math teacher for 5th graders (age 10-11). Generate a mixed operation problem or simple division.";
    default:
      return "Generate a simple math question.";
  }
};

export const fetchMathQuestion = async (difficulty: Difficulty): Promise<MathQuestion> => {
  const apiKey = process.env.API_KEY;

  if (!apiKey) {
    console.warn("No API Key found. Using fallback questions.");
    const list = FALLBACK_QUESTIONS[difficulty];
    return list[Math.floor(Math.random() * list.length)];
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        question: {
          type: Type.STRING,
          description: "The math question text (e.g., 'What is 5 + 5?').",
        },
        options: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "An array of 4 possible answers. One is correct, three are incorrect but plausible.",
        },
        correctIndex: {
          type: Type.INTEGER,
          description: "The index (0-3) of the correct answer in the options array.",
        },
      },
      required: ["question", "options", "correctIndex"],
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: "Generate a single math multiple-choice question.",
      config: {
        systemInstruction: getSystemPrompt(difficulty),
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 1.0, // High variety
      },
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from Gemini");

    const parsed = JSON.parse(text) as MathQuestion;
    return parsed;

  } catch (error) {
    console.error("Gemini API failed:", error);
    const list = FALLBACK_QUESTIONS[difficulty];
    return list[Math.floor(Math.random() * list.length)];
  }
};
