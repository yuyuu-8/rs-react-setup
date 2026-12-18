import { celsiusToFahrenheit, fahrenheitToCelsius, tempFormatter } from '../libs/temp-converter';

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

describe('temp formatter', () => {
  it('convert + round', () => {
    const result = tempFormatter(0.16666666, 'imperial');
    expect(result).toEqual('32.3 °F');
  });

  it('only round', () => {
    const result = tempFormatter(0.16666666, 'metric');
    expect(result).toEqual('0.2 °C');
  });

  it('minus 0', () => {
    const result = tempFormatter(-0.04, 'metric');
    expect(result).toEqual('0.0 °C');
  });

  it('plus 0', () => {
    const result = tempFormatter(0.04, 'metric');
    expect(result).toEqual('0.0 °C');
  });

  it('saves minus', () => {
    const result = tempFormatter(-5.5, 'metric');
    expect(result).toEqual('-5.5 °C');
  });
});
