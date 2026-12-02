# core/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DailyMetricViewSet, 
    ask_ai_copilot, 
    # import your other views here...
)

router = DefaultRouter()
router.register(r'metrics', DailyMetricViewSet)
# ... your other viewset registrations

urlpatterns = [
    path('', include(router.urls)),
    # Add this exact line for the AI endpoint:
    path('ai/ask/', ask_ai_copilot, name='ask_ai_copilot'),
]