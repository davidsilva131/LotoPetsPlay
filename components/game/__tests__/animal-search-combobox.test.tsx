'use client';

import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/lib/test/test-utils';
import { AnimalSearchCombobox } from '../animal-search-combobox';

window.HTMLElement.prototype.scrollIntoView = vi.fn();

describe('AnimalSearchCombobox', () => {
  it('muestra badge Dogblette en trigger cuando animal seleccionado es dogNumber', () => {
    render(
      <AnimalSearchCombobox
        selectedAnimal={{ number: '27', name: 'Perro' }}
        existingBets={[]}
        dogNumber={27}
        onSelect={vi.fn()}
      />,
    );

    const trigger = screen.getByRole('button');
    expect(trigger.textContent).toContain('Dogblette 100x');
  });

  it('no muestra badge Dogblette en trigger cuando animal seleccionado no es dogNumber', () => {
    render(
      <AnimalSearchCombobox
        selectedAnimal={{ number: '05', name: 'Leon' }}
        existingBets={[]}
        dogNumber={27}
        onSelect={vi.fn()}
      />,
    );

    const trigger = screen.getByRole('button');
    expect(trigger.textContent).not.toContain('Dogblette 100x');
  });
});
