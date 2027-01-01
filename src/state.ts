// What the weather keeps in the campaign, as it is read and as weather-set leaves it.
import type { GameMoment, GameView } from "rpg-engine";
import type { Fog, Zone } from "./climate.ts";
import { afternoon, minuteOf, noon } from "./moments.ts";
import { type Lack, realIn, type RealWeather, seenNow, wantedTown } from "./real/index.ts";

/**
 * What the weather keeps in the campaign: the score, the day it was rolled for, whether its afternoon rolls again, its morning's fog and the zone it was
 * rolled in; the dice's score under the story's, and the game date the story's ends at; the real weather of a town, when the campaign plays it, and why the
 * dice stand in for it; or that it is off, while the story counts only days.
 */
export type WeatherState = Weather | { off: true; };

export type Weather = { score: number; day: number; variable?: boolean; fog?: Fog; zone?: Zone; rolled?: number; until?: string; real?: RealWeather; lack?: Lack; };

/** The state as kept; undefined when there is none, or what is written there is not one, as by hand. */
export function readState(game: GameView): WeatherState | undefined
{
    const state = game.state.read() as Record<string, unknown> | null;

    if (state === null || typeof state !== "object") {
        return undefined;
    }

    if (state.off === true) {
        return { off: true };
    }

    const { score, day } = state;
    const whole = (value: unknown, least: number, most: number): boolean => typeof value === "number" && Number.isInteger(value) && value >= least && value <= most;
    return whole(score, 1, 6) && whole(day, 1, Number.MAX_SAFE_INTEGER)
        ? {
            score: score as number,
            day: day as number,
            ...(state.variable === true ? { variable: true } : {}),
            ...(state.fog === "heavy" || state.fog === "light" ? { fog: state.fog } : {}),
            ...(state.zone === "temperate" || state.zone === "torrid" || state.zone === "polar" ? { zone: state.zone } : {}),
            ...(whole(state.rolled, 1, 6) ? { rolled: state.rolled as number } : {}),
            ...(typeof state.until === "string" && minuteOf(state.until) !== undefined ? { until: state.until } : {}),
            ...(realIn(state.real) === undefined ? {} : { real: realIn(state.real)! }),
            ...(lacks.includes(state.lack as Lack) ? { lack: state.lack as Lack } : {}),
        }
        : undefined;
}

const lacks: readonly Lack[] = ["clock", "town", "unknown", "silent"];

/** The real weather the campaign shows now: while it plays it, the service answered a short while ago, and the story holds none of its own. */
export function shownReal(game: GameView, state: WeatherState | undefined): ReturnType<typeof seenNow>
{
    const wanted = wantedTown(game);
    return state === undefined || "off" in state || state.until !== undefined || wanted === undefined || "lacks" in wanted || state.real?.asked !== wanted.asked ? undefined : seenNow(game, state.real);
}

/**
 * The weather weather-set leaves: the score given, or the one there was; the fog given, or the morning's; the afternoon's roll only while the score stays; and
 * the score the dice gave, for the master to go back to when the story's weather ends; the hour it ends at, given or kept, while it is the story's.
 */
export function setWeather(state: Weather, day: number, score: number | undefined, fog: Fog | "none" | undefined, zone: Zone, until: string | undefined): Weather
{
    const today = state.day === day;
    const keptFog = fog === undefined ? (today ? state.fog : undefined) : fog === "none" ? undefined : fog;
    const variable = score === undefined && today && state.variable === true && until === undefined && state.until === undefined;
    const rolled = state.rolled ?? state.score;
    const set = score ?? state.score;
    // A score back to what the dice gave ends the story's weather, its end with it; an end alone holds the weather there is.
    const ends = until ?? state.until;
    const story = until !== undefined || !(score !== undefined && score === rolled);
    return {
        ...(state.real === undefined ? {} : { real: state.real }),
        score: set,
        day,
        ...(variable ? { variable: true } : {}),
        ...(keptFog === undefined ? {} : { fog: keptFog }),
        zone,
        ...(rolled === set ? {} : { rolled }),
        ...(story && ends !== undefined ? { until: ends } : {}),
    };
}

/** The end weather-set is given, as the game writes dates, checked to come after now; it throws, saying how to write it. */
export function endOf(written: string, now: GameMoment): string
{
    const end = minuteOf(written);

    if (end === undefined) {
        throw new Error(`until ${written} is not a game date: write it as the game does, such as day ${now.day + 1}, 12:00. Nothing changed.`);
    }

    if (end <= minuteOf(now.date)!) {
        throw new Error(`until ${written} is not after now, ${now.date}: give the hour the story's weather ends. Nothing changed.`);
    }

    return written.trim().replace(/\s+/g, " ");
}

/** What is left of a day's morning at a moment: its fog until noon, and whether the afternoon may change it, until 14:00; nothing on another day. */
export function morningAt(state: { day: number; variable?: boolean; fog?: Fog; }, at: { day: number; minute?: number; }): { fog: Fog | undefined; changes: boolean; }
{
    const minute = at.minute ?? 0;
    const today = state.day === at.day;
    return { fog: today && minute < noon ? state.fog : undefined, changes: today && state.variable === true && minute < afternoon };
}
