// =====================================================
// SETTINGS - me ankayan wenas karala balapan!
// Wege (speed) okkoma meters per second. km/h ganna 3.6 en gunakaranna.
// =====================================================

// Ube car eka
const CAR_COLOR = "#f2a71b";
const CAR_TOP_SPEED = 46;      // 46 = 166 km/h
const CAR_ACCEL = 18;          // Wege wadi wena gana
const NITRO_TOP_SPEED = 62;    // 62 = 223 km/h
const NITRO_USE = 0.32;        // Thathparayakata iwara wena nitro (1 = tank eka)
const NITRO_REFILL = 0.06;     // Thathparayakata pirena nitro (drift karoth thawa wadi)
const TURN_POWER = 2.3;        // Harawana hayya
const GRIP = 8;                // Road eka allagena yana gana
const DRIFT_GRIP = 1.7;        // Drift karaddi grip eka (adu nam wadiyen lissanawa)

// Police: heat level 1, 2, 3, 4, 5 walata piliwelata
const POLICE_COUNT = [2, 3, 4, 6, 8];
const POLICE_SPEED = [37, 40, 43, 46, 50];
const HEAT_SECONDS = 25;       // Heat level ekak wadi wenna yana kale
const POLICE_SIGHT = 130;      // Police ekata penena dura (meters)
const BUST_SECONDS = 2.5;      // Police langa nawathila unnoth ahu wena kale
const ESCAPE_SECONDS = 9;      // Penenne nathuwa innoth berena kale
const CALM_SECONDS = 9;        // Berunata passe police ayeth enakan kale

// Para wala samanya wahana (cars, three-wheelers, buses)
const TRAFFIC_COUNT = 26;      // 0 dammoth traffic na

// Police road blocks
const BLOCK_HEAT = 3;          // Me heat level eke idan road blocks danawa
const BLOCK_SECONDS = 14;      // Ekak iwara wela ilanga eka danna yana kale
const BLOCK_BONUS = 750;       // Road block ekakin pannama labena bounty eka

// Salli (races saha garage)
const START_MONEY = 2000;      // Mulinma ube atha thiyena salli
const CASH_ESCAPE = 0.3;       // Police walin berunama bounty eken salli wena kotasa
const CASH_BUSTED = 0.1;       // Ahu unama hambena kotasa

// Graphics: "high" nathnam "low" (game eka hemin nam low danna)
const GRAPHICS = "high";

// City eka
const BLOCKS = 7;              // Main city eke peththakata block gana (anith islands: islands.js)
const SPACING = 90;            // Para dekak athara dura
const ROAD_WIDTH = 22;
const SIDEWALK = 4;
