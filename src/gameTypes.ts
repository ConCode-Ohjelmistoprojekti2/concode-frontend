export type ChallengeType = "random" | "daily";

export type SurvivalFilters = { decade?: number; genre?: string };

export type SurvivalRound = {
  videoId: string;
  result: GuessResult;
  replays: number;
  points: number;
  lives: number;
};

export type GuessResult = {
  correctArtist: boolean;
  correctTitle: boolean;
  correctYear: boolean;
  correctGenre: boolean;
  answer: {
    artist: string;
    title: string;
    year: number | string;
    genre: string;
  };
};

export type CorrectAnswers = {
  correctArtist: boolean;
  correctTitle: boolean;
  correctYear: boolean;
  correctGenre: boolean;
  yearPointsAwarded: boolean
};
