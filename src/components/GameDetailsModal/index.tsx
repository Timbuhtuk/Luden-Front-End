import { getGameArtwork } from '@shared/lib/product-artwork';
import { formatGameAmount, getGamePrice } from '@shared/lib/game-price';
import { useDialog } from '@shared/lib/use-dialog';
import { useState } from 'react';
import { getGamePlaceholder } from '@shared/lib/image-placeholder';
import { MdClose, MdShoppingCart, MdStar, MdStarBorder } from 'react-icons/md';
import styles from './styles.module.css';
import type { Game } from '@shared/types';
import { useTranslation } from '@shared/lib';

interface GameDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    game: Game;
    onToggleFavorite?: (gameId: number) => void;
    onAddToCart?: (game: Game) => Promise<boolean>;
    cartError?: string;
    isDarkMode?: boolean;
    isAdmin?: boolean;
    currencySymbol?: string;
    exchangeRate?: number;
}

export const GameDetailsModal = ({
    isOpen,
    onClose,
    game,
    onToggleFavorite,
    onAddToCart,
    cartError,
    isDarkMode,
    isAdmin,
    currencySymbol = '€',
    exchangeRate = 1
}: GameDetailsModalProps) => {
    const { t, language } = useTranslation();
    const [addedToCart, setAddedToCart] = useState(false);
    const dialogRef = useDialog(isOpen, onClose);
    const [imageError, setImageError] = useState(false);

    if (!isOpen) return null;

    const discountPercent = game.discountPercent;
    const displayPrice = formatGameAmount(getGamePrice(game), game, currencySymbol, exchangeRate);

    // Normalization logic for translation
    const getGenreKey = (genre: string): string => {
        const normalized = genre
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '');
        return normalized === 'openworld' ? 'openWorld' : normalized;
    };

    const translatedGenre = game.genre ? t(`genres.${getGenreKey(game.genre)}`) : '';
    // If translation is missing or equals key, use original genre
    const displayGenre = (translatedGenre && translatedGenre !== `genres.${getGenreKey(game.genre || '')}`)
        ? translatedGenre
        : game.genre;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div
                className={`${styles.modal} ${isDarkMode ? styles.dark : ''}`}
                ref={dialogRef} role="dialog" aria-modal="true" aria-label={game.title} tabIndex={-1}
                onClick={e => e.stopPropagation()}
            >
                <button className={styles.closeBtn} onClick={onClose} aria-label={t('aria.close')}>
                    <MdClose />
                </button>

                <div className={styles.content}>
                    <div className={styles.imageContainer}>
                        <img src={imageError || !game.image ? getGamePlaceholder(game.title, isDarkMode) : getGameArtwork(game.image, game.id, game.title)} alt={game.title} className={styles.gameImage} onError={() => setImageError(true)} />
                    </div>

                    <div className={styles.details}>
                        <h2 className={styles.title}>{game.title}</h2>

                        {displayGenre && (
                            <div className={styles.tag}>
                                {displayGenre}
                            </div>
                        )}

                        {(game.developer || game.publisher) && (
                            <div className={styles.infoRow}>
                                {game.developer && (
                                    <div className={styles.infoItem}>
                                        <span className={styles.label}>{t('gameDetails.developer') || 'Developer'}:</span>
                                        <span className={styles.value}>{game.developer}</span>
                                    </div>
                                )}
                                {game.publisher && (
                                    <div className={styles.infoItem}>
                                        <span className={styles.label}>{t('gameDetails.publisher') || 'Publisher'}:</span>
                                        <span className={styles.value}>{game.publisher}</span>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className={styles.priceContainer}>
                            <span className={styles.price}>{displayPrice}</span>
                            {typeof discountPercent === 'number' && discountPercent > 0 && (
                                <span className={styles.discount}>-{discountPercent}%</span>
                            )}
                        </div>

                        {addedToCart && !game.isOwned && <p role="status">{language === 'uk' ? 'Додано до кошика' : 'Added to cart'}</p>}
                        {cartError && <p role="alert">{cartError}</p>}
                        <div className={styles.actions}>
                            {game.isOwned && <span>{t('cart.inLibrary')}</span>}
                            {onAddToCart && !game.isOwned && (
                                <button
                                    className={styles.cartBtn}
                                    onClick={async () => setAddedToCart(await onAddToCart(game))}
                                >
                                    <MdShoppingCart /> {t('aria.addToCart')}
                                </button>
                            )}

                            {!isAdmin && onToggleFavorite && (
                                <button
                                    className={`${styles.favoriteBtn} ${game.isFavorite ? styles.favoriteActive : ''}`}
                                    onClick={() => onToggleFavorite(game.id)}
                                >
                                    {game.isFavorite ? <MdStar /> : <MdStarBorder />}
                                    {game.isFavorite ? t('aria.removeFromFavorites') : t('aria.addToFavorites')}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

