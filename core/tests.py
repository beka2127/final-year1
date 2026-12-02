from django.urls import reverse
from django.test import override_settings
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APITestCase
from unittest.mock import patch
from google.genai.errors import APIError

from .models import AuditLog, Branch, BranchReminder, LoanExposure, User


class AuditLogApiTests(APITestCase):
    def setUp(self):
        self.hr_manager = User.objects.create_user(
            username='audit-hr',
            password='TestPass123!',
            role=User.Role.HR_MANAGER,
        )

    def test_login_and_api_actions_are_logged_with_user_and_ip(self):
        login_response = self.client.post(
            reverse('token_obtain_pair'),
            {'username': 'audit-hr', 'password': 'TestPass123!'},
            format='json',
            REMOTE_ADDR='192.0.2.10',
        )

        self.assertEqual(login_response.status_code, 200)
        auth_header = {'HTTP_AUTHORIZATION': f"Bearer {login_response.data['access']}"}

        users_response = self.client.get(
            reverse('user-list'),
            **auth_header,
            REMOTE_ADDR='192.0.2.11',
        )
        self.assertEqual(users_response.status_code, 200)

        failed_create_response = self.client.post(
            reverse('branch-list'),
            {'name': '', 'code': 'BAD-01', 'location': 'Addis Ababa'},
            format='json',
            **auth_header,
            REMOTE_ADDR='192.0.2.12',
        )
        self.assertEqual(failed_create_response.status_code, 400)

        branch_response = self.client.post(
            reverse('branch-list'),
            {'name': 'Audit Branch', 'code': 'AUD-01', 'location': 'Addis Ababa'},
            format='json',
            **auth_header,
            REMOTE_ADDR='192.0.2.13',
        )
        self.assertEqual(branch_response.status_code, 201)
        branch_id = branch_response.data['id']

        update_response = self.client.patch(
            reverse('branch-detail', args=[branch_id]),
            {'location': 'Bole'},
            format='json',
            **auth_header,
            REMOTE_ADDR='192.0.2.14',
        )
        self.assertEqual(update_response.status_code, 200)

        delete_response = self.client.delete(
            reverse('branch-detail', args=[branch_id]),
            **auth_header,
            REMOTE_ADDR='192.0.2.15',
        )
        self.assertEqual(delete_response.status_code, 204)

        login_log = AuditLog.objects.get(action='LOGIN')
        self.assertEqual(login_log.user, self.hr_manager)
        self.assertEqual(login_log.username, 'audit-hr')
        self.assertEqual(login_log.ip_address, '192.0.2.10')
        self.assertEqual(login_log.status_code, 200)

        self.assertEqual(AuditLog.objects.filter(action='LOGIN').count(), 1)
        self.assertFalse(AuditLog.objects.filter(action='VIEW').exists())
        self.assertFalse(AuditLog.objects.filter(path='/api/users/').exists())
        self.assertTrue(AuditLog.objects.filter(action='CREATE', path='/api/branches/').exists())
        self.assertTrue(AuditLog.objects.filter(action='EDIT', path=f'/api/branches/{branch_id}/').exists())
        self.assertTrue(AuditLog.objects.filter(action='DELETE', path=f'/api/branches/{branch_id}/').exists())
        self.assertFalse(AuditLog.objects.filter(path='/api/branches/', status_code=400).exists())
        self.assertEqual(AuditLog.objects.count(), 4)

    def test_audit_log_endpoint_is_hr_manager_only(self):
        login_response = self.client.post(
            reverse('token_obtain_pair'),
            {'username': 'audit-hr', 'password': 'TestPass123!'},
            format='json',
        )
        auth_header = {'HTTP_AUTHORIZATION': f"Bearer {login_response.data['access']}"}

        response = self.client.get(reverse('audit-log-list'), **auth_header)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(any(log['action'] == 'LOGIN' for log in response.data))

        branch_officer = User.objects.create_user(
            username='audit-officer',
            password='TestPass123!',
            role=User.Role.BRANCH_OFFICER,
        )
        self.client.force_authenticate(branch_officer)
        response = self.client.get(reverse('audit-log-list'))
        self.assertEqual(response.status_code, 403)


class HRManagementApiTests(APITestCase):
    def setUp(self):
        self.hr_manager = User.objects.create_user(
            username='hr-manager',
            password='TestPass123!',
            role=User.Role.HR_MANAGER,
        )
        self.client.force_authenticate(self.hr_manager)

    def test_hr_manager_can_create_and_update_branch(self):
        response = self.client.post(
            reverse('branch-list'),
            {'name': 'Central Branch', 'code': 'CTR-01', 'location': 'Addis Ababa'},
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        branch = Branch.objects.get(code='CTR-01')
        self.assertEqual(response.data['id'], branch.id)

        response = self.client.patch(
            reverse('branch-detail', args=[branch.id]),
            {'location': 'Bole'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        branch.refresh_from_db()
        self.assertEqual(branch.location, 'Bole')

    def test_hr_manager_can_create_users_and_assign_roles(self):
        response = self.client.post(
            reverse('user-list'),
            {
                'username': 'branch-staff',
                'password': 'TestPass123!',
                'role': User.Role.BRANCH_OFFICER,
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        user_id = response.data['id']

        response = self.client.patch(
            reverse('user-detail', args=[user_id]),
            {'role': User.Role.HR_MANAGER},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['role'], User.Role.HR_MANAGER)

    def test_branch_officer_cannot_manage_branches(self):
        officer = User.objects.create_user(
            username='branch-officer',
            password='TestPass123!',
            role=User.Role.BRANCH_OFFICER,
        )
        self.client.force_authenticate(officer)

        response = self.client.post(
            reverse('branch-list'),
            {'name': 'Restricted Branch', 'code': 'RST-01', 'location': ''},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertFalse(Branch.objects.filter(code='RST-01').exists())


class LoanReminderApiTests(APITestCase):
    def setUp(self):
        self.branch = Branch.objects.create(name='North Branch', code='NTH-01')
        self.other_branch = Branch.objects.create(name='South Branch', code='STH-01')
        self.officer = User.objects.create_user(
            username='north-officer',
            password='TestPass123!',
            role=User.Role.BRANCH_OFFICER,
            branch=self.branch,
        )
        self.admin = User.objects.create_user(
            username='executive',
            password='TestPass123!',
            role=User.Role.SUPER_ADMIN,
        )

    def test_branch_staff_can_create_loan_and_api_calculates_overdue(self):
        self.client.force_authenticate(self.officer)
        loan_date = timezone.localdate() - timedelta(days=31)
        response = self.client.post(
            reverse('loan-exposure-list'),
            {
                'loan_date': loan_date.isoformat(),
                'outstanding_amount': '1250.00',
                'description': 'Loan batch A',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data['is_overdue'])
        self.assertEqual(response.data['days_outstanding'], 31)
        exposure = LoanExposure.objects.get()
        self.assertEqual(exposure.branch, self.branch)
        self.assertEqual(exposure.created_by, self.officer)

    def test_admin_can_broadcast_reminder_visible_only_to_target_branch(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse('branch-reminder-list'),
            {
                'branch': self.branch.id,
                'title': 'Overdue loan follow-up',
                'message': 'Please contact the borrowers and update balances.',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(BranchReminder.objects.count(), 1)

        self.client.force_authenticate(self.officer)
        response = self.client.get(reverse('branch-reminder-list'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['title'], 'Overdue loan follow-up')

        other_officer = User.objects.create_user(
            username='south-officer',
            password='TestPass123!',
            role=User.Role.BRANCH_OFFICER,
            branch=self.other_branch,
        )
        self.client.force_authenticate(other_officer)
        response = self.client.get(reverse('branch-reminder-list'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])

    def test_branch_staff_cannot_send_administrator_reminders(self):
        self.client.force_authenticate(self.officer)
        response = self.client.post(
            reverse('branch-reminder-list'),
            {
                'branch': self.branch.id,
                'title': 'Unauthorized',
                'message': 'Not allowed',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertFalse(BranchReminder.objects.exists())

    def test_admin_can_edit_and_delete_branch_reminders(self):
        self.client.force_authenticate(self.admin)
        reminder = BranchReminder.objects.create(
            branch=self.branch,
            title='Original reminder',
            message='Original message',
            created_by=self.admin,
        )

        response = self.client.patch(
            reverse('branch-reminder-detail', args=[reminder.id]),
            {'title': 'Updated reminder', 'message': 'Updated message'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        reminder.refresh_from_db()
        self.assertEqual(reminder.title, 'Updated reminder')
        self.assertEqual(reminder.message, 'Updated message')

        response = self.client.delete(reverse('branch-reminder-detail', args=[reminder.id]))

        self.assertEqual(response.status_code, 204)
        self.assertFalse(BranchReminder.objects.filter(pk=reminder.id).exists())


@override_settings(
    GEMINI_API_KEY='test-gemini-api-key',
    GEMINI_MODEL='gemini-3.5-flash-lite',
)
class AICopilotApiTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='ai-admin',
            password='TestPass123!',
            role=User.Role.SUPER_ADMIN,
        )
        self.client.force_authenticate(self.admin)

    @patch('core.views.genai.Client')
    def test_admin_request_sends_dashboard_data_to_gemini(self, client_factory):
        client_factory.return_value.models.generate_content.return_value.text = 'Savings are on track.'
        dashboard_data = [{'branchName': 'North', 'netSavings': 1234}]

        response = self.client.post(
            reverse('ask_ai_copilot'),
            {'prompt': 'Summarize performance', 'dashboardData': dashboard_data},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['reply'], 'Savings are on track.')
        generate_content = client_factory.return_value.models.generate_content
        self.assertEqual(generate_content.call_args.kwargs['contents'], 'Summarize performance')
        self.assertEqual(generate_content.call_args.kwargs['model'], 'gemini-3.5-flash-lite')
        self.assertIn('"netSavings":1234', generate_content.call_args.kwargs['config'].system_instruction)
        self.assertIn('"username":"ai-admin"', generate_content.call_args.kwargs['config'].system_instruction)
        self.assertEqual(generate_content.call_count, 1)

    @patch('core.views.genai.Client')
    def test_staff_directory_includes_only_username_role_and_branch_for_admin(self, client_factory):
        branch = Branch.objects.create(name='AI Directory Branch', code='AID-01')
        staff_user = User.objects.create_user(
            username='branch-staff-ai',
            password='TestPass123!',
            email='private@example.com',
            role=User.Role.BRANCH_OFFICER,
            branch=branch,
        )
        client_factory.return_value.models.generate_content.return_value.text = 'Staff is assigned.'

        response = self.client.post(
            reverse('ask_ai_copilot'),
            {'prompt': 'Which branch is branch-staff-ai in?', 'dashboardData': []},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        instruction = client_factory.return_value.models.generate_content.call_args.kwargs[
            'config'
        ].system_instruction
        self.assertIn('"username":"branch-staff-ai","role":"BRANCH_OFFICER","branch":"AI Directory Branch"', instruction)
        self.assertNotIn('private@example.com', instruction)
        self.assertNotIn(staff_user.password, instruction)

    @patch('core.views.genai.Client')
    def test_branch_officer_does_not_receive_staff_directory(self, client_factory):
        branch_officer = User.objects.create_user(
            username='ai-branch-officer',
            password='TestPass123!',
            role=User.Role.BRANCH_OFFICER,
        )
        User.objects.create_user(
            username='private-staff-account',
            password='TestPass123!',
            role=User.Role.BRANCH_OFFICER,
        )
        self.client.force_authenticate(branch_officer)
        client_factory.return_value.models.generate_content.return_value.text = 'I cannot see staff accounts.'

        response = self.client.post(
            reverse('ask_ai_copilot'),
            {'prompt': 'Which branch is private-staff-account in?', 'dashboardData': []},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        instruction = client_factory.return_value.models.generate_content.call_args.kwargs[
            'config'
        ].system_instruction
        self.assertIn('Authorized Staff Directory:\n[]', instruction)
        self.assertNotIn('private-staff-account', instruction)

    @patch('core.views.genai.Client')
    def test_not_found_configured_model_returns_clear_error_without_retrying(self, client_factory):
        generate_content = client_factory.return_value.models.generate_content
        generate_content.side_effect = APIError(404, {'error': {'message': 'model not found'}})

        response = self.client.post(
            reverse('ask_ai_copilot'),
            {'prompt': 'Summarize performance', 'dashboardData': []},
            format='json',
        )

        self.assertEqual(response.status_code, 502)
        self.assertIn('GEMINI_MODEL', response.data['error'])
        self.assertIn('gemini-3.5-flash-lite', response.data['error'])
        self.assertEqual(generate_content.call_count, 1)

    @patch('core.views.genai.Client')
    def test_missing_api_key_returns_configuration_error(self, client_factory):
        with self.settings(GEMINI_API_KEY=''):
            response = self.client.post(
                reverse('ask_ai_copilot'),
                {'prompt': 'Summarize performance', 'dashboardData': []},
                format='json',
            )

        self.assertEqual(response.status_code, 500)
        self.assertIn('GEMINI_API_KEY', response.data['error'])
        client_factory.assert_not_called()

    @patch('core.views.genai.Client')
    def test_unavailable_models_return_clear_service_unavailable_response(self, client_factory):
        client_factory.return_value.models.generate_content.side_effect = APIError(
            503,
            {'error': {'message': 'temporarily unavailable'}},
        )

        response = self.client.post(
            reverse('ask_ai_copilot'),
            {'prompt': 'Summarize performance', 'dashboardData': []},
            format='json',
        )

        self.assertEqual(response.status_code, 503)
        self.assertIn('temporarily unavailable', response.data['error'])
