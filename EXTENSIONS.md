# Workshop Extension Ideas

After completing the base Pizza Palace voice agent, try these extensions to deepen your understanding of the Deepgram Voice Agent API.

---

## 1. Implement `removeFromOrder()` (Beginner, ~15 min)

The `removeFromOrder` function in `public/js/functions.js` is a skeleton. Complete it!

**What to do:**
1. Open `public/js/functions.js` and find the `removeFromOrder` function
2. Use the `findMenuItem()` helper to match the item name
3. Find the item in `currentOrder` using `Array.findIndex()`
4. Remove it with `Array.splice()`
5. Return a confirmation string with the updated total

**Test it:** Say "Add a pepperoni pizza" then "Remove the pepperoni" and check the order panel updates.

**Hint — solution outline:**
```javascript
function removeFromOrder({ item }) {
  const menuItem = findMenuItem(item);
  if (!menuItem) return `Sorry, I couldn't find "${item}" on the menu.`;

  const idx = currentOrder.findIndex(o => o.name === menuItem.name);
  if (idx === -1) return `${menuItem.name} is not in your order.`;

  currentOrder.splice(idx, 1);
  const total = getOrderTotal();
  return `Removed ${menuItem.name} from the order. Current total: $${total.toFixed(2)}`;
}
```

---

## 2. Voice Picker (Beginner/Intermediate, ~20 min)

Let users change the agent's voice mid-conversation using Deepgram's `UpdateSpeak` message.

**What to do:**
1. Add a `<select>` dropdown in `index.html` (next to the mic button or in the API bar):
```html
<select id="voiceSelect">
  <option value="aura-2-thalia-en">Thalia (Female)</option>
  <option value="aura-2-luna-en">Luna (Female)</option>
  <option value="aura-2-athena-en">Athena (Female)</option>
  <option value="aura-2-helena-en">Helena (Female)</option>
  <option value="aura-2-zeus-en">Zeus (Male)</option>
  <option value="aura-2-apollo-en">Apollo (Male)</option>
  <option value="aura-2-arcas-en">Arcas (Male)</option>
  <option value="aura-2-orion-en">Orion (Male)</option>
</select>
```
2. In `app.js`, import `updateSpeak` from `deepgram.js` and add an event listener:
```javascript
import { updateSpeak } from './deepgram.js';

document.getElementById('voiceSelect').addEventListener('change', (e) => {
  updateSpeak(e.target.value);
});
```
3. The `updateSpeak()` function is already implemented in `deepgram.js` — it sends the `UpdateSpeak` WebSocket message.

**Test it:** Connect, start a conversation, then switch voices. The agent's next response will use the new voice.

---

## 3. Order Summary Function (Intermediate, ~25 min)

Add a new `getOrderSummary()` function that the agent can call to give customers a detailed breakdown.

**What to do:**
1. In `functions.js`, add a new function:
```javascript
function getOrderSummary() {
  if (currentOrder.length === 0) {
    return 'The order is currently empty.';
  }
  const lines = currentOrder.map(item =>
    `${item.quantity}x ${item.name}: $${(item.price * item.quantity).toFixed(2)}`
  );
  const total = getOrderTotal();
  lines.push(`Total: $${total.toFixed(2)}`);
  return lines.join('\n');
}
```
2. Add it to `FUNCTION_HANDLERS`:
```javascript
getOrderSummary: () => getOrderSummary(),
```
3. Add the function definition to `FUNCTION_DEFINITIONS`:
```javascript
{
  name: 'getOrderSummary',
  description: 'Returns a detailed summary of the current order with itemized prices and total. Call this when the customer asks for their order summary, total, or wants to review what they have ordered.',
  parameters: { type: 'object', properties: {}, required: [] },
}
```

**Test it:** Add a few items, then ask "What's my order total?" or "Can you read back my order?"

---

## 4. Live Conversation Transcript (Intermediate, ~30 min)

Display a real-time chat transcript of the conversation.

**What to do:**
1. Add a new section in `index.html`:
```html
<section class="transcript-section">
  <h2>Conversation</h2>
  <div id="transcript" class="transcript"></div>
</section>
```
2. Add CSS for chat bubbles in `styles.css`:
```css
.transcript {
  max-height: 300px;
  overflow-y: auto;
  padding: 0.5rem;
}
.transcript-msg {
  padding: 0.5rem 0.75rem;
  margin: 0.4rem 0;
  border-radius: 12px;
  max-width: 80%;
  font-size: 0.9rem;
}
.transcript-msg.user {
  background: #dbeafe;
  margin-left: 0;
  margin-right: auto;
}
.transcript-msg.agent {
  background: #dcfce7;
  margin-left: auto;
  margin-right: 0;
}
```
3. In the `onDebug` callback in `app.js`, detect user/agent messages and add them to the transcript:
```javascript
onDebug: (tag, text) => {
  addDebugMessage(tag, text);
  if (tag === 'user' || tag === 'agent') {
    const el = document.createElement('div');
    el.className = `transcript-msg ${tag}`;
    el.textContent = text;
    document.getElementById('transcript').appendChild(el);
    el.scrollIntoView({ behavior: 'smooth' });
  }
},
```

---

## 5. Delivery or Pickup with Address (Intermediate, ~30 min)

Add a `setDeliveryDetails()` function so the customer can choose pickup or delivery and provide an address.

**What to do:**
1. Add order fulfillment state in `functions.js`:
```javascript
export let deliveryDetails = { method: null, address: null };

function setDeliveryDetails({ method, address }) {
  deliveryDetails.method = method; // "delivery" or "pickup"
  deliveryDetails.address = address || null;

  if (method === 'delivery' && !address) {
    return 'Got it, delivery! What is the delivery address?';
  }
  if (method === 'delivery') {
    return `Order will be delivered to ${address}.`;
  }
  return 'Got it, you will pick up your order at Pizza Palace, 123 Main Street.';
}
```
2. Add to `FUNCTION_HANDLERS`:
```javascript
setDeliveryDetails: (args) => setDeliveryDetails(args),
```
3. Add the function definition to `FUNCTION_DEFINITIONS`:
```javascript
{
  name: 'setDeliveryDetails',
  description: 'Sets whether the order is for delivery or pickup. If delivery, collects the address. Call when the customer mentions delivery, pickup, or provides an address.',
  parameters: {
    type: 'object',
    properties: {
      method: {
        type: 'string',
        description: 'Either "delivery" or "pickup"',
      },
      address: {
        type: 'string',
        description: 'The delivery address, if delivery was chosen',
      },
    },
    required: ['method'],
  },
}
```
4. Optionally show the delivery details in the order panel by updating `ui.js`.

**Test it:** Say "I'd like delivery to 42 Oak Avenue" or "I'll pick it up."

---

## 6. Order Status Tracker (Intermediate/Advanced, ~40 min)

Add a `checkOrderStatus()` function that simulates a time-based pizza preparation and delivery tracker. After the customer confirms their order, they can ask "Where's my pizza?" and get a status update.

**What to do:**
1. Add order tracking state in `functions.js`:
```javascript
let orderPlacedAt = null;

const STATUS_STAGES = [
  { minutes: 0,  status: 'Order received',           detail: 'Your order has been sent to the kitchen.' },
  { minutes: 2,  status: 'Preparing',                detail: 'The chef is preparing your pizza dough and toppings.' },
  { minutes: 5,  status: 'In the oven',              detail: 'Your pizza is baking in the oven.' },
  { minutes: 8,  status: 'Quality check',            detail: 'Your order is being boxed and checked.' },
  { minutes: 10, status: 'Out for delivery',          detail: 'A driver is on the way to you!' },
  { minutes: 15, status: 'Delivered',                 detail: 'Your order has been delivered. Enjoy!' },
];

function placeOrder() {
  if (currentOrder.length === 0) {
    return 'Your order is empty. Add some items first!';
  }
  orderPlacedAt = Date.now();
  const total = getOrderTotal();
  return `Order placed! ${currentOrder.length} item(s), total $${total.toFixed(2)}. Your order is being prepared. You can ask me for a status update anytime.`;
}

function checkOrderStatus() {
  if (!orderPlacedAt) {
    return 'No order has been placed yet. Would you like to place your order?';
  }
  const elapsed = (Date.now() - orderPlacedAt) / 60000; // minutes
  let current = STATUS_STAGES[0];
  for (const stage of STATUS_STAGES) {
    if (elapsed >= stage.minutes) current = stage;
  }
  const nextStage = STATUS_STAGES[STATUS_STAGES.indexOf(current) + 1];
  let response = `Status: ${current.status}. ${current.detail}`;
  if (nextStage) {
    const minsLeft = Math.max(1, Math.ceil(nextStage.minutes - elapsed));
    response += ` Next update in about ${minsLeft} minute${minsLeft > 1 ? 's' : ''}.`;
  }
  return response;
}
```
2. Add both to `FUNCTION_HANDLERS`:
```javascript
placeOrder: () => placeOrder(),
checkOrderStatus: () => checkOrderStatus(),
```
3. Add both function definitions to `FUNCTION_DEFINITIONS`:
```javascript
{
  name: 'placeOrder',
  description: 'Confirms and places the current order. Call when the customer says they are done ordering and want to finalize.',
  parameters: { type: 'object', properties: {}, required: [] },
},
{
  name: 'checkOrderStatus',
  description: 'Checks the current status of the placed order. Call when the customer asks where their order is, how long it will take, or wants a status update.',
  parameters: { type: 'object', properties: {}, required: [] },
}
```
4. **Bonus:** Add a visual progress bar in the order panel that updates when `checkOrderStatus` is called.

**Test it:** Build an order, say "That's everything, place my order." Wait a couple of minutes, then ask "Where's my pizza?" — the status will progress through the stages in real time.

---

## 7. Dynamic Upselling via Prompt Engineering (Advanced, ~30 min)

Use `UpdatePrompt` to dynamically change the agent's behavior based on what the customer has ordered.

**What to do:**
1. In the `onFunction` callback in `app.js`, check if a pizza was just added and inject an upselling prompt:
```javascript
import { updatePrompt } from './deepgram.js';

onFunction: (fnName, result) => {
  updateOrderUI(currentOrder, getOrderTotal());

  // Upsell after adding a pizza
  if (fnName === 'addToOrder' && !result.includes('not yet implemented')) {
    const hasSide = currentOrder.some(item =>
      MENU.sides.some(s => s.name === item.name)
    );
    const hasDrink = currentOrder.some(item =>
      MENU.drinks.some(d => d.name === item.name)
    );

    if (!hasSide) {
      updatePrompt('The customer just added a pizza. Naturally suggest a side dish that pairs well, like Garlic Bread or Caesar Salad. Be subtle and conversational, not pushy.');
    } else if (!hasDrink) {
      updatePrompt('The customer has pizza and sides. Casually ask if they would like a drink to go with their meal.');
    }
  }
},
```
2. Note: `UpdatePrompt` **appends** to the existing prompt (it doesn't replace it). Use it to layer on context-specific behavior.

**Test it:** Order a pizza. The agent should naturally suggest a side. Order a side, and it should suggest a drink.

---

## API Reference Quick Links

- [Voice Agent Settings](https://developers.deepgram.com/docs/configure-voice-agent)
- [Function Calling](https://developers.deepgram.com/docs/voice-agents-function-calling)
- [UpdateSpeak](https://developers.deepgram.com/docs/voice-agent-update-speak)
- [UpdatePrompt](https://developers.deepgram.com/docs/voice-agent-update-prompt)
- [UpdateThink](https://developers.deepgram.com/docs/voice-agent-update-think)
- [TTS Voice Models](https://developers.deepgram.com/docs/tts-models)
