// The weather as time passes: how it begins, and how each dawn and afternoon changes it.
import type { Game, GameMoment } from "rpg-engine";
import { afternoonChange, coldColumn, morningChange, reading, type Season, type Zone } from "./climate.ts";
import { afternoon, dawn, dayMinutes, minuteOf, type Turn, turnsBetween } from "./moments.ts";
import { isSeason, seasonOf, zoneOf } from "./place.ts";
import { lackTexts, readAgain, realText, seenNow, skyOf, type wantedTown } from "./real/index.ts";
import { readState, type Weather, type WeatherState } from "./state.ts";
import { morningNotes, offText, readingText, trendText, zoneName, zoneText } from "./words.ts";

// How many skies of many mornings the output names: the last ones.
const shownSkies = 7;

/** The dice's weather as time passes: begun when there is none, afresh in another zone, else changed by each dawn and afternoon on the way. */
export function pass(game: Game, state: WeatherState | undefined, from: GameMoment, to: GameMoment): string[]
{
    // As the game starts, or the extension comes to a game going on: the score of the season, 1d6.
    if (state === undefined || "off" in state) {
        return begin(game, to, state !== undefined);
    }

    // Into another zone, or out of it: its own weather, rolled afresh, whatever the dawns on the way rolled.
    if (state.zone !== undefined && state.zone !== zoneOf(game)) {
        return begin(game, to, false, state.zone);
    }

    const turns = turnsBetween(from, to);
    return turns.length === 0 && !hasEnded(state, to) ? [] : change(game, state, turns, to);
}

/**
 * A town's real weather as time passes: read again, and told when its sky, its degrees or the hour's wind are others; the story's own holds until its end. What
 * keeps it from being read is said once, and the dice stand in meanwhile.
 */
export async function passReal(game: Game, wanted: NonNullable<ReturnType<typeof wantedTown>>, state: WeatherState | undefined, from: GameMoment, to: GameMoment): Promise<string[]>
{
    const kept = state === undefined || "off" in state ? undefined : state;

    // As the campaign starts to play it, with a setting just changed, the story's weather of before is over.
    if (kept?.until !== undefined && !hasEnded(kept, to) && from.date !== to.date) {
        return [];
    }

    const real = "lacks" in wanted ? undefined : await readAgain(game, wanted, kept?.real);
    const seen = seenNow(game, real);

    if (real !== undefined && seen !== undefined) {
        const before = kept?.until === undefined && kept?.lack === undefined && kept?.real?.asked === real.asked ? seenNow(game, kept.real) : undefined;
        game.state.write({ score: kept?.score ?? 4, day: to.day, zone: zoneOf(game), real } satisfies WeatherState);
        const isSame = before !== undefined && from.date !== to.date && skyOf(before.code).sky === skyOf(seen.code).sky && Math.abs(before.temperature - seen.temperature) < 3 && Math.abs(before.wind - seen.wind) < 15;
        return isSame ? [] : [realText(game, seen)];
    }

    const lack = "lacks" in wanted ? wanted.lacks : real?.lack ?? "silent";
    // The dice's weather goes on as it was while they already stood in; else it begins.
    const lines = kept?.lack === undefined ? begin(game, to, false) : pass(game, kept, from, to);
    const now = readState(game);

    if (now !== undefined && !("off" in now)) {
        game.state.write({ ...now, lack, ...(real === undefined ? {} : { real }) } satisfies WeatherState);
    }

    return [...(kept?.lack === lack ? [] : [lackTexts[lack]]), ...lines];
}

/** Whether the story's weather ended by a moment. */
function hasEnded(state: Weather, to: GameMoment): boolean
{
    return state.until !== undefined && (to.day - 1) * dayMinutes + (to.minute ?? 0) >= minuteOf(state.until)!;
}

/** The weather as it begins, with its season, or again in a zone the party came into from another; off, said once, while the story counts only days. */
export function begin(game: Game, at: GameMoment, saidOff: boolean, left?: Zone): string[]
{
    const season = seasonOf(game, at.day);

    if (season === undefined) {
        game.state.write({ off: true } satisfies WeatherState);
        return saidOff ? [] : [offText];
    }

    if (!isSeason(season)) {
        return [season];
    }

    const zone = zoneOf(game);
    const score = game.roll("1d6").total;
    game.state.write({ score, day: at.day, zone } satisfies WeatherState);
    game.log(`weather begins at ${score}${left === undefined ? "" : ` in the ${zoneName(zone)}`}`);
    const into = left === undefined ? zoneText(zone) : zone === "temperate" ? `, out of the ${zoneName(left)}` : `, into the ${zoneName(zone)}`;
    return [`Weather${into}: ${readingText(game, score, season)}.`];
}

/**
 * The dawns and afternoons that came: each dawn rolls the change, each afternoon of a variable day rolls it again; while the story holds its weather, the dawns
 * roll on from the dice's, kept for when it ends, and at its end the dice's comes back. The output tells the last of them.
 */
export function change(game: Game, kept: Weather, turns: Turn[], to: GameMoment): string[]
{
    const zone = zoneOf(game);
    let state = kept;
    let before = kept.score;
    let last: { turn: Turn; season: Season; } | undefined;
    let ended: string | undefined;
    // Whether a dawn or an afternoon rolled the weather the story does not hold, logged once as it ends up.
    let rolledFree = false;
    const skies: string[] = [];

    // The story's weather ends at its hour, before a dawn or an afternoon at that hour or later.
    const endStory = (at: number): void => {
        if (state.until !== undefined && at >= minuteOf(state.until)!) {
            ended = state.until;
            before = state.score;
            state = { score: state.rolled ?? state.score, day: state.day };
            game.log(`weather back to ${state.score}: the story's weather ended at ${ended}`);
        }
    };

    for (const turn of turns) {
        const season = seasonOf(game, turn.day);

        if (season === undefined || !isSeason(season)) {
            return [season ?? offText];
        }

        endStory((turn.day - 1) * dayMinutes + (turn.kind === "dawn" ? dawn : afternoon));
        const cold = coldColumn(season, zone);
        const roll = (): number => game.roll("1d6").total;

        // Held by the story: the dawn rolls on from the dice's weather, kept under the story's; no afternoon rolls.
        if (state.until !== undefined) {
            if (turn.kind === "dawn") {
                const rolled = morningChange(state.rolled ?? state.score, cold, roll).score;
                before = state.score;
                state = { score: state.score, day: turn.day, ...(rolled === state.score ? {} : { rolled }), until: state.until };
                game.log(`weather at ${rolled}, under the story's ${state.score}`);
                skies.push(reading(state.score, season, zone).sky);
                last = { turn, season };
            }

            continue;
        }

        if (turn.kind === "dawn") {
            before = state.score;
            const changed = morningChange(state.score, cold, roll);
            state = { score: changed.score, day: turn.day, ...(changed.variable ? { variable: true } : {}), ...(changed.fog === undefined ? {} : { fog: changed.fog }) };
            skies.push(reading(state.score, season, zone).sky);
        } else if (state.variable === true && state.day === turn.day) {
            before = state.score;
            state = { score: afternoonChange(state.score, cold, roll), day: turn.day, ...(state.fog === undefined ? {} : { fog: state.fog }) };
        } else {
            continue;
        }

        last = { turn, season };
        rolledFree = true;
    }

    if (rolledFree) {
        game.log(`weather at ${state.score}`);
    }

    endStory((to.day - 1) * dayMinutes + (to.minute ?? 0));
    game.state.write({ ...state, zone });
    const season = seasonOf(game, to.day);

    if (ended !== undefined && season !== undefined && isSeason(season) && (last === undefined || state.until === undefined)) {
        const back = `${readingText(game, state.score, season)}, ${trendText(before, state.score)}${morningNotes(state, { day: to.day, kind: "dawn" }, to)}`;
        return [`Weather${zoneText(zone)}: the story's ended at ${ended}, and the dice's is back: ${back}.`];
    }

    if (last === undefined) {
        return [];
    }

    const held = state.until === undefined ? "" : `; the story's, until ${state.until}${state.rolled === undefined ? "" : `, then the dice's ${reading(state.rolled, last.season, zone).sky}`}`;
    const now = `${readingText(game, state.score, last.season)}, ${trendText(before, state.score)}${morningNotes(state, last.turn, to)}${held}`;

    if (skies.length > 1) {
        const named = skies.length > shownSkies ? `…, ${skies.slice(-shownSkies).join(", ")}` : skies.join(", ");
        return [`Weather over ${skies.length} mornings${zoneText(zone)}: ${named}; now ${now}.`];
    }

    return [`Weather ${last.turn.kind === "dawn" ? "this morning" : "this afternoon"}${zoneText(zone)}: ${now}.`];
}
