import { GameCard, type GameCardProps } from '../GameCard/GameCard';

export const SaleCard = (props: Omit<GameCardProps, 'noHover' | 'sale'>) => <GameCard {...props} sale />;
