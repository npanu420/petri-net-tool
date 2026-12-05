import React from 'react';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

test('links the dashboard to the editor, token game and marking diagrams', () => {
  const { getByRole } = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/dashboard']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <App />
      </MemoryRouter>
    </Provider>
  );

  expect(getByRole('link', { name: 'Open Petri Net Editor' })).toBeInTheDocument();
  expect(getByRole('link', { name: 'Run token game' })).toBeInTheDocument();
  expect(getByRole('link', { name: 'View marking diagrams' })).toBeInTheDocument();
});
