// Local check of the cap logic with a pretend billing client (no Google account needed).
const { handle } = require("./index.js");
const fake = on => { const calls = []; return { calls, getProjectBillingInfo: async () => [{ billingEnabled: on }], updateProjectBillingInfo: async r => { calls.push(r); } }; };
(async () => {
  let f = fake(true); console.log("under:", await handle({ costAmount: 1.2, budgetAmount: 5 }, f), f.calls.length);
  f = fake(true); console.log("over:", await handle({ costAmount: 5.01, budgetAmount: 5 }, f), JSON.stringify(f.calls));
  f = fake(false); console.log("over, already off:", await handle({ costAmount: 9, budgetAmount: 5 }, f), f.calls.length);
})();
