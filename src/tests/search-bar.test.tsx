import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchBar } from '../components/SearchBar';
import type { Units } from '../types/units.model';

const renderBar = ({
  units = 'metric',
  disabled = false,
}: { units?: Units; disabled?: boolean } = {}) => {
  const user = userEvent.setup();
  const onSearch = vi.fn();
  const onUnitsChange = vi.fn();
  render(
    <SearchBar
      units={units}
      disabled={disabled}
      onSearch={onSearch}
      onUnitsChange={onUnitsChange}
    />,
  );
  return {
    user,
    onSearch,
    onUnitsChange,
    input: screen.getByRole('searchbox', { name: 'City' }),
    button: screen.getByRole('button', { name: 'Search' }),
    select: screen.getByRole('combobox', { name: 'Units' }),
  };
};

it('disables Search while the field is empty', () => {
  const { button } = renderBar();
  expect(button).toHaveProperty('disabled', true);
});

it('keeps Search disabled for whitespace and ignores Enter', async () => {
  const { user, input, button, onSearch } = renderBar();
  await user.type(input, '   {Enter}');
  expect(button).toHaveProperty('disabled', true);
  expect(onSearch).not.toHaveBeenCalled();
});

it('enables Search once a city is typed', async () => {
  const { user, input, button } = renderBar();
  await user.type(input, 'Berlin');
  expect(button).toHaveProperty('disabled', false);
});

it('calls onSearch with the typed city on click', async () => {
  const { user, input, button, onSearch } = renderBar();
  await user.type(input, 'Berlin');
  await user.click(button);
  expect(onSearch).toHaveBeenCalledOnce();
  expect(onSearch).toHaveBeenCalledWith('Berlin');
});

it('calls onSearch with the typed city on Enter', async () => {
  const { user, input, onSearch } = renderBar();
  await user.type(input, 'Berlin{Enter}');
  expect(onSearch).toHaveBeenCalledWith('Berlin');
});

it('blocks search while disabled, even with text and Enter', async () => {
  const { user, input, button, onSearch } = renderBar({ disabled: true });
  await user.type(input, 'Berlin{Enter}');
  expect(button).toHaveProperty('disabled', true);
  expect(onSearch).not.toHaveBeenCalled();
});

it('shows the units it receives', () => {
  renderBar({ units: 'imperial' });
  expect(screen.getByRole('option', { name: '°F' })).toHaveProperty('selected', true);
});

it('reports a units change without searching', async () => {
  const { user, select, onUnitsChange, onSearch } = renderBar();
  await user.selectOptions(select, '°F');
  expect(onUnitsChange).toHaveBeenCalledWith('imperial');
  expect(onSearch).not.toHaveBeenCalled();
});

it('ignores a submit that bypasses the disabled button', () => {
  const { button, onSearch } = renderBar();
  fireEvent.submit(button);
  expect(onSearch).not.toHaveBeenCalled();
});
