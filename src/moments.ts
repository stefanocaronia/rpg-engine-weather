// The hours of a day the weather turns at, and the dawns and afternoons between two moments of the game.
import type { GameMoment } from "rpg-engine";
import type { Season } from "./climate.ts";

export const dawn = 6 * 60;
// The morning's fog lasts until noon; a variable day may change until 14:00.
export const noon = 12 * 60;
export const afternoon = 14 * 60;
export const dayMinutes = 24 * 60;
// When night falls in each season; it ends at dawn.
export const dusk: Record<Season, number> = { winter: 17 * 60, spring: 20 * 60, summer: 21 * 60, autumn: 18 * 60 + 30 };

/** A moment the weather changes at: a dawn or the afternoon of a day. */
export interface Turn
{
    day: number;
    kind: "dawn" | "afternoon";
}

/** The dawns and the afternoons after one moment and up to another, in order. */
export function turnsBetween(from: GameMoment, to: GameMoment): Turn[]
{
    const minute = (moment: GameMoment): number => (moment.day - 1) * dayMinutes + (moment.minute ?? 0);
    const [start, end] = [minute(from), minute(to)];
    const turns: Turn[] = [];

    for (let day = from.day; day <= to.day; day += 1) {
        for (const [kind, at] of [["dawn", dawn], ["afternoon", afternoon]] as const) {
            const when = (day - 1) * dayMinutes + at;

            if (when > start && when <= end) {
                turns.push({ day, kind });
            }
        }
    }

    return turns;
}

/** The next dawn after a moment, as the game writes dates. */
export function nextDawn(now: GameMoment): string
{
    return `day ${(now.minute ?? 0) < dawn ? now.day : now.day + 1}, 06:00`;
}

/** A game date as the game writes it, day 8, 12:00 or day 8, as minutes from the story's first midnight; undefined for anything else. */
export function minuteOf(date: string): number | undefined
{
    const match = /^day\s+(\d{1,9})(?:\s*,\s*(\d{1,2}):(\d{2}))?$/i.exec(date.trim());

    if (match === null) {
        return undefined;
    }

    const [day, hour, minute] = [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)];
    return day < 1 || hour >= 24 || minute >= 60 ? undefined : (day - 1) * dayMinutes + hour * 60 + minute;
}
