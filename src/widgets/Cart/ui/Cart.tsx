import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdDelete } from 'react-icons/md';
import { rtkApi, type StoreCart, type StoreOrder } from '@shared/api/rtkApi';
import { useAppDispatch } from '@shared/store/hooks';
import { useDialog } from '@shared/lib/use-dialog';
import { translations } from '@shared/lib/i18n';
import type { Game } from '@shared/types';
import styles from './styles.module.css';

interface CartProps {
    isOpen: boolean;
    onClose: () => void;
    cart: StoreCart | undefined;
    games: Game[];
    loading: boolean;
    loadFailed: boolean;
    onReload: () => void;
    language: 'en' | 'uk';
    isDarkMode: boolean;
}

export const Cart = ({ isOpen, onClose, cart, games, loading, loadFailed, onReload, language, isDarkMode }: CartProps) => {
    const dialogRef = useDialog(isOpen, onClose);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const [createOrder] = rtkApi.useCreateStoreOrderMutation();
    const [startPayment] = rtkApi.useStartStorePaymentMutation();
    const [getOrder] = rtkApi.useLazyGetStoreOrderQuery();
    const [removeItem, { isLoading: removing }] = rtkApi.useRemoveStoreCartItemMutation();
    const [order, setOrder] = useState<{ value: StoreOrder; signature: string }>();
    const [working, setWorking] = useState(false);
    const [error, setError] = useState(false);
    const operation = useRef(false);
    const request = useRef({ key: '', signature: '' });
    const items = cart?.items ?? [];
    const signature = JSON.stringify(items.map(item => item.game_id).sort());
    const activeOrder = order?.signature === signature ? order.value : undefined;
    const paid = order?.value.status === 'PAID' || order?.value.status === 'COMPLETED';
    const uk = language === 'uk';
    const t = translations[language].cart;
    const money = (minor: number, currency: string, digits?: number) => {
        const format = new Intl.NumberFormat(uk ? 'uk-UA' : 'en', {
            style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits,
        });
        return format.format(minor / 10 ** (digits ?? format.resolvedOptions().maximumFractionDigits ?? 2));
    };

    const handleCheckout = async () => {
        if (operation.current || !items.length) return;
        operation.current = true;
        setWorking(true);
        setError(false);
        try {
            if (!activeOrder) {
                if (request.current.signature !== signature)
                    request.current = { signature, key: crypto.randomUUID() };
                setOrder({ value: await createOrder(request.current.key).unwrap(), signature });
                return;
            }

            let current = await getOrder(activeOrder.id, false).unwrap();
            if (current.status === 'PENDING' || current.status === 'DECLINED')
                current = await startPayment(current.id).unwrap();
            setOrder({ value: current, signature });

            for (let attempt = 0; current.status === 'PROCESSING' && attempt < 30; attempt++) {
                await new Promise(resolve => setTimeout(resolve, 500));
                current = await getOrder(current.id, false).unwrap();
                setOrder({ value: current, signature });
            }
            if (current.status === 'PAID' || current.status === 'COMPLETED') {
                dispatch(rtkApi.util.invalidateTags([
                    'StoreCart', { type: 'Product', id: 'USER-PRODUCTS' }, { type: 'Bill', id: 'USER-LIST' },
                ]));
            }
        } catch {
            setError(true);
        } finally {
            operation.current = false;
            setWorking(false);
        }
    };

    const remove = async (id: string) => {
        setError(false);
        try { await removeItem(id).unwrap(); }
        catch { setError(true); }
    };

    if (!isOpen) return null;

    return <>
        <div className={`${styles.overlay} ${isDarkMode ? styles.dark : ''}`} onClick={onClose} />
        <div className={`${styles.cartPopup} ${isDarkMode ? styles.dark : ''}`} ref={dialogRef}
            role="dialog" aria-modal="true" aria-label={t.shoppingCart} tabIndex={-1}>
            <div className={styles.header}>
                <h2>{t.shoppingCart}</h2>
                <button type="button" className={styles.continueBtn} onClick={onClose}>{t.continueShopping}</button>
            </div>
            <div className={styles.content}>
                <div className={styles.itemsList}>
                    {loading && <p role="status">{uk ? 'Завантаження кошика…' : 'Loading cart…'}</p>}
                    {loadFailed && <p role="alert">
                        {uk ? 'Не вдалося завантажити кошик.' : 'Could not load the cart.'}{' '}
                        <button type="button" className={styles.continueBtn} onClick={onReload}>{uk ? 'Повторити' : 'Retry'}</button>
                    </p>}
                    {!loading && !loadFailed && !items.length && <p className={styles.emptyCart}>{t.emptyCart}</p>}
                    {items.map(item => {
                        const game = games.find(game => game.storeGameId === item.game_id);
                        return <div key={item.game_id} className={styles.cartItem}>
                            {game?.image && <img className={styles.gameImage} src={game.image} alt="" />}
                            <div className={styles.itemInfo}>
                                <h3>{item.title}</h3>
                                <p>{money(item.unit_price_minor, item.currency ?? cart!.currency, item.currency_digits ?? cart?.currency_digits)}</p>
                            </div>
                            <button type="button" className={styles.deleteBtn} disabled={working || removing}
                                onClick={() => void remove(item.game_id)} aria-label={`${t.deleteItem}: ${item.title}`}>
                                <MdDelete />
                            </button>
                        </div>;
                    })}
                </div>
                <div className={styles.summary}>
                    <div className={styles.totalRow}>
                        <span>{t.total}</span>
                        <span className={styles.totalPrice}>
                            {cart?.total_minor === null ? '—'
                                : money(activeOrder?.total_minor ?? cart?.total_minor ?? 0,
                                    activeOrder?.currency ?? cart?.currency ?? 'UAH', activeOrder?.currency_digits ?? cart?.currency_digits)}
                        </span>
                    </div>
                    {cart?.total_minor === null && <p role="alert">
                        {uk ? 'Залиште в кошику ігри в одній валюті.' : 'Keep games in one currency to continue.'}
                    </p>}
                    {activeOrder?.status === 'DECLINED' && <p role="alert">
                        {uk ? 'Платіж відхилено. Можна повторити оплату цього замовлення.' : 'Payment declined. You can retry this order.'}
                    </p>}
                    {error && <p role="alert">{uk ? 'Дію не завершено. Спробуйте ще раз.' : 'The action could not be completed. Try again.'}</p>}
                    {paid && !items.length && <div className={styles.purchaseSuccess} role="status">
                        <p>{uk ? 'Оплачено. Ігри доступні у бібліотеці.' : 'Paid. Your games are in the library.'}</p>
                        <button type="button" className={styles.continueBtn} onClick={() => { onClose(); navigate('/profile'); }}>
                            {uk ? 'Відкрити бібліотеку' : 'Open library'}
                        </button>
                    </div>}
                    <button type="button" className={styles.paymentBtn} onClick={() => void handleCheckout()}
                        disabled={!items.length || cart?.total_minor === null || loading || loadFailed || working || removing
                            || activeOrder?.status === 'PAID' || activeOrder?.status === 'COMPLETED'}>
                        {working ? (uk ? 'Обробка…' : 'Processing…')
                            : activeOrder?.status === 'PROCESSING' ? (uk ? 'Перевірити оплату' : 'Check payment')
                            : activeOrder?.status === 'DECLINED' ? (uk ? 'Повторити оплату' : 'Retry payment')
                            : activeOrder ? (uk ? 'Оплатити' : 'Pay')
                            : (uk ? 'Оформити замовлення' : 'Place order')}
                    </button>
                </div>
            </div>
        </div>
    </>;
};
