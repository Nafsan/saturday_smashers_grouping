import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import NationalRanking from './NationalRanking';
import { fetchRankingProxy } from '../api/client';
import { parseNationalRankingHTML } from '../logic/nationalRankingParser';
import { isAdminAuthenticated, refreshAdminSession } from '../utils/cookieUtils';

jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }));
jest.mock('../api/client', () => ({ fetchRankingProxy: jest.fn() }));
jest.mock('../logic/nationalRankingParser', () => ({ parseNationalRankingHTML: jest.fn() }));
jest.mock('../utils/cookieUtils', () => ({ isAdminAuthenticated: jest.fn(), refreshAdminSession: jest.fn() }));
jest.mock('./ThemeToggle', () => () => <button>Theme</button>);

const ROWS = [{ Pos: '1', Player: 'Alice', SN: '10', 'Total Point': '100' }];

beforeEach(() => {
    fetchRankingProxy.mockResolvedValue({ html: '<table></table>' });
    parseNationalRankingHTML.mockReturnValue(ROWS);
    refreshAdminSession.mockResolvedValue(false);
});

afterEach(() => jest.clearAllMocks());

const renderPage = async () => {
    render(<NationalRanking />);
    await screen.findByText('Alice');
};

test('hides Refresh Data from visitors who are not admins', async () => {
    isAdminAuthenticated.mockReturnValue(false);
    await renderPage();
    expect(screen.queryByRole('button', { name: /refresh data/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /comparison view/i })).toBeInTheDocument();
});

test('verifies the admin session when the page opens', async () => {
    isAdminAuthenticated.mockReturnValue(false);
    await renderPage();
    expect(refreshAdminSession).toHaveBeenCalled();
});

test('shows Refresh Data to admins and forces a fresh fetch of the active category', async () => {
    isAdminAuthenticated.mockReturnValue(true);
    await renderPage();
    fireEvent.click(screen.getByRole('button', { name: /refresh data/i }));
    await waitFor(() => expect(fetchRankingProxy).toHaveBeenLastCalledWith(expect.stringContaining('mens-ranking'), true));
});

test('updates Refresh Data visibility when the sign-in status changes', async () => {
    isAdminAuthenticated.mockReturnValue(false);
    await renderPage();
    isAdminAuthenticated.mockReturnValue(true);
    act(() => { window.dispatchEvent(new Event('authStatusChanged')); });
    expect(screen.getByRole('button', { name: /refresh data/i })).toBeInTheDocument();
    isAdminAuthenticated.mockReturnValue(false);
    act(() => { window.dispatchEvent(new Event('authStatusChanged')); });
    expect(screen.queryByRole('button', { name: /refresh data/i })).not.toBeInTheDocument();
});

describe('ranking page behavior', () => {
    const MANY = [
        { Pos: '1', Players: 'Alice', 'S.N.': '10', 'Cup A': '60', 'Total Point': '100' },
        { Pos: '2', Players: 'Bob', 'S.N.': '11', 'Cup A': '40', 'Total Point': '80' },
    ];

    beforeEach(() => {
        isAdminAuthenticated.mockReturnValue(false);
        parseNationalRankingHTML.mockReturnValue(MANY);
    });

    test('shows a loading card until the first category arrives', async () => {
        let resolve;
        fetchRankingProxy.mockReturnValue(new Promise(r => { resolve = r; }));
        render(<NationalRanking />);
        expect(screen.getByRole('heading', { name: 'Fetching Rankings' })).toBeInTheDocument();
        await act(async () => resolve({ html: '' }));
        expect(await screen.findByText('Alice')).toBeInTheDocument();
    });

    test('on phones each player shows the points they earned in every tournament', async () => {
        const width = window.innerWidth;
        window.innerWidth = 375;
        parseNationalRankingHTML.mockReturnValue([
            { Pos: '1', Players: 'Alice', 'S.N.': '10', 'Cup A': '60', 'Open B': '', 'Total Point': '100' },
            { Pos: '2', Players: 'Bob', 'S.N.': '11', 'Cup A': '40', 'Open B': '40', 'Total Point': '80' },
        ]);
        await renderPage();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        const alice = screen.getByLabelText('Points by tournament for Alice');
        expect(alice).toHaveTextContent('Cup A60');
        expect(alice).toHaveTextContent('Open B–');
        expect(screen.getByLabelText('Points by tournament for Bob')).toHaveTextContent('Open B40');
        fireEvent.click(screen.getByText('Bob'));
        expect(await screen.findByRole('dialog')).toHaveTextContent('Tournament Breakdown');
        window.innerWidth = width;
    });

    test.each([['desktop', 1024], ['phone', 375]])('a searched player keeps their real position on %s, in the list and details', async (_, w) => {
        const width = window.innerWidth;
        window.innerWidth = w;
        // The federation lists have no position column, only list order.
        parseNationalRankingHTML.mockReturnValue(['Alice', 'Bob', 'Cara', 'Nafsan'].map((name, i) => ({ 'S.N.': String(i + 1), Players: name, 'Cup A': '10', 'Total Point': String(100 - i) })));
        render(<NationalRanking />);
        await screen.findByText('Alice');
        fireEvent.change(screen.getByPlaceholderText(/search by player name/i), { target: { value: 'nafs' } });
        const pos = document.querySelector('.nr-pos');
        expect(pos).toHaveTextContent('4');
        expect(pos).not.toHaveClass('r1');
        fireEvent.click(screen.getByText('Nafsan'));
        expect(await screen.findByRole('dialog')).toHaveTextContent('#4');
        window.innerWidth = width;
    });

    test('the search box has a single clear button', async () => {
        await renderPage();
        const input = screen.getByPlaceholderText(/search by player name/i);
        // type="search" adds the browser's own clear (×) next to ours.
        expect(input).toHaveAttribute('type', 'text');
        expect(input).toHaveAttribute('inputmode', 'search');
    });

    test('long lists show 50 players at a time, and a search starts again from the top', async () => {
        const many = Array.from({ length: 120 }, (_, i) => ({ Pos: String(i + 1), Players: `Player ${i + 1}`, 'Cup A': '10', 'Total Point': String(500 - i) }));
        parseNationalRankingHTML.mockReturnValue(many);
        render(<NationalRanking />);
        await screen.findByText('Player 1');
        expect(screen.queryByText('Player 51')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Show 50 more (70 left)' }));
        expect(screen.getByText('Player 100')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Show 20 more (20 left)' }));
        expect(screen.getByText('Player 120')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /more \(/ })).not.toBeInTheDocument();
        fireEvent.change(screen.getByPlaceholderText(/search by player name/i), { target: { value: 'player' } });
        expect(screen.queryByText('Player 51')).not.toBeInTheDocument();
    });

    test('renders tournament columns and filters players by name', async () => {
        await renderPage();
        expect(screen.getByRole('columnheader', { name: 'Cup A' })).toBeInTheDocument();
        const search = screen.getByPlaceholderText(/search by player name/i);
        fireEvent.change(search, { target: { value: 'bo' } });
        expect(screen.queryByText('Alice')).not.toBeInTheDocument();
        expect(screen.getByText('Bob')).toBeInTheDocument();
        fireEvent.change(search, { target: { value: 'zed' } });
        expect(screen.getByText(/no players found/i)).toBeInTheDocument();
        fireEvent.click(search.parentElement.querySelector('.clear-search'));
        expect(screen.getByText('Alice')).toBeInTheDocument();
    });

    test('loads each category once when switching tabs', async () => {
        await renderPage();
        fireEvent.click(screen.getByRole('button', { name: 'Women' }));
        await waitFor(() => expect(fetchRankingProxy).toHaveBeenLastCalledWith(expect.stringContaining('womens-ranking'), false));
        fireEvent.click(screen.getByRole('button', { name: 'Men' }));
        expect(fetchRankingProxy).toHaveBeenCalledTimes(2);
    });

    test('shows and dismisses an error when a category cannot be fetched', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        await renderPage();
        fetchRankingProxy.mockRejectedValueOnce(new Error('down'));
        fireEvent.click(screen.getByRole('button', { name: 'Girls U19' }));
        expect(await screen.findByText('Failed to fetch Girls U19 ranking data.')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(screen.queryByText(/failed to fetch/i)).not.toBeInTheDocument();
        console.error.mockRestore();
    });

    test('opens player details and adds the player to the comparison', async () => {
        await renderPage();
        fireEvent.click(screen.getByText('Alice'));
        const details = await screen.findByRole('dialog');
        expect(details).toHaveTextContent('Player Details');
        expect(details).toHaveTextContent('#1');
        expect(details).toHaveTextContent('Cup A');
        expect(details).toHaveTextContent('100');
        fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
        await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('Player Performance Comparison'));
        // The page behind the open modal is aria-hidden.
        expect(screen.getByRole('button', { name: /comparison view \(1\)/i, hidden: true })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
        expect(screen.getByText(/no players selected for comparison/i)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    test('closing player details keeps the comparison unchanged', async () => {
        await renderPage();
        fireEvent.click(screen.getByText('Bob'));
        await screen.findByRole('dialog');
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.getByRole('button', { name: /comparison view \(0\)/i })).toBeInTheDocument();
    });

    test('toggling a compared player from details removes them again', async () => {
        await renderPage();
        for (let i = 0; i < 2; i += 1) {
            fireEvent.click(screen.getByText('Alice'));
            await screen.findByText('Player Details');
            fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
            await screen.findByText('Player Performance Comparison');
            fireEvent.click(screen.getByRole('button', { name: 'Close' }));
            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        }
        expect(screen.getByRole('button', { name: /comparison view \(0\)/i })).toBeInTheDocument();
    });

    test('limits comparisons to ten players', async () => {
        const players = Array.from({ length: 11 }, (_, i) => ({ Pos: String(i + 1), Player: `P${i}`, 'Total Point': '1' }));
        parseNationalRankingHTML.mockReturnValue(players);
        const alert = jest.spyOn(window, 'alert').mockImplementation(() => {});
        render(<NationalRanking />);
        await screen.findByText('P0');
        for (const player of players) {
            fireEvent.click(screen.getByText(player.Player));
            await screen.findByText('Player Details');
            fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
            await screen.findByText('Player Performance Comparison');
            fireEvent.click(screen.getByRole('button', { name: 'Close' }));
            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        }
        expect(alert).toHaveBeenCalledWith('You can compare at most 10 players at a time.');
        expect(screen.getByRole('button', { name: /comparison view \(10\)/i })).toBeInTheDocument();
        alert.mockRestore();
    });

    test('adapts dialogs to the viewport width', async () => {
        await renderPage();
        window.innerWidth = 500;
        act(() => { window.dispatchEvent(new Event('resize')); });
        fireEvent.click(screen.getByRole('button', { name: /comparison view/i }));
        expect(await screen.findByText('Player Performance Comparison')).toBeInTheDocument();
        window.innerWidth = 1024;
    });
});
