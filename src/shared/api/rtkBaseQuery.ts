import type { BaseQueryFn, FetchArgs } from '@reduxjs/toolkit/query';
import { API_BASE_URL } from '@shared/config';
import { getApiAddressSpace, getApiRequestUrl } from '@shared/config/api-url';
import { toSearchParams } from './params-utils';

interface CustomFetchArgs extends FetchArgs {
    withAuth?: boolean;
    timeoutMs?: number;
    retries?: number;
    bodyType?: 'json' | 'form' | 'raw';
}

interface ApiError {
    status: number;
    data: { success: false; status: number; message: string; errors: string[]; code?: string };
}

function getError(status: number, message: string, errors: string[] = [], code?: string): { error: ApiError }
{
    return { error: { status, data: { success: false, status, message, errors: errors.length ? errors : [message], ...(code ? { code } : {}) } } };
}

function getMessages(value: unknown): string[]
{
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(getMessages);
    if (value && typeof value === 'object') return Object.values(value).flatMap(getMessages);
    return [];
}

export const rtkBaseQuery: BaseQueryFn<CustomFetchArgs, unknown, ApiError> = async (args, api) =>
{
    const { url, method = 'GET', withAuth = true, timeoutMs = 15000, retries = 0, params, bodyType = 'json', headers: providedHeaders, body, ...options } = args;
    let requestUrl = getApiRequestUrl(API_BASE_URL, url);
    const query = toSearchParams(params).toString();
    if (query) requestUrl += (requestUrl.includes('?') ? '&' : '?') + query;

    const headers = new Headers();
    if (providedHeaders instanceof Headers) providedHeaders.forEach((value, key) => headers.set(key, value));
    else if (Array.isArray(providedHeaders)) {
        for (const [key, value] of providedHeaders) if (key && value !== undefined) headers.set(key, value);
    } else {
        for (const [key, value] of Object.entries(providedHeaders || {})) if (value !== undefined) headers.set(key, value);
    }
    if (withAuth) {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        if (token) headers.set('Authorization', `Bearer ${token}`);
    }

    let requestBody: BodyInit | undefined;
    if (body !== undefined && body !== null) {
        if (body instanceof FormData) requestBody = body;
        else if (bodyType === 'form' && typeof body === 'object') {
            const form = new FormData();
            for (const [key, value] of Object.entries(body)) {
                if (value !== undefined && value !== null) form.append(key, value instanceof Blob ? value : String(value));
            }
            requestBody = form;
        } else {
            headers.set('Content-Type', 'application/json');
            requestBody = JSON.stringify(body);
        }
    }
    if (requestBody instanceof FormData) headers.delete('Content-Type');

    for (let q = 0; q <= retries; q++) {
        if (api.signal.aborted) return getError(0, 'Request cancelled.');
        const controller = new AbortController();
        const abort = () => controller.abort();
        api.signal.addEventListener('abort', abort, { once: true });
        const timeout = setTimeout(abort, timeoutMs);
        try {
            const requestOptions: RequestInit & { targetAddressSpace?: 'loopback' } = {
                ...options, method, headers, body: requestBody, signal: controller.signal,
                targetAddressSpace: getApiAddressSpace(requestUrl),
            };
            const response = await fetch(requestUrl, requestOptions);
            const status = response.status;
            if (status === 401 && withAuth) {
                localStorage.removeItem('authToken');
                sessionStorage.removeItem('authToken');
            }
            if (status === 204) return { data: null };

            const contentType = response.headers.get('content-type') || '';
            if (response.ok && /^(image\/|application\/octet-stream)/i.test(contentType))
                return { data: await response.blob() };

            const text = await response.text();
            let raw: unknown = text;
            if (/\bjson\b/i.test(contentType)) {
                try { raw = text ? JSON.parse(text) : null; }
                catch { return getError(status, 'The server returned invalid JSON.'); }
            } else if (response.ok && /^\s*<!?\s*(?:doctype|html)/i.test(text)) {
                return getError(status, 'The API returned a web page instead of data. Check the server address.');
            }

            const record = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : null;
            if (!response.ok || record?.success === false) {
                const errors = getMessages(record?.errors ?? record?.details);
                const nestedError = record?.error && typeof record.error === 'object'
                    ? record.error as { message?: unknown; code?: unknown } : null;
                const message = typeof record?.message === 'string' ? record.message
                    : typeof nestedError?.message === 'string' ? nestedError.message
                    : typeof record?.title === 'string' ? record.title
                    : errors[0] || (typeof raw === 'string' && !/^\s*</.test(raw) ? raw : response.statusText) || `HTTP ${status}`;
                const code = typeof nestedError?.code === 'string' ? nestedError.code : undefined;
                return getError(status, message, errors, code);
            }

            const data = record && 'success' in record && 'data' in record ? record.data : raw;
            return { data: data === 'empty list' ? [] : data };
        } catch (error) {
            if (api.signal.aborted) return getError(0, 'Request cancelled.');
            if (q === retries) return getError(0, controller.signal.aborted ? 'The server did not respond in time.' : error instanceof Error ? error.message : 'Network error.');
        } finally {
            clearTimeout(timeout);
            api.signal.removeEventListener('abort', abort);
        }
    }
    return getError(0, 'Network error.');
};
