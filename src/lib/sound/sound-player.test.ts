import { beforeEach, describe, expect, it, vi } from "vitest";

import { playSample } from "./samples";
import { createSoundPlayer } from "./sound-player";
import { playNotes } from "./synth";

// El sintetizador necesita un navegador; aquí solo interesa CUÁNDO se llama.
vi.mock("./synth", () => ({ playNotes: vi.fn() }));
vi.mock("./samples", () => ({ playSample: vi.fn() }));
const playNotesMock = vi.mocked(playNotes);
const playSampleMock = vi.mocked(playSample);

/** `AudioContext` falso: `finishResume` simula que el navegador lo permite. */
function createFakeContext(state: AudioContextState) {
  let finishResume = () => {};
  const resumed = new Promise<void>((resolve) => {
    finishResume = resolve;
  });
  const context = { state, resume: vi.fn(() => resumed) };
  return { context: context as unknown as AudioContext, finishResume };
}

function setup({
  state = "running" as AudioContextState,
  enabled = true,
} = {}) {
  const { context, finishResume } = createFakeContext(state);
  const clock = { time: 0 };
  const createContext = vi.fn(() => context);
  const sample = {} as AudioBuffer;
  const loadSample = vi.fn(async (url: string) => {
    if (url.includes("missing")) throw new Error("HTTP 404");
    return sample;
  });
  const player = createSoundPlayer({
    createContext,
    loadSample,
    isEnabled: () => enabled,
    now: () => clock.time,
  });
  return { player, createContext, loadSample, sample, finishResume, clock };
}

/** Deja correr las promesas pendientes antes de comprobar. */
const flushPromises = () => new Promise((resolve) => setTimeout(resolve));

describe("createSoundPlayer", () => {
  beforeEach(() => {
    playNotesMock.mockReset();
    playSampleMock.mockReset();
  });

  it("stays silent until the user touches the page", () => {
    const { player, createContext } = setup();

    player.play("coin");

    expect(createContext).not.toHaveBeenCalled();
    expect(playNotesMock).not.toHaveBeenCalled();
  });

  it("plays after being unlocked, reusing the same context", () => {
    const { player, createContext } = setup();

    player.unlock();
    player.unlock();
    player.play("coin");

    expect(createContext).toHaveBeenCalledTimes(1);
    expect(playNotesMock).toHaveBeenCalledTimes(1);
  });

  it("does not even open the audio when muted", () => {
    const { player, createContext } = setup({ enabled: false });

    player.unlock();
    player.play("coin");

    expect(createContext).not.toHaveBeenCalled();
    expect(playNotesMock).not.toHaveBeenCalled();
  });

  it("cuts the previous sound when a new one starts", () => {
    const stopFirst = vi.fn();
    playNotesMock.mockReturnValueOnce(stopFirst);
    const { player } = setup();

    player.unlock();
    player.play("jump");
    expect(stopFirst).not.toHaveBeenCalled();
    player.play("jump");

    expect(stopFirst).toHaveBeenCalledTimes(1);
  });

  it("plays when the browser resumes the audio right away", async () => {
    const { player, finishResume, clock } = setup({ state: "suspended" });

    player.unlock();
    player.play("jump");
    clock.time = 50;
    finishResume();

    await vi.waitFor(() => expect(playNotesMock).toHaveBeenCalledTimes(1));
  });

  it("drops a sound that would arrive too late", async () => {
    const { player, finishResume, clock } = setup({ state: "suspended" });

    player.unlock();
    player.play("coin");
    clock.time = 60_000;
    finishResume();
    await flushPromises();

    expect(playNotesMock).not.toHaveBeenCalled();
  });

  it("plays the theme file only for the sounds that define one", async () => {
    const { player, sample } = setup();

    player.load({ coin: "/coin.mp3" });
    await flushPromises();
    player.unlock();
    player.play("coin");
    player.play("jump");

    expect(playSampleMock).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      sample,
    );
    expect(playNotesMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the generated notes when the file fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { player } = setup();

    player.load({ coin: "/missing.mp3" });
    await flushPromises();
    player.unlock();
    player.play("coin");

    expect(warn).toHaveBeenCalledTimes(1);
    expect(playSampleMock).not.toHaveBeenCalled();
    expect(playNotesMock).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("downloads each file only once", () => {
    const { player, loadSample } = setup();

    player.load({ coin: "/coin.mp3" });
    player.load({ coin: "/coin.mp3" });

    expect(loadSample).toHaveBeenCalledTimes(1);
  });

  it("never throws when the browser has no audio", () => {
    const player = createSoundPlayer({
      createContext: () => {
        throw new Error("AudioContext is not defined");
      },
      loadSample: vi.fn(),
      isEnabled: () => true,
      now: () => 0,
    });

    expect(() => {
      player.unlock();
      player.play("error");
    }).not.toThrow();
  });
});
