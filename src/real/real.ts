// The real weather of a town (weather-source: real town), where the game runs on the player's own clock: what it needs, the service asked at most once in a quarter
// of an hour of real time, and the last answer kept for a few hours. Without it the climate score's dice stand in, and the page and the master hear why.
import type { Game, GameView } from "rpg-engine";
import { findTown, type Observed, type Town, weatherAt } from "./service.ts";

/** Why the dice stand in for the real weather: the game has a clock of its own, no town is named, none has that name, or the service does not answer. */
export type Lack = "clock" | "town" | "unknown" | "silent";

/** What is kept of the real weather: the town as it was asked, where it is once found, when the service was last asked, and its last answer with when it came. */
export interface RealWeather
{
    asked: string;
    town?: Town;
    tried: number;
    lack?: "unknown" | "silent";
    seen?: Observed & { at: number; };
}

// The service gives a new weather each quarter of an hour; an answer older than this says nothing of now.
const askedAgain = 15 * 60_000;
const seenFor = 3 * 60 * 60_000;

/** The town whose real weather the campaign plays: the one written, else the real city the party is in; what is missing; undefined while it plays the dice's. */
export function wantedTown(game: GameView): { asked: string; town?: Town; } | { lacks: "clock" | "town"; } | undefined
{
    if (game.setting("weather-source") !== "real town") {
        return undefined;
    }

    if (game.setting("between-sessions") !== "real") {
        return { lacks: "clock" };
    }

    const written = game.setting("weather-town")?.trim() ?? "";

    if (written !== "") {
        return { asked: written };
    }

    const earth = game.party()?.earth;
    return earth === undefined ? { lacks: "town" } : { asked: earth.name, town: earth };
}

/** The real weather read again, or as it was when the service was asked a short while ago; asked once, whatever comes of it. */
export async function readAgain(game: Game, wanted: { asked: string; town?: Town; }, kept: RealWeather | undefined): Promise<RealWeather>
{
    const before = kept?.asked === wanted.asked ? kept : undefined;
    const tried = game.clock();

    if (before !== undefined && Math.abs(tried - before.tried) < askedAgain) {
        return before;
    }

    let town = wanted.town ?? before?.town;

    try {
        town ??= await findTown(wanted.asked, game.setting("language"));

        if (town === undefined) {
            return { asked: wanted.asked, tried, lack: "unknown" };
        }

        return { asked: wanted.asked, town, tried, seen: { ...await weatherAt(town), at: tried } };
    } catch {
        return { asked: wanted.asked, ...(town === undefined ? {} : { town }), tried, lack: "silent", ...(before?.seen === undefined ? {} : { seen: before.seen }) };
    }
}

/** The last answer while it still says how it is now; undefined before the first, or once it is old. */
export function seenNow(game: GameView, real: RealWeather | undefined): (Observed & { at: number; town: string; lat: number; }) | undefined
{
    return real?.seen === undefined || real.town === undefined || Math.abs(game.clock() - real.seen.at) > seenFor ? undefined : { ...real.seen, town: real.town.name, lat: real.town.lat };
}

/** What is kept of the real weather as its state is written; undefined when it is not one, as by hand. */
export function realIn(value: unknown): RealWeather | undefined
{
    const real = value as Partial<RealWeather> | null | undefined;
    return real !== null && typeof real === "object" && typeof real.asked === "string" && typeof real.tried === "number" ? real as RealWeather : undefined;
}
