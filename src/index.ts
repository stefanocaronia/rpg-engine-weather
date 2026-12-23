// The weather extension's code: each dawn the weather changes by the climate score, at 14:00 again on a variable day, and afresh in another zone, as time passes;
// weather says it, weather-set changes it when the story does; on the dashboard, the sky in the top and today's weather in the Scene. The rules are in climate.ts.
import type { Game, GameMoment, GameView, PackageEntry, Widget, WidgetText, WidgetValue } from "rpg-engine";
import { afternoonChange, coldColumn, type Fall, type Fog, morningChange, reading, type Season, seasons, type SkyIcon, type Zone } from "./climate.ts";

/**
 * The sky as the page code draws it (D-510), the chip's icon and the picture of the Scene's card: its words in English and the icon of extension.yaml that
 * draws it, its score from 1, an extreme, to 6, the mildest; the season and the zone; the day's lowest and highest, in the campaign's units; the morning's
 * fog until noon, and whether the afternoon may change it, until 14:00; whether it is night, and the picture of images/ that shows it; how hard its rain or
 * snow falls, none for a sky without, and whether the wind blows.
 */
export interface Sky
{
    sky: string;
    icon: SkyIcon;
    score: number;
    season: Season;
    zone: Zone;
    low: number;
    high: number;
    unit: "°C" | "°F";
    fog: Fog | null;
    changes: boolean;
    night: boolean;
    picture: string;
    fall: Fall | null;
    windy: boolean;
}

/**
 * What the weather keeps in the campaign: the score, the day it was rolled for, whether its afternoon rolls again, its morning's fog and the zone it was
 * rolled in; the dice's score under the story's, and the game date the story's ends at; or that it is off, while the story counts only days.
 */
type WeatherState = Weather | { off: true; };

/** The lands with photographs of their own beside the temperate hills, which any other biome shows. */
export type Land = "forest" | "mountains" | "coast";

type Weather = { score: number; day: number; variable?: boolean; fog?: Fog; zone?: Zone; rolled?: number; until?: string; };

/** A moment the weather changes at: a dawn or the afternoon of a day. */
interface Turn
{
    day: number;
    kind: "dawn" | "afternoon";
}

const dawn = 6 * 60;
// The morning's fog lasts until noon; a variable day may change until 14:00.
const noon = 12 * 60;
const afternoon = 14 * 60;
const dayMinutes = 24 * 60;
// When night falls in each season; it ends at dawn.
const dusk: Record<Season, number> = { winter: 17 * 60, spring: 20 * 60, summer: 21 * 60, autumn: 18 * 60 + 30 };
// The skies a night shows as its clear one; every other sky has a night of its own, as a night shows no weather but its own.
const clearSkies: readonly SkyIcon[] = ["clear", "partly", "heat", "cold"];
// How many skies of many mornings the output names: the last ones.
const shownSkies = 7;

const weather: PackageEntry = ({ z }) => ({
    commands: [
        {
            name: "weather",
            description: "The weather where the party is now: the sky, the temperature, the fog of the morning, whether it may change in the afternoon, and the scale "
                + "weather-set takes in this season and place. Advance and travel already tell it as it changes, each dawn: call this when you need it again. Read-only.",
            input: z.object({}),
            readOnly: true,
            run: (_input, game) => nowText(game, true),
        },
        {
            name: "weather-set",
            description: "Set the weather, for a spell or the weather a page written before play gives: its score on the scale weather gives for this season and place, "
                + "from 6, the mildest, to 1, its extreme, which in summer is a heat wave; the morning's fog, until noon; or both. What you leave out stays. "
                + "It changes again at the next dawn, unless until says when it ends: then it holds through the dawns, and at that hour the dice's weather comes back "
                + "by itself. Example: weather-set 2, why the druid's storm; 2, until day 8, 12:00, why the storm's page; or fog heavy, why the valley's page.",
            input: z.object({
                // A number, as the command line gives it in words too.
                score: z.preprocess((value) => (typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value) : value), z.int().min(1).max(6)).optional()
                    .describe("from 6, the mildest, to 1, the season's extreme, as weather lists them"),
                fog: z.enum(["heavy", "light", "none"]).optional().describe("the morning's fog, until noon: heavy, light, or none to lift it"),
                until: z.string().optional().describe("when the story's weather ends, as the game writes dates: day 8, 12:00"),
                why: z.string().optional().describe("why it changes, for the log"),
            }),
            positionals: ["score"],
            run: (input, game) => {
                const now = game.now();
                const state = readState(game);

                if (now === undefined || state === undefined) {
                    return noWeatherText(now);
                }

                if ("off" in state) {
                    return offText;
                }

                if (input.score === undefined && input.fog === undefined && input.until === undefined) {
                    throw new Error("Give the score, the fog, or both: as weather-set 2, or weather-set --fog heavy. Nothing changed.");
                }

                if (input.fog !== undefined && input.fog !== "none" && (now.minute ?? 0) >= noon) {
                    throw new Error("The fog is the morning's, until noon, and it is past noon: tell an evening mist in the story. Nothing changed.");
                }

                const until = input.until === undefined ? undefined : endOf(input.until, now);
                game.state.write(setWeather(state, now.day, input.score, input.fog, zoneOf(game), until));
                const changes = [
                    ...(input.score === undefined ? [] : [`${input.score}`]),
                    ...(input.fog === undefined ? [] : [`fog ${input.fog}`]),
                    ...(until === undefined ? [] : [`until ${until}`]),
                ].join(", ");
                game.log(`weather set to ${changes}${input.why === undefined ? "" : `: ${input.why}`}`);
                return nowText(game, false);
            },
        },
    ],
    widgets: {
        // The sky and the temperature, the whole sentence in its tip (D-502 (6)).
        now: (game) => {
            const today = todayOf(game);
            return today === undefined
                ? undefined
                : {
                    data: today.data,
                    icon: shownIcon(today.data),
                    chip: { text: "{range}", values: { range: today.range } },
                    says: { text: "{sky}, {range}", values: { sky: today.sky, range: today.range } },
                    // Its lead's figure, the sky its page code draws, takes the icon's place in the chip (D-510).
                    parts: [leadOf(today, "sky")],
                };
        },
        // Today's sky, the fog of the morning, whether the afternoon may change it, and the zone where it is not temperate.
        today: (game) => {
            const today = todayOf(game);

            if (today === undefined) {
                return undefined;
            }

            const facts: WidgetText[] = [...today.notes, ...(today.zone === "torrid" ? ["Hot desert"] : today.zone === "polar" ? ["Polar cold"] : [])];
            // The picture of the sky the card's backdrop, its words over it (API 26).
            return { data: today.data, icon: shownIcon(today.data), parts: [{ ...leadOf(today, "today"), backdrop: true }, ...(facts.length === 0 ? [] : [{ facts }])] } satisfies Widget;
        },
    },
    timePassed: ({ from, to }, game) => {
        const state = readState(game);

        // As the game starts, or the extension comes to a game going on: the score of the season, 1d6.
        if (state === undefined || "off" in state) {
            return begin(game, to, state !== undefined);
        }

        // Into another zone, or out of it: its own weather, rolled afresh, whatever the dawns on the way rolled.
        if (state.zone !== undefined && state.zone !== zoneOf(game)) {
            return begin(game, to, false, state.zone);
        }

        const turns = turnsBetween(from, to);
        const ends = state.until !== undefined && (to.day - 1) * dayMinutes + (to.minute ?? 0) >= minuteOf(state.until)!;
        return turns.length === 0 && !ends ? [] : change(game, state, turns, to);
    },
});

export default weather;

/**
 * The weather weather-set leaves: the score given, or the one there was; the fog given, or the morning's; the afternoon's roll only while the score stays; and
 * the score the dice gave, for the master to go back to when the story's weather ends; the hour it ends at, given or kept, while it is the story's.
 */
function setWeather(state: Weather, day: number, score: number | undefined, fog: Fog | "none" | undefined, zone: Zone, until: string | undefined): Weather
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
function endOf(written: string, now: GameMoment): string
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

/** The weather as it begins, with its season, or again in a zone the party came into from another; off, said once, while the story counts only days. */
function begin(game: Game, at: GameMoment, saidOff: boolean, left?: Zone): string[]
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
function change(game: Game, kept: Weather, turns: Turn[], to: GameMoment): string[]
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

/** The weather now, as the dashboard shows it: the sky, the temperature in the campaign's units, the morning's notes, the zone; undefined while there is none. */
function todayOf(game: GameView): { sky: string; range: WidgetValue; notes: string[]; zone: Zone; data: Sky; } | undefined
{
    const state = readState(game);
    const now = game.now();
    const season = now === undefined ? undefined : seasonOf(game, now.day);

    if (now === undefined || state === undefined || "off" in state || season === undefined || !isSeason(season)) {
        return undefined;
    }

    const zone = zoneOf(game);
    const { sky, icon, low, high, fall, windy } = reading(state.score, season, zone);
    const { degrees, unit } = temperatureIn(game);
    const morning = morningAt(state, now);
    const notes = [
        ...(morning.fog === undefined ? [] : [morning.fog === "heavy" ? "Heavy fog this morning" : "Light fog this morning"]),
        ...(morning.changes ? ["It may change in the afternoon"] : []),
    ];
    // What the page code draws of the sky (D-510): never more than the player's character sees.
    const minute = now.minute ?? noon;
    const night = minute < dawn || minute >= dusk[season];
    const data: Sky = {
        sky,
        icon,
        score: state.score,
        season,
        zone,
        low: degrees(low),
        high: degrees(high),
        unit,
        fog: morning.fog ?? null,
        changes: morning.changes,
        night,
        picture: pictureOf(season, zone, icon, night, landOf(game)),
        fall: fall ?? null,
        windy: windy === true,
    };
    return { sky, range: { from: degrees(low), to: degrees(high), unit }, notes, zone, data };
}

/**
 * The picture of images/ that shows a sky: the hills' in its season, or its zone's, by day its own, by night the clear one or that sky's own night; a land's own
 * has the clear sky and the overcast of each season, and the snow, the rain and the wind drawn over it by the page.
 */
export function pictureOf(season: Season, zone: Zone, icon: SkyIcon, night: boolean, land?: Land): string
{
    const time = night ? "night" : "day";

    if (zone === "temperate" && land !== undefined) {
        return `${land}-${season}-${icon === "snow" ? "snow" : clearSkies.includes(icon) ? "clear" : "overcast"}-${time}.webp`;
    }

    const shown = night && clearSkies.includes(icon) ? "clear" : icon;
    return `${zone === "temperate" ? season : zone}-${shown}-${time}.webp`;
}

/** The icon of extension.yaml a sky shows: its kind's, or the moon on a night with the sky clear. */
function shownIcon(sky: Sky): string
{
    return sky.night && clearSkies.includes(sky.icon) ? "night" : sky.icon;
}

/** The lead of a widget: the sky in words, its icon and the day's range, drawn by the figure named. */
function leadOf(today: { sky: string; range: WidgetValue; data: Sky; }, figure: string): { lead: string; icon: string; value: WidgetValue; figure: string; }
{
    return { lead: `${today.sky.charAt(0).toUpperCase()}${today.sky.slice(1)}`, icon: shownIcon(today.data), value: today.range, figure };
}

/** What is left of a day's morning at a moment: its fog until noon, and whether the afternoon may change it, until 14:00; nothing on another day. */
function morningAt(state: { day: number; variable?: boolean; fog?: Fog; }, at: { day: number; minute?: number; }): { fog: Fog | undefined; changes: boolean; }
{
    const minute = at.minute ?? 0;
    const today = state.day === at.day;
    return { fog: today && minute < noon ? state.fog : undefined, changes: today && state.variable === true && minute < afternoon };
}

/** Degrees in the campaign's units, from the tables' °C, and their unit. */
function temperatureIn(game: GameView): { degrees: (celsius: number) => number; unit: "°C" | "°F"; }
{
    const imperial = game.units() === "imperial";
    return { degrees: (celsius) => (imperial ? Math.round(celsius * 9 / 5 + 32) : celsius), unit: imperial ? "°F" : "°C" };
}

/** What the weather command says: now, and, for the master, the scale weather-set takes. */
function nowText(game: Game, withScale: boolean): string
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

/** The fog of this morning, and whether the afternoon may change it, while it is still to come. */
function morningNotes(state: { day: number; variable?: boolean; fog?: Fog; }, last: Turn, to: GameMoment): string
{
    const morning = morningAt(state, to);
    const fog = morning.fog === undefined ? "" : `; ${morning.fog} fog this morning`;
    const later = morning.changes && last.kind === "dawn" ? "; it may change in the afternoon" : "";
    return `${fog}${later}`;
}

/** Why there is no weather yet: the game has no date, or it has one and no time passed since the weather came to it, as an extension added to a game going on. */
function noWeatherText(now: GameMoment | undefined): string
{
    return now === undefined
        ? "No weather yet: it begins when the game has its date, with advance to."
        : "No weather yet: it begins the next time the game's time passes, as with advance --by 1m.";
}

/** The sky and the temperature, in the campaign's units. */
function readingText(game: Game, score: number, season: Season): string
{
    const { sky, low, high } = reading(score, season, zoneOf(game));
    const { degrees, unit } = temperatureIn(game);
    return `${sky}, ${degrees(low)} to ${degrees(high)} ${unit}`;
}

function trendText(before: number, after: number): string
{
    return after > before ? "better" : after < before ? "worse" : "as before";
}

function zoneText(zone: Zone): string
{
    return zone === "temperate" ? "" : ` (${zoneName(zone)})`;
}

function zoneName(zone: Zone): string
{
    return zone === "torrid" ? "hot desert" : zone === "polar" ? "polar cold" : "lands of the seasons";
}

/** The zone where the party is: the climate its places say, or a desert's or snow's biome; elsewhere the seasons hold. */
function zoneOf(game: GameView): Zone
{
    const environment = environmentOf(game);
    const said = environment.climate ?? environment.biome ?? "";
    return /desert|torrid|hot/.test(said) ? "torrid" : /polar|snow|arctic|glacier|high mountain/.test(said) ? "polar" : "temperate";
}

/** The land around the party that has photographs of its own, from the biome of its place; undefined for any other, which shows the hills. */
function landOf(game: GameView): Land | undefined
{
    const { biome = "" } = environmentOf(game);
    return /forest|wood|jungle/.test(biome) ? "forest" : /mountain/.test(biome) ? "mountains" : /coast|shore|beach|sea|water/.test(biome) ? "coast" : undefined;
}

/** The environment of the party's place, its own and what it inherits, in lowercase. */
function environmentOf(game: GameView): Record<string, string | undefined>
{
    return Object.fromEntries(Object.entries(game.party()?.environment ?? {}).map(([name, value]) => [name.toLowerCase(), value.toLowerCase()]));
}

/** The season of a day; text that says why there is none, when the calendar's seasons are not the weather's; undefined while the story counts only days. */
function seasonOf(game: GameView, day: number): string | undefined
{
    const date = game.calendarDay(day);

    if (date === undefined) {
        return undefined;
    }

    const season = date.season?.toLowerCase();
    return season !== undefined && isSeason(season)
        ? season
        : `Weather: it knows the seasons ${seasons.join(", ")}, and the calendar gives ${date.month} ${season === undefined ? "none" : `the season ${season}`}: give the campaign's calendar these seasons.`;
}

function isSeason(season: string): season is Season
{
    return (seasons as readonly string[]).includes(season);
}

const offText = "Weather: off while the story counts only days. It follows the season: to have it, start the story on a day of the world with config calendar-start, "
    + "as 14 April (with no wish of the player's, roll 1d12 for the month, then a die of its days: 1d31, 1d30, or 1d28 for February).";

/** The dawns and the afternoons after one moment and up to another, in order. */
function turnsBetween(from: GameMoment, to: GameMoment): Turn[]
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

/** A game date as the game writes it, day 8, 12:00 or day 8, as minutes from the story's first midnight; undefined for anything else. */
function minuteOf(date: string): number | undefined
{
    const match = /^day\s+(\d{1,9})(?:\s*,\s*(\d{1,2}):(\d{2}))?$/i.exec(date.trim());

    if (match === null) {
        return undefined;
    }

    const [day, hour, minute] = [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)];
    return day < 1 || hour >= 24 || minute >= 60 ? undefined : (day - 1) * dayMinutes + hour * 60 + minute;
}

/** The state as kept; undefined when there is none, or what is written there is not one, as by hand. */
function readState(game: GameView): WeatherState | undefined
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
        }
        : undefined;
}
