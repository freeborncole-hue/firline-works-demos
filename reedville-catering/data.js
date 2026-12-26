// Menu text for pub:true dishes comes from the Summer Menu Ideas page on reedvillecatering.com.
// Every price, ratio, sample dish and diet flag is a placeholder for Reedville Catering to replace.
// Diet flags: 1 = suitable as described, 2 = ask the kitchen, absent = not suitable.
window.RV_DATA = {
  courses: [['app', 'Appetizers', 'appetizer'], ['salad', 'Salads', 'salad'], ['entree', 'Entrees', 'entree'], ['side', 'Side dishes', 'side'], ['dessert', 'Desserts', 'dessert']],
  diets: [['v', 'Vegetarian', 'V'], ['vg', 'Vegan', 'VG'], ['gf', 'Gluten-free', 'GF'], ['df', 'Dairy-free', 'DF']],
  types: { wedding: 'Wedding reception', corporate: 'Corporate luncheon', milestone: 'Graduation or milestone party', holiday: 'Holiday or private dinner' },
  statuses: ['New Inquiry', 'Tasting / Menu Review', 'Proposal Sent', 'Booked', 'Completed'],
  venues: ['Abbey Road Farm', 'Blockhouse', 'Castaway', 'Ecotrust', 'Ironlight', 'Water Oasis'],
  rates: {
    styles: {
      buffet: { name: 'Full-service buffet', desc: 'Staffed buffet, set up and cleared by the team', base: 34, inc: { app: 0, salad: 1, entree: 2, side: 2, dessert: 0 }, staff: 'opt', ratio: 35 },
      plated: { name: 'Plated dinner', desc: 'Guests choose an entree ahead; served at the table', base: 46, inc: { app: 0, salad: 1, entree: 2, side: 2, dessert: 0 }, staff: 'req', ratio: 15 },
      family: { name: 'Family-style', desc: 'Shared platters brought to each table', base: 40, inc: { app: 0, salad: 1, entree: 2, side: 2, dessert: 0 }, staff: 'req', ratio: 20 },
      dropoff: { name: 'Drop-off hot pans', desc: 'Delivered hot and ready to serve yourself', base: 24, inc: { app: 0, salad: 1, entree: 1, side: 2, dessert: 0 }, staff: 'no', ratio: 0 },
      grazing: { name: 'Appetizer reception', desc: 'Grazing table and passed bites, no seated meal', base: 28, inc: { app: 4, salad: 0, entree: 0, side: 0, dessert: 0 }, staff: 'opt', ratio: 35 }
    },
    extra: { app: 4.5, salad: 4, entree: 8, side: 3.5, dessert: 5, choice: 2 },
    delivery: 95, serverRate: 42, serverHours: 5, barRatio: 75, barRate: 48, bev: 18, china: 7.5, linen: 18, setup: 150, chafer: 28,
    fee: 18, deposit: 50, cap: 2, pcs: 2, buffer: 30,
    dishes: [
      { id: 'crostini', c: 'app', pub: true, name: 'Lavender Goat Cheese Crostini', desc: 'Crostini with a lavender infused goat cheese', img: 'crostini', sup: 0, d: { v: 1 } },
      { id: 'tartlet', c: 'app', pub: true, name: 'Fig, Brie and Prosciutto Tartlet', desc: 'Listed by name on the summer menu', img: 'tartlet', sup: 0, d: {} },
      { id: 'eggs', c: 'app', pub: true, name: 'Beet, Bacon and Feta Deviled Eggs', desc: 'Beet dyed eggs with a beet, bacon and feta filling', img: 'deviled-eggs', sup: 0, d: { gf: 2 } },
      { id: 'crudite', c: 'app', name: 'Garden Crudité with White Bean Dip', desc: 'Raw seasonal vegetables, olive oil and lemon', sup: 0, d: { v: 1, vg: 1, gf: 1, df: 1 } },
      { id: 'cucumber', c: 'app', name: 'Smoked Salmon on Cucumber', desc: 'Chilled cucumber rounds, dill and lemon', sup: 1.5, d: { gf: 1, df: 2 } },
      { id: 'blue', c: 'salad', pub: true, nut: true, name: 'Signature Oregon Blue', desc: 'Mixed greens, bleu cheese, hazelnuts, pickled red onion, bacon and red grapes in strawberry vinaigrette', sup: 0, d: { gf: 2 } },
      { id: 'marion', c: 'salad', pub: true, nut: true, name: 'Marionberry & Goat Cheese', desc: 'Arugula, marionberries, goat cheese and toasted hazelnuts in honey lavender vinaigrette', sup: 0, d: { v: 1, gf: 2 } },
      { id: 'greens', c: 'salad', name: 'Simple Greens, Lemon Vinaigrette', desc: 'Tender lettuces, cucumber and radish', sup: 0, d: { v: 1, vg: 1, gf: 1, df: 1 } },
      { id: 'portobello', c: 'entree', pub: true, hot: true, name: 'Loaded Portobello Mushroom', desc: 'Roasted portobello filled with hummus, topped with sauteed spinach and chopped vegetables', sup: 0, d: { v: 1, vg: 1, gf: 1, df: 1 } },
      { id: 'steak', c: 'entree', pub: true, hot: true, name: 'N.Y. Steak', desc: 'Pendleton strip loin drizzled with a blackberry glace', sup: 7, d: { gf: 2, df: 2 } },
      { id: 'chicken', c: 'entree', pub: true, hot: true, name: 'Basil Pesto Chicken', desc: 'Grilled chicken breast with pesto', sup: 0, d: { gf: 1 } },
      { id: 'salmon', c: 'entree', pub: true, hot: true, name: 'Marionberry Glazed Salmon', desc: 'Baked salmon with marionberry wine glaze', sup: 5, d: { gf: 2, df: 2 } },
      { id: 'polenta', c: 'side', pub: true, hot: true, name: 'Sweet Corn Polenta', desc: 'Sauteed and roasted cherry tomatoes, garlic, basil and olive oil', sup: 0, d: { v: 1, vg: 2, gf: 1, df: 2 } },
      { id: 'gratin', c: 'side', pub: true, hot: true, name: 'Gratin Dauphinoise Potatoes', desc: 'Thinly sliced potatoes with cream, garlic, butter and cheese', sup: 1, d: { v: 1, gf: 2 } },
      { id: 'marble', c: 'side', pub: true, hot: true, name: 'Roasted Marble Potatoes with Lemon & Thyme', desc: 'New potatoes roasted with fresh thyme and lemon zest', sup: 0, d: { v: 1, vg: 1, gf: 1, df: 1 } },
      { id: 'beans', c: 'side', pub: true, hot: true, nut: true, name: 'Garlic & Hazelnut Green Beans', desc: 'Blanched and roasted, with fresh garlic and roasted hazelnuts', sup: 0, d: { v: 1, vg: 1, gf: 1, df: 1 } },
      { id: 'potato', c: 'side', pub: true, name: 'Potato Salad', desc: 'Red potato, onion, pickles and egg in creamy mayonnaise dressing', sup: 0, d: { v: 1, gf: 1, df: 2 } },
      { id: 'asparagus', c: 'side', pub: true, hot: true, name: 'Asparagus with Shaved Romano and Lemon Zest', desc: 'Blanched and roasted, with pecorino Romano and lemon zest', sup: 0, d: { v: 2, gf: 1 } },
      { id: 'medley', c: 'side', pub: true, hot: true, name: 'Summer Vegetable Medley', desc: 'Roasted asparagus, zucchini, yellow squash, cauliflower and bell pepper', sup: 0, d: { v: 1, vg: 1, gf: 1, df: 1 } },
      { id: 'cornbread', c: 'side', pub: true, name: 'Cheddar Corn Bread', desc: 'Sweet and savory cornbread with butter and honey', sup: 0, d: { v: 1 } },
      { id: 'bars', c: 'dessert', name: 'Marionberry Crumble Bars', desc: 'Oat crumble and marionberry filling', sup: 0, d: { v: 1 } },
      { id: 'torte', c: 'dessert', name: 'Flourless Chocolate Torte', desc: 'Dark chocolate, whipped cream', sup: 1, d: { v: 1, gf: 1 } },
      { id: 'fruit', c: 'dessert', name: 'Seasonal Fruit Platter', desc: 'Cut fruit and berries', sup: 0, d: { v: 1, vg: 1, gf: 1, df: 1 } }
    ]
  },
  presets: {
    wedding: { style: 'buffet', guests: 120, picks: { app: ['crostini'], salad: ['marion'], entree: ['chicken', 'portobello'], side: ['marble', 'asparagus'], dessert: [] } },
    corporate: { style: 'dropoff', guests: 45, picks: { app: [], salad: ['greens'], entree: ['chicken'], side: ['potato', 'medley'], dessert: ['bars'] } },
    milestone: { style: 'buffet', guests: 70, picks: { app: ['eggs'], salad: ['blue'], entree: ['chicken', 'portobello'], side: ['potato', 'cornbread'], dessert: ['bars'] } },
    holiday: { style: 'plated', guests: 40, picks: { app: ['tartlet'], salad: ['marion'], entree: ['steak', 'portobello'], side: ['gratin', 'beans'], dessert: ['torte'] } }
  }
};
