from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator
from django.utils import timezone

class Branch(models.Model):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=20, unique=True)
    location = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.code})"

class User(AbstractUser):
    class Role(models.TextChoices):
        BRANCH_OFFICER = 'BRANCH_OFFICER', 'Branch Officer'
        HR_MANAGER = 'HR_MANAGER', 'HR Manager'
        SUPER_ADMIN = 'SUPER_ADMIN', 'Super Admin / Executive'

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.BRANCH_OFFICER)
    branch = models.ForeignKey(Branch, on_delete=models.SET_NULL, null=True, blank=True, related_name='users')

    def __str__(self):
        return f"{self.username} - {self.role}"

class DailyMetric(models.Model):
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='metrics')
    entry_date = models.DateField()
    submitted_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    # Financial Savings Metrics (in ETB / Birr)
    saving_plan = models.DecimalField(max_length=12, decimal_places=2, max_digits=12, validators=[MinValueValidator(0)])
    net_saving = models.DecimalField(max_length=12, decimal_places=2, max_digits=12, validators=[MinValueValidator(0)])

    # Saver Accounts Count Metrics
    saver_plan = models.PositiveIntegerField()
    net_saver_count = models.PositiveIntegerField()

    # Loan Disbursement Metrics (in ETB / Birr)
    loan_disbursement_plan = models.DecimalField(max_length=12, decimal_places=2, max_digits=12, validators=[MinValueValidator(0)])
    loan_disbursed = models.DecimalField(max_length=12, decimal_places=2, max_digits=12, validators=[MinValueValidator(0)])

    # Loan Clients Count Metrics
    loan_client_plan = models.PositiveIntegerField()
    loan_client_count = models.PositiveIntegerField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Enforces unique submission per branch per day
        unique_together = ('branch', 'entry_date')
        ordering = ['-entry_date']

    # Auto-calculated Achievement Percentages
    @property
    def saving_achievement_pct(self):
        if self.saving_plan > 0:
            return round((self.net_saving / self.saving_plan) * 100, 2)
        return 0.0

    @property
    def saver_achievement_pct(self):
        if self.saver_plan > 0:
            return round((self.net_saver_count / self.saver_plan) * 100, 2)
        return 0.0

    @property
    def loan_disbursement_pct(self):
        if self.loan_disbursement_plan > 0:
            return round((self.loan_disbursed / self.loan_disbursement_plan) * 100, 2)
        return 0.0

    @property
    def loan_client_pct(self):
        if self.loan_client_plan > 0:
            return round((self.loan_client_count / self.loan_client_plan) * 100, 2)
        return 0.0


class LoanExposure(models.Model):
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='loan_exposures')
    loan_date = models.DateField()
    outstanding_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    description = models.CharField(max_length=200, blank=True)
    is_settled = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_loan_exposures',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['loan_date', 'id']

    @property
    def days_outstanding(self):
        return (timezone.localdate() - self.loan_date).days

    @property
    def is_overdue(self):
        return not self.is_settled and self.outstanding_amount > 0 and self.days_outstanding > 30

    def __str__(self):
        return f'{self.branch.name}: {self.outstanding_amount} outstanding since {self.loan_date}'


class BranchReminder(models.Model):
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='reminders')
    title = models.CharField(max_length=160)
    message = models.TextField()
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='branch_reminders',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.branch.name}: {self.title}'


class Suggestion(models.Model):
    class SourceType(models.TextChoices):
        AI_RULE_ENGINE = 'AI_RULE_ENGINE', 'AI Rule Engine'
        EXECUTIVE_MANUAL = 'EXECUTIVE_MANUAL', 'Executive Manual Note'

    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='suggestions')
    source = models.CharField(max_length=20, choices=SourceType.choices, default=SourceType.AI_RULE_ENGINE)
    title = models.CharField(max_length=200)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return f"[{self.source}] {self.branch.name} - {self.title}"


class AuditLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    username = models.CharField(max_length=150, blank=True)
    action = models.CharField(max_length=255)
    method = models.CharField(max_length=10, blank=True)
    path = models.CharField(max_length=512, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    status_code = models.PositiveSmallIntegerField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.timestamp} | {self.username or 'Unknown user'} | {self.action}"