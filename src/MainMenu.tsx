import type { Session } from "@supabase/supabase-js";
import { useState } from "react";
import type { ChallengeType, SurvivalFilters as Filters } from "./gameTypes";
import { SurvivalFilters } from "./SurvivalFilters";

type Props = { session: Session | null; signOut: () => void; openAuth: (mode: "login") => void; startGame: (type: ChallengeType, filters?: Filters) => void; openLeaderboard: () => void; isStarting: boolean; startMessage: string };

export function MainMenu({ session, signOut, openAuth, startGame, openLeaderboard, isStarting, startMessage }: Props) {
  const [survivalSelection, setSurvivalSelection] = useState({ filters: {} as Filters, empty: false });
  return (
    <main className="main-menu">
          <div className="menu-content">
            <div className="account-actions">
              {session ? <><span>Signed in as <strong>{typeof session.user.user_metadata.username === "string" ? session.user.user_metadata.username : session.user.email}</strong></span><button className="secondary-button" onClick={() => void signOut()}>Log out</button></> : <button className="secondary-button" onClick={() => openAuth("login")}>Log in</button>}
            </div>
            <p className="eyebrow">MUSIC VIDEO GUESSING GAME</p>
            <h1>Songster</h1>
            <p className="menu-intro">
              Guess the artist and song title from a short music video clip.
            </p>
            <div className="mode-grid">
              <section className="mode-card">
                <span className="mode-number">01 / ENDLESS</span>
                <h2>Survival Mode</h2>
                <p>Keep guessing songs, earn points and protect your lives.</p>
                <SurvivalFilters onChange={(filters, empty) => setSurvivalSelection({ filters, empty })} />
                <button
                  aria-label="Survival Mode"
                  disabled={isStarting || survivalSelection.empty}
                  onClick={() => startGame("random", survivalSelection.filters)}
                >
                  Play Survival Mode
                </button>
              </section>
              <section className="mode-card">
                <span className="mode-number">02 / DAILY</span>
                <h2>Daily Song</h2>
                <p>One song each day. Guess the artist, title, year and genre.</p>
                <button
                  aria-label="Daily Song"
                  disabled={isStarting}
                  onClick={() => startGame("daily")}
                >
                  Play Daily Song
                </button>
              </section>
            </div>
            {startMessage && <p className="form-help" role="status">{startMessage}</p>}
            <section className="leaderboard-card">
              <div>
                <span className="mode-number">03 / SCORES</span>
                <h2>Leaderboards</h2>
                <p>See how your score compares with other players.</p>
              </div>
              <button className="leaderboard-link" disabled={isStarting} onClick={openLeaderboard}>
                View leaderboards
              </button>
            </section>
          </div>
        </main>
  );
}
