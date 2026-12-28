export interface PricingCategory {
    id?: string;
    circuitId: string;
    type: string;
    familyCategory?: string | null;
    minAge: number | null;
    maxAge: number | null;
    categoryName: string;
    regRange: string;
    price: number;
    colorCode: string;
    hexColor: string;
    remarks?: string | null;
}

export interface AdminUser {
    id?: string;
    email?: string;
    name?: string;
    role?: string;
    /** What they may open: components/admin/access.ts. */
    areas?: string[];
    [key: string]: unknown;
}
