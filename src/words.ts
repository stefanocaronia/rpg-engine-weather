// What the weather says to the master.
import type { Game, GameMoment, GameView } from "rpg-engine";
import { type Fog, reading, type Season, type Zone } from "./climate.ts";
import type { Turn } from "./moments.ts";
import { isSeason, seasonOf, zoneOf } from "./place.ts";
import { morningAt, readState } from "./state.ts";

export const offText = "Weather: off while the story counts only days. It follows the season: to have it, start the story on a day of the world with config calendar-start, "
    + "as 14 April (with no wish of the player's, roll 1d12 for the month, then a die of its days: 1d31, 1d30, or 1d28 for February).";

/** What the weather command says: now, and, for the master, the scale weather-set takes. */
export function nowText(game: Game, withScale: boolean): string
{
    const state = readState(game);
    const now = game.now();

    if (now === undefined || state === undefined) {
        return noWeatherText(now);
    }

    const season = seasonOf(game, now.day);

    if ("off" in state || season === undefined) {
        return offText;
    }

    if (!isSeason(season)) {
        return season;
    }

    const zone = zoneOf(game);
    const today = state.day === now.day ? morningNotes(state, { day: now.day, kind: "dawn" }, now) : "";
    const scale = [6, 5, 4, 3, 2, 1].map((score) => `${score} ${reading(score, season, zone).sky}`).join(", ");
    const dice = state.rolled === undefined ? "" : `; the dice gave ${state.rolled}, ${reading(state.rolled, season, zone).sky}`;
    const rolled = state.until !== undefined
        ? `, set by the story until ${state.until}${dice}, which comes back then by itself`
        : state.rolled === undefined
        ? ""
        : `, set by the story${dice}, to go back to when it ends`;
    return `Now${zoneText(zone)}: ${readingText(game, state.score, season)}${today}. Score ${state.score} of 6${rolled}.${withScale ? ` weather-set takes, this ${season} here: ${scale}.` : ""}`;
}

/** Why there is no weather yet: the game has no date, or it has one and no time passed since the weather came to it, as an extension added to a game going on. */
export function noWeatherText(now: GameMoment | undefined): string
{
    return now === undefined
        ? "No weather yet: it begins when the game has its date, with advance to."
        : "No weather yet: it begins the next time the game's time passes, as with advance --by 1m.";
}

/** The sky and the temperature, in the campaign's units. */
export function readingText(game: Game, score: number, season: Season): string
{
    const { sky, low, high } = reading(score, season, zoneOf(game));
    const { degrees, unit } = temperatureIn(game);
    return `${sky}, ${degrees(low)} to ${degrees(high)} ${unit}`;
}

export function trendText(before: number, after: number): string
{
    return after > before ? "better" : after < before ? "worse" : "as before";
}

export function zoneText(zone: Zone): string
{
    return zone === "temperate" ? "" : ` (${zoneName(zone)})`;
}

export function zoneName(zone: Zone): string
{
    return zone === "torrid" ? "hot desert" : zone === "polar" ? "polar cold" : "lands of the seasons";
}

/** The fog of this morning, and whether the afternoon may change it, while it is still to come. */
export function morningNotes(state: { day: number; variable?: boolean; fog?: Fog; }, last: Turn, to: GameMoment): string
{
    const morning = morningAt(state, to);
    const fog = morning.fog === undefined ? "" : `; ${morning.fog} fog this morning`;
    const later = morning.changes && last.kind === "dawn" ? "; it may change in the afternoon" : "";
    return `${fog}${later}`;
}

/** Degrees in the campaign's units, from the tables' °C, and their unit. */
export function temperatureIn(game: GameView): { degrees: (celsius: number) => number; unit: "°C" | "°F"; }
{
    const imperial = game.units() === "imperial";
    return { degrees: (celsius) => (imperial ? Math.round(celsius * 9 / 5 + 32) : celsius), unit: imperial ? "°F" : "°C" };
}
