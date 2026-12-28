import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import RaffleReview from './RaffleReview';

it('someone with unpaid tickets is sent to where they can pay or remove them', () => {
    const data = { firstName: 'Amina', lastName: 'Wanjiru', email: 'amina@test.local', idNumber: '12345678', gender: 'female', quantity: '2' };
    const page = renderToStaticMarkup(<MemoryRouter><RaffleReview data={data} price={1000} error="You have 2 unpaid ticket(s). Pay for them or remove them before buying more." unpaidEmail="amina@test.local" /></MemoryRouter>);
    expect(page).toMatch(/href="\/account\/tickets"[^>]*>Pay or remove your tickets</);
});
