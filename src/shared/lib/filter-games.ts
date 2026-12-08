import type { Game } from '../types/models';
import { getGamePrice } from './game-price';

export function filterGames(games: Game[], search: string, genre: string | null, sale: string | null, sort: string | null, euroRate: number): Game[]
{
    const query = search.trim().toLowerCase();
    let result = games.filter(game => (!query || game.title.toLowerCase().includes(query))
        && (!genre || (game.genres ? game.genres.includes(genre) : game.genre === genre)));

    if (sale === 'All Games')
        result = result.filter(game => (game.discountPercent || 0) > 0);
    else if (sale === '50%+ Off')
        result = result.filter(game => (game.discountPercent || 0) >= 50);
    else if (sale === '30%+ Off')
        result = result.filter(game => (game.discountPercent || 0) >= 30);
    else if (sale === 'Under 10€')
        result = result.filter(game => getGamePrice(game) > 0 && getGamePrice(game) * euroRate < 10);
    else if (sale === 'Free Games')
        result = result.filter(game => getGamePrice(game) === 0);

    if (sort === 'priceLowToHigh') result.sort((a, b) => getGamePrice(a) - getGamePrice(b));
    else if (sort === 'priceHighToLow') result.sort((a, b) => getGamePrice(b) - getGamePrice(a));
    else if (sort === 'nameAZ') result.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'nameZA') result.sort((a, b) => b.title.localeCompare(a.title));

    return result;
}
