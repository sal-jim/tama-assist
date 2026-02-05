import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('Tama-Assist onboarding', () => {
  it('shows the naming prompt on first load', () => {
    render(<App />);
    expect(
      screen.getByText(/I'm your virtual assistant, but you haven't named me yet/i)
    ).toBeInTheDocument();
  });
});
