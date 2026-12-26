/* Catalogue prices and canopy guest counts: barburrentals.com, read Dec 22, 2026.
   Stock counts, delivery zones, setup fees, waiver and deposit rates are SAMPLE values. */
'use strict';
const ITEMS = {};
const item = (id, group, name, price, stock, pack) => { ITEMS[id] = { id, group, name, price: Math.round(price * 100), pub: Math.round(price * 100), stock, pack: pack || '' }; };

// [width, length, price, guests Barbur lists for the size]
const TENTS = [[10,10,180,10],[10,20,240,20],[15,20,360,20],[20,20,480,30],[20,30,720,60],[20,40,960,70],[20,50,1200,80],[20,60,1440,95],[20,70,1680,120],[20,80,1920,130],[20,90,2160,150],[20,100,2400,170],[30,30,980,80],[30,40,1300,115],[30,50,1635,140],[30,60,1960,180],[30,70,2300,200],[30,80,2600,210],[30,90,2900,230],[40,40,1750,140],[40,50,2185,200],[40,60,2600,225],[40,80,3500,300],[40,100,4370,400],[40,120,5240,450],[40,140,6400,500]]
  .map(([w, l, p, cap]) => { const id = 'canopy' + w + 'x' + l; item(id, 'Canopy', 'Canopy ' + w + 'x' + l, p, 2); return { id, w, l, cap, area: w * l }; })
  .sort((a, b) => a.area - b.area || a.w - b.w);

item('round60', 'Tables & chairs', 'Table Round 60"', 16, 60);
item('banquet6', 'Tables & chairs', 'Table Rectangular 6\'x30"', 12, 80);
item('bistro', 'Tables & chairs', 'Table Bistro Pedestal', 15, 80);
item('table8', 'Tables & chairs', 'Table Rectangular 8\'x30"', 13, 40);
item('chairWhite', 'Tables & chairs', 'Chair White Resin, folding', 4, 600);
item('chairAlloy', 'Tables & chairs', 'Chair White Alloyfold, folding', 3, 500);
item('chairBlack', 'Tables & chairs', 'Chair Black Resin, folding', 4, 400);
item('chairChivari', 'Tables & chairs', 'Chair Chivari, gold', 10, 300);
item('stool', 'Tables & chairs', 'Bar Stool', 8, 160);
item('linen90', 'Linens', 'Linen 90" round', 16, 90);
item('linen102', 'Linens', 'Linen 102" round', 20, 100);
item('linen108', 'Linens', 'Linen 60"x108"', 16, 90);
item('linen120', 'Linens', 'Linen 60"x120"', 16, 50);
item('napkin', 'Linens', 'Napkin Linen', 1, 700);
item('plate10', 'Place settings', '10" White China Dinner Plate', .75, 500);
item('plate9', 'Place settings', 'Glass Plate 9" Luncheon', .7, 500);
item('plate6', 'Place settings', '6" White China Dessert Plate', .75, 700);
item('fork', 'Place settings', 'Fork Dinner Stainless', .65, 700);
item('forkS', 'Place settings', 'Fork Salad/Dessert Stainless', .65, 700);
item('knife', 'Place settings', 'Knife Dinner Stainless', .65, 700);
item('goblet', 'Place settings', 'Water Goblet 10oz', .75, 500);
item('highball', 'Place settings', 'Highball 10oz', .75, 500);
item('wine', 'Place settings', 'Wine 10oz All Purpose', .75, 600);
item('flute', 'Place settings', 'Champagne Flute Tall 5oz', .75, 500);
item('chaferD', 'Food & drink service', 'Chafer 8qt Deluxe', 31, 24);
item('chaferS', 'Food & drink service', 'Chafer 8qt Standard', 25, 30);
item('pan', 'Food & drink service', 'Chafer Food Pan, full size 4" deep', 3.5, 80);
item('dispenser', 'Food & drink service', 'Beverage Dispenser 5 gallon glass', 35, 16);
item('urn', 'Food & drink service', 'Coffee Urn 5 gallon', 50, 8);
item('lights', 'Lighting & dance floor', 'Canopy Light String 30\'', 50, 40);
item('highbay', 'Lighting & dance floor', 'High Bay LED Lights', 100, 8);
item('dance', 'Lighting & dance floor', '3\'x4\' Dance Floor Wooden, panel', 32, 60);
item('heater', 'Weather & extras', 'Stainless 48k Radiant Party Heater', 65, 20);
item('sidewall', 'Weather & extras', 'Sidewall 7x20', 40, 50);
item('bar', 'Weather & extras', 'Lacross Bar', 75, 4);
item('arch', 'Weather & extras', 'White Lattice Arch', 35, 3);
item('pa', 'Weather & extras', 'Fender PA Sound System', 175, 3);
item('generator', 'Weather & extras', '3kw Inverter/Generator', 120, 4);
item('margarita', 'Weather & extras', 'Margarita Machine 3.7 Gallons', 185, 3);
item('cornhole', 'Weather & extras', 'Cornhole', 25, 6);

const GROUPS = ['Canopy', 'Tables & chairs', 'Linens', 'Place settings', 'Food & drink service', 'Lighting & dance floor', 'Weather & extras'];
const EVENTS = {
  wedding: { name: 'Backyard Wedding', chair: 'chairWhite', formal: true, dance: true, coffee: true, lights: true },
  party: { name: 'Graduation / Birthday Party', chair: 'chairAlloy', lights: true },
  corporate: { name: 'Corporate Luncheon', chair: 'chairBlack', coffee: true },
  gala: { name: 'Outdoor Tent Gala', chair: 'chairChivari', formal: true, dance: true, coffee: true, lights: true, bright: true }
};
const SEATING = {
  round: { name: 'Round tables of 8', table: 'round60', seats: 8, cells: [[10, 10]] },
  banquet: { name: 'Banquet tables of 8', table: 'banquet6', seats: 8, cells: [[10, 8], [8, 10]] },
  cocktail: { name: 'Cocktail high‑tops', table: 'bistro', seats: 4, cells: [[6.5, 6.5]] }
};
const CHAIRS = ['chairWhite', 'chairAlloy', 'chairBlack', 'chairChivari'];
const LINENS = { Ivory: '#efe6cf', Celadon: '#b3c4a4', 'Light Blue': '#a9c3d6', Gold: '#cf9f3c', Burgundy: '#74202f', 'Hunter Green': '#2c5a3f', Chocolate: '#573523', Grey: '#8f8f8c', Black: '#26221f' };

const RATES0 = {
  zones: [
    { id: 1, name: 'Tigard and next door', rate: 7500 },
    { id: 2, name: 'Near Westside', rate: 11000 },
    { id: 3, name: 'Portland and Hillsboro', rate: 15000 },
    { id: 4, name: 'Newberg and East Metro', rate: 19500 },
    { id: 5, name: 'Outer valley', rate: 26000 }
  ],
  gloveBase: 9500, glovePiece: 125, weekend: 8500, waiverPct: 8, depositPct: 20
};
const ZIPS0 = {};
[[1, '97223 Tigard,97224 Tigard,97008 Beaverton,97219 Portland (SW)'],
 [2, '97005 Beaverton,97006 Beaverton,97007 Beaverton,97003 Beaverton,97078 Beaverton,97062 Tualatin,97034 Lake Oswego,97035 Lake Oswego,97140 Sherwood,97070 Wilsonville,97221 Portland (SW),97225 Portland (West Slope),97239 Portland (SW),97068 West Linn'],
 [3, '97201 Portland,97202 Portland,97204 Portland,97205 Portland,97206 Portland,97209 Portland,97210 Portland,97211 Portland,97212 Portland,97213 Portland,97214 Portland,97215 Portland,97217 Portland,97227 Portland,97232 Portland,97229 Portland (NW),97123 Hillsboro,97124 Hillsboro,97222 Milwaukie,97267 Milwaukie,97027 Gladstone,97045 Oregon City'],
 [4, '97132 Newberg,97115 Dundee,97203 Portland (St. Johns),97216 Portland,97218 Portland,97220 Portland,97230 Portland,97233 Portland,97236 Portland,97266 Portland,97113 Cornelius,97116 Forest Grove,97013 Canby,97002 Aurora,97015 Clackamas,97086 Happy Valley,97030 Gresham,97080 Gresham,97060 Troutdale'],
 [5, '97128 McMinnville,97071 Woodburn,97038 Molalla,97055 Sandy,97023 Estacada,97148 Yamhill']
].forEach(([z, s]) => s.split(',').forEach((e) => { ZIPS0[e.slice(0, 5)] = { zone: z, city: e.slice(6) }; }));
const STATUSES = ['New Quote', 'Inventory Checked', 'Reserved', 'Out for Delivery', 'Returned'];
const SERVICES = { curbside: 'Standard curbside', glove: 'White-glove setup and teardown', willcall: 'Will-call at the Tigard store' };
