# The weather extension: license

Copyright 2023–2026 Stefano Caronia.

The weather by the climate score (its rules, its tables, the names of its weather and its texts: `extension.yaml`, `instructions/`, `README.md`, and the tables in `src/climate.ts`) is licensed under the Creative Commons Attribution 4.0 International License (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/legalcode. Credit it as "Weather by the climate score, by Stefano Caronia, CC BY 4.0", with a link to the license and an indication of what you changed. The license's Section 5 includes a Disclaimer of Warranties and Limitation of Liability.

The images in `images/` were generated with OpenAI's image models through Codex, from prompts by Stefano Caronia, with no outside reference images: each variant was made by editing a base image generated the same way. They may not be protected by copyright; to the extent he holds any rights in them, he dedicates them to the public domain under CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/

The code (`src/`, built into `dist/`), apart from the tables, is under the MIT license:

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

This package contains no weather or place data from third parties. When real weather is turned on, it fetches weather data by Open-Meteo.com (https://open-meteo.com/) and place data from GeoNames (https://www.geonames.org/), both licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) and adapted here to the extension's own kinds of sky. Use of the Open-Meteo service is subject to its terms: https://open-meteo.com/en/terms
