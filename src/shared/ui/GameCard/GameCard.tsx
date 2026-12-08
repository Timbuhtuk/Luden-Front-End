import { getGameArtwork } from '@shared/lib/product-artwork';
import { formatGameAmount, getBasePrice, getGamePrice } from '@shared/lib/game-price';
import type { Game } from '@shared/types';
import cardStyles from './styles.module.css';
import saleStyles from '../SaleCard/styles.module.css';
import { MdStar, MdStarBorder, MdShoppingCart } from 'react-icons/md';
import { useTranslation } from '@shared/lib';
import { getGamePlaceholder } from '@shared/lib/image-placeholder';
import { useState } from 'react';

export interface GameCardProps {
    game: Game;
    onToggleFavorite?: (gameId: number) => void;
    onAddToCart?: (game: Game) => void;
    isDarkMode?: boolean;
    noHover?: boolean;
    sale?: boolean;
    onClick?: () => void;
    currencySymbol?: string;
    exchangeRate?: number;
}

export const GameCard = ({
    game,
    onToggleFavorite,
    onAddToCart,
    isDarkMode = false,
    noHover = false,
    sale = false,
    onClick,
    currencySymbol = '€',
    exchangeRate = 1
}: GameCardProps) => {
    const styles = sale ? saleStyles : cardStyles;
    const { t } = useTranslation();
    const [failedImage, setFailedImage] = useState('');
    const image = getGameArtwork(game.image, game.id, game.title);

    const getImageSrc = () => {
        if (failedImage === image) {
            return getGamePlaceholder(game.title, isDarkMode);
        }
        return image;
    };

    const discountPercent = game.discountPercent;
    const displayPrice = formatGameAmount(getGamePrice(game), game, currencySymbol, exchangeRate);
    const displayOriginalPrice = formatGameAmount(getBasePrice(game), game, currencySymbol, exchangeRate);

    const hasDiscount = typeof discountPercent === 'number' && discountPercent > 0;

    return (
        <div
            className={`${sale ? styles.saleCard : styles.gameCard} ${isDarkMode ? styles.dark : ''} ${noHover ? styles.noHover : ''}`}
            onClick={onClick}
            style={{ cursor: onClick ? 'pointer' : 'default' }}
        >
            <div className={styles.gameImageWrapper}>
                <img
                    src={getImageSrc()}
                    alt={game.title}
                    className={styles.gameImage}
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailedImage(image)}
                />

                {onToggleFavorite && (
                    <button
                        type="button"
                        className={styles.favoriteButton}
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(game.id);
                        }}
                        aria-label={game.isFavorite ? t('aria.removeFromFavorites') : t('aria.addToFavorites')}
                        aria-pressed={Boolean(game.isFavorite)}
                    >
                        {game.isFavorite ? (
                            <MdStar className={styles.favoriteIconFilled} />
                        ) : (
                            <MdStarBorder className={styles.favoriteIcon} />
                        )}
                    </button>
                )}

                {onAddToCart && !game.isOwned && (
                    <button
                        type="button"
                        className={styles.addToCartButton}
                        onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart(game);
                        }}
                        aria-label={t('aria.addToCart')}
                    >
                        <MdShoppingCart />
                    </button>
                )}

                {sale && hasDiscount && <span className={styles.discountBadge}>-{discountPercent}%</span>}
                <div className={sale ? styles.saleInfoPanel : styles.infoPanel}>
                    {!sale && hasDiscount && <span className={styles.discountBadge}>-{discountPercent}%</span>}
                    {hasDiscount && <span className={styles.oldPrice}>{displayOriginalPrice}</span>}
                    <span className={sale ? styles.newPrice : styles.price}>{displayPrice}</span>
                </div>
            </div>
            {onClick ? <button type="button" className={styles.gameTitle}>{game.title}</button> : <p className={styles.gameTitle}>{game.title}</p>}
            {game.isOwned && <span className={`${cardStyles.ownedLabel} ${isDarkMode ? cardStyles.ownedLabelDark : ''}`}>{t('cart.inLibrary')}</span>}
        </div>
    );
};
