// What a code of the World Meteorological Organization reads as, as Open-Meteo gives the sky: its words, its icon, how hard it falls, and the fog.
import type { Fall, Fog, SkyIcon } from "../climate.ts";

/** A sky as its code reads. */
export interface CodeSky
{
    sky: string;
    icon: SkyIcon;
    fall?: Fall;
    fog?: Fog;
}

// By code (WMO 4677, those Open-Meteo gives); each drawn with the icons and the pictures the climate score's skies have.
const skies: Record<number, CodeSky> = {
    0: { sky: "clear", icon: "clear" },
    1: { sky: "mostly clear", icon: "clear" },
    2: { sky: "partly cloudy", icon: "partly" },
    3: { sky: "overcast", icon: "cloudy" },
    45: { sky: "fog", icon: "cloudy", fog: "heavy" },
    48: { sky: "freezing fog", icon: "cloudy", fog: "heavy" },
    51: { sky: "light drizzle", icon: "rain", fall: "light" },
    53: { sky: "drizzle", icon: "rain", fall: "light" },
    55: { sky: "drizzle", icon: "rain", fall: "light" },
    56: { sky: "freezing drizzle", icon: "rain", fall: "light" },
    57: { sky: "freezing drizzle", icon: "rain", fall: "light" },
    61: { sky: "light rain", icon: "rain", fall: "light" },
    63: { sky: "rain", icon: "rain", fall: "steady" },
    65: { sky: "heavy rain", icon: "rain", fall: "heavy" },
    66: { sky: "freezing rain", icon: "rain", fall: "light" },
    67: { sky: "freezing rain", icon: "rain", fall: "heavy" },
    71: { sky: "light snow", icon: "snow", fall: "light" },
    73: { sky: "snow", icon: "snow", fall: "steady" },
    75: { sky: "heavy snow", icon: "snow", fall: "heavy" },
    77: { sky: "light snow", icon: "snow", fall: "light" },
    80: { sky: "light showers", icon: "rain", fall: "light" },
    81: { sky: "showers", icon: "rain", fall: "steady" },
    82: { sky: "heavy showers", icon: "rain", fall: "heavy" },
    85: { sky: "light snow", icon: "snow", fall: "light" },
    86: { sky: "heavy snow", icon: "snow", fall: "heavy" },
    95: { sky: "a thunderstorm", icon: "storm", fall: "heavy" },
    96: { sky: "a thunderstorm with hail", icon: "storm", fall: "heavy" },
    99: { sky: "a thunderstorm with hail", icon: "storm", fall: "heavy" },
};

/** The sky of a code; one the list lacks is overcast, which says the least. */
export function skyOf(code: number): CodeSky
{
    return skies[code] ?? skies[3]!;
}

/** Every sky a code may read as, for the words in each language. */
export const codeSkies: readonly string[] = [...new Set(Object.values(skies).map((one) => one.sky))];

/** Whether a wind is strong, the sixth of Beaufort's scale or gusts of the eighth, in km/h: the page draws it, and the master hears it is. */
export function isStrong({ wind, gusts }: { wind: number; gusts: number; }): boolean
{
    return wind >= 39 || gusts >= 62;
}

const points = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"] as const;

/** Where a wind comes from, by its degrees from the north. */
export function windPoint(degrees: number): string
{
    return points[Math.round(degrees / 45) % points.length]!;
}
