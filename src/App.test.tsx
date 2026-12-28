import React from 'react';
import { render, screen } from '@testing-library/react';

jest.mock('./chat/components/Chat', () => () => <div>Chat Mock</div>);
jest.mock('./chat/components/LockScreen', () => () => <div>Lock Mock</div>);

import App from './App';

beforeEach(() => {
  window.localStorage.clear();
});

test('renders parent login screen when logged out', () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /Eltern-Anmeldung/i })
  ).toBeInTheDocument();
});

test('renders login form fields', () => {
  render(<App />);
  expect(screen.getByLabelText(/E-Mail/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/Passwort/i)).toBeInTheDocument();
});

test('renders register switch', () => {
  render(<App />);
  expect(
    screen.getByRole('button', { name: /Noch kein Konto/i })
  ).toBeInTheDocument();
});
