from .models import Suggestion, DailyMetric

def evaluate_branch_performance(branch):
    """
    Evaluates branch metrics using deterministic IF-THEN rules 
    and generates automated AI suggestions.
    """
    recent_metrics = DailyMetric.objects.filter(branch=branch).order_by('-entry_date')[:7]
    
    if not recent_metrics.exists():
        return

    # Aggregate recent performance averages
    total_saving_plan = sum(m.saving_plan for m in recent_metrics)
    total_net_saving = sum(m.net_saving for m in recent_metrics)
    
    total_loan_plan = sum(m.loan_disbursement_plan for m in recent_metrics)
    total_loan_disbursed = sum(m.loan_disbursed for m in recent_metrics)

    total_client_plan = sum(m.loan_client_plan for m in recent_metrics)
    total_client_count = sum(m.loan_client_count for m in recent_metrics)

    saving_pct = (total_net_saving / total_saving_plan * 100) if total_saving_plan > 0 else 0
    loan_pct = (total_loan_disbursed / total_loan_plan * 100) if total_loan_plan > 0 else 0
    client_pct = (total_client_count / total_client_plan * 100) if total_client_plan > 0 else 0

    # Rule 1: High Performance Evaluation
    if saving_pct >= 100 and loan_pct >= 95:
        Suggestion.objects.get_or_create(
            branch=branch,
            source=Suggestion.SourceType.AI_RULE_ENGINE,
            title="Model Branch Performance",
            defaults={"content": f"Branch is performing exceptionally well with {saving_pct:.1f}% savings and {loan_pct:.1f}% loan fulfillment rate over the past period."}
        )

    # Rule 2: Budget Expansion Allocation
    if client_pct >= 110 and saving_pct >= 100 and loan_pct >= 98:
        Suggestion.objects.get_or_create(
            branch=branch,
            source=Suggestion.SourceType.AI_RULE_ENGINE,
            title="Recommend Budget Increase",
            defaults={"content": f"Branch shows strong loan demand ({client_pct:.1f}% client count target achieved). Consider increasing loan capital allocation for next budget cycle."}
        )

    # Rule 3: Low Performance Alert
    if saving_pct < 60 or loan_pct < 50:
        Suggestion.objects.get_or_create(
            branch=branch,
            source=Suggestion.SourceType.AI_RULE_ENGINE,
            title="Operational Performance Warning",
            defaults={"content": f"Underperformance detected: Savings achievement is at {saving_pct:.1f}% and loan disbursement is at {loan_pct:.1f}%. Immediate operational audit recommended."}
        )