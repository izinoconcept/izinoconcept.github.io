I.ZINO CONCEPT AI STOCK TRADING ANALYSER

Deploy the contents of this folder to the root of your GitHub Pages repository. Open https://izinoconcept.github.io/stock-analyser.html .

The app calculates SMA20/SMA50, RSI(14), MACD(12,26,9), and volume confirmation from user-supplied daily CSV. Order book quantities must be entered manually from a current broker order book. It does not connect to a live NGX feed or execute trades.

CSV header must include Close and Volume; Date is recommended. Provide at least 55 daily rows, oldest first.

Decision: 80-100 BUY; 60-79 HOLD/WATCH; 40-59 HOLD; 0-39 SELL/AVOID. A complete decision is withheld when order book values are missing or invalid. Educational tool only; not investment advice.
