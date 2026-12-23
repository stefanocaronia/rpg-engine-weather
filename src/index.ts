// The weather extension's code: each dawn the weather changes by the climate score, at 14:00 again on a variable day, and afresh in another zone, as time passes;
// weather says it, weather-set changes it when the story does; on the dashboard, the sky in the top and today's weather in the Scene. The rules are in climate.ts.
import type { PackageEntry, Widget, WidgetText } from "rpg-engine";
import { dayMinutes, minuteOf, noon, turnsBetween } from "./moments.ts";
import { begin, change } from "./passing.ts";
import { zoneOf } from "./place.ts";
import { leadOf, shownIcon, todayOf } from "./sky.ts";
import { endOf, readState, setWeather } from "./state.ts";
import { noWeatherText, nowText, offText } from "./words.ts";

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
