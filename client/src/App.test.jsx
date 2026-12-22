import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import App from './App';
import store from './redux/store';

afterEach(cleanup);

it('renders the home page and navigation', () => {
  render(
    <Provider store={store}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </Provider>
  );
  expect(screen.getByText('What you watch.')).toBeDefined();
  expect(screen.getByText('My Binges')).toBeDefined();
});
