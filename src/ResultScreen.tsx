import type { ChallengeType, CorrectAnswers, GuessResult, SurvivalRound } from "./gameTypes";
import type { Session } from "@supabase/supabase-js";
type Props = {
  guessResult: GuessResult | null; correctAnswers: CorrectAnswers; challengeType: ChallengeType; gameCompleted: boolean; finalScore: number;
  session: Session | null; saveScore: () => void; isSavingScore: boolean; scoreMessage: string; openAuth: (mode: "login") => void; returnToGameModes: () => void; handleNextRound: () => void;
  isLoadingChallenge: boolean; survivalRounds: SurvivalRound[]; canSaveScore: boolean;
};

export function ResultScreen({ guessResult, correctAnswers, challengeType, gameCompleted, finalScore, session, saveScore, isSavingScore, scoreMessage, openAuth, returnToGameModes, handleNextRound, isLoadingChallenge, survivalRounds, canSaveScore }: Props) {
  const answerClass = (correct: boolean) => challengeType === "random"
    ? `result-line ${correct ? "result-correct" : "result-incorrect"}` : "result-line";

  return (
    <div className="result-card">
              <p className="eyebrow">ROUND SUMMARY</p>
              <h3>Results</h3>
              <div className={answerClass(correctAnswers.correctArtist)}>
                <span>Artist</span>
                <strong>{guessResult?.answer?.artist}</strong>
                <span>{correctAnswers.correctArtist ? "✅" : "❌"}</span>
              </div>
              <div className={answerClass(correctAnswers.correctTitle)}>
                <span>Song</span>
                <strong>{guessResult?.answer?.title}</strong>
                <span>{correctAnswers.correctTitle ? "✅" : "❌"}</span>
              </div>
              {challengeType === "daily" && (
                <>
                  <div className="result-line">
                    <span>Release year</span>
                    <strong>{guessResult?.answer?.year}</strong>
                    <span>{correctAnswers.correctYear ? "✅" : "❌"}</span>
                  </div>
                  <div className="result-line">
                    <span>Genre</span>
                    <strong>{guessResult?.answer?.genre}</strong>
                    <span>{correctAnswers.correctGenre ? "✅" : "❌"}</span>
                  </div>
                </>
          )}
              {gameCompleted ? (
                <div className="score-entry">
                  <p>Your final score: <strong>{Number(finalScore.toFixed(2))}</strong></p>
                  {challengeType === "random" && <SurvivalRecap rounds={survivalRounds} />}
                  {!canSaveScore && <p className="form-help">Filtered runs are unranked.</p>}
                  <div className="form-actions">
                    {canSaveScore && (session ? <button onClick={() => void saveScore()} disabled={isSavingScore || scoreMessage === "Score saved to the leaderboard."}>
                      {isSavingScore ? "Saving..." : "Save score"}
                    </button> : <button onClick={() => openAuth("login")}>Log in or create account</button>)}
                    <button className="secondary-button" onClick={returnToGameModes}>Back to start screen</button>
                  </div>
                  {canSaveScore && session && <p className="form-help">Saving as <strong>{typeof session.user.user_metadata.username === "string" ? session.user.user_metadata.username : "your account"}</strong>.</p>}
                  {scoreMessage && <p className="form-help" role="status">{scoreMessage}</p>}
                </div>
              ) : (
                <button className="result-button" disabled={isLoadingChallenge} onClick={challengeType === "daily" ? returnToGameModes : handleNextRound}>
                  {challengeType === "daily" ? "Back to start screen" : isLoadingChallenge ? "Loading…" : "Next Round"}
                </button>
              )}
            </div>
  );
}

function SurvivalRecap({ rounds }: { rounds: SurvivalRound[] }) {
  return (
    <div className="survival-recap">
      <table>
        <caption>Survival recap</caption>
        <thead>
          <tr>
            <th scope="col">Round</th><th scope="col">Song</th><th scope="col">Correct answers</th>
            <th scope="col">Replays</th><th scope="col">Points</th><th scope="col">Lives</th>
          </tr>
        </thead>
        <tbody>
          {rounds.map(({ videoId, result, replays, points, lives }, index) => (
            <tr key={videoId}>
              <th scope="row">{index + 1}</th>
              <td><strong>{result.answer.title}</strong>{" "}<span>{result.answer.artist}</span></td>
              <td className={result.correctArtist && result.correctTitle ? "result-correct"
                : result.correctArtist || result.correctTitle ? "result-partial" : "result-incorrect"}>
                {result.correctArtist && result.correctTitle ? "Both" : result.correctArtist ? "Artist" : result.correctTitle ? "Title" : "None"}
              </td>
              <td>{replays}</td><td>{points}</td><td>{lives}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
