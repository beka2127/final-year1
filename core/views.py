from rest_framework import viewsets, permissions, status, serializers
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from django.db.models import Sum
from django.contrib.auth import get_user_model
from django.conf import settings
import pandas as pd
import json
import logging
from google import genai
from google.genai.errors import APIError
from google.genai import types

from .models import DailyMetric, Branch, LoanExposure, BranchReminder, Suggestion, AuditLog
from .serializers import (
    UserSerializer, 
    BranchSerializer, 
    DailyMetricSerializer, 
    LoanExposureSerializer,
    BranchReminderSerializer,
    SuggestionSerializer, 
    AuditLogSerializer,
    UserAdminSerializer, 
    AdminResetPasswordSerializer,
    CustomTokenObtainPairSerializer
)
from .rule_engine import evaluate_branch_performance
from .permissions import IsHRManagerOrSuperAdmin

User = get_user_model()
logger = logging.getLogger(__name__)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def ask_ai_copilot(request):
    user_query = request.data.get('prompt', '')
    dashboard_data = request.data.get('dashboardData', [])

    if not user_query:
        return Response({'error': 'Prompt is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user_directory = []
        if request.user.role in (User.Role.HR_MANAGER, User.Role.SUPER_ADMIN):
            user_directory = [
                {
                    'username': username,
                    'role': role,
                    'branch': branch_name or None,
                }
                for username, role, branch_name in User.objects.order_by('username').values_list(
                    'username',
                    'role',
                    'branch__name',
                )
            ]

        system_instruction = (
            "You are an expert Business Intelligence AI assistant for Akufada Microfinance Institution S.C. "
            "Answer questions using only the live dashboard metrics and authorized staff directory provided below. "
            "For questions about staff or branch assignments, use the staff directory; do not guess or expose "
            "information that is not listed. "
            "Format monetary values in ETB and keep answers concise, analytical, and professional.\n\n"
            f"Authorized Staff Directory:\n{json.dumps(user_directory, separators=(',', ':'))}\n\n"
            f"Live Dashboard Data:\n{json.dumps(dashboard_data, separators=(',', ':'))}"
        )

        api_key = getattr(settings, 'GEMINI_API_KEY', None)
        if not api_key:
            return Response(
                {'error': 'GEMINI_API_KEY is not configured in the server environment.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        client = genai.Client(api_key=api_key)
        model_name = getattr(settings, 'GEMINI_MODEL', 'gemini-3.5-flash-lite')
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=user_query,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.2,
                    max_output_tokens=512,
                )
            )
        except APIError as err:
            if err.code == 404:
                logger.error('Configured AI Copilot model %s was not found.', model_name)
                return Response(
                    {
                        'error': (
                            f'The configured AI model "{model_name}" is unavailable. '
                            'Check GEMINI_MODEL; gemini-3.5-flash-lite is the current default.'
                        )
                    },
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            if err.code in (429, 500, 502, 503, 504):
                logger.warning('AI Copilot model %s returned HTTP %s.', model_name, err.code)
                return Response(
                    {'error': 'The AI service is temporarily unavailable. Please try again shortly.'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )
            raise

        if not response or not response.text:
            return Response(
                {'error': 'The AI model returned an empty response. Please try again.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response({'reply': response.text}, status=status.HTTP_200_OK)

    except Exception as e:
        logger.exception('AI Copilot request failed.')
        return Response(
            {'error': 'Could not process the AI request.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
# Custom Role Permissions
class IsBranchOfficer(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == User.Role.BRANCH_OFFICER

class IsHRManager(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == User.Role.HR_MANAGER

class IsSuperAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == User.Role.SUPER_ADMIN


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related('user').all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsHRManager]


class UserManagementViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-date_joined')
    serializer_class = UserAdminSerializer
    permission_classes = [IsHRManagerOrSuperAdmin]

    def get_serializer_class(self):
        if self.action == 'create':
            return UserSerializer
        return UserAdminSerializer

    @action(detail=True, methods=['post'], url_path='reset-password')
    def reset_password(self, request, pk=None):
        user = self.get_object()
        serializer = AdminResetPasswordSerializer(data=request.data)
        
        if serializer.is_valid():
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response({'detail': f'Password for {user.username} updated successfully.'}, status=status.HTTP_200_OK)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-date_joined')
    serializer_class = UserSerializer

    def get_permissions(self):
        if self.action in ['create', 'list', 'retrieve', 'update', 'partial_update', 'destroy']:
            return [(IsHRManager | IsSuperAdmin)()]
        return [permissions.IsAuthenticated()]


class BranchViewSet(viewsets.ModelViewSet):
    queryset = Branch.objects.all().order_by('name')
    serializer_class = BranchSerializer
    permission_classes = [IsHRManagerOrSuperAdmin]
    pagination_class = None

    def perform_destroy(self, instance):
        if instance.metrics.exists():
            raise serializers.ValidationError(
                {'detail': 'This branch has metric history and cannot be deleted.'}
            )
        if instance.suggestions.exists():
            raise serializers.ValidationError(
                {'detail': 'This branch has suggestions and cannot be deleted.'}
            )
        instance.delete()


class LoanExposureAccessPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.user.role == User.Role.SUPER_ADMIN:
            return request.method in permissions.SAFE_METHODS
        return request.user.role == User.Role.BRANCH_OFFICER and request.user.branch_id is not None

    def has_object_permission(self, request, view, obj):
        if request.user.role == User.Role.SUPER_ADMIN:
            return request.method in permissions.SAFE_METHODS
        return (
            request.user.role == User.Role.BRANCH_OFFICER
            and request.user.branch_id == obj.branch_id
        )


class LoanExposureViewSet(viewsets.ModelViewSet):
    serializer_class = LoanExposureSerializer
    permission_classes = [LoanExposureAccessPermission]

    def get_queryset(self):
        queryset = LoanExposure.objects.select_related('branch', 'created_by')
        user = self.request.user
        if user.role == User.Role.SUPER_ADMIN:
            return queryset
        if user.role == User.Role.BRANCH_OFFICER and user.branch_id:
            return queryset.filter(branch_id=user.branch_id)
        return queryset.none()

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != User.Role.BRANCH_OFFICER or not user.branch_id:
            raise PermissionDenied('Only branch staff with an assigned branch can submit loans.')
        serializer.save(branch=user.branch, created_by=user)


class BranchReminderPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        if user.role == User.Role.SUPER_ADMIN:
            return True
        return request.method in permissions.SAFE_METHODS and user.role in (
            User.Role.BRANCH_OFFICER,
            User.Role.HR_MANAGER,
        )

    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.role == User.Role.SUPER_ADMIN:
            return True
        return (
            request.method in permissions.SAFE_METHODS
            and user.role == User.Role.BRANCH_OFFICER
            and user.branch_id == obj.branch_id
        )


class BranchReminderViewSet(viewsets.ModelViewSet):
    serializer_class = BranchReminderSerializer
    permission_classes = [BranchReminderPermission]

    def get_queryset(self):
        queryset = BranchReminder.objects.select_related('branch', 'created_by').filter(is_active=True)
        user = self.request.user
        if user.role == User.Role.SUPER_ADMIN or user.role == User.Role.HR_MANAGER:
            return queryset
        if user.role == User.Role.BRANCH_OFFICER and user.branch_id:
            return queryset.filter(branch_id=user.branch_id)
        return queryset.none()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class DailyMetricViewSet(viewsets.ModelViewSet):
    queryset = DailyMetric.objects.all().order_by('-entry_date')
    serializer_class = DailyMetricSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user_branch = getattr(request.user, 'branch', None)
        branch = user_branch or serializer.validated_data.get('branch')

        if not branch and 'branch' in request.data:
            branch_id = request.data.get('branch')
            try:
                branch = Branch.objects.get(id=branch_id)
            except Branch.DoesNotExist:
                raise serializers.ValidationError({'branch': 'Specified branch does not exist.'})

        if not branch:
            raise serializers.ValidationError({
                'branch': 'Your user profile has no branch assigned. Please assign a branch to this user in Django Admin.'
            })

        entry_date = serializer.validated_data.get('entry_date')

        validated_data = serializer.validated_data.copy()
        validated_data.pop('branch', None)

        instance, created = DailyMetric.objects.update_or_create(
            branch=branch,
            entry_date=entry_date,
            defaults=validated_data
        )

        response_serializer = self.get_serializer(instance)
        status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(response_serializer.data, status=status_code)

    def perform_create(self, serializer):
        pass

    @action(
        detail=False, 
        methods=['post'], 
        url_path='upload-excel', 
        permission_classes=[AllowAny], 
        authentication_classes=[]
    )
    def upload_excel_metrics(self, request):
        if 'excel_file' not in request.FILES:
            return Response({'success': False, 'error': 'No file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)
        
        excel_file = request.FILES['excel_file']
        
        try:
            df = pd.read_excel(excel_file)
            df.columns = [str(c).strip() for c in df.columns]
            
            attr_col = None
            val_col = None
            for col in df.columns:
                col_lower = col.lower()
                if 'attribute' in col_lower or 'metric' in col_lower:
                    attr_col = col
                elif 'value' in col_lower:
                    val_col = col
            
            if not attr_col or not val_col:
                if len(df.columns) >= 2:
                    attr_col = df.columns[0]
                    val_col = df.columns[1]
                else:
                    return Response({'success': False, 'error': 'Excel file must contain Attribute and Value columns.'}, status=status.HTTP_400_BAD_REQUEST)

            mapping = {}
            for _, row in df.iterrows():
                attr_raw = row[attr_col]
                val_raw = row[val_col]
                if pd.notna(attr_raw):
                    mapping[str(attr_raw).strip()] = val_raw

            def get_val(key, default=0, is_date=False, is_str=False):
                if key in mapping:
                    val = mapping[key]
                    if pd.notna(val):
                        if is_date:
                            try:
                                return pd.to_datetime(val).strftime('%Y-%m-%d')
                            except Exception:
                                val_str = str(val).strip()
                                return val_str.split(' ')[0] if ' ' in val_str else val_str
                        if is_str:
                            val_str = str(val).strip()
                            return val_str.split(' ')[0] if ' ' in val_str else val_str
                        try:
                            f_val = float(val)
                            return f_val if '.' in str(val) or isinstance(val, float) else int(f_val)
                        except ValueError:
                            return default
                return '' if (is_str or is_date) else default

            extracted_data = {
                'date': get_val('Date', default='', is_date=True),
                'saving_plan': get_val('Saving Plan (ETB)', default=0),
                'net_saving': get_val('Net Saving (ETB)', default=0),
                'saver_plan_count': get_val('Saver Plan (Count)', default=0),
                'net_saver_count': get_val('Net Saver Count', default=0),
                'loan_disb_plan': get_val('Loan Disb. Plan (ETB)', default=0),
                'loan_disbursed': get_val('Loan Disbursed (ETB)', default=0),
                'loan_client_plan': get_val('Loan Client Plan', default=0),
                'loan_client_count': get_val('Loan Client Count', default=0),
            }
            
            return Response({'success': True, 'data': extracted_data}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'success': False, 'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'], permission_classes=[IsSuperAdmin])
    def executive_summary(self, request):
        year = request.query_params.get('year', '2026')
        
        qs = DailyMetric.objects.filter(entry_date__year=year)
        
        totals = qs.aggregate(
            total_savings=Sum('net_saving'),
            total_loans=Sum('loan_disbursed'),
            total_savers=Sum('net_saver_count'),
            total_borrowers=Sum('loan_client_count')
        )

        branches = Branch.objects.all()
        branch_summaries = []

        for b in branches:
            b_qs = qs.filter(branch=b)
            b_totals = b_qs.aggregate(
                net_saving=Sum('net_saving'),
                loan_disbursed=Sum('loan_disbursed'),
                active_savers=Sum('net_saver_count'),
                loan_clients=Sum('loan_client_count'),
                saving_plan=Sum('saving_plan'),
                loan_disb_plan=Sum('loan_disb_plan')
            )

            net_saving = b_totals['net_saving'] or 0
            loan_disbursed = b_totals['loan_disbursed'] or 0
            active_savers = b_totals['active_savers'] or 0
            loan_clients = b_totals['loan_clients'] or 0

            savings_target = b_totals['saving_plan'] or getattr(b, 'savings_target', 0) or 0
            loan_target = b_totals['loan_disb_plan'] or getattr(b, 'loan_target', 0) or 0

            savings_target_pct = round((net_saving / savings_target * 100), 1) if savings_target > 0 else 0
            loan_target_pct = round((loan_disbursed / loan_target * 100), 1) if loan_target > 0 else 0

            branch_summaries.append({
                "branch_id": b.id,
                "branch_name": b.name,
                "date": f"FY {year}",
                "net_saving": net_saving,
                "loan_disbursed": loan_disbursed,
                "active_savers": active_savers,
                "loan_clients": loan_clients,
                "savings_target_pct": savings_target_pct,
                "loan_target_pct": loan_target_pct,
            })

        return Response({
            "totals": {
                "total_net_savings": totals['total_savings'] or 0,
                "total_disbursed_loans": totals['total_loans'] or 0,
                "total_active_savers": totals['total_savers'] or 0,
                "total_loan_clients": totals['total_borrowers'] or 0,
            },
            "branch_summaries": branch_summaries
        })


class SuggestionViewSet(viewsets.ModelViewSet):
    queryset = Suggestion.objects.all()
    serializer_class = SuggestionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.BRANCH_OFFICER:
            return Suggestion.objects.filter(branch=user.branch)
        return Suggestion.objects.all()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user, source=Suggestion.SourceType.EXECUTIVE_MANUAL)