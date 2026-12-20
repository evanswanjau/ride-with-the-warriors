import { useAuth } from '../../context/AuthContext';
import type { SavedRider } from '../../publicApi';
import { EMPTY_RIDER, type RiderForm } from '../fields';

/**
 * The form of an account holder who never rode, with their account's details in it; undefined
 * once they are among the saved riders, whose details come from there.
 */
export function useOwnForm(saved: SavedRider[] | null): RiderForm | undefined {
    const { account } = useAuth();
    if (!account || !saved || saved.some(r => r.isOwnAccount)) return undefined;
    return { ...EMPTY_RIDER, firstName: account.firstName, lastName: account.lastName, email: account.email ?? '', phoneNumber: account.phone ?? '' };
}
