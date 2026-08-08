#!/bin/bash
cd /c/Users/david/Desktop/Silva/LotoPetsPlay

echo "=== Creating Milestones ==="

# MVP Payments
gh api repos/F1shing-Bugs/LotoPetsPlay/milestones \
  -f title="MVP+ Payments" \
  -f description="Complete payment integrations: Binance crypto backend, PagoMóvil backend, fix payment mocks" \
  -f due_on="2026-07-18T00:00:00Z" \
  --jq '"> Created: " + .title'

# Financial Operations
gh api repos/F1shing-Bugs/LotoPetsPlay/milestones \
  -f title="Financial Operations" \
  -f description="Withdrawals flow, balance transaction history, transaction notifications" \
  -f due_on="2026-08-15T00:00:00Z" \
  --jq '"> Created: " + .title'

# Admin Platform
gh api repos/F1shing-Bugs/LotoPetsPlay/milestones \
  -f title="Admin Platform" \
  -f description="Admin panel: user management, round monitoring, reports, support tools" \
  -f due_on="2026-09-15T00:00:00Z" \
  --jq '"> Created: " + .title'

# Tech Debt & Quality
gh api repos/F1shing-Bugs/LotoPetsPlay/milestones \
  -f title="Tech Debt & Quality" \
  -f description="Component tests, Supabase migration capture, RLS policies, code cleanup" \
  -f due_on="2026-10-01T00:00:00Z" \
  --jq '"> Created: " + .title'

# Platform Growth
gh api repos/F1shing-Bugs/LotoPetsPlay/milestones \
  -f title="Platform Growth" \
  -f description="Push notifications, referral system, promotions, bonuses" \
  --jq '"> Created: " + .title'

echo ""
echo "=== Verify ==="
gh api repos/F1shing-Bugs/LotoPetsPlay/milestones --jq '.[] | "\(.number)  \(.title)  (\(.open_issues)/\(.closed_issues))  \(.state)"'
