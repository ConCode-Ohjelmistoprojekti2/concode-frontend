import heartGif from "./assets/heart.gif";
import { SURVIVAL_HEART_TARGET } from "./gameLogic";

type Props = { score: number; lives: number; heartProgress?: number; lifeChange: number };

export function GameStats({ score, lives, heartProgress, lifeChange }: Props) {
  const heartStates = [0, 1, 2].map((index) => {
    const remaining = lives - index;
    return remaining >= 1 ? "full" : remaining >= 0.5 ? "half" : "empty";
  });

  return (
    <section className="game-stats" aria-label="Game stats">
      <div className="stat-card"><span>Score</span><h2 aria-label={`Score: ${Number(score.toFixed(2))}`}>{Number(score.toFixed(2))}</h2></div>
      <div className="stat-card lives-card">
        <div className="lives-heading">
          <span>Lives</span>
          {heartProgress !== undefined && <span>Next heart {heartProgress}/{SURVIVAL_HEART_TARGET}</span>}
        </div>
        <div className="lives-body">
          <div className="lives-hearts" role="img" aria-label={`${lives} lives left`}>
            {heartStates.map((heartState, index) => (
              <span className={`heart ${heartState}`} key={index}>
                <img src={heartGif} alt="" />
                {heartState === "half" && <img className="heart-fill-half" src={heartGif} alt="" />}
              </span>
            ))}
          </div>
          {lifeChange !== 0 && (
            <div className={`life-feedback ${lifeChange > 0 ? "result-correct" : "result-incorrect"}`} role="status">
              {lifeChange > 0 ? "+1 life" : "−1 life"}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
