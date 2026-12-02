import json

from django.contrib.auth import get_user_model
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.tokens import AccessToken

from .models import AuditLog


class AuditLogMiddleware:
    login_path = '/api/token/'

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path_info.startswith('/api/'):
            self.record_request(request, response)
        return response

    def record_request(self, request, response):
        is_login = request.path_info == self.login_path and request.method == 'POST'
        if is_login:
            if response.status_code >= 400:
                return
            token_data = json.loads(response.content)
            access_token = AccessToken(token_data['access'])
            user_id = access_token.get('user_id')
            user = get_user_model().objects.filter(pk=user_id).first()
            if user:
                self.create_log(request, response, user, 'LOGIN')
            return

        if (
            request.path_info == '/api/token/refresh/'
            or request.method in ('GET', 'HEAD', 'OPTIONS')
            or response.status_code >= 400
        ):
            return

        user = self.get_authenticated_user(request)
        action = self.get_action(request)
        if user and action:
            self.create_log(request, response, user, action)

    @staticmethod
    def create_log(request, response, user, action):
        AuditLog.objects.create(
            user=user,
            username=user.get_username()[:150],
            action=action,
            method=request.method,
            path=request.path_info[:512],
            ip_address=request.META.get('REMOTE_ADDR') or None,
            status_code=response.status_code,
        )

    @staticmethod
    def get_authenticated_user(request):
        user = getattr(request, 'user', None)
        if user and user.is_authenticated:
            return user

        try:
            authentication = JWTAuthentication().authenticate(request)
        except AuthenticationFailed:
            return None
        return authentication[0] if authentication else None

    @staticmethod
    def get_action(request):
        method = request.method.upper()
        path = request.path_info.rstrip('/')

        if path == '/api/ai/ask':
            return None
        if path.endswith('/reset-password'):
            return 'EDIT'
        if method == 'POST':
            return 'CREATE'
        if method in ('PUT', 'PATCH'):
            return 'EDIT'
        if method == 'DELETE':
            return 'DELETE'
        return None
