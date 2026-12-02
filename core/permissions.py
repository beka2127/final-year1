from rest_framework import permissions

class IsHRManagerOrSuperAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and 
            request.user.role in ['HR_MANAGER', 'SUPER_ADMIN']
        )