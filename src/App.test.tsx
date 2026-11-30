
// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useEffect, useState } from "react";
import type { YouTubeEvent } from "react-youtube";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const player = { playVideo: vi.fn(), pauseVideo: vi.fn(), setVolume: vi.fn() };

vi.mock("react-youtube", () => ({
    default: function MockYouTube({ videoId, onReady }: {
        videoId: string;
        onReady: (event: YouTubeEvent) => void;
    }) {
        const [notifyReady] = useState(() => onReady);
        useEffect(() => notifyReady({ target: player } as YouTubeEvent), [notifyReady]);
        return <div data-testid="youtube-player">{videoId}</div>;
    },
}));

const mockFetch = vi.fn();

beforeEach(() => {
    mockFetch.mockImplementation((url: string) => Promise.resolve({
        ok: true,
        json: async () => url.includes("/api/songs/genres")
            ? ["Rock", "Pop"]
            : { youtubeVideoId: "test-video" },
    }));
    vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    mockFetch.mockReset();
});

describe("Survival playback", () => {
    it.each([true, false])("continues through the summary when correct is %s", async (correct) => {
        const { container } = render(<App />);
        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        const video = await screen.findByTestId("youtube-player");
        await waitFor(() => expect(player.setVolume).toHaveBeenCalledWith(100));
        const mask = container.querySelector(".video-title-mask");
        vi.useFakeTimers();

        fireEvent.click(screen.getByRole("button", { name: "Start game" }));
        expect(screen.getByRole("table", { name: "Round points" })).toBeInTheDocument();
        expect(screen.getByRole("row", { name: "0 20", current: true })).toBeInTheDocument();
        expect(screen.getByRole("row", { name: "5+ 0" })).toBeInTheDocument();
        expect(screen.getByRole("progressbar", { name: "Hint time remaining" })).toHaveAttribute("value", "9000");
        expect(screen.getByText("9 s")).toBeInTheDocument();
        expect(mask).toHaveClass("visible");
        act(() => vi.advanceTimersByTime(4850));
        expect(screen.getByText("5 s")).toBeInTheDocument();
        expect(mask).toHaveClass("hidden");
        act(() => vi.advanceTimersByTime(4150));
        expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
        expect(mask).toHaveClass("visible");
        expect(player.pauseVideo).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole("button", { name: "Play hint" }));
        expect(mask).toHaveClass("visible");
        expect(mask?.closest(".play-panel")).toHaveClass("survival-play-panel");
        expect(screen.getByRole("row", { name: "1 16", current: true })).toBeInTheDocument();
        expect(screen.getByText("9 s")).toBeInTheDocument();
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                correctArtist: correct,
                correctTitle: correct,
                answer: { artist: "Test Artist", title: "Test Song" },
            }),
        });
        fireEvent.change(screen.getByPlaceholderText("Artist"), { target: { value: "Artist" } });
        fireEvent.change(screen.getByPlaceholderText("Song Title"), { target: { value: "Song" } });
        await act(async () => fireEvent.click(screen.getByRole("button", { name: "Submit" })));

        expect(screen.getByRole("heading", { name: "Results" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: `Score: ${correct ? 16 : 0}` })).toBeInTheDocument();
        expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
        expect(screen.queryByRole("table", { name: "Round points" })).not.toBeInTheDocument();
        expect(screen.getByTestId("youtube-player")).toBe(video);
        fireEvent.change(screen.getByRole("slider", { name: "Volume" }), { target: { value: "35" } });
        expect(player.setVolume).toHaveBeenLastCalledWith(35);
        expect(player.playVideo).toHaveBeenCalledTimes(3);
        expect(vi.getTimerCount()).toBe(0);
        act(() => vi.advanceTimersByTime(9000));
        expect(player.pauseVideo).toHaveBeenCalledTimes(1);
        expect(mask).toHaveClass("hidden");

        mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ youtubeVideoId: "next-video" }) });
        fireEvent.click(screen.getByRole("button", { name: "Next Round" }));
        expect(player.pauseVideo).toHaveBeenCalledTimes(2);
        expect(video.closest(".play-panel")).toHaveClass("hide-next-video");
        await act(async () => {});
        expect(mockFetch).toHaveBeenLastCalledWith(expect.stringContaining("/api/challenges/random"), expect.objectContaining({
            method: "POST", body: JSON.stringify({ playedVideoIds: ["test-video"] }),
        }));
        const nextVideo = screen.getByTestId("youtube-player");
        expect(nextVideo).toHaveTextContent("next-video");
        expect(screen.getByRole("slider", { name: "Volume" })).toHaveValue("35");
        expect(player.setVolume.mock.calls).toEqual([[100], [35], [35]]);
        expect(nextVideo.closest(".play-panel")).toHaveClass("hide-next-video");
        expect(mask).toHaveClass("visible");
        expect(screen.getByText("Round 2")).toBeInTheDocument();
        expect(screen.getByRole("row", { name: "0 20", current: true })).toBeInTheDocument();
        expect(player.playVideo).toHaveBeenCalledTimes(3);
        expect(vi.getTimerCount()).toBe(0);

        fireEvent.click(screen.getByRole("button", { name: "Play hint" }));
        expect(nextVideo.closest(".play-panel")).not.toHaveClass("hide-next-video");
        expect(mask).toHaveClass("visible");
        expect(player.playVideo).toHaveBeenCalledTimes(4);
        expect(screen.getByRole("row", { name: "0 20", current: true })).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(3000));
        fireEvent.click(screen.getByRole("button", { name: "Play hint" }));
        expect(screen.getByText("9 s")).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(6000));
        expect(screen.getByText("3 s")).toBeInTheDocument();
        expect(player.pauseVideo).toHaveBeenCalledTimes(2);
        act(() => vi.advanceTimersByTime(3000));
        expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
        expect(player.pauseVideo).toHaveBeenCalledTimes(3);
    });
});

it("filters Survival songs and shows an unranked recap when the pool is exhausted", async () => {
    render(<App />);
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => [
        { decade: 1990, genre: "Rock", count: 2 },
        { decade: 2000, genre: "Pop", count: 1 },
    ] });
    fireEvent.click(screen.getByText("Filter songs"));
    const decade = await screen.findByLabelText("Decade");
    const genre = screen.getByLabelText("Genre");
    fireEvent.change(decade, { target: { value: "2000" } });
    fireEvent.change(genre, { target: { value: "Rock" } });
    expect(screen.getByRole("button", { name: "Survival Mode" })).toBeDisabled();
    fireEvent.change(genre, { target: { value: "Pop" } });
    expect(screen.getByText("Songs available: 1 · Unranked")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
    await screen.findByTestId("youtube-player");
    expect(mockFetch).toHaveBeenLastCalledWith(expect.stringContaining("/api/challenges/random"), expect.objectContaining({
        body: JSON.stringify({ decade: 2000, genre: "Pop", playedVideoIds: [] }),
    }));
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({
        correctArtist: true, correctTitle: true, answer: { artist: "Test Artist", title: "Test Song" },
    }) });
    fireEvent.change(screen.getByPlaceholderText("Artist"), { target: { value: "Artist" } });
    fireEvent.change(screen.getByPlaceholderText("Song Title"), { target: { value: "Song" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    const next = await screen.findByRole("button", { name: "Next Round" });
    expect(mockFetch).toHaveBeenLastCalledWith(expect.stringContaining("/api/challenges/random/guess"), expect.anything());
    mockFetch.mockResolvedValueOnce({ ok: true, status: 204 });
    fireEvent.click(next);
    expect(await screen.findByRole("table", { name: "Survival recap" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: "1 Test Song Test Artist Both 0 20 3" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Both" })).toHaveClass("result-correct");
    expect(screen.queryByRole("button", { name: "Log in or create account" })).not.toBeInTheDocument();
    expect(mockFetch).toHaveBeenLastCalledWith(expect.stringContaining("/api/challenges/random"), expect.objectContaining({
        body: JSON.stringify({ decade: 2000, genre: "Pop", playedVideoIds: ["test-video"] }),
    }));
});

it("restores a Survival life after two fully correct rounds and keeps progress on partial answers", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
    await screen.findByText("Round 1");

    const rounds = [
        { artist: true, title: true, lives: 3, progress: 1 },
        { artist: true, title: true, lives: 3, progress: 0 },
        { artist: true, title: true, lives: 3, progress: 1 },
        { artist: false, title: false, lives: 2, progress: 0, change: "−1 life" },
        { artist: true, title: true, lives: 2, progress: 1 },
        { artist: true, title: false, lives: 2, progress: 1 },
        { artist: true, title: true, lives: 3, progress: 0, change: "+1 life" },
    ];

    for (const [index, result] of rounds.entries()) {
        mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({
            correctArtist: result.artist, correctTitle: result.title,
            answer: { artist: "Test Artist", title: "Test Song" },
        }) });
        fireEvent.change(screen.getByPlaceholderText("Artist"), { target: { value: "Artist" } });
        fireEvent.change(screen.getByPlaceholderText("Song Title"), { target: { value: "Song" } });
        fireEvent.click(screen.getByRole("button", { name: "Submit" }));
        const next = await screen.findByRole("button", { name: "Next Round" });

        expect(screen.getByRole("img", { name: `${result.lives} lives left` })).toBeInTheDocument();
        expect(screen.getByText(`Next heart ${result.progress}/2`)).toBeInTheDocument();
        expect(screen.getByText("Test Song").closest(".result-line"))
            .toHaveClass(result.title ? "result-correct" : "result-incorrect");
        if (result.change) {
            expect(screen.getByRole("status")).toHaveTextContent(result.change);
            expect(screen.getByRole("status")).toHaveClass(result.lives === 3 ? "result-correct" : "result-incorrect");
        } else {
            expect(screen.queryByRole("status")).not.toBeInTheDocument();
        }

        if (index === rounds.length - 1) break;
        mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ youtubeVideoId: `video-${index + 2}` }) });
        fireEvent.click(next);
        await screen.findByText(`Round ${index + 2}`);
    }
});

describe("App start screen", () => {
    it("shows buttons for both game modes", () => {
        render(<App />);

        expect(screen.getByRole("heading", { name: "Songster", level: 1 })).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Survival Mode" }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Daily Song" }),
        ).toBeInTheDocument();
    });

    it("starts survival mode and loads a random song", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));

        expect(await screen.findByText("Round 1")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Songster", level: 1 })).toBeInTheDocument();
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/challenges/random"),
            expect.objectContaining({ method: "POST" }),
        );
    });

    it("starts daily song and loads daily song", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Daily Song" }));

        expect(await screen.findByText("Round 1")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Songster", level: 1 })).toBeInTheDocument();
        expect(await screen.findByRole("option", { name: "Rock" })).toBeInTheDocument();
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/songs/genres"),
        );
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/challenges/daily"),
            expect.objectContaining({ signal: expect.any(AbortSignal) }),
        );
    });

    it("user can't send an empty guess", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByText("Round 1");

        fireEvent.click(screen.getByRole("button", { name: "Submit" }));

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/challenges/random"),
            expect.objectContaining({ method: "POST" }),
        );
    });

    it("gives twenty points when both artist and song title are right", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByText("Round 1");

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                correctArtist: true,
                correctTitle: true,
                answer: { artist: "Test Artist", title: "Test Song" },
            }),
        });

        fireEvent.change(screen.getByPlaceholderText("Artist"), {
            target: { value: "Test Artist" },
        });
        fireEvent.change(screen.getByPlaceholderText("Song Title"), {
            target: { value: "Test Song" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Submit" }));

        await screen.findByRole("heading", { name: "Results" });
        expect(screen.getByRole("heading", { name: "Score: 20" })).toBeInTheDocument();
    });

    it("gives ten points when only the song title is right", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByText("Round 1");

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                correctArtist: false,
                correctTitle: true,
                answer: { artist: "Test Artist", title: "Test Song" },
            }),
        });

        fireEvent.change(screen.getByPlaceholderText("Artist"), {
            target: { value: "Wrong Artist" },
        });
        fireEvent.change(screen.getByPlaceholderText("Song Title"), {
            target: { value: "Test Song" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Submit" }));

        await screen.findByRole("heading", { name: "Results" });
        expect(screen.getByRole("heading", { name: "Score: 10" })).toBeInTheDocument();
    });

    it("gives ten points when only the artist is right", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByText("Round 1");

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                correctArtist: true,
                correctTitle: false,
                answer: { artist: "Test Artist", title: "Test Song" },
            }),
        });

        fireEvent.change(screen.getByPlaceholderText("Artist"), {
            target: { value: "Test Artist" },
        });
        fireEvent.change(screen.getByPlaceholderText("Song Title"), {
            target: { value: "Wrong Song" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Submit" }));

        await screen.findByRole("heading", { name: "Results" });
        expect(screen.getByRole("heading", { name: "Score: 10" })).toBeInTheDocument();
    });
});
