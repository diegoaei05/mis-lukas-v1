import type { Translate } from '@/lib/translate';
import type { TranslationKey } from '@/lib/translations/en';

const messages: Partial<Record<string, TranslationKey>> = {
    NotSupportedError: 'passkeys.unsupported',
    UserCancelledError: 'passkeys.error.cancelled',
    PasskeyExistsError: 'passkeys.error.exists',
};

/** The browser's own errors arrive in English. The server's are already in the chosen language. */
export function passkeyErrorMessage(error: Error, t: Translate): string {
    const key = messages[error.name];

    return key === undefined ? error.message : t(key);
}
