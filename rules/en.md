# Weather by the climate score

Stefano Caronia's rules to set the weather day by day, playable on paper too. The extension `@rpgengine/weather` rolls them by itself each dawn.

## Setting the weather

The weather follows the **climate score**, from 1, an extreme, to 6, the mildest weather. At the start of the adventure, roll:

- 🎲 **1d12** for the month, which gives the starting season ([Months and seasons](#months-and-seasons)).
- 🎲 **1d30** for the day of the month the adventure starts on (without a d30: 🎲 **1d10**, plus 10 if 🎲 **1d6** rolls 3-4, plus 20 if it rolls 5-6).
- 🎲 **1d6** for the starting climate score, on the season's table ([Weather by season](#weather-by-season)).

Each morning, roll:

- 🎲 **1d6** to see whether the weather gets better or worse: follow the [change roll](#change-roll) and read the new climate score on the current season's table.
- In [very hot](#hot-deserts) or [very cold](#polar-zones-and-high-mountains) zones, read the zone's table instead of the season's. For the change roll, hot zones use the column of summer and spring, polar ones the column of winter and autumn.
- When the season changes, the climate score stays as it was the day before: only the table it is read on changes.
- On entering a hot or polar zone, or leaving one, roll 🎲 **1d6** again for the climate score, on the table of the place you reach.

## Months and seasons

| Month | Name | Season |
| --- | --- | --- |
| **1** | January | ❄️ Winter |
| **2** | February | ❄️ Winter |
| **3** | March | 🏵️ Spring |
| **4** | April | 🏵️ Spring |
| **5** | May | 🏵️ Spring |
| **6** | June | 🏖️ Summer |
| **7** | July | 🏖️ Summer |
| **8** | August | 🏖️ Summer |
| **9** | September | 🌰 Autumn |
| **10** | October | 🌰 Autumn |
| **11** | November | 🌰 Autumn |
| **12** | December | ❄️ Winter |

## Change roll

Roll 🎲 **1d6**. A **1** makes the weather worse and a **6** better; some rolls have effects that change with the season, warm or cold.
The climate score never goes below **1** or above **6**: then the weather stays as it is.
On a variable day, roll the change again in the afternoon, at 14:00: a 2 or a 3 leaves the weather as it is.

| Roll | Change | 🏖️🏵️ Summer and spring | ❄️🌰 Winter and autumn |
| --- | --- | --- | --- |
| **1** | 🔽 **-1** Worse | | 🎲 **1d6** [Fog](#fog) |
| **2** | Variable | Afternoon: 🎲 change | Afternoon: 🎲 change, 🎲 **1d6** [Fog](#fog) |
| **3** | Variable | Afternoon: 🎲 change | No effect: stable |
| **4** | Stable | | |
| **5** | Stable | Score **1-2**: 🔼 **+1** | Score **1-2**: 🔼 **+1** |
| **6** | 🔼 **+1** Better | Score **1-2**: 🔼 **+1** | |

For example:

- on a **2** the morning's weather stays, but the change is rolled again in the afternoon; in winter and autumn, roll 🎲 **1d6** for [Fog](#fog) too;
- on a **3** the weather changes in the afternoon only in summer and spring;
- on a **6** the score rises by 1; in summer and spring, if the weather was bad (**1-2**), it rises by one more, **+2** in all;
- on a **5**, if the weather was bad (**1-2**), the score still rises by 1: storms do not last long.

## Fog

Roll 🎲 **1d6**. Fog lasts until noon.

| Roll | Fog |
| --- | --- |
| **1** | 🌫️ Heavy fog |
| **2-3** | 🌁 Light fog |
| **4-6** | No fog |

## Weather by season

The higher the score, the milder the weather; **1** is an extreme.

### Winter

| Score | Weather | Temperature (°C) |
| --- | --- | --- |
| **6** | ☀️ Clear and cool | 10° / 15° |
| **5** | 🌤️ Sunny and cold | 5° / 10° |
| **4** | ☁️ Cloudy and cold | 0° / 5° |
| **3** | 🌧️ Fine, cold rain | -2° / 4° |
| **2** | 🌨️ Light or heavy snow | -5° / 0° |
| **1** | 🌪️⚠️ Snowstorm | -15° / -5° |

### Spring

| Score | Weather | Temperature (°C) |
| --- | --- | --- |
| **6** | ☀️ Clear and warm | 20° / 25° |
| **5** | 🌤️ Sunny and mild | 15° / 20° |
| **4** | 🌥️ Partly cloudy | 15° / 20° |
| **3** | 🌦️ Cloudy with showers | 10° / 15° |
| **2** | 🌧️ Rain | 10° / 15° |
| **1** | 🌧️⚠️ Heavy rain and wind | 5° / 10° |

### Summer

| Score | Weather | Temperature (°C) |
| --- | --- | --- |
| **6** | ☀️🍃 Clear with a breeze | 25° / 30° |
| **5** | ☀️ Clear and hot | 30° / 35° |
| **4** | 🌤️ Sunny and hot | 25° / 30° |
| **3** | 🌥️ Partly cloudy | 25° / 30° |
| **2** | ⛈️ Summer thunderstorm, or hail | 20° / 25° |
| **1** | 🌞⚠️ Heat wave | 35° / 42° |

### Autumn

| Score | Weather | Temperature (°C) |
| --- | --- | --- |
| **6** | ☀️ Clear and mild | 20° / 25° |
| **5** | 🌤️ Sunny and cool | 15° / 20° |
| **4** | 🌥️ Partly cloudy | 10° / 15° |
| **3** | 🌦️ Scattered rain | 10° / 15° |
| **2** | 🌧️ Rain | 10° / 15° |
| **1** | 🌪️⚠️ Strong wind | 5° / 10° |

## Weather by zone

### Hot deserts

| Score | Weather | Temperature (°C) |
| --- | --- | --- |
| **6** | 🌤️ Partly cloudy and bearable | 20° / 25° |
| **5** | ☀️ Clear and hot | 25° / 30° |
| **4** | ☀️ Blazing sun | 30° / 35° |
| **3** | 🌞 Sultry heat | 35° / 40° |
| **2** | 🔥 Oppressive heat | 40° / 45° |
| **1** | 🌪️⚠️ Sandstorm, or scorching heat | 45° / 50° |

### Polar zones and high mountains

| Score | Weather | Temperature (°C) |
| --- | --- | --- |
| **6** | ☀️ Clear and freezing | -10° / -5° |
| **5** | 🌥️ Extreme cold | -15° / -10° |
| **4** | ☁️ Cloudy and frigid | -20° / -15° |
| **3** | 🌨️ Light snow | -25° / -20° |
| **2** | 🌨️ Heavy snow | -30° / -25° |
| **1** | 🌪️⚠️ Snowstorm | -35° / -30° |

---

Weather by the climate score, by Stefano Caronia, is licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) (CC BY 4.0): you may copy, adapt and share it, commercially too, crediting "Weather by the climate score, by Stefano Caronia, CC BY 4.0" and saying what you changed.
