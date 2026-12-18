import type { Units } from '../types/units.model';

export function celsiusToFahrenheit(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}

export function fahrenheitToCelsius(fahrenheit: number): number {
  return ((fahrenheit - 32) * 5) / 9;
}

export function tempFormatter(tempC: number, units: Units): string {
  let temp = tempC;

  if (units === 'imperial') {
    temp = celsiusToFahrenheit(tempC);
  }

  const result = temp.toFixed(1);

  return `${+result === 0 ? '0.0' : result} ${unitSymbol(units)}`;
}

export function unitSymbol(units: Units): string {
  return units === 'metric' ? '°C' : '°F';
}
