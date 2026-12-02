# Il meteo del punteggio climatico

Regole di Stefano Caronia per stabilire il tempo giorno per giorno, da giocare anche su carta. L'estensione `@rpgengine/weather` le tira da sola a ogni alba.

## Stabilire le condizioni climatiche

Le condizioni climatiche sono stabilite in base al **Punteggio Climatico**, da 1, un estremo, a 6, il tempo più mite. All'inizio dell'avventura si tirano:

- 🎲 **1d12** per il mese, che dà la stagione iniziale ([Mesi e stagioni](#mesi-e-stagioni)).
- 🎲 **1d30** per il giorno del mese in cui inizia l'avventura (senza un d30: 🎲 **1d10**, più 10 se 🎲 **1d6** fa 3-4, più 20 se fa 5-6).
- 🎲 **1d6** per il Punteggio Climatico iniziale, nella tabella della stagione ([Condizioni climatiche stagionali](#condizioni-climatiche-stagionali)).

Ogni mattina si tira:

- 🎲 **1d6** per sapere se il tempo migliora o peggiora: si segue la tabella [Tiro Variazione](#tiro-variazione) e si legge il nuovo Punteggio Climatico nella tabella della stagione in corso.
- Nelle zone [molto calde](#zone-torride-e-deserti) o [molto fredde](#zone-polari-e-alta-montagna) non si legge la tabella della stagione, ma quella della zona. Per il Tiro Variazione le zone torride usano la colonna di estate e primavera, quelle polari la colonna di inverno e autunno.
- Al cambio di stagione il Punteggio Climatico resta quello del giorno prima: cambia solo la tabella in cui si legge.
- Quando si entra in una zona torrida o polare, o se ne esce, si tira di nuovo 🎲 **1d6** per il Punteggio Climatico, nella tabella del posto in cui si arriva.

## Mesi e stagioni

| Mese | Nome | Stagione |
| --- | --- | --- |
| **1** | Gennaio | ❄️ Inverno |
| **2** | Febbraio | ❄️ Inverno |
| **3** | Marzo | 🏵️ Primavera |
| **4** | Aprile | 🏵️ Primavera |
| **5** | Maggio | 🏵️ Primavera |
| **6** | Giugno | 🏖️ Estate |
| **7** | Luglio | 🏖️ Estate |
| **8** | Agosto | 🏖️ Estate |
| **9** | Settembre | 🌰 Autunno |
| **10** | Ottobre | 🌰 Autunno |
| **11** | Novembre | 🌰 Autunno |
| **12** | Dicembre | ❄️ Inverno |

## Tiro Variazione

Si tira 🎲 **1d6**. L'**1** peggiora il tempo e il **6** lo migliora; alcuni punteggi hanno effetti che cambiano con la stagione, calda o fredda.
Il Punteggio Climatico non scende sotto **1** e non sale sopra **6**: in quel caso il tempo resta stabile.
Nei giorni di tempo variabile si tira di nuovo Variazione nel pomeriggio, alle 14: un 2 o un 3 lascia il tempo com'è.

| Tiro | Variazione | 🏖️🏵️ Estate e primavera | ❄️🌰 Inverno e autunno |
| --- | --- | --- | --- |
| **1** | 🔽 **-1** Peggioramento | | 🎲 **1d6** [Nebbia](#nebbia) |
| **2** | Tempo variabile | Pomeriggio: 🎲 Variazione | Pomeriggio: 🎲 Variazione, 🎲 **1d6** [Nebbia](#nebbia) |
| **3** | Tempo variabile | Pomeriggio: 🎲 Variazione | Nessun effetto: tempo stabile |
| **4** | Tempo stabile | | |
| **5** | Tempo stabile | Punteggio **1-2**: 🔼 **+1** | Punteggio **1-2**: 🔼 **+1** |
| **6** | 🔼 **+1** Miglioramento | Punteggio **1-2**: 🔼 **+1** | |

Per esempio:

- con **2** il tempo del mattino non cambia, ma nel pomeriggio si tira di nuovo Variazione; d'inverno e d'autunno si tira anche 🎲 **1d6** per la [Nebbia](#nebbia);
- con **3** il tempo cambia nel pomeriggio solo d'estate e di primavera;
- con **6** il punteggio sale di 1; d'estate e di primavera, se il tempo era brutto (**1-2**), sale di un altro punto, **+2** in tutto;
- con **5**, se il tempo era brutto (**1-2**), il punteggio sale comunque di 1: le tempeste non durano molto.

## Nebbia

Si tira 🎲 **1d6**. La nebbia dura fino a mezzogiorno.

| Tiro | Nebbia |
| --- | --- |
| **1** | 🌫️ Nebbia pesante |
| **2-3** | 🌁 Nebbia leggera |
| **4-6** | Nessuna nebbia |

## Condizioni climatiche stagionali

A punteggio più alto corrisponde un tempo più mite; **1** è una condizione estrema.

### Inverno

| Punteggio | Tempo | Temperatura (°C) |
| --- | --- | --- |
| **6** | ☀️ Sereno e fresco | 10° / 15° |
| **5** | 🌤️ Soleggiato e freddo | 5° / 10° |
| **4** | ☁️ Nuvoloso e freddo | 0° / 5° |
| **3** | 🌧️ Pioggia fine e fredda | -2° / 4° |
| **2** | 🌨️ Neve leggera o pesante | -5° / 0° |
| **1** | 🌪️⚠️ Tempesta di neve | -15° / -5° |

### Primavera

| Punteggio | Tempo | Temperatura (°C) |
| --- | --- | --- |
| **6** | ☀️ Sereno e tiepido | 20° / 25° |
| **5** | 🌤️ Soleggiato e mite | 15° / 20° |
| **4** | 🌥️ Parzialmente nuvoloso | 15° / 20° |
| **3** | 🌦️ Nuvoloso con rovesci | 10° / 15° |
| **2** | 🌧️ Pioggia | 10° / 15° |
| **1** | 🌧️⚠️ Pioggia forte e vento | 5° / 10° |

### Estate

| Punteggio | Tempo | Temperatura (°C) |
| --- | --- | --- |
| **6** | ☀️🍃 Sereno con brezza | 25° / 30° |
| **5** | ☀️ Sereno e caldo | 30° / 35° |
| **4** | 🌤️ Soleggiato e caldo | 25° / 30° |
| **3** | 🌥️ Parzialmente nuvoloso | 25° / 30° |
| **2** | ⛈️ Temporale estivo o grandinata | 20° / 25° |
| **1** | 🌞⚠️ Ondata di calore | 35° / 42° |

### Autunno

| Punteggio | Tempo | Temperatura (°C) |
| --- | --- | --- |
| **6** | ☀️ Sereno e mite | 20° / 25° |
| **5** | 🌤️ Soleggiato e fresco | 15° / 20° |
| **4** | 🌥️ Parzialmente nuvoloso | 10° / 15° |
| **3** | 🌦️ Pioggia sparsa | 10° / 15° |
| **2** | 🌧️ Pioggia | 10° / 15° |
| **1** | 🌪️⚠️ Vento forte | 5° / 10° |

## Condizioni climatiche geografiche

### Zone torride e deserti

| Punteggio | Tempo | Temperatura (°C) |
| --- | --- | --- |
| **6** | 🌤️ Parzialmente nuvoloso e sopportabile | 20° / 25° |
| **5** | ☀️ Sereno e caldo | 25° / 30° |
| **4** | ☀️ Sole intenso | 30° / 35° |
| **3** | 🌞 Caldo afoso | 35° / 40° |
| **2** | 🔥 Calore opprimente | 40° / 45° |
| **1** | 🌪️⚠️ Tempesta di sabbia o calore ustionante | 45° / 50° |

### Zone polari e alta montagna

| Punteggio | Tempo | Temperatura (°C) |
| --- | --- | --- |
| **6** | ☀️ Sereno e glaciale | -10° / -5° |
| **5** | 🌥️ Freddo estremo | -15° / -10° |
| **4** | ☁️ Nuvoloso e gelido | -20° / -15° |
| **3** | 🌨️ Neve leggera | -25° / -20° |
| **2** | 🌨️ Neve pesante | -30° / -25° |
| **1** | 🌪️⚠️ Tempesta di neve | -35° / -30° |

---

Il meteo del punteggio climatico, di Stefano Caronia, è sotto licenza [Creative Commons Attribuzione 4.0](https://creativecommons.org/licenses/by/4.0/deed.it) (CC BY 4.0): si può copiare, adattare e distribuire, anche a fini commerciali, citando «Weather by the climate score, by Stefano Caronia, CC BY 4.0» e dicendo cosa si è cambiato.
