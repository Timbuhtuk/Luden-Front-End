interface PricedGame {
    price?: string;
    priceValue?: number;
    discountPercent?: number | null;
    currency?: string;
    currencyDigits?: number;
}

export function getBasePrice(game: PricedGame): number
{
    if (typeof game.priceValue === 'number' && Number.isFinite(game.priceValue))
        return Math.max(0, game.priceValue);

    const raw = (game.price || '').split(' (was')[0].replace(/[^\d.,]/g, '');
    const separator = Math.max(raw.lastIndexOf(','), raw.lastIndexOf('.'));
    const fractionLength = raw.length - separator - 1;
    const normalized = separator >= 0 && fractionLength > 0 && fractionLength <= 2
        ? raw.slice(0, separator).replace(/[.,]/g, '') + '.' + raw.slice(separator + 1)
        : raw.replace(/[.,]/g, '');
    const price = Number.parseFloat(normalized);
    return Number.isFinite(price) ? Math.max(0, price) : 0;
}

export function getGamePrice(game: PricedGame): number
{
    const discount = Math.min(100, Math.max(0, game.discountPercent || 0));
    const digits = game.currencyDigits ?? (game.currency
        ? new Intl.NumberFormat(undefined, { style: 'currency', currency: game.currency }).resolvedOptions().maximumFractionDigits ?? 2
        : 2);
    const scale = 10 ** digits;
    return Math.round((getBasePrice(game) * (1 - discount / 100) + Number.EPSILON) * scale) / scale;
}

export function formatGameAmount(amount: number, game: PricedGame, symbol: string, rate: number): string
{
    if (game.currency && game.currency !== 'UAH') {
        return new Intl.NumberFormat(undefined, {
            style: 'currency', currency: game.currency,
            minimumFractionDigits: game.currencyDigits, maximumFractionDigits: game.currencyDigits,
        }).format(amount);
    }
    return `${(amount * rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${symbol}`;
}
