import { getProductImageUrl } from '@shared/lib/product-artwork';
import { useState, useEffect, useMemo } from 'react';
import styles from './styles.module.css';
import { GameCard, SaleCard, Loader } from '@shared/ui';
import { Cart } from '@widgets/Cart';
import ludenLogoKey from '../../assets/Luden-logo-key.png';
import ludenLogoSvg from '../../assets/luden-logo.svg';
import { ProductModal } from '../../components/ProductModal/index.tsx';
import { GameDetailsModal } from '../../components/GameDetailsModal/index.tsx';
import { MdSearch, MdShoppingCart, MdLanguage, MdAccountCircle, MdWbSunny, MdNightlight, MdKeyboardArrowDown, MdCheck, MdAdd, MdEdit } from 'react-icons/md';
import type { Game, ProductDto } from '@shared/types';
// import { useTheme } from '@app/providers'; // We will replace usage
import { useNavigate } from 'react-router-dom';
import { useGetUserProfileQuery } from '@entities/User';
import { useTranslation } from '@shared/lib';
import { useGetProductsQuery } from '@entities/Product';
import { useGetFavoritesQuery, useAddFavoriteMutation, useRemoveFavoriteMutation } from '@entities/Favorite';
import { API_BASE_URL } from '@shared/config';
import { getApiAddressSpace } from '@shared/config/api-url';
import { rtkApi } from '@shared/api/rtkApi';

// Redux
import { useAppDispatch, useAppSelector } from '@shared/store/hooks';
import { setCartOpen } from '@entities/Cart/model/cartSlice';
import { toggleTheme } from '@features/Theme/model/themeSlice';
import { setLanguage } from '@features/Language/model/languageSlice';
import { setCurrency } from '@features/Currency/model/currencySlice';
import { COUNTRIES, CURRENCIES } from '@shared/const/countries';
import { filterGames } from '@shared/lib/filter-games';

// Функция для получения URL изображения продукта


export const StorePage = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeNav, setActiveNav] = useState('Recommendations');
    const [showCategories, setShowCategories] = useState(false);
    const [showSale, setShowSale] = useState(false);
    const [showSort, setShowSort] = useState(false);
    const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
    const [selectedSale, setSelectedSale] = useState<string | null>(null);
    const [selectedSort, setSelectedSort] = useState<string | null>(null);

    // Redux State
    const dispatch = useAppDispatch();
    const isCartOpen = useAppSelector(state => state.cart.isOpen);
    const isDarkMode = useAppSelector(state => state.theme.isDarkMode);
    const language = useAppSelector(state => state.language.language);
    const selectedCurrency = useAppSelector(state => state.currency.selectedCountry);

    const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
    const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);
    const [selectedGame, setSelectedGame] = useState<Game | null>(null);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [cartError, setCartError] = useState('');

    useEffect(() => {
        const closeMenus = () => {
            setShowCategories(false); setShowSale(false); setShowSort(false);
            setShowLanguageDropdown(false); setShowCurrencyDropdown(false);
        };
        const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeMenus(); };
        const handlePointer = (event: PointerEvent) => {
            if (event.target instanceof Element && !event.target.closest(`.${styles.dropdown}, .${styles.languageDropdown}`)) closeMenus();
        };
        document.addEventListener('keydown', handleKey);
        document.addEventListener('pointerdown', handlePointer);
        return () => { document.removeEventListener('keydown', handleKey); document.removeEventListener('pointerdown', handlePointer); };
    }, []);

    // const { isDarkMode, toggleDarkMode } = useTheme(); // Replaced by Redux
    const navigate = useNavigate();
    const { t } = useTranslation(); // useTranslation still uses Context, we should fix that or keep parallel for now.
    // Wait, useTranslation returns language from context. We should override it if we want full Redux.

    const { data: profileData } = useGetUserProfileQuery(undefined, { skip: !(localStorage.getItem('authToken') || sessionStorage.getItem('authToken')) });

    // Check if user is admin
    const isAdmin = profileData?.role === 'Admin';

    // Загрузка продуктов из API
    const { data: productsData, isLoading: isLoadingProducts, error: productsError, refetch: refetchProducts } = useGetProductsQuery();

    const handleSaveProduct = async (formData: FormData) => {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) throw new Error(language === 'uk' ? 'Увійдіть знову.' : 'Please log in again.');

            // If API_BASE_URL already contains '/api', we shouldn't append it again
            const baseUrl = API_BASE_URL.endsWith('/api') ? API_BASE_URL.slice(0, -4) : API_BASE_URL;

            const url = editingProduct
                ? `${baseUrl}/api/Product/${editingProduct.id}`
                : `${baseUrl}/api/Product`;

            const method = editingProduct ? 'PUT' : 'POST';

            // For PUT request, we might need to send JSON instead of FormData if backend expects FromBody
            // Based on ProductController:
            // POST: [FromForm] CreateProductDto - works with FormData
            // PUT: [FromBody] UpdateProductDto - expects JSON

            let body: any = formData;
            let headers: HeadersInit = {
                'Authorization': `Bearer ${token}`
            };

            if (editingProduct) {
                // Convert FormData to JSON for PUT
                const jsonObject: any = {};
                formData.forEach((value, key) => {
                    if (key === 'cover') return; // Skip file for JSON
                    // Convert types
                    if (key === 'price' || key === 'stock' || key === 'regionId' || key === 'discountPercentage') {
                        jsonObject[key] = Number(value);
                    } else {
                        jsonObject[key] = value;
                    }
                });
                body = JSON.stringify(jsonObject);
                headers['Content-Type'] = 'application/json';
            }

            const response = await fetch(url, {
                method,
                headers,
                body
            });

            if (!response.ok) {
                const result = await response.json().catch(() => null);
                throw new Error(result?.message || 'Failed to save product. Please check the fields and try again.');
            }

            const replacementCover = formData.get('cover');
            if (editingProduct && replacementCover instanceof File && replacementCover.size > 0) {
                const coverData = new FormData();
                coverData.append('File', replacementCover);
                const uploadResponse = await fetch(`${baseUrl}/api/File/product/${editingProduct.id}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: coverData });
                if (!uploadResponse.ok) throw new Error('Product fields were saved, but the cover upload failed. Please try again.');
                const uploadedFile = await uploadResponse.json();
                if (!uploadedFile.id) throw new Error('The cover upload did not return a file ID.');
                const coverResponse = await fetch(`${baseUrl}/api/Product/${editingProduct.id}/cover/${uploadedFile.id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` } });
                if (!coverResponse.ok) throw new Error('Product fields were saved, but the cover could not be applied. Please try again.');
            }

            await refetchProducts();
            setIsProductModalOpen(false);
            setEditingProduct(null);
        } catch (error) {
            console.error('Error saving product:', error);
            throw error;
        }
    };

    const handleDeleteProduct = async () => {
        if (!editingProduct) return;
        if (!confirm('Are you sure you want to delete this product?')) return;

        try {
            const token = localStorage.getItem('authToken');
            if (!token) throw new Error(language === 'uk' ? 'Увійдіть знову.' : 'Please log in again.');

            // If API_BASE_URL already contains '/api', we shouldn't append it again
            const baseUrl = API_BASE_URL.endsWith('/api') ? API_BASE_URL.slice(0, -4) : API_BASE_URL;
            const url = `${baseUrl}/api/Product/${editingProduct.id}`;

            const response = await fetch(url, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) throw new Error('Failed to delete product. Please try again.');
            setIsDetailsModalOpen(false);

            await refetchProducts();
            setIsProductModalOpen(false);
            setEditingProduct(null);
        } catch (error) {
            console.error('Error deleting product:', error);
            throw error;
        }
    };

    const handleEditProduct = (gameId: number) => {
        const product = productsData?.find(p => p.id === gameId);
        if (product) {
            setEditingProduct(product);
            setIsProductModalOpen(true);
        }
    };

    const handleCreateProduct = () => {
        setEditingProduct(null);
        setIsProductModalOpen(true);
    };

    // Загрузка избранных для проверки статуса (только если пользователь авторизован)
    const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
    const { data: cart, isLoading: cartLoading, isError: cartLoadFailed, refetch: refetchCart } =
        rtkApi.useGetStoreCartQuery(undefined, { skip: !token });
    const { data: library, isLoading: libraryLoading, refetch: refetchStoreLibrary } =
        rtkApi.useGetStoreLibraryQuery(undefined, { skip: !token });
    const ownedGameIds = useMemo(() => new Set(library?.map(game => game.id)), [library]);
    const [addCartItem] = rtkApi.useAddStoreCartItemMutation();
    const { data: favoritesData } = useGetFavoritesQuery(undefined, { skip: !token });
    const [addFavorite] = useAddFavoriteMutation();
    const [removeFavorite] = useRemoveFavoriteMutation();

    // Создаем Set избранных ID для быстрой проверки
    const favoriteProductIds = useMemo(() => {
        if (!favoritesData || !Array.isArray(favoritesData)) return new Set();
        return new Set(favoritesData.map(fav => fav.product?.id).filter(Boolean) || []);
    }, [favoritesData]);

    // Преобразуем продукты в формат Game
    const games = useMemo<Game[]>(() => {
        if (!productsData || !Array.isArray(productsData)) return [];

        return productsData.map(product => ({
            id: product.id,
            storeGameId: product.storeGameId,
            title: product.name || 'Untitled',
            image: getProductImageUrl(product),
            price: `${product.price.toLocaleString()} ${product.currency || 'UAH'}`,
            priceValue: product.price, // Сохраняем оригинальную цену для расчетов
            currency: product.currency,
            currencyDigits: product.currencyDigits,
            genre: product.category || product.region?.name || undefined,
            genres: product.genres,
            isFavorite: favoriteProductIds.has(product.id),
            isOwned: !!product.storeGameId && ownedGameIds.has(product.storeGameId),
            discountPercent: product.discountPercentage || null,
            developer: product.developer,
            publisher: product.publisher,
        }));
    }, [productsData, favoriteProductIds, ownedGameIds]);

    // === ЖАНРИ (динамічно з продуктів) ===
    const genres = useMemo(() => {
        if (!games) return [];
        // Збираємо унікальні категорії
        const uniqueGenres = Array.from(new Set(games.flatMap(game => game.genres ?? (game.genre ? [game.genre] : []))));

        return uniqueGenres.map(g => {
            // Нормалізуємо ключ для перекладу
            const translationKey = g
                .toLowerCase()
                .trim()
                .replace(/\s+/g, ''); // "Open World" -> "openworld"

            // Якщо ключ є в перекладах, використовуємо його, інакше просто відображаємо оригінальне значення
            const genreKey = `genres.${translationKey === 'openworld' ? 'openWorld' : translationKey}`;
            const translatedValue = t(genreKey);
            const displayValue = translatedValue !== genreKey ? translatedValue : g;

            return {
                key: translationKey === 'openworld' ? 'openWorld' : translationKey,
                value: g, // Це значення використовується для фільтрації
                displayValue: displayValue // Це значення для відображення
            };
        }).sort((a, b) => a.displayValue.localeCompare(b.displayValue));
    }, [games, t]);

    // === ПОШУК + ФІЛЬТРИ (useMemo) ===
    const filteredGames = useMemo(() => filterGames(games, searchQuery, selectedGenre, selectedSale, selectedSort, COUNTRIES.find(country => country.currency === 'EUR')!.rate), [games, searchQuery, selectedGenre, selectedSale, selectedSort]);

    // === ФІЛЬТРИ ===
    const handleNavClick = (nav: string) => {
        setActiveNav(nav);
        setShowCategories(false);
        setShowSale(false);
        setShowSort(false);
        setSelectedGenre(null);
        setSelectedSale(null);
        setSelectedSort(null);
    };

    const filterByGenre = (genreValue: string) => {
        setSelectedGenre(genreValue);
        setActiveNav('Categories');
        setShowCategories(false);
        setShowSort(false);
    };

    const filterBySale = (option: string) => {
        setSelectedSale(option);
        setActiveNav('Sale');
        setShowSale(false);
        setShowSort(false);
    };

    const sortGames = (option: string) => {
        setSelectedSort(option);
        setShowSort(false);
    };

    const isSaleView = !!selectedSale;

    const handleAddToCart = async (game: Game) => {
        if (!token) {
            navigate('/');
            return false;
        }
        setCartError('');
        if (game.isOwned) {
            setCartError(t('cart.alreadyOwned'));
            return false;
        }
        try {
            if (!game.storeGameId) throw new Error('Missing game identifier');
            await addCartItem(game.storeGameId).unwrap();
            return true;
        } catch (error) {
            const data = typeof error === 'object' && error !== null && 'data' in error ? error.data : undefined;
            const code = typeof data === 'object' && data !== null && 'code' in data ? data.code : undefined;
            if (code === 'already_owned') {
                setCartError(t('cart.alreadyOwned'));
                void refetchStoreLibrary();
            } else if (code === 'currency_conflict') {
                setCartError(t('cart.currencyConflict'));
            } else {
                setCartError(t('cart.addFailed'));
            }
            return false;
        }
    };

    const toggleFavorite = async (gameId: number) => {
        if (!token) {
            // Если пользователь не авторизован, перенаправляем на страницу входа
            navigate('/');
            return;
        }

        try {
            const isFavorite = favoriteProductIds.has(gameId);
            if (isFavorite) {
                await removeFavorite(gameId).unwrap();
            } else {
                await addFavorite(gameId).unwrap();
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            alert(language === 'uk' ? 'Не вдалося оновити обране. Спробуйте знову.' : 'Unable to update favorites. Please try again.');
        }
    };

    const handleGameClick = (game: Game) => {
        setCartError('');
        setSelectedGame(game);
        setIsDetailsModalOpen(true);
    };

    return (
        <div className={`${styles.storePage} ${isDarkMode ? styles.dark : ''}`}>
            {/* === Header === */}
            <header className={styles.header}>
                <div className={styles.logo}>
                    <img src={ludenLogoKey} alt="Luden Key" className={styles.logoKey} />
                    <img src={ludenLogoSvg} alt="Luden" className={styles.logoSvg} />
                </div>

                {/* === ПОШУК === */}
                <div className={styles.searchBar}>
                    <MdSearch className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder={t('searchPlaceholder')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label={t('aria.searchGames')}
                    />
                </div>

                <div className={styles.headerActions}>
                    <button
                        aria-label={t('aria.toggleTheme')}
                        onClick={() => dispatch(toggleTheme())}
                    >
                        {isDarkMode ? <MdWbSunny className={styles.sunIcon} /> : <MdNightlight className={styles.sunIcon} />}
                    </button>

                        <button
                            aria-label={t('aria.shoppingCart')}
                            onClick={() => { if (token) dispatch(setCartOpen(true)); else navigate('/'); }}
                        >
                            <MdShoppingCart />
                            {!!cart?.items.length && (
                                <span className={styles.cartBadge}>{cart.items.length}</span>
                            )}
                        </button>

                    {/* === Currency Dropdown === */}
                    <div className={styles.languageDropdown}>
                        <button
                            aria-label={t('aria.toggleCurrency')}
                            aria-expanded={showCurrencyDropdown}
                            onClick={() => { setShowCurrencyDropdown(!showCurrencyDropdown); setShowLanguageDropdown(false); }}
                            className={styles.currencyButton}
                        >
                            {selectedCurrency.symbol}
                        </button>
                        {showCurrencyDropdown && (
                            <div className={styles.languageMenu}>
                                {CURRENCIES.map((country) => (
                                    <button
                                        key={country.nameKey}
                                        className={`${styles.languageOption} ${selectedCurrency.currency === country.currency ? styles.active : ''}`}
                                        onClick={() => {
                                            dispatch(setCurrency(country));
                                            setShowCurrencyDropdown(false);
                                        }}
                                    >
                                        {country.symbol} - {country.currency}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* === Language Dropdown === */}
                    <div className={styles.languageDropdown}>
                        <button
                            aria-label={t('aria.toggleLanguage')}
                            aria-expanded={showLanguageDropdown}
                            onClick={() => { setShowLanguageDropdown(!showLanguageDropdown); setShowCurrencyDropdown(false); }}
                        >
                            <MdLanguage />
                        </button>
                        {showLanguageDropdown && (
                            <div className={styles.languageMenu}>
                                <button
                                    className={`${styles.languageOption} ${language === 'en' ? styles.active : ''}`}
                                    onClick={() => {
                                        dispatch(setLanguage('en'));
                                        setShowLanguageDropdown(false);
                                    }}
                                >
                                    {t('language.english')}
                                </button>
                                <button
                                    className={`${styles.languageOption} ${language === 'uk' ? styles.active : ''}`}
                                    onClick={() => {
                                        dispatch(setLanguage('uk'));
                                        setShowLanguageDropdown(false);
                                    }}
                                >
                                    {t('language.ukrainian')}
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        className={styles.profileBtn}
                        onClick={() => navigate(token ? '/profile' : '/')}
                        aria-label={t('aria.profile')}
                    >
                        <MdAccountCircle />
                        <span>{token && profileData?.username?.trim() ? profileData.username : t('login.loginButton')}</span>
                    </button>
                </div>
            </header>

            {/* === Navigation === */}
            <nav className={styles.nav}>
                <button
                    className={activeNav === 'Recommendations' ? styles.navActive : ''}
                    onClick={() => handleNavClick('Recommendations')}
                >
                    {t('recommendations')}
                </button>

                {isAdmin && (
                    <button
                        className={styles.navButton}
                        onClick={handleCreateProduct}

                    >
                        <MdAdd /> New Product
                    </button>
                )}

                <div className={styles.dropdown}>
                    <button
                        className={`${styles.navButton} ${activeNav === 'Categories' ? styles.navActive : ''}`}
                        onClick={() => {
                            setShowCategories(!showCategories);
                            setShowSale(false);
                            setShowSort(false);
                        }}
                    >
                        {selectedGenre ? (genres.find(genre => genre.value === selectedGenre)?.displayValue || selectedGenre) : t('categories')} <MdKeyboardArrowDown className={styles.arrow} />
                    </button>
                    {showCategories && (
                        <div className={styles.dropdownMenu}>
                            {genres.map(g => (
                                <button
                                    key={g.value}
                                    className={`${styles.dropdownItem} ${selectedGenre === g.value ? styles.dropdownItemActive : ''}`}
                                    onClick={() => filterByGenre(g.value)}
                                >
                                    <span>{g.displayValue}</span>
                                    {selectedGenre === g.value && <MdCheck className={styles.checkIcon} />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className={styles.dropdown}>
                    <button
                        className={`${styles.navButton} ${showSort ? styles.navActive : ''}`}
                        onClick={() => {
                            setShowSort(!showSort);
                            setShowCategories(false);
                            setShowSale(false);
                        }}
                    >
                        {selectedSort ? t(`sort.${selectedSort}`) : t('sort.sortBy')} <MdKeyboardArrowDown className={styles.arrow} />
                    </button>
                    {showSort && (
                        <div className={styles.dropdownMenu}>
                            {[
                                { key: 'priceLowToHigh', label: t('sort.priceLowToHigh') },
                                { key: 'priceHighToLow', label: t('sort.priceHighToLow') },
                                { key: 'nameAZ', label: t('sort.nameAZ') },
                                { key: 'nameZA', label: t('sort.nameZA') },
                            ].map((option) => (
                                <button
                                    key={option.key}
                                    className={`${styles.dropdownItem} ${selectedSort === option.key ? styles.dropdownItemActive : ''}`}
                                    onClick={() => sortGames(option.key)}
                                >
                                    <span>{option.label}</span>
                                    {selectedSort === option.key && <MdCheck className={styles.checkIcon} />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className={styles.dropdown}>
                    <button
                        className={`${styles.navButton} ${activeNav === 'Sale' ? styles.navActive : ''}`}
                        onClick={() => {
                            setShowSale(!showSale);
                            setShowCategories(false);
                            setShowSort(false);
                        }}
                    >
                        {t('sale')} <MdKeyboardArrowDown className={styles.arrow} />
                    </button>
                    {showSale && (
                        <div className={styles.dropdownMenu}>
                            {[
                                { key: 'All Games', translation: t('allDiscounts') },
                                { key: '50%+ Off', translation: t('off50') },
                                { key: '30%+ Off', translation: t('off30') },
                                { key: 'Under 10€', translation: t('under10') },
                                { key: 'Free Games', translation: t('freeGames') },
                            ].map(option => (
                                <button
                                    key={option.key}
                                    className={`${styles.dropdownItem} ${selectedSale === option.key ? styles.dropdownItemActive : ''}`}
                                    onClick={() => filterBySale(option.key)}
                                >
                                    <span>{option.translation}</span>
                                    {selectedSale === option.key && <MdCheck className={styles.checkIcon} />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </nav>

            {/* === Game Grid === */}
            {(searchQuery || selectedGenre || selectedSale || selectedSort) && <div className={styles.filterSummary}>
                <span>{[searchQuery && `“${searchQuery}”`, selectedGenre && (genres.find(genre => genre.value === selectedGenre)?.displayValue || selectedGenre), selectedSale && ({ 'All Games': t('allDiscounts'), '50%+ Off': t('off50'), '30%+ Off': t('off30'), 'Under 10€': t('under10'), 'Free Games': t('freeGames') }[selectedSale]), selectedSort && t(`sort.${selectedSort}`)].filter(Boolean).join(' · ')}</span>
                <button type="button" onClick={() => { setSearchQuery(''); handleNavClick('Recommendations'); }}>{language === 'uk' ? 'Скинути фільтри' : 'Clear filters'}</button>
            </div>}
            {cartError && !isDetailsModalOpen && <p role="alert">{cartError}</p>}
            <main className={styles.gameGrid}>
                {isLoadingProducts ? (
                    <div className={styles.noGames}>
                        <Loader size="large" />
                    </div>
                ) : productsError ? (
                    <div className={styles.noGames} role="alert">
                        <p>{t('errorLoadingProducts')}</p>
                        {getApiAddressSpace(API_BASE_URL) === 'loopback' && <p className={styles.connectionHint}>
                            {language === 'uk' ? 'Запустіть локальний сервер на цьому комп’ютері та дозвольте сторінці доступ до локальної мережі, якщо браузер запитає.' : 'Start the local server on this computer and allow local network access if your browser asks.'}
                            {' '}<a href={new URL('/health', new URL(API_BASE_URL, window.location.origin)).href} target="_blank" rel="noreferrer">{language === 'uk' ? 'Перевірити сервер' : 'Check server'}</a>
                        </p>}
                        {'status' in productsError && productsError.status === 0 && 'data' in productsError && <p className={styles.connectionHint}>{productsError.data.message}</p>}
                        <button className={styles.retryButton} onClick={() => refetchProducts()}>{t('retry')}</button>
                    </div>
                ) : filteredGames.length === 0 ? (
                    <p className={styles.noGames}>
                        {t('noGames')}
                    </p>
                ) : (
                    filteredGames.map(game => {
                        if (isSaleView) {
                            return (
                                <div key={game.id} style={{ position: 'relative' }}>
                                    <SaleCard
                                        game={game}
                                        onToggleFavorite={isAdmin ? undefined : toggleFavorite}
                                        onAddToCart={libraryLoading ? undefined : () => void handleAddToCart(game)}
                                        isDarkMode={isDarkMode}
                                        onClick={() => handleGameClick(game)}
                                        currencySymbol={selectedCurrency.symbol}
                                        exchangeRate={selectedCurrency.rate}
                                    />
                                    {isAdmin && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleEditProduct(game.id);
                                            }}
                                            aria-label={`${language === 'uk' ? 'Редагувати' : 'Edit'} ${game.title}`}
                                            style={{
                                                position: 'absolute',
                                                bottom: '16px',
                                                right: '16px',
                                                zIndex: 10,
                                                backgroundColor: '#007bff',
                                                border: 'none',
                                                borderRadius: '50%',
                                                padding: '8px',
                                                cursor: 'pointer',
                                                color: 'white'
                                            }}
                                        >
                                            <MdEdit />
                                        </button>
                                    )}
                                </div>
                            );
                        }
                        return (
                            <div key={game.id} style={{ position: 'relative' }}>
                                <GameCard
                                    game={game}
                                    onToggleFavorite={isAdmin ? undefined : toggleFavorite}
                                    onAddToCart={libraryLoading ? undefined : () => void handleAddToCart(game)}
                                    isDarkMode={isDarkMode}
                                    onClick={() => handleGameClick(game)}
                                    currencySymbol={selectedCurrency.symbol}
                                    exchangeRate={selectedCurrency.rate}
                                />
                                {isAdmin && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleEditProduct(game.id);
                                        }}
                                        aria-label={`${language === 'uk' ? 'Редагувати' : 'Edit'} ${game.title}`}
                                        style={{
                                            position: 'absolute',
                                            bottom: '16px',
                                            right: '16px',
                                            zIndex: 10,
                                            backgroundColor: '#007bff',
                                            border: 'none',
                                            borderRadius: '50%',
                                            padding: '8px',
                                            cursor: 'pointer',
                                            color: 'white'
                                        }}
                                    >
                                        <MdEdit />
                                    </button>
                                )}
                            </div>
                        );
                    })
                )}
            </main>

            {/* === Cart Popup === */}
            <Cart
                isOpen={isCartOpen}
                onClose={() => dispatch(setCartOpen(false))}
                cart={cart}
                games={games}
                loading={cartLoading}
                loadFailed={cartLoadFailed}
                onReload={() => void refetchCart()}
                language={language}
                isDarkMode={isDarkMode}
            />

            {/* === Product Modal === */}
            <ProductModal
                isOpen={isProductModalOpen}
                    onClose={() => {
                    setIsProductModalOpen(false);
                    setEditingProduct(null);
                }}
                product={editingProduct}
                onSave={handleSaveProduct}
                onDelete={handleDeleteProduct}
            />

            {selectedGame && (
                <GameDetailsModal
                    key={selectedGame.id}
                    isOpen={isDetailsModalOpen}
                    onClose={() => setIsDetailsModalOpen(false)}
                    game={games.find(game => game.id === selectedGame.id) || selectedGame}
                    onToggleFavorite={toggleFavorite}
                    onAddToCart={libraryLoading ? undefined : handleAddToCart}
                    cartError={cartError}
                    isDarkMode={isDarkMode}
                    isAdmin={isAdmin}
                    currencySymbol={selectedCurrency.symbol}
                    exchangeRate={selectedCurrency.rate}
                />
            )}
        </div>
    );
};

export default StorePage;
