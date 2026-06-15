import type { TRPC_ERROR_CODE_KEY } from '@trpc/server/rpc';

export function httpStatusToTRPCCode(status: number): TRPC_ERROR_CODE_KEY {
    const map: Record<number, TRPC_ERROR_CODE_KEY> = {
        400: 'BAD_REQUEST',
        401: 'UNAUTHORIZED',
        403: 'FORBIDDEN',
        404: 'NOT_FOUND',
        405: 'METHOD_NOT_SUPPORTED',
        408: 'TIMEOUT',
        409: 'CONFLICT',
        412: 'PRECONDITION_FAILED',
        413: 'PAYLOAD_TOO_LARGE',
        422: 'UNPROCESSABLE_CONTENT',
        429: 'TOO_MANY_REQUESTS',
        500: 'INTERNAL_SERVER_ERROR',
        501: 'NOT_IMPLEMENTED',
        502: 'BAD_GATEWAY',
        503: 'SERVICE_UNAVAILABLE',
        504: 'GATEWAY_TIMEOUT',
    };
    return map[status] ?? 'INTERNAL_SERVER_ERROR';
}