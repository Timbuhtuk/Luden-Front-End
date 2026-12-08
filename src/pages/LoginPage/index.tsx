import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MdVisibility, MdVisibilityOff, MdLanguage, MdWbSunny, MdNightlight } from 'react-icons/md';
import styles from './styles.module.css';
import loginPattern from '../../assets/login-pattern.jpg';
import ludenLogo from '../../assets/luden-logo.svg';
import { useLoginMutation, useRegisterMutation } from '@features/auth';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useTranslation } from '@shared/lib';
import { useTheme } from '@app/providers';
import { useAppDispatch } from '@shared/store/hooks';
import { rtkApi } from '@shared/api/rtkApi';

export const LoginPage = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { t, setLanguage, language } = useTranslation();
    const { isDarkMode, toggleDarkMode } = useTheme();
    const [login, { isLoading: isLoggingIn }] = useLoginMutation();
    const [loginStoreAccount, { isLoading: isLoggingInWithPassword }] = rtkApi.useLoginStoreAccountMutation();
    const [register, { isLoading: isRegistering }] = useRegisterMutation();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState('');

    const handleSignUpClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        navigate('/registration');
    };

    const handleForgotPassword = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        navigate('/resetPass');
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
            setMessage(t('login.loginSuccess'));
            // Используем requestAnimationFrame для гарантии обновления UI перед редиректом
            requestAnimationFrame(() => {
                setTimeout(() => navigate('/profile'), 500);
            });
        } catch (error) {
            console.error('Failed to save token or navigate:', error);
            handleFailedLogin(new Error('Failed to complete login process'));
        }
    };

    const handleFailedLogin = (error: any) => {
        const errorMessage = error.data?.message || error.response?.data?.message || error.message || t('login.loginError').split('{error}')[0];
        setMessage(t('login.loginError').replace('{error}', errorMessage));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoggingIn || isRegistering || isLoggingInWithPassword) return;
        setMessage(t('login.loggingIn'));

        if (!email || !password) {
            setMessage(t('login.fillAllFields'));
            return;
        }

        try {
            const result = await loginStoreAccount({ email, password }).unwrap();
            handleSuccessfulLogin(result.session.token);
        } catch (error: any) {
            handleFailedLogin(error);
        }
    };

    const handleGoogleLoginSuccess = async (response: CredentialResponse) => {
        setMessage(t('login.loggingInGoogle'));

        if (!response.credential) {
            handleFailedLogin(new Error('Google did not provide credentials.'));
            return;
        }

        const googleToken = response.credential;

        try {
            const loginResult = await login({ googleJwtToken: googleToken }).unwrap();

            // Обрабатываем разные варианты структуры ответа
            const token = loginResult?.token || (loginResult as any)?.data?.token;

            if (token) {
                handleSuccessfulLogin(token);
                return;
            } else {
                // Если токен не найден, но ответ успешный, логируем для отладки
                console.warn('Login successful but no token found:', loginResult);
                handleFailedLogin(new Error('Server did not return a token.'));
            }
        } catch (loginError: any) {
            if (loginError.data?.message?.includes('UnregisteredGoogle') || loginError.status === 404 || loginError.status === 401) {
                setMessage(t('login.accountNotFound'));
                try {
                    const registerResult = await register({ googleJwtToken: googleToken }).unwrap();

                    // Проверяем, вернул ли регистрация токен
                    const registerToken = registerResult?.token || (registerResult as any)?.data?.token;
                    if (registerToken) {
                        handleSuccessfulLogin(registerToken);
                        return;
                    }

                    // Если регистрация не вернула токен, пытаемся залогиниться
                    setMessage(t('login.accountCreated'));
                    const postRegisterLoginResult = await login({ googleJwtToken: googleToken }).unwrap();
                    const postLoginToken = postRegisterLoginResult?.token || (postRegisterLoginResult as any)?.data?.token;
                    if (postLoginToken) {
                        handleSuccessfulLogin(postLoginToken);
                    } else {
                        handleFailedLogin(new Error('Could not log in after registration.'));
                    }
                } catch (registrationError) {
                    handleFailedLogin(registrationError);
                }
            } else {
                handleFailedLogin(loginError);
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
                        <h2>{t('login.welcomeBack')}</h2>
                        <img
                            src={ludenLogo}
                            alt="Luden Logo"
                            className={styles.logo}
                        />
                    </div>
                    <p className={styles.subtitle}>{t('login.subtitle')}</p>

                    <form className={styles.form} onSubmit={handleSubmit}>
                        <div className={styles.inputGroup}>
                            <label htmlFor="email">{t('login.email')}</label>
                            <input
                                type="email"
                                id="email"
                                required autoComplete="email"
                                placeholder={t('login.email')}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                            {email && (
                                <button type="button" className={styles.clearIcon} onClick={() => clearInput('email')} aria-label={t('aria.clearEmail')}>×</button>
                            )}
                        </div>

                        <div className={styles.inputGroup}>
                            <label htmlFor="password">{t('login.password')}</label>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                required autoComplete="current-password"
                                placeholder={t('login.password')}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button type="button" className={styles.passwordToggle} onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? t('aria.hidePassword') : t('aria.showPassword')} aria-pressed={showPassword} aria-controls="password">
                                {showPassword ? <MdVisibilityOff /> : <MdVisibility />}
                            </button>
                        </div>

                        <a href="#" className={styles.forgotLink} onClick={handleForgotPassword}>
                            {t('login.forgotPassword')}
                        </a>

                        <button type="submit" className={styles.loginButton} disabled={isLoggingIn || isRegistering || isLoggingInWithPassword}>
                            {t('login.loginButton')}
                        </button>
                    </form>

                    {message && <p className={styles.message} role="status" aria-live="polite">{message}</p>}

                    <div className={styles.divider}>
                        <span>{t('login.orDivider')}</span>
                    </div>

                    <div className={styles.googleButtonContainer}>
                        <GoogleLogin
                            onSuccess={handleGoogleLoginSuccess}
                            onError={() => handleFailedLogin(new Error('Google login failed.'))}
                            type="standard"
                            theme={isDarkMode ? 'filled_black' : 'outline'}
                            size="large"
                            text="continue_with"
                            shape="rectangular"
                        />
                    </div>

                    <p className={styles.signupText}>
                        {t('login.noAccount')} <a href="#" onClick={handleSignUpClick}>{t('registration.signUpButton')}</a>
                    </p>
                    <p className={styles.signupText}><Link to="/store">{language === 'uk' ? 'Переглянути каталог' : 'Browse catalog'}</Link></p>
                </div>
            </div>


        </div>
    );
};
