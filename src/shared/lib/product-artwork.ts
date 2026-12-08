import type { ProductDto } from '@shared/types';
import { API_BASE_URL, API_ENDPOINTS } from '@shared/config';
import cyberpunk from '../../assets/game-cyberpunk.jpg';
import silksong from '../../assets/game-silksong.jpg';
import peak from '../../assets/game-peak.jpg';
import { getGamePlaceholder } from './image-placeholder';

// Recover covers in carts saved by the previous release, which stored generated SVG URLs.
const originalCovers: Record<number, string> = {
    1763618590318: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1030300/7983574d464e6559ac7e24275727f73a8bcca1f3/header.jpg?t=1776125736',
    1763618691800: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3764200/ce5437442768e38eb575f205ab9397d0264017b0/header.jpg?t=1779840172',
    1763618799478: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2369390/64af0c6b70ef233bbdff1e5ffe0e397481efb3c9/header.jpg?t=1790173132',
    1763618881119: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1903340/be3305b02d4db0dffa3458537118423bf2792d7e/header.jpg?t=1782830877',
    1763618961503: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2807960/c12d12ce3c7d217398d3fcad77427bfc9d57c570/header.jpg?t=1792110409',
    1763619018555: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1808500/29e8af9fbf06833558758f94cfb406746f338c45/header_alt_assets_8.jpg?t=1791401542',
};

export function getGameArtwork(image: string | null | undefined, id: number, title = ''): string
{
    const fixture = image?.match(/\/src\/assets\/game-(cyberpunk|silksong|peak)\.jpg$/);
    if (fixture) return { cyberpunk, silksong, peak }[fixture[1] as 'cyberpunk' | 'silksong' | 'peak'];
    const generated = image && /\/(?:assets|artwork)\/(?:silksong|requiem|far-cry|expedition|battlefield|arc-raiders|archive|cyberpunk|peak)(?:-[\w-]+)?\.svg(?:\?.*)?$/.test(image);
    if (generated) return originalCovers[id] || getGamePlaceholder(title, true);
    return image || getGamePlaceholder(title, true);
}

export function getProductImageUrl(product: ProductDto | null | undefined): string
{
    if (!product) return getGamePlaceholder(undefined, true);
    if (product.coverUrl) return getGameArtwork(product.coverUrl, product.id, product.name || '');
    const files = product.files || [];
    const orderedCovers = files.filter(file => file.url && (file.fileType === 'cover' || file.fileType === 'screenshot'))
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    const image = orderedCovers[0] || files.find(file => file.url && file.mimeType?.startsWith('image/'))
        || files.find(file => file.url);
    if (image?.url) return getGameArtwork(image.url, product.id, product.name || '');
    const file = files.find(file => file.fileType === 'Image' || file.mimeType?.startsWith('image/'));
    if (file?.id) return `${API_BASE_URL.replace(/\/$/, '')}${API_ENDPOINTS.blob.image(file.id)}`;
    if (file?.path) return `/uploads/${file.path.replace(/\\/g, '/')}`;
    return getGamePlaceholder(product.name || undefined, true);
}
