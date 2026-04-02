// Menu data and order state for Pizza Palace
// This file contains the function implementations that the voice agent calls.

export const MENU = {
  pizzas: [
    { name: 'Margherita', price: 12.99, description: 'Fresh mozzarella, tomato sauce, basil' },
    { name: 'Pepperoni', price: 14.99, description: 'Classic pepperoni with mozzarella' },
    { name: 'BBQ Chicken', price: 15.99, description: 'BBQ sauce, grilled chicken, red onion' },
    { name: 'Veggie Supreme', price: 13.99, description: 'Bell peppers, mushrooms, olives, onions' },
  ],
  sides: [
    { name: 'Garlic Bread', price: 4.99, description: 'Toasted with garlic butter' },
    { name: 'Caesar Salad', price: 6.99, description: 'Romaine, croutons, parmesan' },
    { name: 'Mozzarella Sticks', price: 5.99, description: 'With marinara dipping sauce' },
  ],
  drinks: [
    { name: 'Soda', price: 2.49, description: 'Coke, Sprite, or Fanta' },
    { name: 'Sparkling Water', price: 2.99, description: 'San Pellegrino' },
    { name: 'Lemonade', price: 3.49, description: 'Fresh-squeezed' },
  ],
};

// Current order state
export let currentOrder = [];

// Find a menu item by name (case-insensitive fuzzy match)
function findMenuItem(itemName) {
  const lower = itemName.toLowerCase();
  const allItems = [...MENU.pizzas, ...MENU.sides, ...MENU.drinks];
  return allItems.find(item => item.name.toLowerCase().includes(lower))
    || allItems.find(item => lower.includes(item.name.toLowerCase()));
}

// Calculate order total
export function getOrderTotal() {
  return currentOrder.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

// --- Function Implementations ---

function getMenuItems() {
  // Return plain text so the TTS doesn't read markdown/JSON artifacts
  const lines = [];
  const categories = [
    { key: 'pizzas', label: 'Pizzas' },
    { key: 'sides', label: 'Sides' },
    { key: 'drinks', label: 'Drinks' },
  ];
  for (const { key, label } of categories) {
    lines.push(`${label}:`);
    for (const item of MENU[key]) {
      lines.push(`  ${item.name} - $${item.price.toFixed(2)}`);
    }
  }
  return lines.join('\n');
}

function addToOrder({ item, quantity = 1 }) {
  const menuItem = findMenuItem(item);
  if (!menuItem) {
    return `Sorry, I couldn't find "${item}" on the menu.`;
  }

  const existing = currentOrder.find(o => o.name === menuItem.name);
  if (existing) {
    existing.quantity += quantity;
  } else {
    currentOrder.push({ name: menuItem.name, price: menuItem.price, quantity });
  }

  const total = getOrderTotal();
  return `Added ${quantity}x ${menuItem.name} ($${menuItem.price.toFixed(2)} each) to the order. Current total: $${total.toFixed(2)}`;
}

function removeFromOrder({ item }) {
  // ============================================================
  // TODO: Workshop Exercise - Implement this function!
  //
  // Steps:
  // 1. Find the item in currentOrder (use findMenuItem to match the name)
  // 2. If found, remove it from the currentOrder array
  //    (Hint: use Array.findIndex + Array.splice)
  // 3. Return a confirmation string with the updated total
  // 4. If not found, return an error message
  //
  // Don't forget to trigger a UI update after modifying the order!
  // The app.js file listens for order changes via onOrderChange callback.
  // ============================================================

  return 'The removeFromOrder function is not yet implemented. This is a workshop exercise!';
}

// Function dispatch map - maps function names to handlers
// Uses Object.create(null) to avoid prototype key collisions
export const FUNCTION_HANDLERS = Object.assign(Object.create(null), {
  getMenuItems: () => getMenuItems(),
  addToOrder: (args) => addToOrder(args),
  removeFromOrder: (args) => removeFromOrder(args),
});

// Function definitions for the Deepgram Settings message
export const FUNCTION_DEFINITIONS = [
  {
    name: 'getMenuItems',
    description: 'Returns the full pizza menu with all available items, categories, descriptions, and prices. Call this when the customer asks what is available, wants to see the menu, or asks about prices.',
    parameters: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'addToOrder',
    description: 'Adds an item to the customer\'s order. Use the exact item name from the menu.',
    parameters: {
      type: 'object',
      properties: {
        item: {
          type: 'string',
          description: 'The menu item name to add (e.g. "Pepperoni", "Garlic Bread", "Soda")',
        },
        quantity: {
          type: 'number',
          description: 'How many to add. Defaults to 1 if not specified.',
        },
      },
      required: ['item'],
    },
  },
  {
    name: 'removeFromOrder',
    description: 'Removes an item from the customer\'s current order.',
    parameters: {
      type: 'object',
      properties: {
        item: {
          type: 'string',
          description: 'The menu item name to remove from the order',
        },
      },
      required: ['item'],
    },
  },
];
