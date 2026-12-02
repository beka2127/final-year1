// src/utils/insightsEngine.js

export function calculateMetricsAndInsights(metric) {
  // 1. Calculate Achievement Percentages
  const savingPlan = parseFloat(metric.saving_plan) || 0;
  const netSaving = parseFloat(metric.net_saving) || 0;
  const loanPlan = parseFloat(metric.loan_disbursement_plan) || 0;
  // Use loan_disbursement or fallback to loan_disbursed depending on API response
  const loanDisbursed = parseFloat(metric.loan_disbursement || metric.loan_disbursed) || 0;

  const savingsPct = savingPlan > 0 ? ((netSaving / savingPlan) * 100).toFixed(1) : '0.0';
  const loanPct = loanPlan > 0 ? ((loanDisbursed / loanPlan) * 100).toFixed(1) : '0.0';

  // 2. Rule-Based Insights Engine
  const insights = [];

  // --- SAVINGS RULES ---
  if (savingsPct >= 115) {
    insights.push({
      type: 'SUCCESS',
      badge: 'HIGH PERFORMS',
      message: `Savings achievement is at ${savingsPct}%. Recommend increasing next month's Saving Plan budget by 15% (Target: ETB ${(savingPlan * 1.15).toLocaleString()}).`,
    });
  } else if (savingsPct < 80 && savingPlan > 0) {
    insights.push({
      type: 'WARNING',
      badge: 'UNDERPERFORMING',
      message: `Savings achieved only ${savingsPct}% of target. Recommend lowering target budget by 10% (Target: ETB ${(savingPlan * 0.9).toLocaleString()}) or investigating deposit bottlenecks.`,
    });
  }

  // --- LOAN RULES ---
  if (loanPct >= 110) {
    insights.push({
      type: 'SUCCESS',
      badge: 'HIGH DEMAND',
      message: `Loan disbursement reached ${loanPct}%. Strong credit demand—recommend expanding Loan Budget by 10% (Target: ETB ${(loanPlan * 1.10).toLocaleString()}).`,
    });
  } else if (loanPct < 75 && loanPlan > 0) {
    insights.push({
      type: 'ALERT',
      badge: 'LOW DISBURSEMENT',
      message: `Loan disbursement is low at ${loanPct}%. Consider reducing loan allocation by 15% (Target: ETB ${(loanPlan * 0.85).toLocaleString()}) to reallocate capital.`,
    });
  }

  // --- BALANCED / DEFAULT ---
  if (insights.length === 0) {
    insights.push({
      type: 'INFO',
      badge: 'ON TRACK',
      message: `Both Savings (${savingsPct}%) and Loans (${loanPct}%) are operating within normal thresholds (80%-110%). Maintain current plan budgets.`,
    });
  }

  return {
    savingsPct,
    loanPct,
    insights,
  };
}