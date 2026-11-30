type ChallengeType = "random" | "daily";
export const DAILY_MAX_ATTEMPTS = 3;
export const SURVIVAL_MAX_LIVES = 3;
export const SURVIVAL_HEART_TARGET = 2;

type SurvivalHealth = { lives: number; heartProgress: number };

type GuessResult = {
    correctArtist: boolean;
    correctTitle: boolean;
    correctYear: boolean;
    correctGenre: boolean;

};

type CorrectAnswers = {
    correctArtist: boolean;
    correctTitle: boolean;
    correctYear: boolean;
    correctGenre: boolean;
    yearPointsAwarded: boolean;
};

export function getNextSurvivalHealth(
    health: SurvivalHealth,
    correctArtist: boolean,
    correctTitle: boolean,
): SurvivalHealth {
    const { lives, heartProgress } = health;
    if (correctArtist && correctTitle) {
        return heartProgress + 1 === SURVIVAL_HEART_TARGET
            ? { lives: Math.min(SURVIVAL_MAX_LIVES, lives + 1), heartProgress: 0 }
            : { lives, heartProgress: heartProgress + 1 };
    }

    if (correctArtist || correctTitle) return health;

    return { lives: Math.max(0, lives - 1), heartProgress: 0 };
}

export function hasSurvivalGameEnded(lives: number): boolean {
    return lives <= 0;
}

export function getSurvivalRoundMaxPoints(hintsPlayed: number): number {
    return Math.max(0, 20 - Math.max(0, hintsPlayed - 1) * 4);
}

export function calculatePoints(
    result: GuessResult,
    challengeType: ChallengeType,
    attemptNumber: number,
    alreadyCorrect: CorrectAnswers,
    yearDifference: number | undefined,
    survivalHintsPlayed: number,
): number {
    const multiplier = challengeType === "random"
        ? getSurvivalRoundMaxPoints(survivalHintsPlayed) / 2
        : attemptNumber === 1
            ? 1
            : attemptNumber === 2
                ? 2 / 3
                : 1 / 3;

    let points = 0;


    if (result.correctArtist && !alreadyCorrect.correctArtist) points += multiplier;
    if (result.correctTitle && !alreadyCorrect.correctTitle) points += multiplier;
    if (
        challengeType === "daily" &&
        !alreadyCorrect.yearPointsAwarded &&
        (result.correctYear || attemptNumber === DAILY_MAX_ATTEMPTS)
    ) {
        points += getYearPoints(yearDifference, result.correctYear) * multiplier;
    }
    if (challengeType === "daily" && result.correctGenre && !alreadyCorrect.correctGenre) {
        points += 0.5 * multiplier;
    }


    return points;
}


export function hasAttemptsRemaining(usedAttempts: number): boolean {
    return usedAttempts < DAILY_MAX_ATTEMPTS;
}

export function getYearPoints(yearDifference: number | undefined, correctYear: boolean): number {
    if (yearDifference === undefined) return correctYear ? 0.5 : 0;
    if (yearDifference == 0) return 0.5;
    if (yearDifference >= 1 && yearDifference <= 4) return 0.5 * (2 / 3);
    if (yearDifference >= 5 && yearDifference <= 10) return 0.5 * (1 / 3);
    return 0;

}
