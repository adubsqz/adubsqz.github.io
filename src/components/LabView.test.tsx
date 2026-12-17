import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import LabView from './LabView';

describe('LabView', () => {
  it('renders Lab as a grain notebook with the suitcase seed post', () => {
    const { container } = render(<LabView />);
    expect(screen.getByTestId('lab-view')).toHaveClass('lab-on-grain');
    expect(screen.getByRole('heading', { level: 2, name: /^lab$/i })).toBeInTheDocument();
    expect(screen.getByTestId('lab-post-suitcase-speaker')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /suitcase speaker/i })).toBeInTheDocument();
    expect(screen.getByText('Under construction')).toHaveAttribute('data-status', 'under-construction');
    expect(screen.getByText(/portable amp built into a trunk/i)).toBeInTheDocument();
    expect(container.querySelector('.lab-entry')).toBeTruthy();
    expect(container.querySelector('[class*="card"]')).toBeFalsy();
  });
});
