from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.utils import timezone
from .models import User, Branch, DailyMetric, LoanExposure, BranchReminder, Suggestion, AuditLog

User = get_user_model()


class UserAdminSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source='branch.name', read_only=True, allow_null=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'branch', 'branch_name', 'is_active']


class AdminResetPasswordSerializer(serializers.Serializer):
    new_password = serializers.CharField(write_only=True, min_length=6)


# Custom Token Serializer to attach 'role' and 'branch' to the JWT payload
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Add custom claims
        token['role'] = user.role
        token['username'] = user.username
        if user.branch:
            token['branch'] = user.branch.id

        return token


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = '__all__'


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'branch', 'password', 'is_active']
        extra_kwargs = {
            'branch': {'required': False, 'allow_null': True}
        }

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            role=validated_data.get('role', User.Role.BRANCH_OFFICER),
            branch=validated_data.get('branch', None)
        )
        return user


class DailyMetricSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    
    # 1. Custom Computed Fields for the Executive Dashboard (Fixes 0% issue)
    savings_target_pct = serializers.SerializerMethodField()
    loan_target_pct = serializers.SerializerMethodField()
    active_savers = serializers.IntegerField(source='net_saver_count', read_only=True)
    loan_clients = serializers.IntegerField(source='loan_client_count', read_only=True)

    # 2. Make mapped fields optional on validation so DRF doesn't reject POST requests
    date = serializers.DateField(source='entry_date', required=False)
    saver_plan_count = serializers.IntegerField(source='saver_plan', required=False)
    loan_disbursement = serializers.DecimalField(
        source='loan_disbursed', 
        max_digits=15, 
        decimal_places=2, 
        required=False
    )
    entry_date = serializers.DateField(required=False)
    saver_plan = serializers.IntegerField(required=False)
    loan_disbursed = serializers.DecimalField(max_digits=15, decimal_places=2, required=False)

    class Meta:
        model = DailyMetric
        fields = [
            'id', 
            'branch', 
            'branch_name', 
            'date',
            'entry_date',
            'saving_plan', 
            'net_saving',
            'saver_plan_count', 
            'saver_plan',
            'net_saver_count',
            'active_savers',
            'loan_disbursement_plan', 
            'loan_disbursement',
            'loan_disbursed',
            'loan_client_plan', 
            'loan_client_count',
            'loan_clients',
            'savings_target_pct',
            'loan_target_pct',
            'submitted_by', 
            'created_at'
        ]
        read_only_fields = ['branch', 'submitted_by']

    # 3. Transparently translate React's frontend keys to Django's model keys on POST
    def to_internal_value(self, data):
        data = data.copy() if hasattr(data, 'copy') else dict(data)
        
        if 'date' in data and 'entry_date' not in data:
            data['entry_date'] = data.pop('date')
        if 'saver_plan_count' in data and 'saver_plan' not in data:
            data['saver_plan'] = data.pop('saver_plan_count')
        if 'loan_disbursement' in data and 'loan_disbursed' not in data:
            data['loan_disbursed'] = data.pop('loan_disbursement')
            
        return super().to_internal_value(data)

    def get_savings_target_pct(self, obj):
        target = getattr(obj.branch, 'savings_target', 0)
        if target and target > 0:
            return round((obj.net_saving / target) * 100, 1)
        if obj.saving_plan and obj.saving_plan > 0:
            return round((obj.net_saving / obj.saving_plan) * 100, 1)
        return 0

    def get_loan_target_pct(self, obj):
        target = getattr(obj.branch, 'loan_target', 0)
        if target and target > 0:
            return round((obj.loan_disbursed / target) * 100, 1)
        if obj.loan_disbursement_plan and obj.loan_disbursement_plan > 0:
            return round((obj.loan_disbursed / obj.loan_disbursement_plan) * 100, 1)
        return 0


class LoanExposureSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    days_outstanding = serializers.IntegerField(read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True, allow_null=True)

    class Meta:
        model = LoanExposure
        fields = [
            'id', 'branch', 'branch_name', 'loan_date', 'outstanding_amount',
            'description', 'is_settled', 'days_outstanding', 'is_overdue', 'created_by',
            'created_by_name', 'created_at', 'updated_at',
        ]
        read_only_fields = ['branch', 'created_by', 'created_at', 'updated_at']

    def validate_loan_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError('Loan date cannot be in the future.')
        return value


class BranchReminderSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True, allow_null=True)

    class Meta:
        model = BranchReminder
        fields = [
            'id', 'branch', 'branch_name', 'title', 'message',
            'created_by', 'created_by_name', 'created_at', 'is_active',
        ]
        read_only_fields = ['created_by', 'created_at']


class SuggestionSerializer(serializers.ModelSerializer):
    branch_name = serializers.ReadOnlyField(source='branch.name')

    class Meta:
        model = Suggestion
        fields = '__all__'
        read_only_fields = ('created_by', 'source')


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = [
            'id', 'username', 'user', 'action', 'method', 'path',
            'ip_address', 'status_code', 'timestamp',
        ]
        read_only_fields = fields