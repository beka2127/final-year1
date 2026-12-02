from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

# All viewsets are imported cleanly from core.views
from core.views import (
    UserManagementViewSet,
    BranchViewSet,
    DailyMetricViewSet,
    LoanExposureViewSet,
    BranchReminderViewSet,
    SuggestionViewSet,
    AuditLogViewSet,
    CustomTokenObtainPairView
)

# Initialize a single DefaultRouter
router = DefaultRouter()
router.register(r'users', UserManagementViewSet, basename='user')
router.register(r'branches', BranchViewSet, basename='branch')
router.register(r'metrics', DailyMetricViewSet, basename='metric')
router.register(r'loan-exposures', LoanExposureViewSet, basename='loan-exposure')
router.register(r'branch-reminders', BranchReminderViewSet, basename='branch-reminder')
router.register(r'suggestions', SuggestionViewSet, basename='suggestion')
router.register(r'audit-logs', AuditLogViewSet, basename='audit-log')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/', include('core.urls')),
    path('api/token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]