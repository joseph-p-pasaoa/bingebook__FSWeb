import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import App from '../App';
import store from '../redux/store';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('shows a message when a search fails', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(axios, 'get').mockImplementation(async (url) => {
    if (url.includes('/omdb/')) throw new Error('search is down');
    return { data: { payload: [] } };
  });
  const { cId } = store.getState().userAuthState;
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[`/users/${cId}/addShow`]}>
        <App />
      </MemoryRouter>
    </Provider>
  );

  fireEvent.change(screen.getByPlaceholderText('Search...'), { target: { value: 'office' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search IMDb' }));

  expect(await screen.findByText('Search failed. Please try again later.')).toBeDefined();
});
