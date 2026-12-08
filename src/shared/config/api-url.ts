export function normalizeApiBase(value: string | undefined, fallback = '/api'): string
{
    const base = (value || fallback).trim().replace(/\/+$/, '') || '/api';
    if (base.startsWith('/') && !base.startsWith('//') && !/[?#\\]/.test(base)) return base;

    const url = new URL(base);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
        throw new Error('API address must be an HTTP(S) URL without credentials, query or fragment.');
    return url.href.replace(/\/+$/, '');
}

export function getApiRequestUrl(base: string, endpoint: string): string
{
    return `${base.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`;
}

export function getApiAddressSpace(url: string): 'loopback' | undefined
{
    if (!/^https?:\/\//i.test(url)) return undefined;
    const host = new URL(url).hostname;
    return host === 'localhost' || host === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(host) ? 'loopback' : undefined;
}
