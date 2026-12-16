import { celsiusToFahrenheit, fahrenheitToCelsius } from '../libs/temp-converter';

describe('temp converter', () => {
  it('from fahrenheit to celsius', () => {
    const result = fahrenheitToCelsius(32);
    expect(result).toEqual(0);
  });

  it('from celsius to fahrenheit', () => {
    const result = celsiusToFahrenheit(100);
    expect(result).toEqual(212);
  });

  it('celsius with minus', () => {
    const result = fahrenheitToCelsius(-40);
    expect(result).toEqual(-40);
  });

  it('fahrenheit with minus', () => {
    const result = celsiusToFahrenheit(-40);
    expect(result).toEqual(-40);
  });

  it('from fahrenheit to celsius and back', () => {
    const resultC = fahrenheitToCelsius(-39.6);
    const resultF = celsiusToFahrenheit(resultC);
    expect(resultF).toBeCloseTo(-39.6);
  });
});
