import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MdVisibility, MdVisibilityOff, MdLanguage, MdWbSunny, MdNightlight } from 'react-icons/md';
import styles from './styles.module.css';
import loginPattern from '../../assets/login-pattern.jpg';
import ludenLogo from '../../assets/luden-logo.svg';
import { useRegisterMutation, useLoginMutation } from '@features/auth';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useTranslation } from '@shared/lib';
import { useTheme } from '@app/providers';
import { useAppDispatch } from '@shared/store/hooks';
import { rtkApi } from '@shared/api/rtkApi';

export const RegistrationPage = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { t, setLanguage, language } = useTranslation();
    const { isDarkMode, toggleDarkMode } = useTheme();
    const [register, { isLoading: isRegistering }] = useRegisterMutation();
    const [registerStoreAccount, { isLoading: isRegisteringAccount }] = rtkApi.useRegisterStoreAccountMutation();
    const [login, { isLoading: isLoggingIn }] = useLoginMutation();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [message, setMessage] = useState('');

    const handleLoginClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        navigate('/');
    };

    const handleSuccessfulLogin = (token: string) => {
        if (!token) {
            console.error('handleSuccessfulLogin called with empty token');
            handleFailedLogin(new Error('Token is empty'));
            return;
        }

        try {
            localStorage.setItem('authToken', token);
            sessionStorage.removeItem('authToken');
            dispatch(rtkApi.util.resetApiState());
            setMessage(t('registration.registrationSuccess'));
            // Используем requestAnimationFrame для гарантии обновления UI перед редиректом
            requestAnimationFrame(() => {
                setTimeout(() => navigate('/profile'), 500);
            });
        } catch (error) {
            console.error('Failed to save token or navigate:', error);
            handleFailedLogin(new Error('Failed to complete registration process'));
        }
    };

    const handleFailedLogin = (error: any) => {
        const errorMessage = error.data?.message || error.message || t('registration.unknownError');
        setMessage(`${t('registration.loginFailed')} ${errorMessage}`);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoggingIn || isRegistering || isRegisteringAccount) return;

        if (!email || !password || !confirmPassword) {
            setMessage(t('registration.fillAllFields'));
            return;
        }

        if (password !== confirmPassword) {
            setMessage(t('registration.passwordsMismatch'));
            return;
        }
        if (password.length < 8) {
            setMessage(language === 'uk' ? 'Пароль має містити щонайменше 8 символів.' : 'Use at least eight characters.');
            return;
        }

        try {
            setMessage(t('registration.registering'));
            const result = await registerStoreAccount({ email, password, password_confirmation: confirmPassword }).unwrap();
            handleSuccessfulLogin(result.session.token);
        } catch (regError: any) {
            if (regError.status === 409) {
                setMessage(t('registration.emailRegistered'));
            } else {
                handleFailedLogin(regError);
            }
        }
    };

    const handleGoogleLoginSuccess = async (response: CredentialResponse) => {
        setMessage(t('registration.processingGoogle'));

        if (!response.credential) {
            handleFailedLogin(new Error('Google did not provide credentials.'));
            return;
        }

        try {
            setMessage(t('registration.creatingAccount'));
            const registrationResult = await register({ googleJwtToken: response.credential }).unwrap();

            // Обрабатываем разные варианты структуры ответа
            const registerToken = registrationResult?.token || (registrationResult as any)?.data?.token;

            if (registerToken) {
                handleSuccessfulLogin(registerToken);
                return;
            }

            // Если регистрация не вернула токен, пытаемся залогиниться
            setMessage(t('registration.registrationComplete'));
            const loginResult = await login({ googleJwtToken: response.credential }).unwrap();
            const loginToken = loginResult?.token || (loginResult as any)?.data?.token;

            if (loginToken) {
                handleSuccessfulLogin(loginToken);
            } else {
                handleFailedLogin(new Error('Could not log in after registration.'));
            }
        } catch (regError: any) {
            if (regError.data?.message?.includes('EmailBusy') || regError.status === 409) {
                setMessage(t('registration.accountExists'));
                try {
                    const loginResult = await login({ googleJwtToken: response.credential }).unwrap();
                    const loginToken = loginResult?.token || (loginResult as any)?.data?.token;

                    if (loginToken) {
                        handleSuccessfulLogin(loginToken);
                    } else {
                        handleFailedLogin(new Error('Could not log in with existing account.'));
                    }
                } catch (loginError) {
                    handleFailedLogin(loginError);
                }
            } else {
                handleFailedLogin(regError);
            }
        }
    };

    const clearInput = (inputId: string) => {
        if (inputId === 'email') setEmail('');


    };

    return (
        <div className={`${styles.pageContainer} ${isDarkMode ? styles.dark : ''}`}>
            <div className={styles.leftPanel}>
                <img src={loginPattern} alt="" className={styles.patternImage} />
            </div>

            <div className={styles.rightPanel}>
                <div className={styles.topControls}>
                    <button
                        onClick={() => setLanguage(language === 'en' ? 'uk' : 'en')}
                        className={styles.controlButton}
                        aria-label={t('aria.toggleLanguage')}
                    >
                        <MdLanguage />
                    </button>

                    <button
                        onClick={toggleDarkMode}
                        className={styles.controlButton}
                        aria-label={t('aria.toggleTheme')}
                    >
                        {isDarkMode ? <MdWbSunny /> : <MdNightlight />}
                    </button>
                </div>

                <div className={styles.formContainer}>
                    <div className={styles.header}>
                        <h2>{t('registration.welcome')}</h2>
                        <img src={ludenLogo} alt="Luden Logo" className={styles.logo} />
                    </div>
                    <p className={styles.subtitle}>{t('registration.subtitle')}</p>

                    <form className={styles.form} onSubmit={handleSubmit}>
                        <div className={styles.inputGroup}>
                            <label htmlFor="email">{t('registration.email')}</label>
                            <input
                                type="email"
                                id="email"
                                required autoComplete="email"
                                placeholder={t('registration.email')}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                            {email && (
                                <button type="button" className={styles.clearIcon} onClick={() => clearInput('email')} aria-label={t('aria.clearEmail')}>×</button>
                            )}
                        </div>

                        <div className={styles.inputGroup}>
                            <label htmlFor="password">{t('registration.password')}</label>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                required autoComplete="new-password"
                                placeholder={t('registration.password')}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button type="button" className={styles.passwordToggle} onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? t('aria.hidePassword') : t('aria.showPassword')} aria-pressed={showPassword} aria-controls="password">
                                {showPassword ? <MdVisibilityOff /> : <MdVisibility />}
                            </button>
                        </div>

                        <div className={styles.inputGroup}>
                            <label htmlFor="confirmPassword">{t('registration.confirmPassword')}</label>
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                id="confirmPassword"
                                required autoComplete="new-password"
                                placeholder={t('registration.confirmPasswordPlaceholder')}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                            <button type="button" className={styles.passwordToggle} onClick={() => setShowConfirmPassword(value => !value)} aria-label={showConfirmPassword ? t('aria.hidePassword') : t('aria.showPassword')} aria-pressed={showConfirmPassword} aria-controls="confirmPassword">
                                {showConfirmPassword ? <MdVisibilityOff /> : <MdVisibility />}
                            </button>
                        </div>

                        <button type="submit" className={styles.loginButton} disabled={isLoggingIn || isRegistering || isRegisteringAccount}>
                            {t('registration.signUpButton')}
                        </button>
                    </form>

                    {message && <p className={styles.message} role="status" aria-live="polite">{message}</p>}

                    <div className={styles.divider}>
                        <span>{t('registration.orDivider')}</span>
                    </div>

                    <div className={styles.googleButtonContainer}>
                        <GoogleLogin
                            onSuccess={handleGoogleLoginSuccess}
                            onError={() => setMessage(t('registration.googleLoginFailed'))}
                            type="standard"
                            theme={isDarkMode ? 'filled_black' : 'outline'}
                            size="large"
                            text="continue_with"
                            shape="rectangular"
                        />
                    </div>

                    <p className={styles.signupText}>
                        {t('registration.haveAccount')} <a href="#" onClick={handleLoginClick}>{t('login.loginButton')}</a>
                    </p>
                    <p className={styles.signupText}><Link to="/store">{language === 'uk' ? 'Переглянути каталог' : 'Browse catalog'}</Link></p>
                </div>
            </div>
        </div>
    );
};
