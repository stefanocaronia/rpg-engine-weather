// Where and when the party is, for the weather: its zone, its land and the season.
import type { GameView } from "rpg-engine";
import { type Season, seasons, type Zone } from "./climate.ts";

/** The lands with photographs of their own beside the temperate hills, which any other biome shows. */
export type Land = "forest" | "mountains" | "coast";

/** The zone where the party is: the climate its places say, or a desert's or snow's biome; elsewhere the seasons hold. */
export function zoneOf(game: GameView): Zone
{
    const environment = environmentOf(game);
    const said = environment.climate ?? environment.biome ?? "";
    return /desert|torrid|hot/.test(said) ? "torrid" : /polar|snow|arctic|glacier|high mountain/.test(said) ? "polar" : "temperate";
}

/** The land around the party that has photographs of its own, from the biome of its place; undefined for any other, which shows the hills. */
export function landOf(game: GameView): Land | undefined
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
export function seasonOf(game: GameView, day: number): string | undefined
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

export function isSeason(season: string): season is Season
{
    return (seasons as readonly string[]).includes(season);
}
