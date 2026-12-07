import logging
from hashlib import sha256
from urllib.parse import urlencode, urlsplit

from authlib.integrations.django_client import OAuth
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.shortcuts import redirect
from django.middleware.csrf import get_token
from django.urls import reverse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from .models import FarmData, SocialAccount
from .serializers import (
    FarmDataSerializer,
    LoginSerializer,
    LogoutSerializer,
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegistrationSerializer,
)
User = get_user_model()
logger = logging.getLogger('farmdata.security')

OAUTH_PROVIDERS = {
    'google': {
        'client_id_setting': 'GOOGLE_OAUTH_CLIENT_ID',
        'client_secret_setting': 'GOOGLE_OAUTH_CLIENT_SECRET',
        'metadata_url': 'https://accounts.google.com/.well-known/openid-configuration',
    },
    'microsoft': {
        'client_id_setting': 'MICROSOFT_OAUTH_CLIENT_ID',
        'client_secret_setting': 'MICROSOFT_OAUTH_CLIENT_SECRET',
        'tenant_setting': 'MICROSOFT_OAUTH_TENANT_ID',
    },
}


def oauth_provider_enabled(provider):
    config = OAUTH_PROVIDERS.get(provider)
    if not config:
        return False
    has_credentials = bool(
        getattr(settings, config['client_id_setting'], '')
        and getattr(settings, config['client_secret_setting'], '')
    )
    return has_credentials and (provider != 'microsoft' or bool(getattr(settings, config['tenant_setting'], '')))


def oauth_metadata_url(provider):
    if provider == 'microsoft':
        tenant = getattr(settings, OAUTH_PROVIDERS[provider]['tenant_setting'])
        return f'https://login.microsoftonline.com/{tenant}/v2.0/.well-known/openid-configuration'
    return OAUTH_PROVIDERS[provider]['metadata_url']


def get_oauth_client(provider):
    config = OAUTH_PROVIDERS[provider]
    oauth = OAuth()
    oauth.register(
        name=provider,
        client_id=getattr(settings, config['client_id_setting']),
        client_secret=getattr(settings, config['client_secret_setting']),
        server_metadata_url=oauth_metadata_url(provider),
        client_kwargs={'scope': 'openid email profile'},
    )
    return oauth.create_client(provider)


def allowed_frontend_origin(value):
    try:
        parsed = urlsplit(value)
    except ValueError:
        return None
    if parsed.scheme not in {'http', 'https'} or not parsed.netloc or parsed.path not in {'', '/'} or parsed.query or parsed.fragment:
        return None
    origin = f'{parsed.scheme}://{parsed.netloc}'
    allowed = set(settings.CORS_ALLOWED_ORIGINS)
    configured_frontend = urlsplit(settings.FRONTEND_URL)
    if configured_frontend.scheme and configured_frontend.netloc:
        allowed.add(f'{configured_frontend.scheme}://{configured_frontend.netloc}')
    return origin if origin in allowed else None


def oauth_error_redirect(request, message):
    origin = request.session.pop('oauth_frontend_origin', settings.FRONTEND_URL)
    return redirect(f'{origin.rstrip("/")}/auth/callback?{urlencode({"error": message})}')


def user_from_oauth(provider, claims):
    subject = claims.get('sub')
    email = claims.get('email') or (claims.get('preferred_username') if provider == 'microsoft' else None)
    if not isinstance(subject, str) or not subject or not isinstance(email, str):
        raise ValueError('The identity provider did not return an account email.')
    email = email.strip().lower()
    try:
        validate_email(email)
    except DjangoValidationError as cause:
        raise ValueError('The identity provider returned an invalid email address.') from cause
    if provider == 'google' and claims.get('email_verified') is not True:
        raise ValueError('Verify your Google email address and try again.')

    with transaction.atomic():
        social_account = SocialAccount.objects.filter(provider=provider, subject=subject).select_related('user').first()
        if social_account:
            social_account.email = email
            social_account.save(update_fields=['email'])
            return social_account.user

        existing_user = User.objects.filter(email__iexact=email).first()
        if existing_user:
            if claims.get('email_verified') is not True:
                raise ValueError('An account already uses this email. Sign in with email and password first.')
            user = existing_user
        else:
            display_name = claims.get('name', '')
            name_parts = display_name.split(maxsplit=1) if isinstance(display_name, str) else []
            user = User(
                username=f'oauth-{provider}-{sha256(subject.encode()).hexdigest()[:40]}',
                email=email,
                first_name=name_parts[0] if name_parts else '',
                last_name=name_parts[1] if len(name_parts) > 1 else '',
            )
            user.set_unusable_password()
            user.save()

        SocialAccount.objects.create(user=user, provider=provider, subject=subject, email=email)
        return user


@method_decorator(csrf_protect, name='dispatch')
class CsrfProtectedAPIView(APIView):
    pass


def set_auth_cookies(response, access_token, refresh_token=None):
    cookie_options = {
        'httponly': True,
        'secure': settings.JWT_COOKIE_SECURE,
        'samesite': settings.JWT_COOKIE_SAMESITE,
        'path': settings.JWT_COOKIE_PATH,
    }
    response.set_cookie(
        settings.JWT_ACCESS_COOKIE,
        access_token,
        max_age=int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds()),
        **cookie_options,
    )
    if refresh_token:
        response.set_cookie(
            settings.JWT_REFRESH_COOKIE,
            refresh_token,
            max_age=int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds()),
            **cookie_options,
        )


def clear_auth_cookies(response):
    for cookie_name in (settings.JWT_ACCESS_COOKIE, settings.JWT_REFRESH_COOKIE):
        response.delete_cookie(
            cookie_name,
            path=settings.JWT_COOKIE_PATH,
            samesite=settings.JWT_COOKIE_SAMESITE,
        )


def token_response(user, http_status=status.HTTP_200_OK):
    refresh = RefreshToken.for_user(user)
    response = Response({'user': {'id': user.id, 'email': user.email}}, status=http_status)
    set_auth_cookies(response, str(refresh.access_token), str(refresh))
    return response


class CsrfTokenView(CsrfProtectedAPIView):
    permission_classes = [permissions.AllowAny]

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({'csrfToken': get_token(request._request)})


class OAuthProvidersView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            provider: oauth_provider_enabled(provider)
            for provider in OAUTH_PROVIDERS
        })


class OAuthStartView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_oauth'

    def get(self, request, provider):
        if provider not in OAUTH_PROVIDERS:
            return Response({'detail': 'This sign-in provider is not supported.'}, status=status.HTTP_404_NOT_FOUND)
        if not oauth_provider_enabled(provider):
            return Response({'detail': f'{provider.title()} sign-in is not configured.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        origin = allowed_frontend_origin(request.query_params.get('return_to', ''))
        if not origin:
            return Response({'detail': 'The frontend origin is not allowed.'}, status=status.HTTP_400_BAD_REQUEST)
        request.session['oauth_frontend_origin'] = origin
        try:
            callback_url = request.build_absolute_uri(reverse('oauth_callback', kwargs={'provider': provider}))
            return get_oauth_client(provider).authorize_redirect(request, callback_url)
        except Exception:
            logger.exception('Could not start OAuth provider=%s', provider)
            return Response({'detail': 'Could not start provider sign-in.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class OAuthCallbackView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, provider):
        if provider not in OAUTH_PROVIDERS:
            return Response({'detail': 'This sign-in provider is not supported.'}, status=status.HTTP_404_NOT_FOUND)
        if request.query_params.get('error'):
            return oauth_error_redirect(request, 'Provider sign-in was cancelled or failed.')
        if not oauth_provider_enabled(provider):
            return oauth_error_redirect(request, 'This sign-in provider is not configured.')
        origin = request.session.get('oauth_frontend_origin')
        if not origin or not allowed_frontend_origin(origin):
            return oauth_error_redirect(request, 'Your sign-in session expired. Please try again.')
        try:
            token = get_oauth_client(provider).authorize_access_token(request)
            claims = token.get('userinfo')
            if not claims:
                claims = get_oauth_client(provider).userinfo(token=token)
            user = user_from_oauth(provider, claims)
        except ValueError as cause:
            logger.warning('OAuth identity rejected provider=%s reason=%s', provider, cause)
            return oauth_error_redirect(request, str(cause))
        except IntegrityError:
            logger.warning('OAuth account is already linked provider=%s', provider)
            return oauth_error_redirect(request, 'This provider is already linked to another account. Sign in with email and password.')
        except Exception:
            logger.exception('OAuth callback failed provider=%s', provider)
            return oauth_error_redirect(request, 'Could not complete provider sign-in. Please try again.')

        frontend_origin = request.session.pop('oauth_frontend_origin')
        response = redirect(f'{frontend_origin.rstrip("/")}/auth/callback')
        refresh = RefreshToken.for_user(user)
        set_auth_cookies(response, str(refresh.access_token), str(refresh))
        return response


class RegisterView(CsrfProtectedAPIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_register'

    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                user = serializer.save()
        except IntegrityError:
            return Response({'email': ['An account with this email already exists.']}, status=status.HTTP_400_BAD_REQUEST)
        send_mail(
            'Welcome to GrazingTrack',
            'Welcome to GrazingTrack. Your farm account is ready, and your farm records will sync whenever you are connected.',
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=True,
        )
        return token_response(user, status.HTTP_201_CREATED)


class PasswordResetRequestView(CsrfProtectedAPIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_reset'

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=serializer.validated_data['email']).first()
        if user:
            query = urlencode({
                'uid': urlsafe_base64_encode(force_bytes(user.pk)),
                'token': default_token_generator.make_token(user),
            })
            reset_url = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?{query}"
            send_mail(
                'Reset your GrazingTrack password',
                f'Use this link to reset your GrazingTrack password:\n\n{reset_url}\n\nIf you did not request this, you can ignore this email.',
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )
        return Response({'detail': 'If an account exists for that email, a password reset link has been sent.'})


class PasswordResetConfirmView(CsrfProtectedAPIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_reset'

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        user.set_password(serializer.validated_data['password'])
        user.save(update_fields=['password'])
        for token in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=token)
        response = Response({'detail': 'Your password has been reset. Sign in with your new password.'})
        clear_auth_cookies(response)
        return response


class LoginView(CsrfProtectedAPIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_login'

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        try:
            serializer.is_valid(raise_exception=True)
        except ValidationError:
            logger.warning('Authentication failed remote_addr=%s', request.META.get('REMOTE_ADDR', 'unknown'))
            raise
        return token_response(serializer.validated_data['user'])


class CurrentUserView(CsrfProtectedAPIView):
    def get(self, request):
        return Response({
            'id': request.user.id,
            'email': request.user.email,
            'date_joined': request.user.date_joined,
        })


class PasswordChangeView(CsrfProtectedAPIView):
    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])

        current_refresh = serializer.validated_data['refresh']
        for token in OutstandingToken.objects.filter(user=request.user).exclude(token=current_refresh):
            BlacklistedToken.objects.get_or_create(token=token)
        return Response({'detail': 'Password updated.'})


class LogoutView(CsrfProtectedAPIView):
    def post(self, request):
        serializer = LogoutSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        try:
            RefreshToken(serializer.validated_data['refresh']).blacklist()
        except TokenError:
            return Response({'detail': 'Refresh token is invalid or expired.'}, status=status.HTTP_400_BAD_REQUEST)
        response = Response({'detail': 'Signed out.'})
        clear_auth_cookies(response)
        return response


class TokenCookieRefreshView(CsrfProtectedAPIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_refresh'

    def post(self, request):
        refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE)
        serializer = TokenRefreshSerializer(data={'refresh': refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as cause:
            raise AuthenticationFailed('Refresh token is invalid or expired.') from cause
        response = Response({'detail': 'Session refreshed.'})
        set_auth_cookies(
            response,
            serializer.validated_data['access'],
            serializer.validated_data.get('refresh'),
        )
        return response


class FarmDataView(CsrfProtectedAPIView):
    throttle_scope = 'farm_data'

    def get(self, request):
        data = FarmData.objects.filter(user=request.user).first()
        if data is None:
            return Response({
                'fields': [],
                'events': [],
                'groups': [],
                'milk_records': [],
                'farm': None,
                'updated_at': None,
            })
        return Response(FarmDataSerializer(data).data)

    def put(self, request):
        expected_updated_at = request.data.get('expected_updated_at')
        with transaction.atomic():
            data, created = FarmData.objects.get_or_create(user=request.user)
            data = FarmData.objects.select_for_update().get(pk=data.pk)
            current_updated_at = None if created else FarmDataSerializer(data).data['updated_at']
            if expected_updated_at != current_updated_at:
                return Response(FarmDataSerializer(data).data, status=status.HTTP_409_CONFLICT)
            serializer = FarmDataSerializer(data, data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save()
        return Response(FarmDataSerializer(data).data)