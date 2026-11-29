
// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import type { YouTubeEvent } from "react-youtube";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const player = { playVideo: vi.fn(), pauseVideo: vi.fn() };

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
        const mask = container.querySelector(".video-title-mask");
        vi.useFakeTimers();

        fireEvent.click(screen.getByRole("button", { name: "Start game" }));
        expect(mask).toHaveClass("visible");
        act(() => vi.advanceTimersByTime(4850));
        expect(mask).toHaveClass("hidden");
        act(() => vi.advanceTimersByTime(4150));
        expect(mask).toHaveClass("visible");
        expect(player.pauseVideo).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole("button", { name: "Play hint" }));
        mockFetch.mockResolvedValueOnce({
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
        expect(screen.getByTestId("youtube-player")).toBe(video);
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
        const nextVideo = screen.getByTestId("youtube-player");
        expect(nextVideo).toHaveTextContent("next-video");
        expect(nextVideo.closest(".play-panel")).toHaveClass("hide-next-video");
        expect(mask).toHaveClass("visible");
        expect(screen.getByRole("heading", { name: "Round: 2" })).toBeInTheDocument();
        expect(player.playVideo).toHaveBeenCalledTimes(3);
        expect(vi.getTimerCount()).toBe(0);

        fireEvent.click(screen.getByRole("button", { name: "Play hint" }));
        expect(nextVideo.closest(".play-panel")).not.toHaveClass("hide-next-video");
        expect(mask).toHaveClass("visible");
        expect(player.playVideo).toHaveBeenCalledTimes(4);
    });
});

describe("App start screen", () => {
    it("shows buttons for both game modes", () => {
        render(<App />);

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

        expect(
            await screen.findByRole("heading", { name: "Con Code" }),
        ).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Round: 1" })).toBeInTheDocument();
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/challenges/random"),
        );
    });

    it("starts daily song and loads daily song", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Daily Song" }));

        expect(
            await screen.findByRole("heading", { name: "Con Code" }),
        ).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Round: 1" })).toBeInTheDocument();
        expect(await screen.findByRole("option", { name: "Rock" })).toBeInTheDocument();
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/songs/genres"),
        );
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/challenges/daily"),
        );
    });

    it("user can't send an empty guess", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByRole("heading", { name: "Round: 1" });

        fireEvent.click(screen.getByRole("button", { name: "Submit" }));

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/challenges/random"),
        );
    });

    it("gives two points when both artist and song title are right", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByRole("heading", { name: "Round: 1" });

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
        expect(screen.getByRole("heading", { name: "Score: 2" })).toBeInTheDocument();
    });

    it("gives one point when only the song title is right", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByRole("heading", { name: "Round: 1" });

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
        expect(screen.getByRole("heading", { name: "Score: 1" })).toBeInTheDocument();
    });

    it("gives one point when only the artist is right", async () => {
        render(<App />);

        fireEvent.click(screen.getByRole("button", { name: "Survival Mode" }));
        await screen.findByRole("heading", { name: "Round: 1" });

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
        expect(screen.getByRole("heading", { name: "Score: 1" })).toBeInTheDocument();
    });
});
