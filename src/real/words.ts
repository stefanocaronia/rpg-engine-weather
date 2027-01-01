// What the real weather says to the master.
import type { Game } from "rpg-engine";
import { temperatureIn } from "../words.ts";
import { isStrong, skyOf, windPoint } from "./codes.ts";
import type { Lack } from "./real.ts";
import type { Observed } from "./service.ts";

/** "Weather, the real one of Trieste at 21:15: light rain, 10 °C, 7 to 12 today; strong wind from the north-east, 45 km/h, gusts 80. Tomorrow: showers, 5 to 12 °C." */
export function realText(game: Game, seen: Observed & { town: string; }): string
{
    const { degrees, unit } = temperatureIn(game);
    const { speed, unit: of } = speedIn(game);
    const range = (low: number, high: number): string => `${degrees(low)} to ${degrees(high)}`;
    const wind = seen.wind < calm ? "" : `; ${isStrong(seen) ? "strong wind" : "wind"} from the ${windPoint(seen.from)}, ${speed(seen.wind)} ${of}, gusts ${speed(seen.gusts)}`;
    const tomorrow = `${skyOf(seen.tomorrow.code).sky}, ${range(seen.tomorrow.low, seen.tomorrow.high)} ${unit}`;
    return `Weather, the real one of ${seen.town} at ${seen.hour}: ${skyOf(seen.code).sky}, ${degrees(seen.temperature)} ${unit}, ${range(...seen.today)} today${wind}. Tomorrow: ${tomorrow}.`;
}

/** Why the dice's weather stands in for the real one, for the master, with what to do. */
export const lackTexts: Record<Lack, string> = {
    clock: "The real weather needs a game on the player's own clock, config between-sessions real: until then the dice give it.",
    town: "The real weather needs a town: ask the player which, then config weather-town. Until then the dice give it.",
    unknown: "No town has the name weather-town gives: ask the player for it again, with its country after a comma, as Paris, Texas. Until then the dice give the weather.",
    silent: "Open-Meteo, which gives the real weather, does not answer: the dice give it until it does.",
};

// Under this a wind is not worth a word, in km/h.
const calm = 12;

/** A wind in the campaign's units, from km/h, and their unit; whether it is worth a word. */
export function speedIn(game: { units(): "metric" | "imperial"; }): { speed: (kilometres: number) => number; unit: "km/h" | "mph"; isFelt: (kilometres: number) => boolean; }
{
    const imperial = game.units() === "imperial";
    return { speed: (kilometres) => (imperial ? Math.round(kilometres / 1.609) : kilometres), unit: imperial ? "mph" : "km/h", isFelt: (kilometres) => kilometres >= calm };
}
