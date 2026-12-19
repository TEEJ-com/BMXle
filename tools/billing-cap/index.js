// Hard spending cap for BMXle. Google budgets only send emails; this turns billing OFF for the
// project once the month's cost goes over the budget. The game then drops back to the free daily
// limits (saves pause for the rest of the day once they're used up) instead of costing more.
// To switch billing back on: Firebase console > Usage and billing > Modify plan > Blaze.
const functions = require("@google-cloud/functions-framework");
const { CloudBillingClient } = require("@google-cloud/billing");

const PROJECT = "projects/" + (process.env.CAP_PROJECT || "bmxel-f6895");
const billing = new CloudBillingClient();

// The budget sends a message every so often with the month's cost so far.
async function handle(data, client = billing) {
  const cost = Number(data.costAmount), budget = Number(data.budgetAmount);
  console.log(`cost so far ${cost} of budget ${budget}`);
  if (!(cost > budget)) return "under budget";
  const [info] = await client.getProjectBillingInfo({ name: PROJECT });
  if (!info.billingEnabled) return "billing already off";
  await client.updateProjectBillingInfo({ name: PROJECT, projectBillingInfo: { billingAccountName: "" } });
  console.log("over budget: billing turned off");
  return "billing turned off";
}

functions.cloudEvent("capBilling", async event => {
  const raw = event.data && event.data.message && event.data.message.data;
  if (!raw) return;
  return handle(JSON.parse(Buffer.from(raw, "base64").toString()));
});

module.exports = { handle };
