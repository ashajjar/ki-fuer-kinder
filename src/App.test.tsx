import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders chat welcome screen', () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /Hallo! Ich bin dein KI-Freund\./i })
  ).toBeInTheDocument();
});

test('renders message input', () => {
  render(<App />);
  expect(screen.getByLabelText(/Nachricht eingeben/i)).toBeInTheDocument();
});

test('renders new chat button in sidebar', () => {
  render(<App />);
  expect(
    screen.getByRole('button', { name: /Neuen Chat starten/i })
  ).toBeInTheDocument();
});
