// The sky the dashboard shows: today's, its picture and its icon.
import type { GameView, WidgetValue } from "rpg-engine";
import { type Fall, type Fog, reading, type Season, type SkyIcon, type Zone } from "./climate.ts";
import { dawn, dusk, noon } from "./moments.ts";
import { isSeason, type Land, landOf, seasonOf, zoneOf } from "./place.ts";
import { morningAt, readState } from "./state.ts";
import { temperatureIn } from "./words.ts";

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

// The skies a night shows as its clear one; every other sky has a night of its own, as a night shows no weather but its own.
const clearSkies: readonly SkyIcon[] = ["clear", "partly", "heat", "cold"];

/** The weather now, as the dashboard shows it: the sky, the temperature in the campaign's units, the morning's notes, the zone; undefined while there is none. */
export function todayOf(game: GameView): { sky: string; range: WidgetValue; notes: string[]; zone: Zone; data: Sky; } | undefined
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
export function shownIcon(sky: Sky): string
{
    return sky.night && clearSkies.includes(sky.icon) ? "night" : sky.icon;
}

/** The lead of a widget: the sky in words, its icon and the day's range, drawn by the figure named. */
export function leadOf(today: { sky: string; range: WidgetValue; data: Sky; }, figure: string): { lead: string; icon: string; value: WidgetValue; figure: string; }
{
    return { lead: `${today.sky.charAt(0).toUpperCase()}${today.sky.slice(1)}`, icon: shownIcon(today.data), value: today.range, figure };
}
