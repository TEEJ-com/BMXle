#!/bin/bash
# Sets up BMXle's hard spending cap. Run once in Google Cloud Shell, from this folder:
#   bash setup.sh
# It: turns on the Google services it needs, makes a "budget-cap" message channel, connects your
# existing budget to it, and deploys a tiny function that turns billing off when the budget is passed.
set -e
PROJECT=bmxel-f6895
REGION=australia-southeast1
SA_NAME=billing-cap
SA="$SA_NAME@$PROJECT.iam.gserviceaccount.com"
gcloud config set project "$PROJECT" >/dev/null

BILLING=$(gcloud billing projects describe "$PROJECT" --format='value(billingAccountName)' | sed 's#billingAccounts/##')
if [ -z "$BILLING" ]; then echo "This project has no billing account linked (is it on Blaze?). Stopping."; exit 1; fi
echo "Billing account: $BILLING"

echo "1/5 Turning on the Google services the cap needs (takes a minute)..."
gcloud services enable cloudbilling.googleapis.com billingbudgets.googleapis.com pubsub.googleapis.com \
  cloudfunctions.googleapis.com cloudbuild.googleapis.com run.googleapis.com eventarc.googleapis.com \
  artifactregistry.googleapis.com logging.googleapis.com

echo "2/5 Making the budget-cap message channel..."
gcloud pubsub topics describe budget-cap >/dev/null 2>&1 || gcloud pubsub topics create budget-cap

echo "3/5 Making the account the cap runs as, and letting it turn billing off..."
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || gcloud iam service-accounts create "$SA_NAME" --display-name="Turns billing off when the budget is passed"
sleep 10
gcloud billing accounts add-iam-policy-binding "$BILLING" --member="serviceAccount:$SA" --role=roles/billing.admin >/dev/null
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role=roles/billing.projectManager --condition=None >/dev/null

echo "4/5 Connecting your budget to the cap..."
BUDGET=$(gcloud billing budgets list --billing-account="$BILLING" --format='value(name)' | head -1)
if [ -z "$BUDGET" ]; then echo "No budget found. Make one first: Billing > Budgets & alerts > Create budget (e.g. \$5). Then run this again."; exit 1; fi
echo "Budget: $BUDGET"
gcloud billing budgets update "$BUDGET" --notifications-rule-pubsub-topic="projects/$PROJECT/topics/budget-cap" \
  --credit-types-treatment=exclude-all-credits
echo "   (the budget now counts real usage, before the free credits, so the cap means \$5 of usage)"

echo "5/5 Deploying the cap (takes 2-3 minutes)..."
gcloud functions deploy cap-billing --gen2 --runtime=nodejs20 --region="$REGION" --source=. \
  --entry-point=capBilling --trigger-topic=budget-cap --service-account="$SA" --max-instances=1 --quiet

echo "Testing it with a pretend 'under budget' message (billing stays on)..."
gcloud pubsub topics publish budget-cap --message='{"costAmount":0,"budgetAmount":5}' >/dev/null
sleep 25
gcloud functions logs read cap-billing --gen2 --region="$REGION" --limit=5 2>/dev/null | grep -i "budget" || echo "(logs can take a minute to show; that's fine)"
echo
echo "DONE. The spending cap is on: if this month's cost passes your budget, billing turns off by itself."
